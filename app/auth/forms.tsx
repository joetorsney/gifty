"use client";

import { useActionState } from "react";
import { MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth";
import {
  completeSetup,
  requestPasswordReset,
  signInWithPassword,
  signUp,
  updatePassword,
} from "./actions";
import { GoogleButton } from "./google-button";
import { Divider, Field, FormMessage, PrivacyCheckbox, SubmitButton } from "./ui";

const form = "flex flex-col gap-4";

export function SignInForm() {
  const [state, action, pending] = useActionState(signInWithPassword, null);
  return (
    <form action={action} className={form}>
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Sign in</SubmitButton>
    </form>
  );
}

/**
 * Google sign-up plus the email form. Once the email form succeeds, all of it
 * is replaced by the "check your email" message.
 */
export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, null);
  if (state?.message) return <FormMessage state={state} />;
  return (
    <>
      <GoogleButton />
      <Divider />
      <form action={action} className={form}>
        <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} />
        <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} />
        <PrivacyCheckbox />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Create account</SubmitButton>
      </form>
    </>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  if (state?.message) return <FormMessage state={state} />;
  return (
    <form action={action} className={form}>
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Send reset link</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, null);
  return (
    <form action={action} className={form}>
      <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} />
      <Field label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Update password</SubmitButton>
    </form>
  );
}

/** needsPrivacy: they haven't agreed yet (e.g. signed up with Google). */
export function SetupForm({ defaultName, needsPrivacy }: { defaultName: string; needsPrivacy: boolean }) {
  const [state, action, pending] = useActionState(completeSetup, null);
  return (
    <form action={action} className={form}>
      <Field label="Your name" name="name" autoComplete="name" required maxLength={MAX_NAME_LENGTH} defaultValue={defaultName} />
      <p className="text-sm text-zinc-500">This is how others in your groups will see you.</p>
      {needsPrivacy && <PrivacyCheckbox />}
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Continue</SubmitButton>
    </form>
  );
}
