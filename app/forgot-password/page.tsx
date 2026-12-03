import Link from "next/link";
import { ForgotPasswordForm } from "../auth/forms";
import { AuthCard } from "../auth/ui";

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset your password">
      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Enter your email and we&apos;ll send you a link to choose a new password.
      </p>
      <ForgotPasswordForm />
      <Link href="/" className="text-center text-sm hover:underline">Back to sign in</Link>
    </AuthCard>
  );
}
