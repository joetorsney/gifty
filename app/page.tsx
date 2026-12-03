import Link from "next/link";
import { SignInForm } from "./auth/forms";
import { GoogleButton } from "./auth/google-button";
import { AuthCard, Divider } from "./auth/ui";

// Static page. Signed-in users never see it: proxy.ts redirects them on.
export default function LandingPage() {
  return (
    <AuthCard title="Gifty">
      <GoogleButton />
      <Divider />
      <SignInForm />
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-zinc-600 hover:underline dark:text-zinc-400">
          Forgot password?
        </Link>
        <Link href="/signup" className="font-medium hover:underline">
          Create an account
        </Link>
      </div>
      <Link href="/privacy" className="text-center text-xs text-zinc-500 hover:underline">
        Privacy policy
      </Link>
    </AuthCard>
  );
}
