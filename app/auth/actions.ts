"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth";
import { postSignInPath, takeReturnTo } from "@/lib/auth-server";

export type FormState = {
  error?: string;
  message?: string;
  /** Echoed back so the email field keeps its value after a failed submit. */
  email?: string;
} | null;

/** The site origin the browser is on, for links in auth emails. */
async function origin() {
  const h = await headers();
  const fromHeader = h.get("origin");
  if (fromHeader) return fromHeader;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signInWithPassword(_: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message, email };

  redirect(await postSignInPath(supabase));
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email").trim();
  const password = field(formData, "password");
  const confirm = field(formData, "confirmPassword");

  if (!email) return { error: "Enter your email.", email };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`, email };
  }
  if (password !== confirm) return { error: "Passwords don't match.", email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origin()}/auth/callback` },
  });
  if (error) return { error: error.message, email };

  // With email confirmation on (the hosted default) there's no session yet:
  // the user finishes via the emailed link, which goes through /auth/callback.
  if (!data.session) {
    return { message: "Check your email for a link to confirm your account." };
  }
  redirect("/app/setup");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email").trim();
  if (!email) return { error: "Enter your email.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/callback?next=/app/reset-password`,
  });
  if (error) console.error("Password reset request failed:", error.message);

  // Same answer whether or not the account exists, so this form can't be used
  // to find out who has an account.
  return { message: "If an account exists for that email, we've sent a reset link." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = field(formData, "password");
  const confirm = field(formData, "confirmPassword");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (password !== confirm) return { error: "Passwords don't match." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  redirect("/app/home");
}

export async function completeSetup(_: FormState, formData: FormData): Promise<FormState> {
  const name = field(formData, "name").trim();
  if (!name) return { error: "Enter your name." };
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `Name must be at most ${MAX_NAME_LENGTH} characters.` };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");

  const { error } = await supabase
    .from("profiles")
    .update({ name, onboarded_at: new Date().toISOString() })
    .eq("id", data.claims.sub);
  if (error) return { error: "Couldn't save your name. Please try again." };

  // New users who arrived via a link (e.g. an invite) go back to it now.
  redirect((await takeReturnTo()) ?? "/app/home");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
