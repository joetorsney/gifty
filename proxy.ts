import type { NextRequest } from "next/server";
import { redirectWithSession, updateSession } from "@/lib/supabase/proxy";

// Pages that need a signed-in user. Signed-out visitors go to the landing page.
const PROTECTED_PREFIXES = ["/home", "/setup", "/reset-password"];

// Sign-in pages. Signed-in visitors skip them and go to /home (which sends
// not-yet-onboarded users on to /setup).
const SIGNED_OUT_ONLY = ["/", "/signup", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const signedIn = claims !== null;

  if (signedIn && SIGNED_OUT_ONLY.includes(pathname)) {
    return redirectWithSession(request, response, "/home");
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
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
