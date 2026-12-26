import React, { useState, useRef, useEffect } from "react";
import { ArrowLeft, RotateCw, Smartphone, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { parseApiError } from "@/utils/apiError";
import { handleError } from "@/utils/handleError";
import authApi from "@/features/auth/api/authApi";
import { login } from "@/features/auth/slice/authSlice";
import type { ApiErrorResponse } from "@/types";
import { useAppDispatch } from "@/store/hooks";
import { Button } from "@/components/ui/button";
import { AuthBrandLogo } from "./AuthPrimitives";

const OtpInput: React.FC<{
  length?: number;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}> = ({ length = 6, value, onChange, disabled }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(timer);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!/^\d*$/.test(val)) return;
    if (val.length <= length) {
      onChange(val);
    }
  };

  return (
    <div
      className="relative w-full max-w-[380px] mx-auto"
      onClick={() => !disabled && inputRef.current?.focus()}
    >
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        disabled={disabled}
        aria-label="Mã xác thực OTP gồm 6 chữ số"
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="absolute inset-0 w-full h-full opacity-0 z-20 cursor-default caret-transparent disabled:cursor-not-allowed"
        value={value}
        onChange={handleChange}
      />
      <div className="flex gap-2 sm:gap-2.5 justify-between w-full pointer-events-none">
        {Array.from({ length }).map((_, index) => {
          const digit = value[index] || "";
          const isFilled = index < value.length;
          const isActive =
            isFocused &&
            (value.length < length
              ? index === value.length
              : index === length - 1);

          return (
            <div
              key={index}
              className={cn(
                "relative flex-1 min-w-0 aspect-[3/4] rounded-2xl border flex items-center justify-center transition-all duration-150",
                "text-xl sm:text-2xl font-bold font-mono tabular-nums",
                isFilled
                  ? "bg-primary/10 border-primary/55 text-foreground"
                  : "bg-surface-1 border-border text-muted-foreground",
                isActive && "border-primary bg-card ring-2 ring-primary/25",
              )}
            >
              {digit}
              {isActive && !isFilled && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-0.5 h-1/2 bg-primary animate-pulse rounded-full" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ResendTimer = ({
  onResend,
  isLoading,
}: {
  onResend: (callback: () => void) => void;
  isLoading: boolean;
}) => {
  const [timeLeft, setTimeLeft] = useState(30);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (timeLeft > 0) {
      const timerId = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearTimeout(timerId);
    }
    setCanResend(true);
  }, [timeLeft]);

  const handleClick = () => {
    onResend(() => {
      setTimeLeft(30);
      setCanResend(false);
    });
  };

  return (
    <div className="mt-5 flex flex-col items-center gap-3">
      {canResend ? (
        <button
          type="button"
          onClick={handleClick}
          disabled={isLoading}
          className="group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-1 hover:bg-surface-2 border border-border transition-colors active:scale-95 disabled:opacity-50"
        >
          <span className="p-1 rounded-full bg-primary/12 text-primary group-hover:bg-primary/20 transition-colors">
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCw className="w-3.5 h-3.5" />
            )}
          </span>
          <span className="text-sm font-semibold text-foreground">
            Nhấn để gửi lại mã
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Gửi lại mã sau</span>
          <span className="font-mono font-semibold text-primary w-[4.5ch] tabular-nums">
            00:{timeLeft.toString().padStart(2, "0")}
          </span>
        </div>
      )}
    </div>
  );
};

interface VerifyOtpFormProps {
  email?: string;
}

const VerifyOtpForm: React.FC<VerifyOtpFormProps> = ({ email }) => {
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const executeVerify = async (codeToVerify: string) => {
    if (!email || codeToVerify.length !== 6) return;

    setIsLoading(true);
    try {
      const res = await authApi.verifyEmail({ email, otp: codeToVerify });

      if (res.data.accessToken) {
        dispatch(
          login({
            accessToken: res.data.accessToken,
            user: res.data.user,
          }),
        );
        toast.success("Xác thực thành công!");
        navigate("/");
      } else {
        toast.success("Đã xác thực! Vui lòng đăng nhập.");
        navigate("/login");
      }
    } catch (error: unknown) {
      const err = error as ApiErrorResponse;
      const parsed = parseApiError(error);
      const msg = err.response?.data?.message || "Lỗi xác thực";

      if (parsed.retryable) {
        toast.error(parsed.message);
      } else if (
        msg.toLowerCase().includes("hết hạn") ||
        msg.toLowerCase().includes("expired")
      ) {
        toast.error("Mã đã hết hạn. Vui lòng gửi lại mã mới.");
        setOtp("");
      } else {
        toast.error(msg || "Mã OTP không đúng. Vui lòng thử lại.");
        setOtp("");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (otp.length === 6) {
      void executeVerify(otp);
    }
  }, [otp]);

  const handleResend = async (resetTimer: () => void) => {
    if (!email) return;
    setResendLoading(true);
    setOtp("");
    try {
      await authApi.resendOtp(email);
      toast.success("Đã gửi mã mới vào email!");
      resetTimer();
    } catch (error: unknown) {
      handleError(error, "Gửi lại thất bại. Thử lại sau.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="animate-fade-up w-full">
      <div className="flex items-center justify-between gap-2 mb-7">
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors group text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5 group-hover:-translate-x-0.5 transition-transform" />
          Trở về
        </button>
        <AuthBrandLogo size="sm" />
      </div>

      <div className="mb-7 text-center sm:text-left">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-4 border border-primary/20">
          <Smartphone className="w-5 h-5 text-primary" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2 tracking-tight text-foreground">
          Xác thực tài khoản
        </h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Chúng tôi đã gửi mã gồm 6 chữ số đến{" "}
          <span className="text-foreground font-semibold break-all">
            {email || "email của bạn"}
          </span>
          . Nhập mã bên dưới để hoàn tất đăng ký.
        </p>
      </div>

      <div className="space-y-6">
        <OtpInput
          length={6}
          value={otp}
          onChange={setOtp}
          disabled={isLoading}
        />

        <Button
          type="button"
          variant="brand"
          size="lg"
          loading={isLoading}
          disabled={isLoading || otp.length < 6}
          onClick={() => void executeVerify(otp)}
          className="w-full h-12 rounded-2xl font-semibold"
        >
          {isLoading ? "Đang xác thực..." : "Xác thực & Tiếp tục"}
        </Button>

        <ResendTimer onResend={handleResend} isLoading={resendLoading} />
      </div>
    </div>
  );
};

export default VerifyOtpForm;
