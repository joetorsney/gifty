"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MAX_OCCASION_NAME_LENGTH } from "@/lib/occasions";
import type { FormState } from "@/app/auth/actions";

export async function createOccasion(_: FormState, formData: FormData): Promise<FormState> {
  const rawName = formData.get("name");
  const rawDate = formData.get("date");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const date = typeof rawDate === "string" ? rawDate : "";

  if (!name) return { error: "Enter a name for the occasion." };
  if (name.length > MAX_OCCASION_NAME_LENGTH) {
    return { error: `Name must be at most ${MAX_OCCASION_NAME_LENGTH} characters.` };
  }
  // <input type="date"> always submits YYYY-MM-DD (or "" when left empty).
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Enter a valid date." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");

  // created_by defaults to auth.uid(), and a trigger adds the creator as a member.
  const { data: occasion, error } = await supabase
    .from("occasions")
    .insert({ name, date: date || null })
    .select("id")
    .single();
  if (error) {
    // The per-user limit trigger raises a check_violation with a readable message.
    if (error.code === "23514" && error.message.startsWith("You can create at most")) {
      return { error: `${error.message}. ${error.hint ?? ""}`.trim() };
    }
    console.error("Create occasion failed:", error.message);
    return { error: "Couldn't create the occasion. Please try again." };
  }

  revalidatePath("/app/home");
  redirect(`/app/occasions/${occasion.id}`);
}

/** Matches the occasions_invite_code_format check constraint. */
const INVITE_CODE = /^[a-z0-9]{6,32}$/;

export type JoinFormState = { error?: string; code?: string } | null;

export async function joinOccasion(_: JoinFormState, formData: FormData): Promise<JoinFormState> {
  const raw = formData.get("code");
  const typed = typeof raw === "string" ? raw : "";
  const code = typed.trim().toLowerCase();

  if (!code) return { error: "Enter an invite code.", code: typed };
  if (!INVITE_CODE.test(code)) return { error: "That invite code isn't valid.", code: typed };

  const supabase = await createClient();
  // Joining an occasion you're already in is a no-op that returns its id.
  const { data: occasionId, error } = await supabase.rpc("join_occasion", { invite_code: code });
  if (error) {
    // join_occasion raises 'Invalid invite code' for codes that don't exist.
    if (error.message === "Invalid invite code") {
      return { error: "That invite code isn't valid.", code: typed };
    }
    console.error("Join occasion failed:", error.message);
    return { error: "Couldn't join the occasion. Please try again.", code: typed };
  }

  revalidatePath("/app/home");
  redirect(`/app/occasions/${occasionId}`);
}
