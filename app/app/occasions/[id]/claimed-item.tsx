"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setPurchased, unclaimItem } from "@/app/app/lists/actions";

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
          className="mt-1 size-4 shrink-0 accent-green-600"
        />
        <label htmlFor={checkboxId} className="flex min-w-0 flex-1 cursor-pointer flex-col">
          <span className={`break-words ${state.purchased ? "text-zinc-400 line-through" : ""}`}>
            {item.name}
          </span>
          {item.description && (
            <span className="text-sm break-words whitespace-pre-line text-zinc-500">
              {item.description}
            </span>
          )}
          <span className="text-xs text-zinc-500">
            For {recipient}
            {state.purchased && " · Bought"}
            {item.removed && (
              <span className="text-amber-700 dark:text-amber-400"> · Removed from their list</span>
            )}
          </span>
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => run({ unclaimed: true }, () => unclaimItem(item.id))}
          className="shrink-0 rounded-lg px-2 py-0.5 text-xs text-zinc-500 transition-colors hover:bg-black/5 hover:text-zinc-900 disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-zinc-100"
        >
          Unclaim
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
