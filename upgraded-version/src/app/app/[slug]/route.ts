import { NextResponse } from "next/server";
import { getHomepageData } from "@/lib/catalog";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const data = await getHomepageData();

  if (!data.apps.some((app) => app.slug === slug)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const destination = new URL(
    `/apps/${encodeURIComponent(slug)}${new URL(request.url).search}`,
    request.url,
  );
  return NextResponse.redirect(destination, 308);
}
