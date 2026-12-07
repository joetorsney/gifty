"use client";

import { useOptimistic, useState, useTransition } from "react";
import { claimItem, unclaimItem } from "@/app/app/lists/actions";
import { ItemDescription } from "@/app/app/item-description";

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
      {/* The claim button sits behind the row as an overlay, so links in the
          description can be clicked (links can't be nested inside a button). */}
      <div className="relative -mx-2 flex w-[calc(100%+1rem)] items-start justify-between gap-3 px-2 py-1">
        <button
          type="button"
          onClick={toggle}
          disabled={claimedByOther || pending}
          aria-pressed={claimedByMe}
          aria-label={`${claimedByMe ? "Unclaim" : "Claim"} ${item.name}`}
          title={claimedByMe ? "Click to unclaim" : claimedByOther ? undefined : "Click to claim"}
          className="absolute inset-0 rounded-lg transition-colors enabled:hover:bg-black/5 disabled:cursor-default dark:enabled:hover:bg-white/10"
        />
        <span
          className={`pointer-events-none relative flex min-w-0 flex-col ${claimedByOther ? "text-zinc-400 line-through" : ""}`}
        >
          <span className="break-words">{item.name}</span>
          {item.description && (
            <ItemDescription text={item.description} className="text-zinc-500" />
          )}
        </span>
        {optimisticClaim ? (
          <span
            className={`pointer-events-none relative shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
              claimedByMe
                ? "bg-pine/15 text-pine"
                : "bg-black/5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
            }`}
          >
            {claimedByMe ? "Claimed by you" : optimisticClaim.name}
          </span>
        ) : (
          <span className="pointer-events-none relative shrink-0 text-xs font-semibold text-holly">
            Claim
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-holly">
          {error}
        </p>
      )}
    </li>
  );
}
