import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../auth/actions";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Gifty</h1>
        <form action={signOut}>
          <button
            type="submit"
            className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
          >
            Sign out
          </button>
        </form>
      </header>
      {/* Per-user content reads cookies, so it streams in behind Suspense
          while the shell above is prerendered. */}
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Welcome />
      </Suspense>
    </main>
  );
}

async function Welcome() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  // proxy.ts already redirects signed-out users; this is a second check in
  // case the page is ever reached without it.
  if (!data?.claims) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, onboarded_at")
    .eq("id", data.claims.sub)
    .single();

  if (!profile?.onboarded_at) redirect("/setup");

  return (
    <p className="text-lg">
      Welcome, {profile.name}. Your occasions will show up here.
    </p>
  );
}
