import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-8">
      {/* Per-user content reads cookies, so it streams in behind Suspense
          while the shell (including the layout's header) is prerendered. */}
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

  if (!profile?.onboarded_at) redirect("/app/setup");

  return (
    <p className="text-lg">
      Welcome, {profile.name}. Your occasions will show up here.
    </p>
  );
}
