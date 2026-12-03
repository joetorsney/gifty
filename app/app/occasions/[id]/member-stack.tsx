import type { AvatarProfile } from "@/lib/avatars";
import { summariseMembers } from "@/lib/occasions";
import { Avatar } from "../../avatar";

/** Overlap at most this many pictures; the rest become a "+N" bubble. */
const MAX_FACES = 5;
const SIZE = 32;

/**
 * Overlapping profile pictures of an occasion's members, with their names
 * summarised underneath. Members should already be in display order.
 */
export function MemberStack({ members }: { members: { id: string; profile: AvatarProfile; label: string }[] }) {
  const shown = members.slice(0, MAX_FACES);
  const hidden = members.length - shown.length;

  return (
    <div className="flex flex-col gap-2">
      {/* The ring in the page background colour separates overlapping faces. */}
      <div className="flex -space-x-2">
        {shown.map((m) => (
          <span key={m.id} title={m.label} className="flex rounded-full ring-2 ring-background">
            <Avatar profile={m.profile} size={SIZE} />
          </span>
        ))}
        {hidden > 0 && (
          <span
            style={{ width: SIZE, height: SIZE }}
            className="inline-flex items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-600 ring-2 ring-background dark:bg-zinc-700 dark:text-zinc-300"
          >
            +{hidden}
          </span>
        )}
      </div>
      <p className="text-sm text-zinc-500">{summariseMembers(members.map((m) => m.label))}</p>
    </div>
  );
}
