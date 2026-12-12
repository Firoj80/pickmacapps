import { getHomepageData } from "@/lib/catalog";
import { buildLlmsFullTxt } from "@/lib/llms-content";

export const revalidate = 3600;

export async function GET() {
  const data = await getHomepageData();
  return new Response(buildLlmsFullTxt(data), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
