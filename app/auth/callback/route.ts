import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth";
import { postSignInPath } from "@/lib/auth-server";

// Google sign-in, email confirmation and password-reset links all land here
// with a one-time ?code=. Exchanging it sets the session cookies (via the
// server client's cookie adapter); then we send the user on: to ?next= if
// given (e.g. /app/reset-password), else /app/setup, the page they asked for
// before signing in, or /app/home.
//
// The Location is deliberately relative so the browser stays on the host it
// came from. Absolute URLs built from request.url can switch 127.0.0.1 ->
// localhost, and the session cookie wouldn't follow.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  let destination = "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Auth code exchange failed:", error.message);
    } else {
      destination = safeNextPath(searchParams.get("next")) ?? (await postSignInPath(supabase));
    }
  }

  return new Response(null, { status: 303, headers: { Location: destination } });
}
