import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatOccasionDate, isUuid } from "@/lib/occasions";
import { createList } from "@/app/app/lists/actions";
import { ItemDescription } from "@/app/app/item-description";
import { InviteActions } from "./invite-actions";
import { ClaimableItem, type Claim } from "./claimable-item";
import { ClaimedItem } from "./claimed-item";
import { Avatar } from "../../avatar";
import { MemberStack } from "./member-stack";

export default function OccasionPage({ params }: PageProps<"/app/occasions/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <Link href="/app/home" className="text-sm text-zinc-600 hover:underline dark:text-zinc-400">
        ← All occasions
      </Link>
      {/* The id is only known at request time, and the data is per-user, so
          everything below streams in behind Suspense. */}
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        {params.then(({ id }) => (
          <OccasionDetails id={id} />
        ))}
      </Suspense>
    </main>
  );
}

type Item = { id: string; name: string; description: string | null };

const card = "paper";

async function OccasionDetails({ id }: { id: string }) {
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");
  const me = claims.claims.sub;

  // RLS only returns occasions the user created or belongs to, so someone
  // else's occasion looks exactly like a missing one: a 404 either way.
  // Each membership has at most one list (lists' FK is one-to-one with
  // occasion_members), so members, names, lists and items come in one query.
  const [{ data: occasion, error }, { data: members }, { data: myClaims }] = await Promise.all([
    supabase
      .from("occasions")
      .select("name, date, invite_code, created_by")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("occasion_members")
      // RLS hides claims on your own items (it would spoil the surprise), so
      // `claims` is null on your list even when someone has claimed something.
      .select(
        "profile_id, profiles(name, avatar_path, google_avatar_url), lists(id, list_items(id, name, description, claims(profile_id, profiles(name))))",
      )
      .eq("occasion_id", id)
      .is("lists.list_items.deleted_at", null)
      .order("created_at", { ascending: true })
      .order("created_at", { referencedTable: "lists.list_items", ascending: true }),
    // Your claims in this occasion, including items since removed from their
    // list (the members query above skips those), so you can still see them.
    supabase
      .from("claims")
      .select(
        "purchased, list_items!inner(id, name, description, deleted_at, lists!inner(profile_id, occasion_id))",
      )
      .eq("profile_id", me)
      .eq("list_items.lists.occasion_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (error) {
    console.error("Loading occasion failed:", error.message);
    return <p className="text-red-600">Couldn&apos;t load this occasion. Please refresh.</p>;
  }
  if (!occasion) notFound();
  const isOrganiser = occasion.created_by === me;

  const mine = members?.find((m) => m.profile_id === me);
  const others = (members ?? []).filter((m) => m.profile_id !== me);

  // You first, then everyone else in the order they joined.
  const stack = [...(mine ? [mine] : []), ...others].map((m) => ({
    id: m.profile_id,
    profile: m.profiles ?? { name: "Unknown", avatar_path: null, google_avatar_url: null },
    label: m.profile_id === me ? "You" : (m.profiles?.name ?? "Unknown"),
  }));

  const nameOf = new Map(others.map((m) => [m.profile_id, m.profiles?.name ?? "Unknown"]));
  const claimed = myClaims ?? [];
  const bought = claimed.filter((c) => c.purchased).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-semibold">{occasion.name}</h1>
        <p className="text-zinc-500">{formatOccasionDate(occasion.date)}</p>
        <div className="mt-3">
          <MemberStack members={stack} />
        </div>
      </div>

      {/* Gifts you've claimed from other people's lists. */}
      <details className="sticky-note note-yellow">
        <summary className="flex cursor-pointer items-center justify-between px-4 py-3">
          <span className="font-display text-xl font-semibold">🎁 Your claimed gifts</span>
          <span className="text-sm opacity-70">
            {claimed.length === 0 ? "None yet" : `${bought} of ${claimed.length} bought`}
          </span>
        </summary>
        <div className="border-t border-dashed border-black/15 px-4 py-3">
          {claimed.length === 0 ? (
            <p className="text-sm opacity-70">
              You haven&apos;t claimed anything yet. Claim gifts from the lists below.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {claimed.map(({ purchased, list_items: item }) => (
                <ClaimedItem
                  key={item.id}
                  item={{ ...item, removed: item.deleted_at !== null }}
                  recipient={nameOf.get(item.lists.profile_id) ?? "Unknown"}
                  purchased={purchased}
                />
              ))}
            </ul>
          )}
        </div>
      </details>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-semibold">Wishlists</h2>

        {/* Your own list: collapsed, or a button to start one. */}
        {mine?.lists ? (
          <details className={card}>
            <summary className="flex cursor-pointer items-center justify-between px-4 py-3">
              <span className="font-display text-xl font-semibold">✏️  Your wishlist</span>
              <ItemCount count={mine.lists.list_items.length} />
            </summary>
            <div className="flex flex-col gap-3 border-t border-dashed border-black/10 px-4 py-3 dark:border-white/15">
              <Items items={mine.lists.list_items} empty="You haven't added anything yet." />
              <Link href={`/app/lists/${mine.lists.id}`} className="text-sm font-medium hover:underline">
                Open your list →
              </Link>
            </div>
          </details>
        ) : (
          <form action={createList.bind(null, id)}>
            <button
              type="submit"
              className={`${card} flex w-full items-center justify-between px-4 py-3 text-left transition-transform hover:-translate-y-0.5`}
            >
              <span className="font-medium">Your wishlist</span>
              <span className="btn btn-green px-3 py-1 text-sm">Create your list →</span>
            </button>
          </form>
        )}

        {/* Everyone else's, open by default. */}
        {others.map((member) => {
          const profile = member.profiles ?? { name: "Unknown", avatar_path: null, google_avatar_url: null };
          const heading = (
            <span className="flex items-center gap-3 font-medium">
              <Avatar profile={profile} size={28} />
              <span className="font-display text-xl font-semibold">
                {profile.name}
                {member.profile_id === occasion.created_by && (
                  <span className="text-xs font-normal text-zinc-500"> · Organiser</span>
                )}
              </span>
            </span>
          );

          if (!member.lists) {
            return (
              <div key={member.profile_id} className={`${card} flex items-center justify-between px-4 py-3`}>
                {heading}
                <span className="text-sm text-zinc-500">No list yet</span>
              </div>
            );
          }

          return (
            <details key={member.profile_id} open className={card}>
              <summary className="flex cursor-pointer items-center justify-between px-4 py-3">
                {heading}
                <ItemCount count={member.lists.list_items.length} />
              </summary>
              <div className="flex flex-col gap-3 border-t border-dashed border-black/10 px-4 py-3 dark:border-white/15">
                {member.lists.list_items.length === 0 ? (
                  <p className="text-sm text-zinc-500">Nothing on this list yet.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {member.lists.list_items.map((item) => (
                      <ClaimableItem key={item.id} item={item} claim={toClaim(item.claims, me)} />
                    ))}
                  </ul>
                )}
              </div>
            </details>
          );
        })}
      </section>

      {/* Only the organiser can invite people. */}
      {isOrganiser && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-2xl font-semibold">Invite code</h2>
          <p className="text-sm text-zinc-500">
            Share the code or the link with people you want to join.
          </p>
          <code className="sticky-note note-pink w-fit select-all px-3 py-2 font-mono text-lg tracking-wider">
            {occasion.invite_code}
          </code>
          <InviteActions code={occasion.invite_code} />
        </section>
      )}
    </div>
  );
}

type ClaimRow = { profile_id: string; profiles: { name: string } | null } | null;

function toClaim(claim: ClaimRow, me: string): Claim {
  if (!claim) return null;
  return { byMe: claim.profile_id === me, name: claim.profiles?.name ?? "Someone" };
}

function ItemCount({ count }: { count: number }) {
  return (
    <span className="text-sm text-zinc-500">
      {count} {count === 1 ? "item" : "items"}
    </span>
  );
}

/** Read-only items, for your own list. */
function Items({ items, empty }: { items: Item[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-zinc-500">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <p className="break-words">{item.name}</p>
          {item.description && (
            <ItemDescription text={item.description} className="text-zinc-500" />
          )}
        </li>
      ))}
    </ul>
  );
}
