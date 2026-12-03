import Link from "next/link";
import { signOut } from "@/app/auth/actions";

// Static on purpose: nothing here reads the session, so it's part of the
// prerendered shell for every /app page. Per-user bits (e.g. an avatar) should
// go in their own component behind <Suspense>.
export function AppHeader() {
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-8 pt-8">
      <Link href="/app/home" className="text-2xl font-semibold tracking-tight">
        Gifty
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="text-sm text-zinc-600 hover:text-foreground dark:text-zinc-400"
        >
          Sign out
        </button>
      </form>
    </header>
  );
}
