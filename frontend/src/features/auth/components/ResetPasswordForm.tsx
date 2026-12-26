import { useState, useEffect } from "react";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { parseApiError } from "@/utils/apiError";
import { applyServerErrors } from "@/utils/applyServerErrors";
import { useNavigate, useParams } from "react-router-dom";
import authApi from "@/features/auth/api/authApi";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/features/auth/schemas/auth.schema";
import { PASSWORD_REQUIREMENTS } from "@/config/constants";
import { Button } from "@/components/ui/button";
import {
  AuthBrandLogo,
  AuthInputField,
  PasswordStrengthMeter,
} from "./AuthPrimitives";

const ERROR_CODE_MESSAGES: Record<string, string> = {
  RESET_TOKEN_EXPIRED:
    "Link đặt lại mật khẩu đã hết hạn (10 phút). Vui lòng gửi lại yêu cầu mới.",
  RESET_TOKEN_INVALID:
    "Link đặt lại mật khẩu không hợp lệ. Vui lòng kiểm tra lại đường dẫn trong email.",
  SAME_PASSWORD_ERROR: "Mật khẩu mới không được trùng với mật khẩu hiện tại.",
  ACCOUNT_NOT_ACTIVE:
    "Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ hỗ trợ.",
  ACCOUNT_NOT_FOUND: "Tài khoản không còn tồn tại trong hệ thống.",
};

const TokenInvalidState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div className="animate-fade-up text-center">
    <div className="flex justify-center mb-6">
      <AuthBrandLogo size="sm" />
    </div>
    <div className="w-16 h-16 bg-destructive/12 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-destructive/25">
      <AlertTriangle className="w-8 h-8 text-destructive" />
    </div>
    <h2 className="font-display text-2xl font-bold mb-2.5 tracking-tight text-foreground">
      Link không hợp lệ
    </h2>
    <p className="text-muted-foreground text-sm mb-7 leading-relaxed max-w-sm mx-auto">
      {message}
    </p>
    <Button
      variant="brand"
      size="lg"
      onClick={onRetry}
      className="w-full h-12 rounded-2xl font-semibold"
    >
      Gửi lại yêu cầu đặt lại mật khẩu
    </Button>
  </div>
);

const SuccessState = ({ countdown }: { countdown: number }) => (
  <div className="animate-fade-up text-center">
    <div className="flex justify-center mb-6">
      <AuthBrandLogo size="sm" />
    </div>
    <div className="w-16 h-16 bg-success/12 rounded-2xl flex items-center justify-center mx-auto mb-5 border border-success/25">
      <ShieldCheck className="w-8 h-8 text-success" />
    </div>
    <h2 className="font-display text-2xl font-bold mb-2.5 tracking-tight text-foreground">
      Đặt lại mật khẩu thành công!
    </h2>
    <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
      Mật khẩu mới của bạn đã được cập nhật. Toàn bộ phiên đăng nhập cũ đã bị thu hồi để bảo mật tài khoản.
    </p>
    <p className="text-muted-foreground text-xs">
      Tự động chuyển về trang đăng nhập sau{" "}
      <span className="text-foreground font-bold tabular-nums">
        {countdown}s
      </span>
      ...
    </p>
  </div>
);

const ResetPasswordForm = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [pageState, setPageState] = useState<"form" | "invalid" | "success">(
    "form",
  );
  const [invalidMessage, setInvalidMessage] = useState("");
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (!token || token.trim().length < 10) {
      setInvalidMessage(
        "Link đặt lại mật khẩu không hợp lệ hoặc đã bị thay đổi. Vui lòng yêu cầu gửi lại email.",
      );
      setPageState("invalid");
    }
  }, [token]);

  useEffect(() => {
    if (pageState !== "success") return;
    if (countdown <= 0) {
      navigate("/login", { replace: true });
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [pageState, countdown, navigate]);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema) as any,
    mode: "onChange",
  });

  const passwordValue = watch("password", "");
  const confirmPasswordValue = watch("confirmPassword", "");
  const strengthScore = PASSWORD_REQUIREMENTS.filter((req) =>
    req.regex.test(passwordValue || ""),
  ).length;
  const isMatch =
    confirmPasswordValue.length > 0 && passwordValue === confirmPasswordValue;

  const onSubmit = async (data: ResetPasswordInput) => {
    if (!token) {
      toast.error("Token không hợp lệ hoặc đã hết hạn.");
      return;
    }

    try {
      await authApi.resetPassword(token, data.password, data.confirmPassword);
      toast.success("Đặt lại mật khẩu thành công!", {
        description: "Toàn bộ phiên đăng nhập cũ đã bị thu hồi để bảo mật.",
      });
      setPageState("success");
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      const errorCode = parsed.errorCode;
      const displayMsg =
        (errorCode && ERROR_CODE_MESSAGES[errorCode]) ||
        parsed.message ||
        "Đặt lại mật khẩu thất bại. Vui lòng thử lại.";

      if (
        errorCode === "RESET_TOKEN_EXPIRED" ||
        errorCode === "RESET_TOKEN_INVALID"
      ) {
        setInvalidMessage(displayMsg);
        setPageState("invalid");
        return;
      }

      if (errorCode === "SAME_PASSWORD_ERROR") {
        setError("password", { message: displayMsg });
        toast.error(displayMsg);
        return;
      }

      const { handledFields, rootMessage } = applyServerErrors(err, setError, {
        knownFields: ["password", "confirmPassword"],
      });
      if (!handledFields || rootMessage) {
        toast.error(rootMessage ?? displayMsg);
      }
    }
  };

  if (pageState === "invalid") {
    return (
      <TokenInvalidState
        message={invalidMessage}
        onRetry={() => navigate("/forgot-password")}
      />
    );
  }

  if (pageState === "success") {
    return <SuccessState countdown={countdown} />;
  }

  return (
    <div className="animate-fade-up">
      <div className="flex items-center justify-between gap-2 mb-7">
        <button
          type="button"
          onClick={() => navigate("/forgot-password")}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors group text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-0.5 transition-transform" />
          Gửi lại yêu cầu
        </button>
        <AuthBrandLogo size="sm" />
      </div>

      <div className="mb-7 text-center sm:text-left">
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 tracking-tight text-foreground">
          Đặt lại mật khẩu
        </h1>
        <p className="text-muted-foreground text-sm">
          Tạo mật khẩu mới mạnh hơn cho tài khoản của bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <AuthInputField
          id="reset-password"
          placeholder="Mật khẩu mới"
          icon={Lock}
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          error={!!errors.password}
          errorMessage={errors.password?.message}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
          {...register("password")}
          onFocus={() => setIsFocused(true)}
        />

        <PasswordStrengthMeter
          password={passwordValue}
          visible={isFocused || Boolean(passwordValue)}
        />

        <AuthInputField
          id="reset-confirmPassword"
          placeholder="Xác nhận mật khẩu mới"
          icon={Lock}
          type={showConfirm ? "text" : "password"}
          autoComplete="new-password"
          error={!!errors.confirmPassword}
          errorMessage={errors.confirmPassword?.message}
          rightSlot={
            <div className="flex items-center gap-1">
              {confirmPasswordValue.length > 0 &&
                !errors.confirmPassword &&
                (isMatch ? (
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-destructive shrink-0" />
                ))}
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          }
          {...register("confirmPassword")}
        />

        <div className="pt-2">
          <Button
            type="submit"
            variant="brand"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting || strengthScore < 4}
            className="w-full h-12 rounded-2xl font-semibold"
          >
            {isSubmitting ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
          </Button>
          {strengthScore < 4 && passwordValue.length > 0 && (
            <p className="text-muted-foreground text-xs text-center mt-3">
              Hãy đáp ứng đủ yêu cầu mật khẩu để tiếp tục
            </p>
          )}
        </div>
      </form>
    </div>
  );
};

export default ResetPasswordForm;
