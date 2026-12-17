import "server-only";

import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const PUBLIC_MEDIA_BUCKET = "app-images";
const DEFAULT_MEDIA_PUBLIC_URL = "https://pub-968cb7ecf0ad40af808b269794f2bfba.r2.dev";
export const MAX_PUBLIC_IMAGE_BYTES = 5 * 1024 * 1024;

export class InvalidImageError extends Error {}

const IMAGE_TYPES = {
  "image/avif": { extension: "avif", signature: (bytes: Uint8Array) =>
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(4, 12)) === "ftypavif" },
  "image/gif": { extension: "gif", signature: (bytes: Uint8Array) =>
    String.fromCharCode(...bytes.slice(0, 3)) === "GIF" },
  "image/jpeg": { extension: "jpg", signature: (bytes: Uint8Array) =>
    bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  "image/png": { extension: "png", signature: (bytes: Uint8Array) =>
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    String.fromCharCode(...bytes.slice(1, 4)) === "PNG" },
  "image/webp": { extension: "webp", signature: (bytes: Uint8Array) =>
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP" },
} as const;

export function decodeImageDataUrl(value: string): {
  bytes: Uint8Array;
  contentType: keyof typeof IMAGE_TYPES;
} {
  const match = value.match(/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i);
  if (!match || !(match[1] in IMAGE_TYPES)) {
    throw new InvalidImageError("Unsupported image data. Choose a PNG, JPEG, WebP, GIF, or AVIF image.");
  }

  const contentType = match[1] as keyof typeof IMAGE_TYPES;
  const bytes = Buffer.from(match[2], "base64");
  validateImageBytes(bytes, contentType);
  return { bytes, contentType };
}

export async function uploadPublicImage(
  supabase: SupabaseClient,
  pathPrefix: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<string> {
  if (!(contentType in IMAGE_TYPES)) {
    throw new InvalidImageError("Unsupported image type.");
  }

  const imageType = IMAGE_TYPES[contentType as keyof typeof IMAGE_TYPES];
  validateImageBytes(bytes, contentType as keyof typeof IMAGE_TYPES);
  const hash = createHash("sha256").update(bytes).digest("hex");
  const path = `${pathPrefix}/${hash}.${imageType.extension}`;

  // Prefer Cloudflare R2 (zero egress fees) when running on Cloudflare Workers.
  try {
    const { env } = await getCloudflareContext({ async: true });
    const r2Bucket = (env as Record<string, unknown> | undefined)?.MEDIA_BUCKET as
      | {
          put: (
            key: string,
            value: ArrayBuffer | Uint8Array,
            options?: { httpMetadata?: { contentType?: string; cacheControl?: string } },
          ) => Promise<unknown>;
        }
      | undefined;
    if (r2Bucket && typeof r2Bucket.put === "function") {
      await r2Bucket.put(path, bytes, {
        httpMetadata: {
          contentType,
          cacheControl: "public, max-age=31536000, immutable",
        },
      });
      const baseUrl = (process.env.MEDIA_PUBLIC_URL || DEFAULT_MEDIA_PUBLIC_URL).replace(/\/+$/, "");
      return `${baseUrl}/${path}`;
    }
  } catch {
    // Fall back to Supabase Storage in local dev environments without Cloudflare bindings.
  }

  const { error } = await supabase.storage.from(PUBLIC_MEDIA_BUCKET).upload(path, bytes, {
    cacheControl: "31536000",
    contentType,
    upsert: true,
  });

  if (error) {
    throw new Error(`Could not upload image to the ${PUBLIC_MEDIA_BUCKET} bucket: ${error.message}`);
  }

  return supabase.storage.from(PUBLIC_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

export function validateImageBytes(
  bytes: Uint8Array,
  contentType: keyof typeof IMAGE_TYPES,
): void {
  if (bytes.length === 0 || bytes.length > MAX_PUBLIC_IMAGE_BYTES) {
    throw new InvalidImageError("Image must be smaller than 5 MB.");
  }
  if (!IMAGE_TYPES[contentType].signature(bytes)) {
    throw new InvalidImageError("The uploaded file is not a valid image.");
  }
}
