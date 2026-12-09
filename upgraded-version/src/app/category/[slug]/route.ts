import { NextResponse } from "next/server";
import { CATEGORY_MAP } from "@/lib/categories-data";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

  if (!CATEGORY_MAP.has(slug)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const destination = new URL(
    `/categories/${encodeURIComponent(slug)}${new URL(request.url).search}`,
    request.url,
  );
  return NextResponse.redirect(destination, 308);
}
