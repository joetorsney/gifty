import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/occasions";
import { AddItemForm, DeleteItemButton } from "./item-forms";

export default function ListPage({ params }: PageProps<"/app/lists/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        {params.then(({ id }) => (
          <ListDetails id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function ListDetails({ id }: { id: string }) {
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  // RLS: only members of the list's occasion can see it; anyone else gets a 404.
  const { data: list, error } = await supabase
    .from("lists")
    .select(
      // lists only link to occasions via occasion_members (composite FK).
      "id, profile_id, occasion_id, occasion_members(profiles(name), occasions(name)), list_items(id, name, description)",
    )
    .eq("id", id)
    .is("list_items.deleted_at", null)
    .order("created_at", { referencedTable: "list_items", ascending: true })
    .maybeSingle();

  if (error) {
    console.error("Loading list failed:", error.message);
    return <p className="text-red-600">Couldn&apos;t load this list. Please refresh.</p>;
  }
  if (!list) notFound();

  const isMine = list.profile_id === claims.claims.sub;
  const ownerName = list.occasion_members?.profiles?.name ?? "Unknown";

  return (
    <>
      <Link
        href={`/app/occasions/${list.occasion_id}`}
        className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
      >
        ← {list.occasion_members?.occasions?.name ?? "Back to occasion"}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">
        {isMine ? "Your wishlist" : `${ownerName}'s wishlist`}
      </h1>

      {list.list_items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-black/15 p-8 text-center text-zinc-500 dark:border-white/20">
          {isMine ? "Your list is empty." : "Nothing on this list yet."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-black/10 rounded-xl border border-black/10 dark:divide-white/15 dark:border-white/15">
          {list.list_items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-4 px-4 py-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="break-words">{item.name}</span>
                {item.description && (
                  <span className="text-sm break-words whitespace-pre-line text-zinc-500">
                    {item.description}
                  </span>
                )}
              </div>
              {isMine && <DeleteItemButton itemId={item.id} itemName={item.name} />}
            </li>
          ))}
        </ul>
      )}

      {isMine && <AddItemForm listId={list.id} />}
    </>
  );
}
