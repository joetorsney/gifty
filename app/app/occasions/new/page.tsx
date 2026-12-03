import Link from "next/link";
import { cacheLife } from "next/cache";
import { nextChristmas } from "@/lib/occasions";
import { NewOccasionForm } from "./form";

// Reading the clock during prerender is only allowed inside "use cache": we're
// saying the date may be up to an hour stale, which is fine for a default
// that changes once a year.
async function getDefaultDate() {
  "use cache";
  cacheLife("hours");
  return nextChristmas(new Date());
}

export default async function NewOccasionPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <Link href="/app/home" className="text-sm text-zinc-600 hover:underline dark:text-zinc-400">
        ← Back
      </Link>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-2xl font-semibold tracking-tight">New occasion</h1>
        <NewOccasionForm defaultDate={await getDefaultDate()} />
      </div>
    </main>
  );
}
