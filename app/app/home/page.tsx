import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatOccasionDate } from "@/lib/occasions";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Your occasions</h1>
        <div className="flex gap-2">
          <Link
            href="/app/occasions/join"
            className="rounded-lg border border-black/15 px-4 py-2 text-sm font-medium transition-colors hover:border-black/40 dark:border-white/20 dark:hover:border-white/50"
          >
            Join
          </Link>
          <Link
            href="/app/occasions/new"
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            New occasion
          </Link>
        </div>
      </div>
      {/* Per-user content reads cookies, so it streams in behind Suspense
          while the shell (header, heading, button) is prerendered. */}
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <OccasionList />
      </Suspense>
    </main>
  );
}

async function OccasionList() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  // proxy.ts already redirects signed-out users; this is a second check in
  // case the page is ever reached without it.
  if (!data?.claims) redirect("/");

  // RLS limits this to occasions the user created or is a member of.
  const [{ data: profile }, { data: occasions, error }] = await Promise.all([
    supabase.from("profiles").select("onboarded_at").eq("id", data.claims.sub).single(),
    supabase
      .from("occasions")
      .select("id, name, date")
      .order("date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);

  if (!profile?.onboarded_at) redirect("/app/setup");

  if (error) {
    console.error("Loading occasions failed:", error.message);
    return <p className="text-red-600">Couldn&apos;t load your occasions. Please refresh.</p>;
  }

  if (occasions.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-black/15 p-8 text-center text-zinc-500 dark:border-white/20">
        No occasions yet. Create one to start sharing wishlists.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {occasions.map((occasion) => (
        <li key={occasion.id}>
          <Link
            href={`/app/occasions/${occasion.id}`}
            className="flex flex-col gap-1 rounded-xl border border-black/10 p-5 transition-colors hover:border-black/30 dark:border-white/15 dark:hover:border-white/40"
          >
            <h2 className="font-medium">{occasion.name}</h2>
            <p className="text-sm text-zinc-500">{formatOccasionDate(occasion.date)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
