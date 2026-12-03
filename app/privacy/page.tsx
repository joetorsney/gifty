import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

const OPERATOR = "Joseph Torsney, an individual";
const CONTACT_EMAIL = "joetorsney@gmail.com";
const HOSTING_PROVIDER = "Vercel";
const SUPABASE_REGION = "London (eu-west-2)";
const LAST_UPDATED = "3 December 2026";

export const metadata: Metadata = {
  title: "Privacy policy · Gifty",
};

// Static page, readable signed in or out (proxy.ts doesn't guard /privacy).
export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 p-8">
      <Link href="/" className="text-sm text-zinc-600 hover:underline dark:text-zinc-400">
        ← Gifty
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
        <p className="text-sm text-zinc-500">Last updated {LAST_UPDATED}</p>
      </header>

      <Section title="Who we are">
        <p>
          Gifty is run by {OPERATOR}. We&apos;re responsible for the personal data described here
          (the &ldquo;data controller&rdquo;). Questions or requests:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline">{CONTACT_EMAIL}</a>.
        </p>
      </Section>

      <Section title="What we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account details:</strong> your email address, and your password if you sign up
            with one. Passwords are stored hashed; we can&apos;t see them.
          </li>
          <li>
            <strong>From Google, if you sign in with Google:</strong> your name, email address and
            profile picture. We don&apos;t get access to anything else in your Google account.
          </li>
          <li>
            <strong>Your profile:</strong> the display name you choose and any profile picture you
            upload.
          </li>
          <li>
            <strong>What you add to Gifty:</strong> the occasions you create or join, the items on
            your wishlists, and the items you claim on other people&apos;s lists.
          </li>
          <li>
            <strong>Technical data:</strong> our providers keep standard server logs, such as IP
            addresses and request times, to run and secure the service.
          </li>
        </ul>
      </Section>

      <Section title="How we use it">
        <p>
          Only to provide Gifty: to sign you in, show your wishlist and profile to the people in
          your occasions, and let them claim gifts. We rely on this being necessary to provide the
          service you signed up for. We don&apos;t sell your data, show ads, or use it for
          marketing.
        </p>
      </Section>

      <Section title="Who can see what">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            People in the same occasion as you can see your name, profile picture and wishlist for
            that occasion.
          </li>
          <li>
            They can see which items on your list have been claimed, and by whom.{" "}
            <strong>You can&apos;t see claims on your own list</strong>, so the surprise is kept.
          </li>
          <li>
            Profile pictures are stored at a hard-to-guess web address. Anyone who has that exact
            address could open the picture.
          </li>
        </ul>
      </Section>

      <Section title="Who processes it for us">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Supabase</strong> hosts our database, sign-in and file storage, in{" "}
            {SUPABASE_REGION}.
          </li>
          <li>
            <strong>{HOSTING_PROVIDER}</strong> hosts the website.
          </li>
          <li>
            <strong>Google</strong> handles sign-in if you choose &ldquo;Continue with
            Google&rdquo;. If you use your Google profile picture, it&apos;s loaded from
            Google&apos;s servers, so Google sees the IP address of whoever views it.
          </li>
        </ul>
        <p>
          Some of these providers may process data outside the UK and EU. Where they do, they use
          approved safeguards such as standard contractual clauses.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          We only use cookies that Gifty needs to work: one keeps you signed in, and one briefly
          remembers the page you were trying to open (such as an invite link) so you land back on it
          after signing in. We don&apos;t use analytics, advertising or tracking cookies, so we
          don&apos;t ask for cookie consent.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your data while you have an account. When you replace or remove an uploaded
          profile picture, we delete the old file. If you delete your account, we delete your
          profile, lists, claims and pictures. Backups and logs held by our providers expire on
          their own schedules, usually within a few weeks.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can ask us for a copy of your data, ask us to correct or delete it, or object to how
          we use it. To delete your account or make any other request, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline">{CONTACT_EMAIL}</a>. We&apos;ll
          reply within a month.
        </p>
        <p>
          If you&apos;re unhappy with how we&apos;ve handled your data, you can complain to the
          Information Commissioner&apos;s Office (ico.org.uk) or your local data protection
          authority.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          If we change this policy, we&apos;ll update the date at the top. For significant changes,
          we&apos;ll let you know in the app.
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 leading-relaxed text-zinc-700 dark:text-zinc-300">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}
