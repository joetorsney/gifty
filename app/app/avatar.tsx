"use client";

import { useState } from "react";
import { avatarUrl, initials, type AvatarProfile } from "@/lib/avatars";

/**
 * A round profile picture, falling back to initials when there's no picture
 * or it fails to load (Google's image host sometimes rate-limits hotlinks).
 *
 * A plain <img> rather than next/image: avatars are tiny, and next/image would
 * need every picture host allow-listed, plus dangerouslyAllowLocalIP to reach
 * local Supabase in development.
 */
export function Avatar({ profile, size = 32 }: { profile: AvatarProfile; size?: number }) {
  const src = avatarUrl(profile);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const style = { width: size, height: size, fontSize: size * 0.4 };

  if (src && src !== failedSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        style={style}
        // Google's host can refuse requests that carry a Referer.
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className="shrink-0 rounded-full bg-black/5 object-cover dark:bg-white/10"
      />
    );
  }

  return (
    <span
      aria-hidden
      style={style}
      className="inline-flex shrink-0 select-none items-center justify-center rounded-full bg-black/10 font-medium text-zinc-600 dark:bg-white/15 dark:text-zinc-300"
    >
      {initials(profile.name)}
    </span>
  );
}
