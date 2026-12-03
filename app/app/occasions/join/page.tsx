import { Suspense } from "react";
import Link from "next/link";
import { JoinOccasionForm } from "./form";

export default function JoinOccasionPage({ searchParams }: PageProps<"/app/occasions/join">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <Link href="/app/home" className="text-sm text-zinc-600 hover:underline dark:text-zinc-400">
        ← Back
      </Link>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold tracking-tight">Join an occasion</h1>
        {/* ?token=… only prefills the code; joining always takes a click, so a
            link alone can't add someone to an occasion (and share their name
            with its members). searchParams are request-time data, so the empty
            form is the prerendered fallback. */}
        <Suspense fallback={<JoinOccasionForm />}>
          {searchParams.then(({ token }) => (
            <JoinOccasionForm initial={typeof token === "string" ? { code: token } : null} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}
