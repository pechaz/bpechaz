import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "./lib/auth/constants";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

function adminProxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === "/admin/login";

  // Optimistic check only (cookie present). The real authentication and
  // authorization happens in the data access layer on every request.
  if (!isLogin && !request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/admin/login", request.url);
    if (pathname !== "/admin") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  response.headers.set("cache-control", "no-store");
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("referrer-policy", "same-origin");
  return response;
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin")) {
    return adminProxy(request);
  }
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    // Admin panel (not internationalised)
    "/admin/:path*",
    // Public pages: everything except api, admin, Next internals and files
    "/((?!api|admin|_next|_vercel|.*\\..*).*)",
  ],
};
