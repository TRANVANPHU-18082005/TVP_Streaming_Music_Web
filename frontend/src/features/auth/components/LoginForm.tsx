import React from "react";
import { Mail, Lock, Eye, EyeOff, Check, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useLogin } from "../hooks/useLogin";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { AnimatedBackground } from "@/components/AmbientBackground";
import {
  AuthBrandLogo,
  AuthInputField,
  SocialAuthButtons,
  TVP_BRAND_LOGO_URL,
} from "./AuthPrimitives";
import type { SocialAuthProvider } from "../utils/socialAuth";

const Checkbox: React.FC<{
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ id, label, checked, onChange }) => (
  <div className="flex items-center gap-2.5">
    <button
      type="button"
      id={id}
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "w-5 h-5 rounded-lg border flex items-center justify-center transition-all duration-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        checked
          ? "bg-primary border-primary text-primary-foreground shadow-glow-xs"
          : "border-border bg-surface-1 hover:border-border-strong",
      )}
    >
      {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
    </button>
    <label
      htmlFor={id}
      className="text-xs sm:text-sm text-muted-foreground select-none cursor-pointer hover:text-foreground transition-colors"
    >
      {label}
    </label>
  </div>
);

const MusicBars: React.FC = () => (
  <div className="eq-bars eq-bars--thin h-4 mb-0.5" aria-hidden="true">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="eq-bar" />
    ))}
  </div>
);

export default function LoginForm() {
  const {
    form,
    onSubmit,
    showPassword,
    toggleShowPassword,
    requiredProviders,
    resetRequiredProviders,
  } = useLogin();

  const {
    register,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = form;

  const rememberMe = watch("rememberMe");
  const socialRequiredProviders = requiredProviders.filter(
    (p): p is SocialAuthProvider => p === "google" || p === "facebook",
  );

  return (
    <div className="min-h-dvh w-full flex bg-background text-foreground font-sans selection:bg-primary/20 overflow-x-hidden">
      {/* --- LEFT COLUMN: Desktop Media Stage --- */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 overflow-hidden border-r border-border/50 media-stage z-10">
        <div className="absolute inset-0 z-0">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=2070&auto=format&fit=crop"
            alt="TVP Music Stage"
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 media-scrim-bottom" />
          <div className="absolute inset-0 bg-media-bg/30" />
        </div>

        <div className="relative z-10">
          <AuthBrandLogo inverted />
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="mb-8 space-y-3">
            <h1 className="font-display text-6xl font-extrabold leading-none tracking-tight text-media-fg drop-shadow-2xl">
              Midnight <br />
              <span className="text-gradient-aurora">Echoes</span>
            </h1>
            <p className="text-sm text-media-fg-muted max-w-md leading-relaxed">
              Nghe nhạc chất lượng cao, đồng bộ playlist, phòng nghe chung và phát nền không gián đoạn trên mọi thiết bị.
            </p>
          </div>

          <div className="glass-dark rounded-2xl overflow-hidden shadow-elevated border border-media-border/15">
            <div className="p-5 flex items-center gap-5">
              <div className="relative h-20 w-20 shrink-0">
                <div className="absolute inset-0 vinyl-disc animate-vinyl-slow flex items-center justify-center overflow-hidden p-3">
                  <Avatar className="size-full rounded-full bg-media-surface">
                    <AvatarImage
                      src={TVP_BRAND_LOGO_URL}
                      alt="TVP Music"
                      className="object-cover p-1"
                    />
                    <AvatarFallback className="font-bold text-primary">
                      TVP
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-lg text-media-fg truncate">
                      Passion of the Night
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <MusicBars />
                      <p className="text-sm text-primary font-medium">
                        Đang phát
                      </p>
                    </div>
                  </div>
                  <div className="text-xs text-media-fg-muted font-mono mt-1 shrink-0 tabular-nums">
                    3:42
                  </div>
                </div>
              </div>
            </div>
            <div className="h-1 w-full bg-media-border/15 overflow-hidden">
              <div className="h-full w-2/5 gradient-wave shadow-glow-xs" />
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs font-medium text-media-fg-muted uppercase tracking-widest">
          © {new Date().getFullYear()} TVP Music
        </div>
      </div>

      {/* --- RIGHT COLUMN: Login Form --- */}
      <div className="w-full lg:w-1/2 relative flex flex-col items-center justify-center py-8 px-4 sm:px-8">
        <AnimatedBackground />

        <div className="relative z-10 w-full max-w-[440px]">
          <div className="relative overflow-hidden bg-card/95 dark:bg-card/85 backdrop-blur-xl border border-border/70 rounded-3xl p-6 sm:p-8 shadow-elevated animate-fade-up">
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent pointer-events-none"
              aria-hidden="true"
            />

            {/* Header */}
            <div className="mb-7 text-center lg:text-left">
              <div className="flex justify-center lg:hidden mb-4">
                <AuthBrandLogo size="sm" />
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold mb-2 tracking-tight text-foreground">
                Chào mừng trở lại
              </h1>
              <p className="text-muted-foreground text-sm">
                Đăng nhập để tiếp tục hành trình âm nhạc của bạn.
              </p>
            </div>

            {/* LOGIN METHOD REQUIRED BANNER */}
            {socialRequiredProviders.length > 0 ? (
              <div className="bg-primary/10 border border-primary/25 rounded-2xl p-5 mb-2 animate-fade-in">
                <div className="flex items-start gap-3 mb-4">
                  <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-foreground font-bold text-sm sm:text-base mb-1">
                      Phương thức đăng nhập khác
                    </h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Tài khoản này được liên kết với mạng xã hội. Vui lòng tiếp tục bằng phương thức bên dưới:
                    </p>
                  </div>
                </div>

                <SocialAuthButtons
                  providers={socialRequiredProviders}
                  stacked
                />

                <button
                  type="button"
                  onClick={resetRequiredProviders}
                  className="w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground pt-4 transition-colors"
                >
                  ← Thử đăng nhập bằng tài khoản khác
                </button>
              </div>
            ) : (
              <>
                <form onSubmit={onSubmit} className="space-y-4">
                  <AuthInputField
                    id="login-email"
                    icon={Mail}
                    type="email"
                    autoComplete="email"
                    placeholder="Email của bạn"
                    error={!!errors.email}
                    errorMessage={errors.email?.message}
                    {...register("email")}
                  />

                  <div className="space-y-3">
                    <AuthInputField
                      id="login-password"
                      icon={Lock}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Mật khẩu"
                      error={!!errors.password}
                      errorMessage={errors.password?.message}
                      rightSlot={
                        <button
                          type="button"
                          onClick={toggleShowPassword}
                          aria-label={
                            showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                          }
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
                    />

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <Checkbox
                        id="remember"
                        label="Ghi nhớ đăng nhập"
                        checked={!!rememberMe}
                        onChange={(checked) => setValue("rememberMe", checked)}
                      />
                      <Link
                        to="/forgot-password"
                        className="text-xs font-semibold text-primary hover:underline underline-offset-4 transition-colors shrink-0"
                      >
                        Quên mật khẩu?
                      </Link>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="brand"
                      size="lg"
                      loading={isSubmitting}
                      disabled={isSubmitting}
                      className="w-full h-12 rounded-2xl font-semibold"
                    >
                      {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
                    </Button>
                  </div>
                </form>

                <SocialAuthButtons showDivider />
              </>
            )}

            <div className="mt-6 text-center text-sm">
              <p className="text-muted-foreground">
                Chưa có tài khoản?{" "}
                <Link
                  to="/register"
                  className="text-primary font-semibold hover:underline underline-offset-4 transition-all ml-1"
                >
                  Đăng ký ngay
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
