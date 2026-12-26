import { useState } from "react";
import { Mail, ArrowLeft, KeyRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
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
import { AuthBrandLogo, AuthInputField } from "./AuthPrimitives";

const ForgotPasswordForm = () => {
  const [isSent, setIsSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const handleBack = useSmartBack();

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

  if (isSent) {
    return (
      <div className="animate-fade-up text-center">
        <div className="flex justify-center mb-6">
          <AuthBrandLogo size="sm" />
        </div>
        <div className="w-16 h-16 bg-primary/12 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-primary/25">
          <Mail className="w-8 h-8 text-primary" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold mb-2.5 tracking-tight text-foreground">
          Kiểm tra email của bạn
        </h2>
        <p className="text-muted-foreground text-sm mb-7 leading-relaxed">
          Chúng tôi đã gửi hướng dẫn đặt lại mật khẩu đến{" "}
          <span className="text-foreground font-semibold break-all">
            {sentEmail}
          </span>
          .
        </p>

        <div className="space-y-3">
          <Button
            variant="brand"
            size="lg"
            className="w-full h-12 rounded-2xl font-semibold"
            onClick={() => window.open("mailto:", "_blank")}
          >
            Mở ứng dụng email
          </Button>

          <Button asChild variant="outline" className="w-full h-11 rounded-2xl font-semibold">
            <Link to="/login">Quay lại đăng nhập</Link>
          </Button>

          <p className="text-muted-foreground text-xs pt-2">
            Không nhận được email?{" "}
            <button
              type="button"
              onClick={() => setIsSent(false)}
              className="text-primary hover:underline underline-offset-4 font-semibold"
            >
              Thử email khác
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <div className="flex items-center justify-between gap-2 mb-7">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors group text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-0.5 transition-transform" />
          Trở về
        </button>
        <AuthBrandLogo size="sm" />
      </div>

      <div className="mb-7 text-center sm:text-left">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-4 border border-primary/20">
          <KeyRound className="w-5 h-5 text-primary" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 tracking-tight text-foreground">
          Quên mật khẩu?
        </h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Nhập email tài khoản, chúng tôi sẽ gửi liên kết đặt lại mật khẩu cho bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <AuthInputField
          id="forgot-email"
          placeholder="Email của bạn"
          icon={Mail}
          type="email"
          autoComplete="email"
          error={!!errors.email}
          errorMessage={errors.email?.message}
          {...register("email")}
        />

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
