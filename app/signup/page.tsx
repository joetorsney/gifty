import Link from "next/link";
import { SignUpForm } from "../auth/forms";
import { GoogleButton } from "../auth/google-button";
import { AuthCard, Divider } from "../auth/ui";

export default function SignUpPage() {
  return (
    <AuthCard title="Create an account">
      <GoogleButton />
      <Divider />
      <SignUpForm />
      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Already have an account?{" "}
        <Link href="/" className="font-medium text-foreground hover:underline">Sign in</Link>
      </p>
      <p className="text-center text-xs text-zinc-500">
        Whichever way you sign up, you&apos;ll be asked to agree to our{" "}
        <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
    </AuthCard>
  );
}
