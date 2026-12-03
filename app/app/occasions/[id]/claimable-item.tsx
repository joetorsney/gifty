"use client";

import { useOptimistic, useState, useTransition } from "react";
import { claimItem, unclaimItem } from "@/app/app/lists/actions";

export type Claim = { byMe: boolean; name: string } | null;

type Props = {
  item: { id: string; name: string; description: string | null };
  claim: Claim;
};

/**
 * An item on someone else's wishlist. Click to claim it; click your own claim
 * to release it. Items claimed by someone else are struck through and locked.
 */
export function ClaimableItem({ item, claim }: Props) {
  const [optimisticClaim, setOptimisticClaim] = useOptimistic(claim);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const claimedByOther = optimisticClaim !== null && !optimisticClaim.byMe;
  const claimedByMe = optimisticClaim?.byMe ?? false;

  function toggle() {
    setError(null);
    startTransition(async () => {
      // Show the new state straight away; it reverts if the action fails.
      setOptimisticClaim(claimedByMe ? null : { byMe: true, name: "You" });
      const result = claimedByMe ? await unclaimItem(item.id) : await claimItem(item.id);
      if (result) setError(result.error);
    });
  }

  return (
    <li>
      <button
        type="button"
        onClick={toggle}
        disabled={claimedByOther || pending}
        aria-pressed={claimedByMe}
        title={claimedByMe ? "Click to unclaim" : claimedByOther ? undefined : "Click to claim"}
        className="-mx-2 flex w-[calc(100%+1rem)] items-start justify-between gap-3 rounded-lg px-2 py-1 text-left transition-colors enabled:hover:bg-black/5 disabled:cursor-default dark:enabled:hover:bg-white/10"
      >
        <span className={`flex min-w-0 flex-col ${claimedByOther ? "text-zinc-400 line-through" : ""}`}>
          <span className="break-words">{item.name}</span>
          {item.description && (
            <span className="text-sm break-words whitespace-pre-line text-zinc-500">
              {item.description}
            </span>
          )}
        </span>
        {optimisticClaim ? (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
              claimedByMe
                ? "bg-green-600/15 text-green-700 dark:text-green-400"
                : "bg-black/5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
            }`}
          >
            {claimedByMe ? "Claimed by you" : optimisticClaim.name}
          </span>
        ) : (
          <span className="shrink-0 text-xs text-zinc-400">Claim</span>
        )}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
