import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AVATAR_COLUMNS } from "@/lib/avatars";
import { Avatar } from "../avatar";
import { AvatarEditor } from "./avatar-editor";

export default function ProfilePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ProfileDetails />
      </Suspense>
      <Link href="/privacy" className="text-sm text-zinc-500 hover:underline">
        Privacy policy
      </Link>
    </main>
  );
}

async function ProfileDetails() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select(AVATAR_COLUMNS)
    .eq("id", data.claims.sub)
    .single();
  if (!profile) redirect("/app/setup");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Avatar profile={profile} size={96} />
        <div className="flex flex-col gap-1">
          <p className="text-lg font-medium">{profile.name}</p>
          <p className="text-sm text-zinc-500">
            {profile.avatar_path
              ? "Your uploaded picture."
              : profile.google_avatar_url
                ? "Your picture from Google."
                : "No picture yet."}{" "}
            People in your occasions can see it.
          </p>
        </div>
      </div>
      <AvatarEditor
        hasUpload={profile.avatar_path !== null}
        hasGoogle={profile.google_avatar_url !== null}
      />
    </section>
  );
}
