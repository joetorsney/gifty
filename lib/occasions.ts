/** Matches the occasions_name_length check constraint in the database. */
export const MAX_OCCASION_NAME_LENGTH = 100;

/**
 * The next Christmas Day as YYYY-MM-DD (today's, if it's the 25th), for
 * prefilling <input type="date">. Uses UTC, so it rolls over to next year at
 * midnight UTC on the 26th.
 */
export function nextChristmas(now: Date): string {
  const year = now.getUTCFullYear();
  const isPastThisYear =
    now.getUTCMonth() === 11 && now.getUTCDate() > 25;
  return `${isPastThisYear ? year + 1 : year}-12-25`;
}

// Dates are stored as plain YYYY-MM-DD, so format in UTC: otherwise a server
// west of UTC would show the day before.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "25 December 2026", or a fallback when the occasion has no date. */
export function formatOccasionDate(date: string | null): string {
  return date ? dateFormat.format(new Date(date)) : "No date set";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * True for a well-formed uuid. Check ids from the URL with this first:
 * Postgres rejects a malformed uuid with an error rather than "no rows".
 */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

const listFormat = new Intl.ListFormat("en-GB", { style: "long", type: "conjunction" });

/**
 * A short line naming an occasion's members: everyone if there are up to
 * three ("You, Alice and Bob"), else the first two and a count ("You, Alice,
 * +3 others").
 */
export function summariseMembers(names: string[]): string {
  if (names.length <= 3) return listFormat.format(names);
  const rest = names.length - 2;
  return `${names[0]}, ${names[1]}, +${rest} ${rest === 1 ? "other" : "others"}`;
}
