import type { NextRequest } from "next/server";
import { redirectWithSession, updateSession } from "@/lib/supabase/proxy";

// Everything under /app needs a signed-in user. Signed-out visitors go to the
// landing page.
const PROTECTED_PREFIX = "/app";

// Sign-in pages. Signed-in visitors skip them and go to /app/home (which sends
// not-yet-onboarded users on to /app/setup).
const SIGNED_OUT_ONLY = ["/", "/signup", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const signedIn = claims !== null;

  if (signedIn && SIGNED_OUT_ONLY.includes(pathname)) {
    return redirectWithSession(request, response, "/app/home");
  }

  const isProtected =
    pathname === PROTECTED_PREFIX || pathname.startsWith(`${PROTECTED_PREFIX}/`);
  if (!signedIn && isProtected) {
    return redirectWithSession(request, response, "/");
  }

  return response;
}

export const config = {
  matcher: [
    // Skip static assets and image optimization.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
