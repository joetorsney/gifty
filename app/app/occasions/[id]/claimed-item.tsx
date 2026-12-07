"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setPurchased, unclaimItem } from "@/app/app/lists/actions";
import { ItemDescription } from "@/app/app/item-description";

type Props = {
  item: { id: string; name: string; description: string | null; removed: boolean };
  /** Whose list it's from. */
  recipient: string;
  purchased: boolean;
};

/**
 * One of your claimed gifts: tick it off when you've bought it, or unclaim it
 * to free it up for someone else.
 */
export function ClaimedItem({ item, recipient, purchased }: Props) {
  const [state, setOptimistic] = useOptimistic({ purchased, unclaimed: false });
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(next: Partial<typeof state>, action: () => Promise<{ error: string } | null>) {
    setError(null);
    startTransition(async () => {
      // Show the new state straight away; it reverts if the action fails.
      setOptimistic({ ...state, ...next });
      const result = await action();
      if (result) setError(result.error);
    });
  }

  // Hidden until the refresh drops it from the list (or the action fails).
  if (state.unclaimed) return null;

  const checkboxId = `purchased-${item.id}`;

  return (
    <li className="flex flex-col">
      <div className="flex items-start gap-3 py-1">
        <input
          id={checkboxId}
          type="checkbox"
          checked={state.purchased}
          disabled={pending}
          onChange={(e) => {
            const value = e.currentTarget.checked;
            run({ purchased: value }, () => setPurchased(item.id, value));
          }}
          className="mt-1 size-4 shrink-0 accent-pine"
        />
        <label htmlFor={checkboxId} className="flex min-w-0 flex-1 cursor-pointer flex-col">
          <span className={`break-words ${state.purchased ? "opacity-50 line-through" : ""}`}>
            {item.name}
          </span>
          {item.description && (
            <ItemDescription text={item.description} className="opacity-70" />
          )}
          <span className="text-xs opacity-70">
            For {recipient}
            {state.purchased && " · Bought"}
            {item.removed && (
              <span className="font-semibold text-holly"> · Removed from their list</span>
            )}
          </span>
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => run({ unclaimed: true }, () => unclaimItem(item.id))}
          className="shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold text-holly transition-colors hover:bg-holly/10 disabled:opacity-50"
        >
          Unclaim
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-holly">
          {error}
        </p>
      )}
    </li>
  );
}
