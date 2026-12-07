"use client";

import { useLayoutEffect, useRef, useState } from "react";

// http(s) URLs only: never turn user text into javascript:/data: links.
const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/g;
// Punctuation that usually ends a sentence rather than the URL.
const TRAILING_PUNCTUATION = /[.,;:!?)\]}]+$/;
const MAX_LINK_LABEL = 40;

function linkLabel(url: string) {
  const label = url.replace(/^https?:\/\/(www\.)?/, "");
  return label.length > MAX_LINK_LABEL ? `${label.slice(0, MAX_LINK_LABEL - 1)}…` : label;
}

/** Splits text into plain strings and clickable links. */
function linkify(text: string) {
  return text.split(URL_PATTERN).flatMap((part, i) => {
    // split() with a capture group puts the matches at odd indices.
    if (i % 2 === 0) return part ? [part] : [];
    const trailing = part.match(TRAILING_PUNCTUATION)?.[0] ?? "";
    const url = trailing ? part.slice(0, -trailing.length) : part;
    return [
      <a
        key={i}
        href={url}
        title={url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        // pointer-events-auto so links stay clickable inside rows that are
        // themselves clickable (see ClaimableItem).
        className="pointer-events-auto relative font-medium text-pine underline underline-offset-2 hover:text-holly"
        onClick={(e) => e.stopPropagation()}
      >
        {linkLabel(url)}
      </a>,
      trailing,
    ];
  });
}

/**
 * An item's description: links are clickable, and long text is clamped to a
 * few lines with a "Show more" toggle.
 */
export function ItemDescription({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Measure while clamped; re-measure when the width changes.
    const measure = () => {
      if (!expanded) setOverflows(el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <span className={`flex flex-col items-start text-sm ${className}`}>
      <span
        ref={ref}
        className={`break-words whitespace-pre-line ${expanded ? "" : "line-clamp-3"}`}
      >
        {linkify(text)}
      </span>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={(e) => {
            // Don't toggle a surrounding label's checkbox.
            e.preventDefault();
            e.stopPropagation();
            setExpanded(!expanded);
          }}
          className="pointer-events-auto relative text-xs font-semibold text-pine hover:underline"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </span>
  );
}
