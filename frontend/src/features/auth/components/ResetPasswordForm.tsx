import { useState, useMemo, useEffect } from "react";
import { Lock, Eye, EyeOff, CheckCircle2, XCircle, AlertTriangle, ArrowLeft, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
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
import { AuthInputField } from "./AuthPrimitives";

// Ánh xạ error code sang thông báo tiếng Việt
const ERROR_CODE_MESSAGES: Record<string, string> = {
  RESET_TOKEN_EXPIRED: "Link đặt lại mật khẩu đã hết hạn (10 phút). Vui lòng gửi lại yêu cầu mới.",
  RESET_TOKEN_INVALID: "Link đặt lại mật khẩu không hợp lệ. Vui lòng kiểm tra lại đường dẫn trong email.",
  SAME_PASSWORD_ERROR: "Mật khẩu mới không được trùng với mật khẩu hiện tại.",
  ACCOUNT_NOT_ACTIVE: "Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ hỗ trợ.",
  ACCOUNT_NOT_FOUND: "Tài khoản không còn tồn tại trong hệ thống.",
};

// --- TOKEN INVALID STATE ---
const TokenInvalidState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div className="animate-fade-up text-center">
    <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-destructive/25">
      <AlertTriangle className="w-10 h-10 text-destructive" />
    </div>
    <h2 className="font-display text-2xl font-bold mb-3 tracking-tight text-foreground">
      Link không hợp lệ
    </h2>
    <p className="text-muted-foreground text-sm mb-8 leading-relaxed max-w-sm mx-auto">
      {message}
    </p>
    <Button
      variant="brand"
      size="lg"
      onClick={onRetry}
      className="w-full max-w-xs mx-auto h-12 rounded-2xl font-semibold"
    >
      Gửi lại yêu cầu đặt lại mật khẩu
    </Button>
  </div>
);

// --- SUCCESS STATE ---
const SuccessState = ({ countdown }: { countdown: number }) => (
  <div className="animate-fade-up text-center">
    <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-success/25">
      <ShieldCheck className="w-10 h-10 text-success" />
    </div>
    <h2 className="font-display text-2xl font-bold mb-3 tracking-tight text-foreground">
      Đặt lại mật khẩu thành công!
    </h2>
    <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
      Mật khẩu mới của bạn đã được cập nhật. Toàn bộ phiên đăng nhập cũ đã bị thu hồi để bảo mật tài khoản.
    </p>
    <p className="text-muted-foreground text-xs">
      Tự động chuyển về trang đăng nhập sau{" "}
      <span className="text-foreground font-bold tabular-nums">{countdown}s</span>...
    </p>
  </div>
);

// --- MAIN COMPONENT ---

const ResetPasswordForm = () => {
  const { token } = useParams(); // Lấy token từ URL (/reset-password/:token)
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // States
  const [pageState, setPageState] = useState<"form" | "invalid" | "success">("form");
  const [invalidMessage, setInvalidMessage] = useState("");
  const [countdown, setCountdown] = useState(5);

  // 1. Kiểm tra token ngay khi component mount
  useEffect(() => {
    if (!token || token.trim().length < 10) {
      setInvalidMessage(
        "Link đặt lại mật khẩu không hợp lệ hoặc đã bị thay đổi. Vui lòng yêu cầu gửi lại email.",
      );
      setPageState("invalid");
    }
  }, [token]);

  // 2. Countdown và redirect sau khi thành công
  useEffect(() => {
    if (pageState !== "success") return;
    if (countdown <= 0) {
      navigate("/login", { replace: true });
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [pageState, countdown, navigate]);

  // 3. Setup Form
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

  // 4. Logic Check Strength
  const requirementsStatus = useMemo(() => {
    return PASSWORD_REQUIREMENTS.map((req) => ({
      ...req,
      met: req.regex.test(passwordValue || ""),
    }));
  }, [passwordValue]);

  const strengthScore = requirementsStatus.filter((r) => r.met).length;

  const getStrengthColor = () => {
    if (strengthScore === 0) return "text-muted-foreground";
    if (strengthScore <= 2) return "text-destructive";
    if (strengthScore === 3) return "text-warning";
    return "text-success";
  };

  const getStrengthBarColor = () => {
    if (strengthScore <= 2) return "bg-destructive";
    if (strengthScore === 3) return "bg-warning";
    return "bg-success";
  };

  // 5. Submit Handler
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

      if (errorCode === "RESET_TOKEN_EXPIRED" || errorCode === "RESET_TOKEN_INVALID") {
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

  // --- RENDER STATES ---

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

  // --- FORM VIEW ---
  return (
    <div className="animate-fade-up">
      <button
        onClick={() => navigate("/forgot-password")}
        className="flex items-center text-muted-foreground hover:text-foreground mb-8 transition-colors group text-sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />{" "}
        Gửi lại yêu cầu
      </button>

      <div className="mb-8 text-center lg:text-left">
        <h1 className="font-display text-3xl font-bold mb-3 tracking-tight text-foreground">
          Đặt lại mật khẩu
        </h1>
        <p className="text-muted-foreground text-sm">
          Tạo mật khẩu mới mạnh hơn cho tài khoản của bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="relative">
          <AuthInputField
            id="password"
            label="Mật khẩu mới"
            icon={Lock}
            type={showPassword ? "text" : "password"}
            className="pr-16"
            error={!!errors.password}
            {...register("password")}
            onFocus={() => setIsFocused(true)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            className={cn(
              "absolute top-3.5 text-muted-foreground hover:text-foreground transition-colors z-20 outline-none",
              errors.password ? "right-10" : "right-4",
            )}
          >
            {showPassword ? (
              <EyeOff className="w-5 h-5" />
            ) : (
              <Eye className="w-5 h-5" />
            )}
          </button>
          {errors.password && (
            <p className="text-destructive text-xs mt-2 ml-2">{errors.password.message}</p>
          )}
        </div>

        {/* Strength Meter */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-300 ease-in-out bg-surface-2/80 border border-border/50 rounded-2xl",
            isFocused || passwordValue
              ? "max-h-[300px] opacity-100 p-3"
              : "max-h-0 opacity-0 p-0 border-transparent",
          )}
        >
          <div className="flex justify-between items-center mb-2 px-1">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Độ mạnh
            </span>
            <span
              className={cn(
                "text-[10px] font-bold uppercase transition-colors duration-300",
                getStrengthColor(),
              )}
            >
              {strengthScore <= 2
                ? "Yếu"
                : strengthScore === 3
                  ? "Trung bình"
                  : "Mạnh"}
            </span>
          </div>

          <div className="flex gap-1 h-1 mb-3 w-full bg-muted rounded-full overflow-hidden">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={cn(
                  "flex-1 transition-all duration-300 ease-out",
                  strengthScore >= step ? getStrengthBarColor() : "bg-transparent",
                )}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {requirementsStatus.map((req) => (
              <div
                key={req.id}
                className="flex items-center gap-2 text-xs transition-colors duration-200"
              >
                {req.met ? (
                  <CheckCircle2 className="w-3 h-3 text-success shrink-0" />
                ) : (
                  <div className="w-3 h-3 rounded-full border border-border-strong shrink-0" />
                )}
                <span className={req.met ? "text-foreground" : "text-muted-foreground"}>
                  {req.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Confirm Password */}
        <div className="relative">
          <AuthInputField
            id="confirmPassword"
            label="Xác nhận mật khẩu"
            icon={Lock}
            type={showConfirm ? "text" : "password"}
            className="pr-20"
            error={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            aria-label={showConfirm ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            className={cn(
              "absolute top-3.5 text-muted-foreground hover:text-foreground transition-colors z-20 outline-none",
              errors.confirmPassword ? "right-10" : "right-4",
            )}
          >
            {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
          {confirmPasswordValue.length > 0 && !errors.confirmPassword && (
            <div className="absolute right-12 top-4">
              {passwordValue === confirmPasswordValue ? (
                <CheckCircle2 className="w-4 h-4 text-success" />
              ) : (
                <XCircle className="w-4 h-4 text-destructive" />
              )}
            </div>
          )}
          {errors.confirmPassword && (
            <p className="text-destructive text-xs mt-2 ml-2">{errors.confirmPassword.message}</p>
          )}
        </div>

        {/* Submit Button */}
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
