import { useState } from "react";
import { Eye, EyeOff, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AuthBrandLogo,
  AuthInputField,
  AuthShell,
  PasswordStrengthMeter,
} from "@/features/auth/components/AuthPrimitives";
import { useForceChangePassword } from "@/features/auth/hooks/useForceChangePassword";

export const ForceChangePasswordPage = () => {
  const { register, errors, isPending, onSubmit, watch } =
    useForceChangePassword();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isNewFocused, setIsNewFocused] = useState(false);

  const newPasswordValue = watch("newPassword", "");

  return (
    <AuthShell>
      <div className="flex flex-col items-center mb-6 text-center">
        <AuthBrandLogo size="sm" className="mb-5" />
        <div className="w-14 h-14 bg-warning/12 border border-warning/25 rounded-2xl flex items-center justify-center mb-4">
          <ShieldAlert className="w-7 h-7 text-warning" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          Cập nhật mật khẩu
        </h1>
        <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
          Để bảo mật tài khoản, vui lòng đổi mật khẩu mặc định mà quản trị viên đã cung cấp.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <AuthInputField
          id="force-currentPassword"
          label="Mật khẩu hiện tại (Admin cấp)"
          icon={Lock}
          type={showCurrent ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Nhập mật khẩu hiện tại"
          error={!!errors.currentPassword}
          errorMessage={errors.currentPassword?.message}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowCurrent((prev) => !prev)}
              aria-label={showCurrent ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              {showCurrent ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
          {...register("currentPassword", {
            required: "Vui lòng nhập mật khẩu hiện tại",
          })}
        />

        <AuthInputField
          id="force-newPassword"
          label="Mật khẩu mới"
          icon={Lock}
          type={showNew ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Tạo mật khẩu mới"
          error={!!errors.newPassword}
          errorMessage={errors.newPassword?.message}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              aria-label={showNew ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              {showNew ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
          {...register("newPassword", {
            required: "Vui lòng nhập mật khẩu mới",
            minLength: { value: 6, message: "Tối thiểu 6 ký tự" },
          })}
          onFocus={() => setIsNewFocused(true)}
        />

        <PasswordStrengthMeter
          password={newPasswordValue}
          visible={isNewFocused || Boolean(newPasswordValue)}
        />

        <AuthInputField
          id="force-confirmPassword"
          label="Xác nhận mật khẩu mới"
          icon={Lock}
          type={showConfirm ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          error={!!errors.confirmPassword}
          errorMessage={errors.confirmPassword?.message}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              {showConfirm ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
          {...register("confirmPassword", {
            required: "Vui lòng xác nhận mật khẩu",
          })}
        />

        <Button
          type="submit"
          variant="brand"
          size="lg"
          loading={isPending}
          disabled={isPending}
          className="w-full h-12 mt-2 rounded-2xl font-semibold"
        >
          {isPending ? "Đang cập nhật..." : "Đổi mật khẩu & Truy cập"}
        </Button>
      </form>
    </AuthShell>
  );
};

export default ForceChangePasswordPage;
