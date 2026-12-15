import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Optimistic gate: send visitors without a session cookie to the login page and
 * remember where they were going. The cookie is only checked for presence here;
 * every protected layout and API route verifies it for real (lib/auth/guard.ts).
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies
    .getAll()
    .some((c) => c.name === "blocksat_session" || (c.name.startsWith("sb-") && c.name.includes("auth-token")));
  if (hasSession) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/progress/:path*", "/classes/:path*", "/play/:path*", "/leaderboard/:path*", "/profile/:path*", "/settings/:path*", "/admin/:path*"],
};
