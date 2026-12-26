import React, { memo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { FaFacebook } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/AmbientBackground";
import { PASSWORD_REQUIREMENTS } from "@/config/constants";
import {
  startSocialAuth,
  type SocialAuthProvider,
} from "@/features/auth/utils/socialAuth";
import { cn } from "@/lib/utils";

export const TVP_BRAND_LOGO_URL =
  "https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png";

// ============================================================================
// 1. BRAND LOGO
// ============================================================================

export interface AuthBrandLogoProps {
  inverted?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export const AuthBrandLogo = memo(
  ({ inverted = false, size = "md", className }: AuthBrandLogoProps) => (
    <Link
      to="/"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0",
        className,
      )}
      aria-label="TVP Music — Về trang chủ"
    >
      <div
        className={cn(
          "relative flex items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 shrink-0",
          size === "sm" ? "size-9" : "size-10",
          inverted
            ? "bg-primary/25 border-primary/40 shadow-glow-xs"
            : "bg-primary/10 border-primary/20 shadow-sm",
        )}
      >
        <Avatar className="size-full rounded-xl">
          <AvatarImage
            src={TVP_BRAND_LOGO_URL}
            alt="TVP Music"
            className="object-cover p-1"
          />
          <AvatarFallback className="bg-transparent font-black text-primary text-xs">
            TVP
          </AvatarFallback>
        </Avatar>
      </div>
      <span
        className={cn(
          "font-display font-extrabold tracking-tight leading-none select-none",
          size === "sm" ? "text-xl" : "text-2xl",
          inverted ? "text-media-fg" : "text-foreground",
        )}
      >
        TVP Music<span className="text-primary">.</span>
      </span>
    </Link>
  ),
);
AuthBrandLogo.displayName = "AuthBrandLogo";

// ============================================================================
// 2. AUTH SHELL (Centered card for Forgot / Reset / OTP / Force Change)
// ============================================================================

export interface AuthShellProps {
  children: React.ReactNode;
  className?: string;
  cardClassName?: string;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  children,
  className,
  cardClassName,
}) => (
  <div
    className={cn(
      "min-h-dvh w-full flex flex-col items-center justify-center bg-background text-foreground font-sans selection:bg-primary/20 overflow-x-hidden relative py-8 px-4 sm:px-6",
      className,
    )}
  >
    <AnimatedBackground />
    <div className="relative z-10 w-full max-w-[460px]">
      <div
        className={cn(
          "relative overflow-hidden bg-card/95 dark:bg-card/85 backdrop-blur-xl border border-border/70 rounded-3xl p-6 sm:p-8 shadow-elevated animate-fade-up",
          cardClassName,
        )}
      >
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        {children}
      </div>
    </div>
  </div>
);

// ============================================================================
// 3. AUTH INPUT FIELD (Token-native, flex rightSlot, optional label & error)
// ============================================================================

export interface AuthInputFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  icon: React.ElementType;
  label?: string;
  error?: boolean;
  errorMessage?: string;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const AuthInputField = React.forwardRef<
  HTMLInputElement,
  AuthInputFieldProps
>(
  (
    {
      icon: Icon,
      className,
      containerClassName,
      label,
      id,
      placeholder,
      error,
      errorMessage,
      rightSlot,
      ...props
    },
    ref,
  ) => {
    const hasError = Boolean(error || errorMessage);

    return (
      <div className={cn("w-full space-y-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={id}
            className="block text-xs font-semibold text-foreground/85 px-1"
          >
            {label}
          </label>
        )}
        <div
          className={cn(
            "group relative flex items-center w-full h-12 rounded-2xl border bg-surface-1 transition-[background-color,border-color,box-shadow] duration-200",
            "hover:bg-surface-2/70 focus-within:bg-card",
            hasError
              ? "border-destructive/70 focus-within:border-destructive focus-within:ring-2 focus-within:ring-destructive/20"
              : "border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
          )}
        >
          <span
            className={cn(
              "pl-4 pr-2.5 flex items-center justify-center shrink-0 pointer-events-none transition-colors duration-200",
              hasError
                ? "text-destructive"
                : "text-muted-foreground group-focus-within:text-primary",
            )}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>

          <input
            ref={ref}
            id={id}
            placeholder={placeholder ?? label}
            aria-invalid={hasError || undefined}
            className={cn(
              "flex-1 min-w-0 h-full bg-transparent outline-none text-sm font-medium text-foreground placeholder:text-muted-foreground/70 pr-3 disabled:cursor-not-allowed disabled:opacity-60",
              className,
            )}
            {...props}
          />

          {(rightSlot || hasError) && (
            <div className="pr-3 flex items-center gap-1.5 shrink-0">
              {rightSlot}
              {hasError && (
                <AlertCircle
                  className="w-4 h-4 text-destructive shrink-0 pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </div>
          )}
        </div>
        {errorMessage && (
          <p className="text-destructive text-xs px-1.5 leading-snug">
            {errorMessage}
          </p>
        )}
      </div>
    );
  },
);
AuthInputField.displayName = "AuthInputField";

// ============================================================================
// 4. PASSWORD STRENGTH METER (Shared across Register, Reset, Force Change)
// ============================================================================

export interface PasswordStrengthMeterProps {
  password: string;
  visible?: boolean;
  className?: string;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  password,
  visible = true,
  className,
}) => {
  const requirementsStatus = PASSWORD_REQUIREMENTS.map((req) => ({
    ...req,
    met: req.regex.test(password || ""),
  }));
  const strengthScore = requirementsStatus.filter((r) => r.met).length;

  const strengthMeta =
    strengthScore === 0
      ? {
          label: "Nhập mật khẩu",
          textClass: "text-muted-foreground",
          barClass: "bg-muted-foreground/40",
        }
      : strengthScore <= 2
        ? {
            label: "Yếu",
            textClass: "text-destructive",
            barClass: "bg-destructive",
          }
        : strengthScore === 3
          ? {
              label: "Trung bình",
              textClass: "text-warning",
              barClass: "bg-warning",
            }
          : {
              label: "Mạnh",
              textClass: "text-success",
              barClass: "bg-success",
            };

  return (
    <div
      className={cn(
        "overflow-hidden transition-all duration-300 ease-in-out rounded-2xl border",
        visible
          ? "max-h-[260px] opacity-100 p-3.5 bg-surface-2/80 border-border/70"
          : "max-h-0 opacity-0 p-0 border-transparent pointer-events-none",
        className,
      )}
    >
      <div className="flex justify-between items-center mb-2">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Độ mạnh mật khẩu
        </span>
        <span
          className={cn(
            "text-[11px] font-bold uppercase tracking-wide transition-colors duration-200",
            strengthMeta.textClass,
          )}
        >
          {strengthMeta.label}
        </span>
      </div>

      <div className="flex gap-1.5 h-1.5 mb-3 w-full bg-muted rounded-full overflow-hidden">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              "flex-1 rounded-full transition-colors duration-300",
              strengthScore >= step ? strengthMeta.barClass : "bg-transparent",
            )}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {requirementsStatus.map((req) => (
          <div key={req.id} className="flex items-center gap-2 text-xs">
            {req.met ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
            ) : (
              <div className="w-3.5 h-3.5 rounded-full border border-border-strong shrink-0" />
            )}
            <span
              className={req.met ? "text-foreground" : "text-muted-foreground"}
            >
              {req.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 5. SOCIAL AUTH BUTTONS (Uses Capacitor Browser on native, redirect on web)
// ============================================================================

export interface SocialAuthButtonsProps {
  providers?: SocialAuthProvider[];
  showDivider?: boolean;
  dividerText?: string;
  stacked?: boolean;
  className?: string;
}

export const SocialAuthButtons: React.FC<SocialAuthButtonsProps> = ({
  providers = ["facebook", "google"],
  showDivider = false,
  dividerText = "Hoặc tiếp tục với",
  stacked = false,
  className,
}) => {
  const [activeProvider, setActiveProvider] =
    useState<SocialAuthProvider | null>(null);

  const handleSocialLogin = async (provider: SocialAuthProvider) => {
    setActiveProvider(provider);
    try {
      await startSocialAuth(provider);
    } catch {
      toast.error(
        `Không thể mở trang xác thực ${provider === "google" ? "Google" : "Facebook"}.`,
      );
    } finally {
      window.setTimeout(() => setActiveProvider(null), 1200);
    }
  };

  if (providers.length === 0) return null;

  return (
    <div className={cn("w-full", className)}>
      {showDivider && (
        <div className="flex items-center gap-3 my-5">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold shrink-0">
            {dividerText}
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>
      )}

      <div
        className={cn(
          stacked ? "flex flex-col gap-3" : "grid grid-cols-2 gap-3",
        )}
      >
        {providers.includes("facebook") && (
          <Button
            type="button"
            variant="outline"
            disabled={activeProvider !== null}
            onClick={() => void handleSocialLogin("facebook")}
            className={cn(
              "w-full h-11 rounded-2xl bg-surface-1 hover:bg-surface-2 border-border hover:border-border-strong font-semibold text-foreground",
              stacked && "h-12",
            )}
          >
            {activeProvider === "facebook" ? (
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            ) : (
              <FaFacebook className="w-4 h-4 text-info shrink-0" />
            )}
            <span>{stacked ? "Tiếp tục với Facebook" : "Facebook"}</span>
          </Button>
        )}

        {providers.includes("google") && (
          <Button
            type="button"
            variant={stacked ? "brand" : "outline"}
            disabled={activeProvider !== null}
            onClick={() => void handleSocialLogin("google")}
            className={cn(
              "w-full h-11 rounded-2xl font-semibold",
              !stacked &&
                "bg-surface-1 hover:bg-surface-2 border-border hover:border-border-strong text-foreground",
              stacked && "h-12",
            )}
          >
            {activeProvider === "google" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FcGoogle className="w-4 h-4 shrink-0" />
            )}
            <span>{stacked ? "Tiếp tục với Google" : "Google"}</span>
          </Button>
        )}
      </div>
    </div>
  );
};
