import { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Headphones,
  Radio,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useRegister } from "../hooks/useRegister";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { AnimatedBackground } from "@/components/AmbientBackground";
import {
  AuthBrandLogo,
  AuthInputField,
  PasswordStrengthMeter,
  SocialAuthButtons,
} from "./AuthPrimitives";

const FEATURES = [
  {
    icon: Headphones,
    title: "Âm thanh sắc nét",
    desc: "Phát nhạc mượt mà, tối ưu cho cả web và ứng dụng di động.",
  },
  {
    icon: Radio,
    title: "Phòng nghe chung & Karaoke",
    desc: "Kết nối bạn bè, đồng bộ lời bài hát theo thời gian thực.",
  },
  {
    icon: ShieldCheck,
    title: "Bảo mật tài khoản",
    desc: "Hỗ trợ đăng nhập email, Google và Facebook trên cùng một hồ sơ.",
  },
] as const;

export default function RegisterPage() {
  const {
    form: {
      register,
      formState: { errors, isSubmitting },
    },
    onSubmit,
    showPassword,
    toggleShowPassword,
    isFocused,
    setIsFocused,
    passwordValue,
    confirmPasswordValue,
    isMatch,
  } = useRegister();

  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="min-h-dvh w-full flex bg-background text-foreground font-sans selection:bg-primary/20 overflow-x-hidden">
      {/* --- LEFT COLUMN: Form --- */}
      <div className="w-full lg:w-1/2 relative flex flex-col items-center justify-center py-8 px-4 sm:px-8">
        <AnimatedBackground />

        <div className="relative z-10 w-full max-w-[440px]">
          <div className="relative overflow-hidden bg-card/95 dark:bg-card/85 backdrop-blur-xl border border-border/70 rounded-3xl p-6 sm:p-8 shadow-elevated animate-fade-up">
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent pointer-events-none"
              aria-hidden="true"
            />

            <div className="mb-6 text-center lg:text-left">
              <div className="flex justify-center lg:hidden mb-4">
                <AuthBrandLogo size="sm" />
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold mb-2 tracking-tight text-foreground">
                Tạo tài khoản
              </h1>
              <p className="text-muted-foreground text-sm">
                Bắt đầu trải nghiệm âm nhạc cá nhân hóa trên TVP Music.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-3.5">
              <AuthInputField
                id="register-fullName"
                icon={User}
                autoComplete="name"
                placeholder="Tên đầy đủ"
                error={!!errors.fullName}
                errorMessage={errors.fullName?.message}
                {...register("fullName")}
              />

              <AuthInputField
                id="register-email"
                icon={Mail}
                type="email"
                autoComplete="email"
                placeholder="Email của bạn"
                error={!!errors.email}
                errorMessage={errors.email?.message}
                {...register("email")}
              />

              <AuthInputField
                id="register-password"
                icon={Lock}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Mật khẩu"
                error={!!errors.password}
                errorMessage={errors.password?.message}
                rightSlot={
                  <button
                    type="button"
                    onClick={toggleShowPassword}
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
                id="register-confirmPassword"
                icon={Lock}
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Xác nhận mật khẩu"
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
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-2xl font-semibold"
                >
                  {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
                </Button>
              </div>
            </form>

            <SocialAuthButtons showDivider dividerText="Hoặc đăng ký với" />

            <div className="mt-6 text-center text-sm">
              <p className="text-muted-foreground">
                Bạn đã có tài khoản?{" "}
                <Link
                  to="/login"
                  className="text-primary font-semibold hover:underline underline-offset-4 transition-all ml-1"
                >
                  Đăng nhập
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* --- RIGHT COLUMN: Desktop Brand Stage --- */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 overflow-hidden border-l border-border/50 media-stage z-10">
        <div className="absolute inset-0 z-0">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=2070&auto=format&fit=crop"
            alt="TVP Music Experience"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 media-scrim-bottom" />
          <div className="absolute inset-0 bg-media-bg/35" />
        </div>

        <div className="relative z-10 flex justify-end">
          <AuthBrandLogo inverted />
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-5xl font-extrabold leading-tight tracking-tight text-media-fg drop-shadow-2xl">
              Nghe. Cảm. <br />
              <span className="text-gradient-aurora">Lan tỏa.</span>
            </h2>
            <p className="text-sm text-media-fg-muted leading-relaxed">
              Một tài khoản duy nhất cho toàn bộ playlist yêu thích, lịch sử nghe, phòng nhạc và ứng dụng Android.
            </p>
          </div>

          <div className="space-y-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="glass-dark rounded-2xl p-4 flex items-start gap-4 border border-media-border/15"
              >
                <div className="size-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-media-fg">{title}</h3>
                  <p className="text-xs text-media-fg-muted mt-0.5 leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs font-medium text-media-fg-muted uppercase tracking-widest">
          © {new Date().getFullYear()} TVP Music
        </div>
      </div>
    </div>
  );
}
