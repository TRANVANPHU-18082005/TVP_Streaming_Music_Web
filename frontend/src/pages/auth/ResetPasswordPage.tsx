import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import { AuthShell } from "@/features/auth/components/AuthPrimitives";

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <ResetPasswordForm />
    </AuthShell>
  );
}
