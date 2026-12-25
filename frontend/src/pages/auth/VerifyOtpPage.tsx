import VerifyOtpForm from "@/features/auth/components/VerifyOtpForm";
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { AuthShell } from "@/features/auth/components/AuthPrimitives";

export default function VerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email;

  useEffect(() => {
    if (!email) {
      toast.warning("Phiên giao dịch không hợp lệ. Vui lòng đăng nhập lại.");
      navigate("/login", { replace: true });
    }
  }, [email, navigate]);

  if (!email) return null;

  return (
    <AuthShell>
      <VerifyOtpForm email={email} />
    </AuthShell>
  );
}
