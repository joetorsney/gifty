import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 50;

/** Where a freshly signed-in user should go: /app/setup until onboarded, then /app/home. */
export async function postSignInPath(
  supabase: SupabaseClient<Database>,
): Promise<"/app/setup" | "/app/home"> {
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return "/app/setup";

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", data.claims.sub)
    .single();

  return profile?.onboarded_at ? "/app/home" : "/app/setup";
}

/**
 * Accept a ?next= value only if it's a same-site path, so the callback can't be
 * used to bounce people to another site ("//evil.com", "https://…", "/\evil").
 */
export function safeNextPath(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return null;
  }
  return next;
}
