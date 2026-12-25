import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

// Import Hook
import { useRegister } from "../hooks/useRegister";
import Avatar, { AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/AmbientBackground";
import { AuthInputField } from "./AuthPrimitives";
export default function RegisterPage() {
  // 1. Gọi Hook để lấy logic
  const {
    form: {
      register,
      formState: { errors, isSubmitting },
    }, // Destructuring form state
    onSubmit,
    showPassword,
    toggleShowPassword,
    isFocused,
    setIsFocused,
    passwordValue,
    confirmPasswordValue,
    requirementsStatus,
    strengthScore,
    strengthInfo,
    isMatch,
  } = useRegister();

  const strengthBarClass =
    strengthScore <= 2
      ? "bg-destructive"
      : strengthScore === 3
        ? "bg-warning"
        : "bg-success";
  const strengthTextClass =
    strengthScore === 0
      ? "text-muted-foreground"
      : strengthScore <= 2
        ? "text-destructive"
        : strengthScore === 3
          ? "text-warning"
          : "text-success";

  return (
    <div className="min-h-screen w-full bg-background bg-mesh-brand text-foreground font-sans relative selection:bg-primary/20">
      <AnimatedBackground />

      <div className="absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden">
        <div className="min-h-full w-full flex flex-col items-center justify-center p-4 py-8 relative z-10">
          <div className="w-full max-w-[900px] flex flex-col lg:flex-row gap-6 lg:gap-8 items-center justify-center">
            {/* FORM CONTAINER */}
            <div className="w-full max-w-[420px] glass-frosted border border-border/60 rounded-3xl p-8 shadow-elevated relative overflow-hidden animate-fade-up shrink-0">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

              <div className="mb-6 text-center lg:text-left">
                <div className="relative z-10 flex items-center justify-center lg:justify-start gap-3 mb-2">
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
              </div>

              {/* FORM BẮT ĐẦU TỪ ĐÂY */}
              <form onSubmit={onSubmit} className="space-y-3">
                <div>
                  <AuthInputField
                    icon={User}
                    placeholder="Tên đầy đủ"
                    className="pr-10"
                    error={!!errors.fullName}
                    {...register("fullName")}
                  />
                  {errors.fullName && (
                    <p className="text-destructive text-xs mt-1 ml-2">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <AuthInputField
                    icon={Mail}
                    type="email"
                    placeholder="Email"
                    error={!!errors.email}
                    className="pr-10"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-destructive text-xs mt-1 ml-2">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* PASSWORD */}
                <div className="space-y-3">
                  <div className="relative">
                    <AuthInputField
                      icon={Lock}
                      type={showPassword ? "text" : "password"}
                      placeholder="Mật khẩu"
                      className="pr-16"
                      error={!!errors.password}
                      {...register("password")}
                      onFocus={() => setIsFocused(true)}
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

                  {/* CHECKLIST UI */}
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
                        Strength
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold uppercase transition-colors duration-300",
                          strengthTextClass,
                        )}
                      >
                        {passwordValue ? strengthInfo.label : ""}
                      </span>
                    </div>

                    <div className="flex gap-1 h-1 mb-3 w-full bg-muted rounded-full overflow-hidden">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={cn(
                            "flex-1 transition-all duration-300 ease-out",
                            strengthScore >= step
                              ? strengthBarClass
                              : "bg-transparent",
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
                          <span
                            className={
                              req.met ? "text-foreground" : "text-muted-foreground"
                            }
                          >
                            {req.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* CONFIRM PASSWORD */}
                  <div className="relative">
                    <AuthInputField
                      icon={Lock}
                      type="password"
                      className="pr-10"
                      placeholder="Xác nhận mật khẩu"
                      error={!!errors.confirmPassword}
                      {...register("confirmPassword")}
                    />
                    {confirmPasswordValue.length > 0 &&
                      !errors.confirmPassword && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2">
                          {isMatch ? (
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          ) : (
                            <XCircle className="w-4 h-4 text-destructive" />
                          )}
                        </div>
                      )}
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-destructive text-xs mt-1 ml-2">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                {/* SUBMIT */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="brand"
                    size="lg"
                    loading={isSubmitting}
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-2xl font-semibold"
                  >
                    {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
                  </Button>
                </div>
              </form>

              <div className="mt-6 text-center">
                <p className="text-muted-foreground text-xs">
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

            {/* RIGHT SIDE: VISUALS */}
            <div className="hidden lg:flex flex-col justify-center items-center animate-fade-up delay-200">
              <div className="relative w-80 h-80">
                <div className="absolute inset-0 orb-float orb-float--brand" />
                <div className="absolute top-4 left-4 right-4 z-10 p-6 glass-frosted border border-border/60 rounded-3xl shadow-elevated transform transition-transform hover:-translate-y-1 duration-500">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 rounded-full shrink-0">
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
                    <div>
                      <h3 className="font-display font-bold text-lg text-foreground">
                        Hi-Fi Audio
                      </h3>
                      <p className="text-muted-foreground text-xs">
                        Lossless streaming quality
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-1.5 bg-muted rounded-full w-full overflow-hidden">
                      <div className="h-full gradient-brand w-2/3 rounded-full" />
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                      <span>FLAC</span>
                      <span>24-bit / 192kHz</span>
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-2 -right-2 left-8 z-20 p-5 card-base glass-frosted border border-border/60 rounded-3xl shadow-elevated transform rotate-2 hover:rotate-0 transition-transform duration-500">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="text-success w-6 h-6 shrink-0" />
                    <div>
                      <div className="font-bold text-foreground text-sm">
                        Trải nghiệm không quảng cáo
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Nghe nhạc không bị gián đoạn
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
