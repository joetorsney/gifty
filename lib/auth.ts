export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 50;

/**
 * Cookie holding the /app page a signed-out visitor asked for, so they land
 * back there after signing in. Set by proxy.ts, read by takeReturnTo().
 */
export const RETURN_TO_COOKIE = "gifty-return-to";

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
