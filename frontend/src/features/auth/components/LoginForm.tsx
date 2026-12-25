import React from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
} from "lucide-react";
import { FaFacebook } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

// Import Hook vừa tạo
import { useLogin } from "../hooks/useLogin";
import Avatar, { AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { env } from "@/config/env";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { AnimatedBackground } from "@/components/AmbientBackground";
import { AuthInputField } from "./AuthPrimitives";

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
      onClick={() => onChange(!checked)}
      className={cn(
        "w-5 h-5 rounded-lg border flex items-center justify-center transition-all duration-200 shrink-0",
        checked
          ? "bg-primary border-primary text-primary-foreground shadow-glow-xs"
          : "border-border bg-surface-1 hover:border-border-strong",
      )}
    >
      {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
    </button>
    <label
      htmlFor={id}
      className="text-xs md:text-sm text-muted-foreground select-none cursor-pointer hover:text-foreground transition-colors"
      onClick={() => onChange(!checked)}
    >
      {label}
    </label>
  </div>
);

const MusicBars: React.FC = () => (
  <div className="eq-bars eq-bars--thin h-4 mb-1">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="eq-bar" />
    ))}
  </div>
);

// ============================================================================
// MAIN COMPONENT (Sạch sẽ nhờ Custom Hook)
// ============================================================================

export default function LoginForm() {
  // 1. Gọi Hook
  const { form, onSubmit, showPassword, toggleShowPassword, requiredProviders, resetRequiredProviders } = useLogin();

  // Destructuring các giá trị cần dùng từ form
  const {
    register,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = form;

  // Watch giá trị checkbox
  const rememberMe = watch("rememberMe");

  return (
    <div className="min-h-screen w-full flex bg-background bg-mesh-brand text-foreground font-sans selection:bg-primary/20 overflow-hidden">
      {/* --- LEFT COLUMN: Visuals (Media Stage) --- */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 overflow-hidden border-r border-border/50 media-stage z-10">
        <div className="absolute inset-0 z-0">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=2070&auto=format&fit=crop"
            alt="Music Background"
            className="w-full h-full object-cover opacity-50 transition-transform duration-[40s] hover:scale-110 ease-linear"
          />
          <div className="absolute inset-0 media-scrim-bottom" />
          <div className="absolute inset-0 bg-media-bg/25" />
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <Link
            to="/"
            className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
          >
            <div className="relative flex size-10 items-center justify-center rounded-xl bg-primary/20 border border-primary/30 shadow-sm transition-transform duration-300 group-hover:scale-105">
              <Avatar className="size-full rounded-xl">
                <AvatarImage
                  src="https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png"
                  alt="Logo"
                  className="object-cover p-1"
                />
                <AvatarFallback className="bg-transparent font-bold text-primary">
                  TVP
                </AvatarFallback>
              </Avatar>
            </div>
          </Link>
          <span className="font-display text-2xl font-bold tracking-tight text-media-fg">
            TVP MUSIC
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="mb-8 space-y-4">
            <h1 className="font-display text-6xl font-extrabold leading-none tracking-tight text-media-fg drop-shadow-2xl">
              Midnight <br />
              <span className="text-gradient-aurora">Echoes</span>
            </h1>
          </div>

          <div className="glass-dark rounded-2xl p-0 overflow-hidden shadow-elevated group">
            <div className="p-5 flex items-center gap-5">
              <div className="relative h-20 w-20 shrink-0">
                <div className="absolute inset-0 vinyl-disc animate-vinyl-slow flex items-center justify-center overflow-hidden p-3">
                  <Avatar className="size-full rounded-full bg-card">
                    <AvatarImage
                      src="https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png"
                      alt="Logo"
                      className="object-cover p-1"
                    />
                    <AvatarFallback className="font-bold text-primary">
                      TVP
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <div>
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
                  <div className="text-xs text-media-fg-muted font-mono mt-1">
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
          © 2026 TVP MUSIC Inc.
        </div>
      </div>

      {/* --- RIGHT COLUMN: Login Form --- */}
      <div className="w-full lg:w-1/2 relative flex items-center justify-center overflow-hidden">
        <AnimatedBackground />

        <div className="relative z-10 w-full max-w-[480px] p-6 sm:p-10">
          <div className="glass-frosted border border-border/60 rounded-3xl p-6 sm:p-8 shadow-elevated animate-fade-up">
            {/* Header */}
            <div className="mb-8 text-center lg:text-left">
              <div className="relative z-10 flex items-center justify-center lg:justify-start gap-3 mb-3">
                <Link
                  to="/"
                  className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                >
                  <div className="relative flex size-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 shadow-sm transition-transform duration-300 group-hover:scale-105">
                    <Avatar className="size-full rounded-xl">
                      <AvatarImage
                        src="https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png"
                        alt="Logo"
                        className="object-cover p-1"
                      />
                      <AvatarFallback className="font-bold text-primary">
                        TVP
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </Link>
                <span className="font-display text-2xl font-bold tracking-tight text-foreground">
                  TVP MUSIC
                </span>
              </div>
              <h1 className="font-display text-4xl font-bold mb-2 tracking-tight text-foreground">
                Chào mừng.
              </h1>
              <p className="text-muted-foreground text-sm">
                Đăng nhập để tiếp tục hành trình âm nhạc của bạn.
              </p>
            </div>

            {/* ENTERPRISE LOGIN METHOD REQUIRED BANNER */}
            {requiredProviders.length > 0 ? (
              <div className="bg-primary/10 border border-primary/25 rounded-2xl p-6 mb-6 animate-fade-in">
                <div className="flex items-start gap-3 mb-4">
                  <AlertCircle className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-foreground font-bold text-base mb-1">Phương thức đăng nhập khác</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Tài khoản này được bảo mật bằng mạng xã hội. Vui lòng nhấn vào nút bên dưới để đăng nhập:
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  {requiredProviders.includes("google") && (
                    <a href={`${env.API_URL}/auth/google`} className="w-full block">
                      <Button variant="brand" size="lg" className="w-full h-12 rounded-2xl">
                        <FcGoogle className="w-5 h-5" /> Tiếp tục với Google
                      </Button>
                    </a>
                  )}
                  {requiredProviders.includes("facebook") && (
                    <a href={`${env.API_URL}/auth/facebook`} className="w-full block">
                      <Button variant="outline" size="lg" className="w-full h-12 rounded-2xl">
                        <FaFacebook className="w-5 h-5 text-[#1877F2]" /> Tiếp tục với Facebook
                      </Button>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={resetRequiredProviders}
                    className="w-full text-center text-xs text-muted-foreground hover:text-foreground pt-2 transition-colors"
                  >
                    ← Thử đăng nhập bằng tài khoản khác
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* FORM CHÍNH */}
                <form onSubmit={onSubmit} className="space-y-4">
                  {/* Email */}
                  <div>
                    <AuthInputField
                      icon={Mail}
                      type="email"
                      placeholder="Email"
                      className="pr-10"
                      error={!!errors.email}
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="text-destructive text-xs mt-1 ml-2">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div>
                    <div className="relative">
                      <AuthInputField
                        icon={Lock}
                        type={showPassword ? "text" : "password"}
                        placeholder="Mật khẩu"
                        className="pr-16"
                        error={!!errors.password}
                        {...register("password")}
                      />
                      <button
                        type="button"
                        onClick={toggleShowPassword}
                        aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        className={cn(
                          "absolute top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors z-20",
                          errors.password ? "right-10" : "right-4",
                        )}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-destructive text-xs mt-1 ml-2">
                        {errors.password.message}
                      </p>
                    )}

                    {/* Remember & Forgot */}
                    <div className="flex items-center text-xs justify-between pt-1 mt-4">
                      <Checkbox
                        id="remember"
                        label="Ghi nhớ đăng nhập"
                        checked={!!rememberMe}
                        onChange={(checked) => setValue("rememberMe", checked)}
                      />
                      <Link
                        to="/forgot-password"
                        className="text-xs font-medium text-muted-foreground hover:text-primary hover:underline underline-offset-4 transition-colors"
                      >
                        Quên mật khẩu?
                      </Link>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4">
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

                {/* Social Login */}
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-widest">
                    <span className="bg-card px-3 text-muted-foreground font-medium rounded-full">
                      Hoặc tiếp tục với
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11 rounded-2xl"
                    onClick={() => {
                      window.location.href = `${env.API_URL}/auth/facebook`;
                    }}
                  >
                    <FaFacebook size={18} className="text-[#1877F2]" /> Facebook
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11 rounded-2xl"
                    onClick={() => {
                      window.location.href = `${env.API_URL}/auth/google`;
                    }}
                  >
                    <FcGoogle size={18} /> Google
                  </Button>
                </div>
              </>
            )}

            <div className="mt-6 text-center text-sm">
              <p className="text-muted-foreground">
                Chưa có tài khoản?{" "}
                <Link
                  to="/register"
                  className="text-primary font-semibold hover:underline underline-offset-4 transition-all ml-1"
                >
                  Đăng ký
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
