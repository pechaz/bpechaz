import { NextResponse, type NextRequest } from "next/server";

import { can } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/dal";
import { randomToken } from "@/lib/crypto";
import {
  buildAuthUrl,
  googleRedirectUri,
  isGoogleConfigured,
} from "@/lib/google/calendar";

const GOOGLE_STATE_COOKIE = "bp_google_oauth";

/** Starts the one-time Google OAuth flow. Owner-only (integrations:manage). */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  if (!can(session.user.role, "integrations:manage")) {
    return NextResponse.redirect(new URL("/admin?denied=1", request.url));
  }
  if (!isGoogleConfigured()) {
    return NextResponse.redirect(new URL("/admin/settings?google=unconfigured", request.url));
  }

  const state = randomToken(24);
  const response = NextResponse.redirect(
    buildAuthUrl(googleRedirectUri(request.nextUrl.origin), state)
  );
  response.cookies.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/admin/google",
    maxAge: 600,
  });
  return response;
}
