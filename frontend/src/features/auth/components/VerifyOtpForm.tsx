import React, { useState, useRef, useEffect } from "react";
import { ArrowLeft, RotateCw, Smartphone, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { parseApiError } from "@/utils/apiError";
import { handleError } from "@/utils/handleError";

// Logic Imports
import authApi from "@/features/auth/api/authApi";
import { login } from "@/features/auth/slice/authSlice";
import type { ApiErrorResponse } from "@/types";
import { useAppDispatch } from "@/store/hooks";
import { Button } from "@/components/ui/button";

// ============================================================================
// 2. COMPONENT OTP INPUT (CONTROLLED)
// ============================================================================
const OtpInput: React.FC<{
  length?: number;
  value: string; // Nhận value từ cha
  onChange: (val: string) => void; // Báo cho cha khi đổi
  disabled?: boolean;
}> = ({ length = 6, value, onChange, disabled }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto focus khi vào trang
  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!/^\d*$/.test(val)) return; // Chỉ cho nhập số
    if (val.length <= length) {
      onChange(val);
    }
  };

  return (
    <div
      className="relative w-full max-w-[400px] mx-auto"
      onClick={() => !disabled && inputRef.current?.focus()}
    >
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        disabled={disabled}
        className="absolute inset-0 w-full h-full opacity-0 z-20 cursor-default caret-transparent disabled:cursor-not-allowed"
        value={value}
        onChange={handleChange}
      />
      <div className="flex gap-2 justify-between w-full pointer-events-none">
        {Array.from({ length }).map((_, index) => {
          const digit = value[index] || "";
          // Active là ô đang nhập HOẶC ô cuối cùng nếu đã full
          const isActive =
            value.length < length
              ? index === value.length
              : index === length - 1 &&
              document.activeElement === inputRef.current;

          const isFilled = index < value.length;

          return (
            <div
              key={index}
              className="relative group flex-1 min-w-0 aspect-[3/4]"
            >
              <div
                className={cn(
                  "absolute -inset-0.5 bg-gradient-to-r from-primary/40 to-wave-2/40 rounded-xl blur transition-opacity duration-300",
                  isActive ? "opacity-100" : "opacity-0",
                )}
              />
              <div
                className={cn(
                  "relative w-full h-full rounded-xl border flex items-center justify-center transition-all duration-200 backdrop-blur-sm",
                  "text-lg sm:text-2xl font-bold font-mono",
                  isFilled
                    ? "bg-primary/10 border-primary/50 text-foreground shadow-glow-xs"
                    : "bg-surface-1 border-border text-muted-foreground",
                  isActive &&
                  "border-ring bg-surface-2 ring-1 ring-ring/40",
                )}
              >
                {digit}
                {isActive && !isFilled && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-0.5 h-1/2 bg-primary animate-pulse rounded-full" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. COMPONENT RESEND TIMER
// ============================================================================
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
      const timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timerId);
    } else {
      setCanResend(true);
    }
  }, [timeLeft]);

  const handleClick = () => {
    // Gọi hàm resend từ cha, truyền callback reset vào
    onResend(() => {
      setTimeLeft(30); // Reset về 30s
      setCanResend(false); // Disable nút
    });
  };

  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      {canResend ? (
        <button
          onClick={handleClick}
          disabled={isLoading}
          className="group flex items-center gap-2 px-4 py-2 rounded-full bg-surface-2 hover:bg-accent border border-border transition-all active:scale-95 disabled:opacity-50"
        >
          <div className="p-1 rounded-full bg-primary/15 text-primary group-hover:bg-primary/25 transition-colors">
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCw className="w-4 h-4" />
            )}
          </div>
          <span className="text-sm font-medium text-foreground">
            Nhấn để gửi lại mã
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Gửi lại mã sau</span>
          <span className="font-mono font-medium text-primary w-[4ch] tabular-nums">
            00:{timeLeft.toString().padStart(2, "0")}
          </span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. MAIN FORM COMPONENT
// ============================================================================

interface VerifyOtpFormProps {
  email?: string;
}

const VerifyOtpForm: React.FC<VerifyOtpFormProps> = ({ email }) => {
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // --- LOGIC 1: HÀM VERIFY CHÍNH ---
  const executeVerify = async (codeToVerify: string) => {
    if (!email) return;
    if (codeToVerify.length !== 6) return; // Chặn nếu chưa đủ số

    setIsLoading(true);

    try {
      const res = await authApi.verifyEmail({ email, otp: codeToVerify });

      // Nếu có token -> Login luôn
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

      // Lỗi tạm thời (mạng, timeout, rate limit, máy chủ): giữ nguyên mã OTP để thử lại
      if (parsed.retryable) {
        toast.error(parsed.message);
      } else if (
        msg.toLowerCase().includes("hết hạn") ||
        msg.toLowerCase().includes("expired")
      ) {
        toast.error("Mã đã hết hạn. Vui lòng gửi lại mã mới.");
        setOtp(""); // Xóa trắng để nhập lại
      } else {
        toast.error(msg || "Mã OTP không đúng. Vui lòng thử lại.");
        setOtp(""); // Xóa trắng để nhập lại
      }
    } finally {
      setIsLoading(false);
    }
  };

  // --- LOGIC 2: AUTO SUBMIT KHI ĐỦ 6 SỐ ---
  useEffect(() => {
    if (otp.length === 6) {
      executeVerify(otp);
    }
  }, [otp]);

  // --- LOGIC 3: GỬI LẠI MÃ ---
  const handleResend = async (resetTimer: () => void) => {
    if (!email) return;
    setResendLoading(true);
    setOtp(""); // Xóa ô nhập liệu cũ tránh nhầm lẫn

    try {
      await authApi.resendOtp(email);
      toast.success("Đã gửi mã mới vào email!");
      resetTimer(); // Chỉ reset đồng hồ khi gửi thành công
    } catch (error: unknown) {
      handleError(error, "Gửi lại thất bại. Thử lại sau.");
    } finally {
      setResendLoading(false);
    }
  };



  return (
    <div className="animate-fade-up w-full flex flex-col h-full sm:h-auto min-h-[60vh] sm:min-h-0">
      <button
        onClick={() => navigate("/login")}
        className="flex items-center text-muted-foreground hover:text-foreground mb-6 sm:mb-8 transition-colors group shrink-0 text-sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
        Trở về
      </button>

      <div className="mb-8 text-center lg:text-left shrink-0">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4 border border-primary/20 lg:hidden">
          <Smartphone className="w-6 h-6 text-primary" />
        </div>
        <h1 className="font-display text-3xl font-bold mb-3 tracking-tight text-foreground">
          Xác thực tài khoản
        </h1>
        <p className="text-muted-foreground text-sm">
          Chúng tôi đã gửi mã gồm 6 chữ số đến{" "}
          <span className="text-foreground font-medium">
            {email || "your email"}
          </span>
          .
          <br className="hidden sm:block" /> Nhập mã dưới đây để xác nhận tài khoản của bạn.
        </p>
      </div>

      <div className="space-y-8 flex-1 flex flex-col justify-center sm:block sm:flex-none">
        <div className="flex justify-center w-full">
          <OtpInput
            length={6}
            value={otp}
            onChange={setOtp}
            disabled={isLoading}
          />
        </div>

        <div className="pt-2">
          <Button
            type="button"
            variant="brand"
            size="lg"
            loading={isLoading}
            disabled={isLoading || otp.length < 6}
            onClick={() => executeVerify(otp)}
            className="w-full h-12 rounded-2xl font-semibold"
          >
            {isLoading ? "Xác thực..." : "Xác thực & Tiếp tục"}
          </Button>
        </div>

        <div className="pb-4 sm:pb-0">
          <ResendTimer onResend={handleResend} isLoading={resendLoading} />
        </div>
      </div>
    </div>
  );
};

export default VerifyOtpForm;
