"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/app/auth/ui";
import { joinOccasion, type JoinFormState } from "../actions";

/** `initial` prefills the code from a ?token= link. */
export function JoinOccasionForm({ initial = null }: { initial?: JoinFormState }) {
  const [state, action, pending] = useActionState(joinOccasion, initial);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Invite code"
        name="code"
        required
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state?.code}
      />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Join</SubmitButton>
    </form>
  );
}
