import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Loader2, RotateCcw, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useProfileForm } from "@/features/profile/hooks/useProfileForm";
import { useProfileMutations } from "@/features/profile/hooks/useProfileMutations";
import { useAppSelector } from "@/store/hooks";
import { cn } from "@/lib/utils";

const NAME_MAX = 50;
const BIO_MAX = 500;

export function EditProfileModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { user } = useAppSelector((state) => state.auth);
  const { updateProfileAsync, isUpdating } = useProfileMutations();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { form, handleSubmit } = useProfileForm(async (formData) => {
    await updateProfileAsync(formData);
    onOpenChange(false);
  });

  const nameValue = form.watch("name") || "";
  const bioValue = form.watch("bio") || "";
  const avatarValue = form.watch("avatar");
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (avatarValue instanceof File) {
      const url = URL.createObjectURL(avatarValue);
      setPreviewUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }
    setPreviewUrl(null);
  }, [avatarValue]);

  useEffect(() => {
    if (!open) {
      form.reset({
        name: user?.fullName || "",
        bio: user?.bio || "",
        avatar: user?.avatar || "",
      });
    }
  }, [open, user?.fullName, user?.bio, user?.avatar, form]);

  const initials = useMemo(
    () =>
      (nameValue || user?.fullName || user?.username || "U")
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    [nameValue, user?.fullName, user?.username],
  );

  const hasNewAvatar = avatarValue instanceof File;
  const displayedAvatar = previewUrl || user?.avatar || undefined;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue("avatar", file, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    e.target.value = "";
  };

  const handleRevertAvatar = () => {
    form.setValue("avatar", user?.avatar || "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border/70 shadow-floating rounded-2xl p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/60 bg-surface-1/60">
          <DialogTitle className="font-display text-xl font-bold text-foreground">
            Chỉnh sửa hồ sơ
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Cập nhật ảnh đại diện, tên hiển thị và tiểu sử cá nhân của bạn.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="px-6 py-5 space-y-5">
            {/* Avatar picker */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-surface-1/70 border border-border/60">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative group rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card shrink-0"
                aria-label="Chọn ảnh đại diện mới"
              >
                <div className="p-[2px] rounded-full avatar-gradient">
                  <Avatar className="size-20 border-2 border-card">
                    <AvatarImage
                      src={displayedAvatar}
                      alt={nameValue || user?.fullName || "Avatar"}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-xl font-black text-primary-foreground avatar-fallback-gradient">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <span className="absolute inset-0 rounded-full bg-media-bg/55 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera className="size-5 text-media-fg" aria-hidden="true" />
                </span>
              </button>

              <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl text-xs font-semibold"
                  >
                    <Camera className="size-3.5 mr-1.5" aria-hidden="true" />
                    {hasNewAvatar ? "Chọn ảnh khác" : "Thay ảnh đại diện"}
                  </Button>
                  {hasNewAvatar && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRevertAvatar}
                      className="rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="size-3.5 mr-1" aria-hidden="true" />
                      Hoàn tác
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Hỗ trợ JPG, PNG, WebP · tối đa 5MB.
                </p>
                {errors.avatar && (
                  <p className="text-xs font-medium text-destructive flex items-center justify-center sm:justify-start gap-1">
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    {String(errors.avatar.message || "Ảnh đại diện không hợp lệ")}
                  </p>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {/* Display name */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="edit-profile-name"
                  className="text-xs uppercase tracking-wider font-bold text-muted-foreground"
                >
                  Tên hiển thị
                </Label>
                <span
                  className={cn(
                    "text-[11px] font-mono tabular-nums",
                    nameValue.length > NAME_MAX
                      ? "text-destructive font-semibold"
                      : "text-muted-foreground/70",
                  )}
                >
                  {nameValue.length}/{NAME_MAX}
                </span>
              </div>
              <Input
                id="edit-profile-name"
                {...form.register("name")}
                maxLength={NAME_MAX}
                placeholder="Nhập tên hiển thị của bạn"
                className={cn(
                  "h-11 rounded-xl bg-surface-1/60 border-border/70 text-foreground placeholder:text-muted-foreground/60",
                  errors.name &&
                    "border-destructive focus-visible:ring-destructive/30",
                )}
              />
              {errors.name && (
                <p className="text-xs font-medium text-destructive flex items-center gap-1">
                  <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="edit-profile-bio"
                  className="text-xs uppercase tracking-wider font-bold text-muted-foreground"
                >
                  Tiểu sử
                </Label>
                <span
                  className={cn(
                    "text-[11px] font-mono tabular-nums",
                    bioValue.length > BIO_MAX
                      ? "text-destructive font-semibold"
                      : "text-muted-foreground/70",
                  )}
                >
                  {bioValue.length}/{BIO_MAX}
                </span>
              </div>
              <Textarea
                id="edit-profile-bio"
                {...form.register("bio")}
                maxLength={BIO_MAX}
                className={cn(
                  "rounded-xl bg-surface-1/60 border-border/70 min-h-[112px] resize-none text-foreground placeholder:text-muted-foreground/60",
                  errors.bio &&
                    "border-destructive focus-visible:ring-destructive/30",
                )}
                placeholder="Chia sẻ đôi điều về gu âm nhạc của bạn…"
              />
              {errors.bio && (
                <p className="text-xs font-medium text-destructive flex items-center gap-1">
                  <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                  {errors.bio.message}
                </p>
              )}
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border/60 bg-surface-1/60 gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isUpdating}
              className="rounded-xl border-border/70 font-semibold"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isUpdating || !isDirty}
              className="rounded-xl font-bold shadow-brand min-w-[132px]"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" aria-hidden="true" />
                  Đang lưu…
                </>
              ) : (
                "Lưu thay đổi"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
