"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, FormMessage, SubmitButton } from "@/app/auth/ui";
import { MAX_ITEM_DESCRIPTION_LENGTH, MAX_ITEM_NAME_LENGTH } from "@/lib/lists";
import { addListItem, deleteListItem } from "../actions";

/** Form for the list owner to add an item. Clears itself after a successful add. */
export function AddItemForm({ listId }: { listId: string }) {
  const [state, action, pending] = useActionState(addListItem.bind(null, listId), null);
  return (
    <form
      action={action}
      className="flex flex-col gap-4 rounded-xl border border-black/10 p-4 dark:border-white/15"
    >
      <h2 className="font-medium">Add an item</h2>
      <Field
        label="Name"
        name="name"
        required
        maxLength={MAX_ITEM_NAME_LENGTH}
        placeholder="e.g. A good book"
        autoComplete="off"
        defaultValue={state?.name}
      />
      <Field
        label="Details (optional)"
        name="description"
        maxLength={MAX_ITEM_DESCRIPTION_LENGTH}
        placeholder="Size, colour, a link…"
        autoComplete="off"
        defaultValue={state?.description}
      />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Add item</SubmitButton>
    </form>
  );
}

/** "Remove" button for one of the owner's items. */
export function DeleteItemButton({ itemId, itemName }: { itemId: string; itemName: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteListItem(itemId);
      if (result) setError(result.error);
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label={`Remove ${itemName}`}
        className="rounded-lg border border-black/15 px-3 py-1.5 text-sm font-medium transition-colors hover:border-red-600 hover:text-red-600 disabled:opacity-50 dark:border-white/20"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}
