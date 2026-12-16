import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  // www -> apex permanent redirect (eliminate duplicate-host indexing)
  const host = request.headers.get("host") ?? request.nextUrl.host;
  if (host === "www.pickmacapps.store") {
    const url = new URL(
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
      "https://pickmacapps.store",
    );
    return NextResponse.redirect(url, 308);
  }

  // Canonical auth aliases -> /login (preserve ?next= and query string)
  if (
    request.nextUrl.pathname === "/sign-in" ||
    request.nextUrl.pathname === "/signup"
  ) {
    const url = new URL("/login", request.url);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 308);
  }

  const pathname = request.nextUrl.pathname;

  // Protected routes that require authentication
  const protectedRoutes = [
    "/submit",
    "/dashboard",
    "/launch",
    "/admin",
    "/claim",
    "/settings",
  ];

  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname === route || pathname.startsWith(`${route}/`),
  );

  // Admin-only routes
  const adminRoutes = ["/admin"];
  const isAdminRoute = adminRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  const needsAuthCheck =
    isProtectedRoute || pathname === "/login" || pathname === "/onboarding";

  if (!needsAuthCheck) {
    return NextResponse.next({
      request: {
        headers: request.headers,
      },
    });
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // `setAll` was called from a Server Component
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtectedRoute && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set(
      "next",
      `${pathname}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(redirectUrl);
  }

  // Check admin role for admin routes
  if (isAdminRoute && user) {
    const isAdmin =
      user.app_metadata?.role === "admin" && user.email_confirmed_at;
    if (!isAdmin) {
      const redirectUrl = new URL("/dashboard", request.url);
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Redirect authenticated users away from login/onboarding if they have a profile.
  // Preserve a safe `next` intent (e.g. /claim/[appId]) instead of always landing on "/".
  if ((pathname === "/login" || pathname === "/onboarding") && user) {
    const rawNext = request.nextUrl.searchParams.get("next");
    let safeNext = "/dashboard";
    if (rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")) {
      try {
        const parsed = new URL(rawNext, request.url);
        if (parsed.origin === request.nextUrl.origin && parsed.pathname !== "/login") {
          safeNext =
            parsed.pathname === "/"
              ? "/dashboard"
              : `${parsed.pathname}${parsed.search}${parsed.hash}`;
        }
      } catch {
        safeNext = "/dashboard";
      }
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("username, name")
      .eq("id", user.id)
      .maybeSingle();

    if (pathname === "/login") {
      if (profile?.username && profile.name) {
        return NextResponse.redirect(new URL(safeNext, request.url));
      }
      return NextResponse.redirect(
        new URL(`/onboarding?next=${encodeURIComponent(safeNext)}`, request.url),
      );
    }

    if (pathname === "/onboarding" && profile?.username && profile.name) {
      return NextResponse.redirect(new URL(safeNext, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
