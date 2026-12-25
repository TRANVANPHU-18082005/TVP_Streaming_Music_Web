import ForgotPasswordForm from "@/features/auth/components/ForgotPasswordForm";
import { AuthShell } from "@/features/auth/components/AuthPrimitives";

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
