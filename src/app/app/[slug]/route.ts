import { NextResponse } from "next/server";
import { getAppBySlug } from "@/lib/catalog";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const app = await getAppBySlug(slug);

  if (!app) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const destination = new URL(
    `/apps/${encodeURIComponent(slug)}${new URL(request.url).search}`,
    request.url,
  );
  return NextResponse.redirect(destination, 308);
}
