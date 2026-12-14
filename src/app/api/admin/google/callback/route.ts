import { NextResponse, type NextRequest } from "next/server";

import { getSession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { completeOAuth, googleRedirectUri } from "@/lib/google/calendar";

const COOKIE = "bp_google_oauth";

export async function GET(request: NextRequest) {
  const back = (status: string) => {
    const response = NextResponse.redirect(
      new URL(`/admin/settings?google=${status}`, request.url)
    );
    response.cookies.delete({ name: COOKIE, path: "/api/admin/google" });
    return response;
  };

  const session = await getSession();
  if (!session || !can(session.user.role, "integrations:manage")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const params = request.nextUrl.searchParams;
  if (params.get("error")) return back("denied");

  const state = params.get("state");
  const expected = request.cookies.get(COOKIE)?.value;
  const code = params.get("code");
  if (!state || !expected || state !== expected || !code) return back("invalid_state");

  try {
    await completeOAuth(code, googleRedirectUri(request.nextUrl.origin));
    return back("connected");
  } catch (error) {
    console.error("[google] oauth callback failed", error);
    return back("failed");
  }
}
