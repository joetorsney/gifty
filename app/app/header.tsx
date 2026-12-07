import { Suspense } from "react";
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";
import { AVATAR_COLUMNS } from "@/lib/avatars";
import { Avatar } from "./avatar";

// Static on purpose: nothing here reads the session, so it's part of the
// prerendered shell for every /app page. Per-user bits (the avatar) stream in
// behind <Suspense>.
export function AppHeader() {
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-8 pt-8">
      <Link href="/app/home" className="font-display text-3xl font-semibold text-holly">
        Gifty<span className="text-gold" aria-hidden> ★</span>
      </Link>
      <div className="flex items-center gap-4">
        <form action={signOut}>
          <button
            type="submit"
            className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
          >
            Sign out
          </button>
        </form>
        <Suspense fallback={<span className="size-8" />}>
          <HeaderAvatar />
        </Suspense>
      </div>
    </header>
  );
}

async function HeaderAvatar() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return <span className="size-8" />;

  const { data: profile } = await supabase
    .from("profiles")
    .select(AVATAR_COLUMNS)
    .eq("id", data.claims.sub)
    .single();
  if (!profile) return <span className="size-8" />;

  return (
    <Link href="/app/profile" aria-label="Your profile" className="rounded-full hover:opacity-85">
      <Avatar profile={profile} size={32} />
    </Link>
  );
}
