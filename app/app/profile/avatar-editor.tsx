"use client";

import { type ChangeEvent, useActionState, useRef, useState, useTransition } from "react";
import { AVATAR_SIZE_PX } from "@/lib/avatars";
import { FormMessage } from "@/app/auth/ui";
import { removeAvatar, uploadAvatar, type AvatarState } from "./actions";

/**
 * Crop to the centre square and scale down to a small JPEG, so a 10 MB phone
 * photo uploads as ~50 KB and fits the 1 MB Server Action body limit.
 */
async function toSquareJpeg(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(side, AVATAR_SIZE_PX);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.fillStyle = "#fff"; // JPEG has no transparency; avoid black behind PNGs.
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob) throw new Error("Couldn't encode");
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

const button =
  "rounded-lg border border-black/15 px-3 py-2 text-sm font-medium transition-colors hover:border-black/40 disabled:opacity-50 dark:border-white/20 dark:hover:border-white/50";

export function AvatarEditor({ hasUpload, hasGoogle }: { hasUpload: boolean; hasGoogle: boolean }) {
  const [uploadState, upload, uploading] = useActionState(uploadAvatar, null);
  const [removeState, remove, removing] = useActionState<AvatarState>(removeAvatar, null);
  const [preparing, startPreparing] = useTransition();
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const busy = uploading || removing || preparing;

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // Let the same file be picked again after an error.
    if (!file) return;

    setPrepareError(null);
    startPreparing(async () => {
      let resized: File;
      try {
        resized = await toSquareJpeg(file);
      } catch {
        startPreparing(() => setPrepareError("Couldn't read that picture. Try a JPEG or PNG."));
        return;
      }
      const formData = new FormData();
      formData.set("avatar", resized);
      // Code after an await is outside the transition, so start a new one.
      startPreparing(() => upload(formData));
    });
  }

  const error = prepareError ? { error: prepareError } : (uploadState ?? removeState);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPick}
          disabled={busy}
        />
        <button type="button" className={button} disabled={busy} onClick={() => input.current?.click()}>
          {busy && !removing ? "Uploading…" : "Upload a picture"}
        </button>
        {hasUpload && (
          <form action={remove}>
            <button type="submit" className={button} disabled={busy}>
              {removing ? "Removing…" : hasGoogle ? "Use my Google picture" : "Remove picture"}
            </button>
          </form>
        )}
      </div>
      <FormMessage state={error} />
    </div>
  );
}
