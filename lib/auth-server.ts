import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { RETURN_TO_COOKIE, safeNextPath } from "@/lib/auth";

// Server-only (uses next/headers). Browser code imports lib/auth.ts instead.

/**
 * Where a freshly signed-in user should go: /app/setup until onboarded, then
 * the page they originally asked for (if any), else /app/home.
 */
export async function postSignInPath(supabase: SupabaseClient<Database>): Promise<string> {
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return "/app/setup";

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", data.claims.sub)
    .single();

  // Not onboarded: leave the cookie for completeSetup() to use afterwards.
  if (!profile?.onboarded_at) return "/app/setup";
  return (await takeReturnTo()) ?? "/app/home";
}

/**
 * Read and clear the remembered page. Only works where cookies can be set:
 * Server Actions and Route Handlers.
 */
export async function takeReturnTo(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(RETURN_TO_COOKIE)?.value ?? null;
  if (value !== null) store.delete(RETURN_TO_COOKIE);
  // The cookie is user-controlled, so re-check it's a same-site path.
  return safeNextPath(value);
}
