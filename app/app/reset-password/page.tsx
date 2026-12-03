import { ResetPasswordForm } from "@/app/auth/forms";
import { AuthCard } from "@/app/auth/ui";

// Reached from the reset email via /auth/callback, which signs the user in
// first. proxy.ts sends signed-out visitors back to /.
export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password">
      <ResetPasswordForm />
    </AuthCard>
  );
}
