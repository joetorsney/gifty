"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/app/auth/ui";
import { MAX_OCCASION_NAME_LENGTH } from "@/lib/occasions";
import { createOccasion } from "../actions";

export function NewOccasionForm({ defaultDate }: { defaultDate: string }) {
  const [state, action, pending] = useActionState(createOccasion, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Name"
        name="name"
        required
        maxLength={MAX_OCCASION_NAME_LENGTH}
        placeholder="e.g. Christmas 2026"
        autoComplete="off"
      />
      <Field label="Date (optional)" name="date" type="date" defaultValue={defaultDate} />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Create occasion</SubmitButton>
    </form>
  );
}
