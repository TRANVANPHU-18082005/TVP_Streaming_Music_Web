import { useState } from "react";
import { Mail, ArrowLeft, KeyRound } from "lucide-react";

// --- Logic Imports ---
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { handleError } from "@/utils/handleError";
import { applyServerErrors } from "@/utils/applyServerErrors";
import authApi from "@/features/auth/api/authApi";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/features/auth/schemas/auth.schema";
import { useSmartBack } from "@/hooks/useSmartBack";
import { Button } from "@/components/ui/button";
import { AuthInputField } from "./AuthPrimitives";

// ==========================================
// MAIN LOGIC: FORGOT PASSWORD FORM
// ==========================================

const ForgotPasswordForm = () => {
  const [isSent, setIsSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema) as any,
    mode: "onChange",
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    try {
      await authApi.forgotPassword(data.email);
      setSentEmail(data.email);
      setIsSent(true);
      toast.success("Gửi yêu cầu đặt lại mật khẩu thành công!");
    } catch (error: unknown) {
      const { handledFields, rootMessage } = applyServerErrors(error, setError, {
        knownFields: ["email"],
      });
      if (!handledFields || rootMessage) {
        handleError(error, "Gửi yêu cầu thất bại. Vui lòng thử lại.");
      }
    }
  };
  const handleBack = useSmartBack();

  if (isSent) {
    return (
      <div className="animate-fade-up text-center">
        <div className="w-20 h-20 bg-primary/15 rounded-full flex items-center justify-center mx-auto mb-6 border border-primary/25">
          <Mail className="w-10 h-10 text-primary animate-pulse" />
        </div>
        <h2 className="font-display text-3xl font-bold mb-3 tracking-tight text-foreground">
          Kiểm tra email
        </h2>
        <p className="text-muted-foreground text-sm mb-8 leading-relaxed">
          Chúng tôi đã gửi hướng dẫn đặt lại mật khẩu đến email của bạn{" "}
          <span className="text-foreground font-medium">{sentEmail}</span>.
        </p>

        <div className="space-y-4">
          <Button
            variant="brand"
            size="lg"
            className="w-full h-12 rounded-2xl font-semibold"
            onClick={() => window.open("mailto:", "_blank")}
          >
            Mở ứng dụng email
          </Button>

          <p className="text-muted-foreground text-xs">
            Không nhận được email?{" "}
            <button
              onClick={() => setIsSent(false)}
              className="text-primary hover:underline font-medium"
            >
              Thử email khác
            </button>
          </p>

          <button
            onClick={handleBack}
            className="flex items-center justify-center w-full text-muted-foreground hover:text-foreground transition-colors text-sm mt-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Trở về
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <button
        onClick={handleBack}
        className="flex items-center text-muted-foreground hover:text-foreground mb-8 transition-colors group text-sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />{" "}
        Trở về
      </button>

      <div className="mb-8 text-center lg:text-left">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-6 border border-primary/20 lg:hidden">
          <KeyRound className="w-6 h-6 text-primary" />
        </div>
        <h1 className="font-display text-3xl font-bold mb-3 tracking-tight text-foreground">
          Quên mật khẩu?
        </h1>
        <p className="text-muted-foreground text-sm">
          Đừng lo, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu cho bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <AuthInputField
            id="email"
            label="Email của bạn"
            icon={Mail}
            type="email"
            error={!!errors.email}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-destructive text-xs mt-2 ml-2">
              {errors.email.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="brand"
          size="lg"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="w-full h-12 rounded-2xl font-semibold"
        >
          {isSubmitting ? "Đang gửi..." : "Gửi yêu cầu đặt lại mật khẩu"}
        </Button>
      </form>
    </div>
  );
};

export default ForgotPasswordForm;
