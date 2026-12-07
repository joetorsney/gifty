"use server";

import { refresh } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/occasions";
import { MAX_ITEM_DESCRIPTION_LENGTH, MAX_ITEM_NAME_LENGTH } from "@/lib/lists";

export type AddItemState = {
  error?: string;
  /** Echoed back on error so the fields keep what was typed. */
  name?: string;
  description?: string;
} | null;

/** Add an item to a list. RLS only allows it on the user's own list. */
export async function addListItem(
  listId: string,
  _: AddItemState,
  formData: FormData,
): Promise<AddItemState> {
  if (!isUuid(listId)) notFound();

  const rawName = formData.get("name");
  const rawDescription = formData.get("description");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const description = typeof rawDescription === "string" ? rawDescription.trim() : "";
  const echo = { name, description };

  if (!name) return { ...echo, error: "Enter a name for the item." };
  if (name.length > MAX_ITEM_NAME_LENGTH) {
    return { ...echo, error: `Name must be at most ${MAX_ITEM_NAME_LENGTH} characters.` };
  }
  if (description.length > MAX_ITEM_DESCRIPTION_LENGTH) {
    return {
      ...echo,
      error: `Description must be at most ${MAX_ITEM_DESCRIPTION_LENGTH} characters.`,
    };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  const { error } = await supabase
    .from("list_items")
    .insert({ list_id: listId, name, description: description || null });

  if (error) {
    // The per-list limit trigger raises a check_violation with a readable message.
    if (error.code === "23514" && error.message.startsWith("A list can have at most")) {
      return { ...echo, error: `${error.message}. ${error.hint ?? ""}`.trim() };
    }
    // 42501 = RLS refused the insert: not their list.
    if (error.code === "42501") return { ...echo, error: "You can only add items to your own list." };
    console.error("Add list item failed:", error.message);
    return { ...echo, error: "Couldn't add the item. Please try again." };
  }

  refresh();
  return null;
}

/**
 * Remove an item from the user's own list. It's a soft delete, so anyone who
 * already claimed it can still see that it was removed.
 */
export async function deleteListItem(itemId: string): Promise<{ error: string } | null> {
  if (!isUuid(itemId)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  // RLS hides other people's items from the update, so for a non-owner this
  // matches 0 rows and changes nothing. That also covers an item already
  // removed in another tab: refreshing shows the true state either way.
  const { error } = await supabase
    .from("list_items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", itemId)
    .is("deleted_at", null);

  if (error) {
    console.error("Delete list item failed:", error.message);
    return { error: "Couldn't remove the item. Please try again." };
  }

  refresh();
  return null;
}

/**
 * Create the signed-in user's wishlist for an occasion and open it. If they
 * already have one (e.g. a double click), open that instead.
 */
export async function createList(occasionId: string) {
  // Bound arguments come from the browser, so check them like form input.
  if (!isUuid(occasionId)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  // profile_id defaults to auth.uid(); RLS only allows it if they're a member.
  const { data: list, error } = await supabase
    .from("lists")
    .insert({ occasion_id: occasionId })
    .select("id")
    .single();

  if (list) redirect(`/app/lists/${list.id}`);

  // 23505 = unique_violation on (occasion_id, profile_id): they already have one.
  if (error?.code === "23505") {
    const { data: existing } = await supabase
      .from("lists")
      .select("id")
      .eq("occasion_id", occasionId)
      .eq("profile_id", claims.claims.sub)
      .single();
    if (existing) redirect(`/app/lists/${existing.id}`);
  }

  console.error("Create list failed:", error?.message);
  throw new Error("Couldn't create your list. Please try again.");
}

export type ClaimResult = { error: string } | null;

/** Claim someone else's item. RLS blocks claiming your own or a removed item. */
export async function claimItem(itemId: string): Promise<ClaimResult> {
  if (!isUuid(itemId)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  // profile_id defaults to auth.uid().
  const { error } = await supabase.from("claims").insert({ list_item_id: itemId });
  if (error) {
    refresh(); // Show whatever the item's real state is now.
    // 23505 = unique_violation on list_item_id: someone got there first.
    if (error.code === "23505") return { error: "Someone else has already claimed this." };
    // 42501 = RLS refused: your own item, or it was removed from the list.
    if (error.code === "42501") return { error: "This item can't be claimed." };
    console.error("Claim item failed:", error.message);
    return { error: "Couldn't claim the item. Please try again." };
  }

  refresh();
  return null;
}

/** Release the user's own claim on an item. RLS only lets you delete your own. */
export async function unclaimItem(itemId: string): Promise<ClaimResult> {
  if (!isUuid(itemId)) notFound();

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  const { error } = await supabase
    .from("claims")
    .delete()
    .eq("list_item_id", itemId)
    .eq("profile_id", claims.claims.sub);
  if (error) {
    console.error("Unclaim item failed:", error.message);
    return { error: "Couldn't unclaim the item. Please try again." };
  }

  refresh();
  return null;
}

/**
 * Tick (or untick) one of the user's claims as bought. Stored on the claim,
 * which the item's owner can't see, so it doesn't spoil the surprise.
 */
export async function setPurchased(itemId: string, purchased: boolean): Promise<ClaimResult> {
  if (!isUuid(itemId)) notFound();
  // Bound and passed arguments come from the browser, so check them too.
  if (typeof purchased !== "boolean") return { error: "Invalid request." };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/");

  // RLS only matches your own claim; select() tells us whether one matched.
  const { data, error } = await supabase
    .from("claims")
    .update({ purchased })
    .eq("list_item_id", itemId)
    .eq("profile_id", claims.claims.sub)
    .select("list_item_id");
  if (error) {
    console.error("Set purchased failed:", error.message);
    return { error: "Couldn't update the item. Please try again." };
  }

  refresh();
  if (data.length === 0) return { error: "You no longer have this item claimed." };
  return null;
}
