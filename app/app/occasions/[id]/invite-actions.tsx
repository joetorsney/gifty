"use client";

import { useEffect, useState } from "react";

type Copied = "code" | "link" | "failed" | null;

/** "Copy code" and "Copy invite link" buttons for an occasion's invite code. */
export function InviteActions({ code }: { code: string }) {
  const [copied, setCopied] = useState<Copied>(null);

  // Clear the "Copied" label after a moment.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy(kind: "code" | "link") {
    // Built at click time from the page's own origin, so it's right on any
    // host (localhost, 127.0.0.1, production) without the server knowing it.
    const text =
      kind === "code"
        ? code
        : `${window.location.origin}/app/occasions/join?token=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
    } catch {
      // Clipboard access needs a secure context (https or localhost) and can
      // be blocked by the browser.
      setCopied("failed");
    }
  }

  const button =
    "rounded-lg border border-black/15 px-3 py-1.5 text-sm font-medium transition-colors hover:border-black/40 dark:border-white/20 dark:hover:border-white/50";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => copy("code")} className={button}>
        {copied === "code" ? "Copied!" : "Copy code"}
      </button>
      <button type="button" onClick={() => copy("link")} className={button}>
        {copied === "link" ? "Copied!" : "Copy invite link"}
      </button>
      <span aria-live="polite" className="text-sm text-red-600">
        {copied === "failed" ? "Couldn't copy. Select the code and copy it manually." : ""}
      </span>
    </div>
  );
}
