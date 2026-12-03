"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AVATAR_BUCKET, AVATAR_TYPES, MAX_AVATAR_BYTES } from "@/lib/avatars";

export type AvatarState = { error?: string } | null;

async function signedInClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");
  return { supabase, userId: data.claims.sub };
}

async function currentAvatarPath(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<string | null> {
  const { data } = await supabase.from("profiles").select("avatar_path").eq("id", userId).single();
  return data?.avatar_path ?? null;
}

/**
 * Upload a new profile picture. The browser has already cropped and resized
 * it, but the file comes from the client, so check it again here.
 */
export async function uploadAvatar(_: AvatarState, formData: FormData): Promise<AvatarState> {
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a picture." };
  const ext = AVATAR_TYPES[file.type];
  if (!ext) return { error: "Use a JPEG, PNG or WebP picture." };
  if (file.size > MAX_AVATAR_BYTES) return { error: "That picture is too large." };

  const { supabase, userId } = await signedInClient();
  const previous = await currentAvatarPath(supabase, userId);

  // A new name every time, so no cache (browser or CDN) can serve the old
  // picture at this URL. Storage RLS only allows writes under "<user id>/".
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (uploadError) {
    console.error("Avatar upload failed:", uploadError.message);
    return { error: "Couldn't upload your picture. Please try again." };
  }

  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", userId);
  if (error) {
    console.error("Saving avatar failed:", error.message);
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    return { error: "Couldn't save your picture. Please try again." };
  }

  // Best effort: a leftover file is harmless, just untidy.
  if (previous) await supabase.storage.from(AVATAR_BUCKET).remove([previous]);

  refresh();
  return null;
}

/** Remove the uploaded picture, going back to the Google one (or initials). */
export async function removeAvatar(): Promise<AvatarState> {
  const { supabase, userId } = await signedInClient();
  const previous = await currentAvatarPath(supabase, userId);
  if (!previous) return null;

  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", userId);
  if (error) {
    console.error("Removing avatar failed:", error.message);
    return { error: "Couldn't remove your picture. Please try again." };
  }
  await supabase.storage.from(AVATAR_BUCKET).remove([previous]);

  refresh();
  return null;
}
