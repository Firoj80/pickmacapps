import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(SCRIPT_DIR, "..");
const PUBLIC_DIR = path.join(PROJECT_DIR, "public");
const BUCKET = "app-images";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const APPLY = process.argv.includes("--apply");
const CONCURRENCY = 4;

class UnsupportedMediaError extends Error {}

const { loadEnvConfig } = nextEnv;
loadEnvConfig(PROJECT_DIR);

const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.SUPABASE_SECRET_KEY?.trim();

if (!projectUrl || !serviceKey) {
  throw new Error("Supabase project URL and server-side service key are required.");
}

const supabase = createClient(projectUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const projectHost = new URL(projectUrl).hostname;
const references = [];

function addReference(table, row, field, value, index = null) {
  if (typeof value !== "string" || !value) return;
  references.push({ table, id: row.id, field, index, value });
}

function addArrayReferences(table, row, field, value) {
  if (!Array.isArray(value)) return;
  value.forEach((item, index) => addReference(table, row, field, item, index));
}

async function loadRows(table, columns) {
  const { data, error } = await supabase.from(table).select(columns);
  if (error) throw new Error(`Could not read ${table}: ${error.message}`);
  return data || [];
}

function sourceKind(value) {
  if (value.startsWith("/") && !value.startsWith("//")) return "local";
  let url;
  try {
    url = new URL(value);
  } catch {
    return "unsupported";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return "unsupported";
  if (url.hostname === projectHost && url.pathname.includes(`/object/public/${BUCKET}/`)) {
    return "already-stored";
  }
  return "remote";
}

function sourceLabel(value) {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    return new URL(value).hostname;
  } catch {
    return "unsupported-source";
  }
}

function resolveLocalPath(value) {
  const pathname = decodeURIComponent(new URL(value, "http://local.invalid").pathname);
  const resolved = path.resolve(PUBLIC_DIR, `.${pathname}`);
  if (!resolved.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    throw new Error("Local image path escapes the public directory.");
  }
  return resolved;
}

function detectImage(bytes) {
  const textHeader = bytes.subarray(0, 4096).toString("utf8").replace(/^\uFEFF/, "").trimStart();
  if (
    !/<!DOCTYPE|<!ENTITY/i.test(textHeader) &&
    /^(?:<\?xml[^>]*>\s*)?<svg(?:\s|>)/i.test(textHeader)
  ) {
    return { contentType: "image/svg+xml", extension: "svg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { contentType: "image/png", extension: "png" };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: "image/jpeg", extension: "jpg" };
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { contentType: "image/webp", extension: "webp" };
  }
  if (bytes.length >= 6 && /^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6))) {
    return { contentType: "image/gif", extension: "gif" };
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 4, 8) === "ftyp" &&
    /^(avif|avis)$/.test(bytes.toString("ascii", 8, 12))
  ) {
    return { contentType: "image/avif", extension: "avif" };
  }
  return null;
}

async function normalizeImage(image) {
  if (image.contentType !== "image/svg+xml") return image;
  const { default: sharp } = await import("sharp");
  const bytes = await sharp(image.bytes, {
    failOn: "error",
    limitInputPixels: 16_000_000,
  })
    .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer();
  return { bytes, contentType: "image/webp", extension: "webp" };
}

function isPrivateAddress(address) {
  if (address.includes(".")) {
    const parts = address.split(".").map(Number);
    if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
      return true;
    }
    const [a, b, c] = parts;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168)) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)
    );
  }

  const normalized = address.toLowerCase();
  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb") ||
    normalized.startsWith("::ffff:")
  );
}

async function assertPublicHttpsUrl(url) {
  if (url.protocol !== "https:" || !url.hostname || url.username || url.password) {
    throw new Error("Only public HTTPS image URLs are allowed.");
  }
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (addresses.length === 0 || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error("Image host does not resolve exclusively to public IP addresses.");
  }
}

async function readResponseBytes(response) {
  const contentLength = Number(response.headers.get("content-length") || 0);
  if (contentLength > MAX_FILE_BYTES) {
    throw new Error("Image exceeds the bucket's 5 MB file limit.");
  }
  if (!response.body) throw new Error("Image response has no body.");

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_FILE_BYTES) {
      await reader.cancel();
      throw new Error("Image exceeds the bucket's 5 MB file limit.");
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, total);
}

async function fetchRemoteImage(source) {
  let url = new URL(source);
  if (/\.(mp4|mov|webm)(?:$|[?#])/i.test(url.href)) {
    throw new UnsupportedMediaError("Video left at its current URL.");
  }
  for (let redirects = 0; redirects <= 4; redirects += 1) {
    await assertPublicHttpsUrl(url);
    const response = await fetch(url, {
      headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.1" },
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || redirects === 4) throw new Error("Image URL has too many redirects.");
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) throw new Error(`Image server returned HTTP ${response.status}.`);

    if (response.headers.get("content-type")?.toLowerCase().startsWith("video/")) {
      throw new UnsupportedMediaError("Video left at its current URL.");
    }
    const bytes = await readResponseBytes(response);
    const image = detectImage(bytes);
    if (!image) {
      throw new UnsupportedMediaError("URL did not return a supported image format.");
    }
    return { bytes, ...image };
  }
  throw new Error("Image URL has too many redirects.");
}

async function loadLocalImage(source) {
  const localPath = resolveLocalPath(source);
  const bytes = await readFile(localPath);
  const image = detectImage(bytes);
  if (!image) return null;
  return { bytes, ...image };
}

async function mapWithConcurrency(items, limit, callback) {
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      await callback(items[index], index);
    }
  });
  await Promise.all(workers);
}

const [apps, submissions, profiles] = await Promise.all([
  loadRows("apps", "id,icon,demo,gallery_images"),
  loadRows("submissions", "id,icon,demo,gallery_images,screenshots"),
  loadRows("profiles", "id,avatar_url"),
]);

for (const row of apps) {
  addReference("apps", row, "icon", row.icon);
  addReference("apps", row, "demo", row.demo);
  addArrayReferences("apps", row, "gallery_images", row.gallery_images);
}
for (const row of submissions) {
  addReference("submissions", row, "icon", row.icon);
  addReference("submissions", row, "demo", row.demo);
  addArrayReferences("submissions", row, "gallery_images", row.gallery_images);
  addArrayReferences("submissions", row, "screenshots", row.screenshots);
}
for (const row of profiles) addReference("profiles", row, "avatar_url", row.avatar_url);

const sources = [...new Set(references.map((reference) => reference.value))];
const kinds = Object.fromEntries(
  ["local", "remote", "already-stored", "unsupported"].map((kind) => [
    kind,
    sources.filter((source) => sourceKind(source) === kind).length,
  ]),
);

if (!APPLY) {
  const localSources = sources.filter((source) => sourceKind(source) === "local");
  let localBytes = 0;
  let localRasterCount = 0;
  let unsupportedLocalCount = 0;
  const missingLocal = [];
  for (const source of localSources) {
    try {
      const localPath = resolveLocalPath(source);
      const fileStat = await stat(localPath);
      const image = detectImage(await readFile(localPath));
      if (!image) unsupportedLocalCount += 1;
      else {
        localRasterCount += 1;
        localBytes += fileStat.size;
      }
    } catch {
      missingLocal.push(source);
    }
  }
  console.log(
    JSON.stringify(
      {
        mode: "dry-run",
        rows: { apps: apps.length, submissions: submissions.length, profiles: profiles.length },
        references: references.length,
        uniqueSources: sources.length,
        sourceKinds: kinds,
        local: {
          rasterFiles: localRasterCount,
          unsupportedFiles: unsupportedLocalCount,
          missingFiles: missingLocal.length,
          uniqueBytes: localBytes,
        },
        uniqueRemoteSources: kinds.remote,
        maxObjectBytes: MAX_FILE_BYTES,
      },
      null,
      2,
    ),
  );
  if (missingLocal.length > 0) {
    console.error(`Missing local source examples: ${missingLocal.slice(0, 10).join(", ")}`);
    process.exitCode = 1;
  }
} else {
  const { data: buckets, error: bucketListError } = await supabase.storage.listBuckets();
  if (bucketListError) throw new Error(`Could not list storage buckets: ${bucketListError.message}`);
  const bucket = buckets?.find((item) => item.name === BUCKET);
  if (!bucket?.public) throw new Error(`The public ${BUCKET} bucket is missing or not public.`);
  const allowedMimeTypes = Array.isArray(bucket.allowed_mime_types)
    ? bucket.allowed_mime_types
    : [];
  if (!allowedMimeTypes.includes("image/avif")) {
    const { error } = await supabase.storage.updateBucket(BUCKET, {
      public: true,
      fileSizeLimit: bucket.file_size_limit || MAX_FILE_BYTES,
      allowedMimeTypes: [...allowedMimeTypes, "image/avif"],
    });
    if (error) throw new Error(`Could not enable AVIF in ${BUCKET}: ${error.message}`);
  }

  const sourcesToCopy = sources.filter((source) => {
    const kind = sourceKind(source);
    return kind === "local" || kind === "remote";
  });
  const sourceToPublicUrl = new Map();
  const failures = [];
  const skippedSources = [];

  await mapWithConcurrency(sourcesToCopy, CONCURRENCY, async (source) => {
    try {
      const kind = sourceKind(source);
      const sourceImage =
        kind === "local" ? await loadLocalImage(source) : await fetchRemoteImage(source);
      if (!sourceImage) {
        skippedSources.push({
          source: sourceLabel(source),
          reason: "Unsupported non-raster media.",
        });
        return;
      }
      const image = await normalizeImage(sourceImage);
      if (image.bytes.length > MAX_FILE_BYTES) {
        failures.push({
          source: sourceLabel(source),
          reason: "Image exceeds the bucket's 5 MB file limit.",
        });
        return;
      }

      const hash = createHash("sha256").update(image.bytes).digest("hex");
      const objectPath = `catalog-mirror/${hash}.${image.extension}`;
      const { error } = await supabase.storage.from(BUCKET).upload(objectPath, image.bytes, {
        cacheControl: "31536000",
        contentType: image.contentType,
        upsert: true,
      });
      if (error) throw new Error(error.message);
      sourceToPublicUrl.set(
        source,
        supabase.storage.from(BUCKET).getPublicUrl(objectPath).data.publicUrl,
      );
    } catch (error) {
      if (error instanceof UnsupportedMediaError) {
        skippedSources.push({ source: sourceLabel(source), reason: error.message });
        return;
      }
      failures.push({
        source: sourceLabel(source),
        reason: error instanceof Error ? error.message : "Image copy failed.",
      });
    }
  });

  const rowUpdates = new Map();
  for (const reference of references) {
    const newUrl = sourceToPublicUrl.get(reference.value);
    if (!newUrl) continue;
    const key = `${reference.table}:${reference.id}`;
    if (!rowUpdates.has(key)) {
      rowUpdates.set(key, {
        table: reference.table,
        id: reference.id,
        fields: {},
      });
    }
    const fields = rowUpdates.get(key).fields;
    if (reference.index === null) {
      fields[reference.field] = newUrl;
    } else {
      if (!fields[reference.field]) {
        const row = {
          apps: apps.find((item) => item.id === reference.id),
          submissions: submissions.find((item) => item.id === reference.id),
        }[reference.table];
        fields[reference.field] = [...(Array.isArray(row?.[reference.field]) ? row[reference.field] : [])];
      }
      fields[reference.field][reference.index] = newUrl;
    }
  }

  const updates = [...rowUpdates.values()];
  const updateErrors = [];
  await mapWithConcurrency(updates, CONCURRENCY, async (item) => {
    const { error } = await supabase.from(item.table).update(item.fields).eq("id", item.id);
    if (error) updateErrors.push({ table: item.table, id: item.id, reason: error.message });
  });

  console.log(
    JSON.stringify(
      {
        mode: "apply",
        copiedSources: sourceToPublicUrl.size,
        updatedRows: updates.length - updateErrors.length,
        failedUpdates: updateErrors.length,
        failedSources: failures.length,
        skippedSources: skippedSources.length,
        skippedSourceExamples: skippedSources.slice(0, 20),
        failedSourceExamples: failures.slice(0, 20),
        failedUpdateExamples: updateErrors.slice(0, 20),
      },
      null,
      2,
    ),
  );
  if (failures.length > 0 || updateErrors.length > 0) process.exitCode = 1;
}
