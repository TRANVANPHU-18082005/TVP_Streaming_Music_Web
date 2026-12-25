import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/features/auth/components/AuthPrimitives";
import { useForceChangePassword } from "@/features/auth/hooks/useForceChangePassword";
import { ShieldAlert } from "lucide-react";

export const ForceChangePasswordPage = () => {
  const { register, errors, isPending, onSubmit } = useForceChangePassword();

  return (
    <AuthShell cardClassName="p-8">
      <div className="flex flex-col items-center mb-6 text-center">
        <div className="w-12 h-12 bg-warning/15 border border-warning/25 rounded-full flex items-center justify-center mb-3">
          <ShieldAlert className="w-6 h-6 text-warning" />
        </div>
        <h1 className="font-display text-xl font-bold text-foreground">
          Cập nhật Mật khẩu
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Để bảo mật tài khoản, vui lòng đổi mật khẩu mặc định mà Admin đã cung cấp.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Mật khẩu hiện tại (Admin cấp)</Label>
          <Input
            type="password"
            {...register("currentPassword", {
              required: "Vui lòng nhập mật khẩu hiện tại",
            })}
          />
          {errors.currentPassword && (
            <p className="text-destructive text-xs">
              {errors.currentPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Mật khẩu mới</Label>
          <Input
            type="password"
            {...register("newPassword", {
              required: "Vui lòng nhập mật khẩu mới",
              minLength: { value: 6, message: "Tối thiểu 6 ký tự" },
            })}
          />
          {errors.newPassword && (
            <p className="text-destructive text-xs">
              {errors.newPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Xác nhận mật khẩu mới</Label>
          <Input
            type="password"
            {...register("confirmPassword", {
              required: "Vui lòng xác nhận mật khẩu",
            })}
          />
          {errors.confirmPassword && (
            <p className="text-destructive text-xs">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="brand"
          size="lg"
          loading={isPending}
          disabled={isPending}
          className="w-full mt-2 rounded-xl"
        >
          {isPending ? "Đang cập nhật..." : "Đổi mật khẩu & Truy cập"}
        </Button>
      </form>
    </AuthShell>
  );
};

export default ForceChangePasswordPage;
