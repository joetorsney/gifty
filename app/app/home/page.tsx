import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatOccasionDate } from "@/lib/occasions";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold">Your occasions</h1>
        <div className="flex gap-2">
          <Link
            href="/app/occasions/join"
            className="btn btn-outline px-4 py-2 text-sm"
          >
            Join
          </Link>
          <Link
            href="/app/occasions/new"
            className="btn btn-red px-4 py-2 text-sm"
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

const NOTE_COLOURS = ["note-yellow", "note-green", "note-pink"];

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
      <p className="paper p-8 text-center text-zinc-500">
        No occasions yet. Create one to start sharing wishlists.
      </p>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {occasions.map((occasion, i) => (
        <li key={occasion.id}>
          {/* Cycle note colours so the board looks hand-stuck. */}
          <Link
            href={`/app/occasions/${occasion.id}`}
            className={`sticky-note ${NOTE_COLOURS[i % NOTE_COLOURS.length]} flex min-h-28 flex-col gap-1 p-5 hover:-translate-y-0.5`}
          >
            <h2 className="font-display text-2xl leading-tight font-semibold">{occasion.name}</h2>
            <p className="text-sm opacity-70">{formatOccasionDate(occasion.date)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
