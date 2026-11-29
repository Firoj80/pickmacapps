import { createFileRoute } from "@tanstack/react-router";
import { createHash, randomUUID } from "node:crypto";

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "";
}

function readCookie(cookieHeader: string, name: string): string {
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]).trim() : "";
}

export const Route = createFileRoute("/api/upvote")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { appId?: string; visitorId?: string };
          const { appId, visitorId } = body || {};
          if (!appId || !visitorId) {
            return Response.json({ ok: false, error: "appId and visitorId required" }, { status: 400 });
          }

          const cookieHeader = request.headers.get("cookie") ?? "";
          let deviceCookieId = readCookie(cookieHeader, "pma_dv");
          const isNewCookie = !deviceCookieId;
          if (!deviceCookieId) {
            deviceCookieId = randomUUID();
          }

          const clientIp = getClientIp(request);
          const userAgent = (request.headers.get("user-agent") ?? "").trim().slice(0, 160);

          // Multi-layer device fingerprints (never store raw IP or visitorId)
          const visitorHash = sha256(`vid:${visitorId.trim()}`);
          const cookieHash = sha256(`ck:${deviceCookieId}`);
          const ipDeviceHash = clientIp ? sha256(`ip:${clientIp}::${userAgent}`) : "";

          const primaryFingerprint = ipDeviceHash || cookieHash || visitorHash;
          const allFingerprints = [visitorHash, cookieHash, ipDeviceHash].filter(Boolean);

          const { submitAppUpvote } = await import("@/lib/directory.server");
          const result = await submitAppUpvote(appId, primaryFingerprint, allFingerprints);

          const headers = new Headers({ "content-type": "application/json" });
          if (isNewCookie) {
            const isHttps = request.url.startsWith("https://") || request.headers.get("x-forwarded-proto") === "https";
            headers.append(
              "set-cookie",
              `pma_dv=${encodeURIComponent(deviceCookieId)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${isHttps ? "; Secure" : ""}`,
            );
          }

          return new Response(JSON.stringify(result), { status: 200, headers });
        } catch {
          return Response.json({ ok: false, error: "Internal error" }, { status: 500 });
        }
      },
    },
  },
});
