import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SetupForm } from "@/app/auth/forms";
import { AuthCard } from "@/app/auth/ui";

export default function SetupPage() {
  return (
    <AuthCard title="Welcome to Gifty">
      {/* The prefilled name is per-user, so it streams in behind Suspense. */}
      <Suspense fallback={<p className="text-center text-zinc-500">Loading…</p>}>
        <PrefilledSetupForm />
      </Suspense>
    </AuthCard>
  );
}

async function PrefilledSetupForm() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");

  // Prefilled from sign-up: Google's name, or the start of the email.
  const { data: profile } = await supabase
    .from("profiles")
    .select("name, privacy_accepted_at")
    .eq("id", data.claims.sub)
    .single();

  return <SetupForm defaultName={profile?.name ?? ""} needsPrivacy={!profile?.privacy_accepted_at} />;
}
