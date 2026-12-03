/** Storage bucket for uploaded profile pictures (see the profile_avatars migration). */
export const AVATAR_BUCKET = "avatars";

/** Uploads are cropped square and scaled down to this many pixels a side. */
export const AVATAR_SIZE_PX = 512;

/** Matches the bucket's file_size_limit. */
export const MAX_AVATAR_BYTES = 1024 * 1024;

/** Content types the bucket accepts, and the file extension each is stored with. */
export const AVATAR_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type AvatarProfile = {
  name: string;
  avatar_path: string | null;
  google_avatar_url: string | null;
};

/** Columns to select from profiles to render an avatar. */
export const AVATAR_COLUMNS = "name, avatar_path, google_avatar_url";

/**
 * The picture to show: an uploaded one, else the Google one, else null (show
 * initials). The bucket is public, so the URL is just built, not fetched.
 */
export function avatarUrl(profile: AvatarProfile): string | null {
  if (profile.avatar_path) {
    return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${AVATAR_BUCKET}/${profile.avatar_path}`;
  }
  return profile.google_avatar_url;
}

/** "Ada Lovelace" -> "AL", "ada" -> "A". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((w) => [...w][0]?.toUpperCase() ?? "").join("") || "?";
}
