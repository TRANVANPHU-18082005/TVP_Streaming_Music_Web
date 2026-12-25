import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Upload,
  AlertCircle,
  Loader2,
  Check,
  X,
  FileImage,
  User,
  Mail,
  Globe,
  Sparkles,
  ShieldCheck,
  ArrowLeft,
  BadgeCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { CLIENT_PATHS } from "@/config/paths";
import { useVerification } from "@/features/verification/hooks/useVerification";
import {
  BecomeArtistFormValues,
  becomeArtistSchema,
} from "@/features/verification/schemas/verification.schema";

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface IdCardUploadZoneProps {
  name: "frontImage" | "backImage";
  label: string;
  file?: File;
  error?: string;
  onChange: (file: File | undefined) => void;
}

const IdCardUploadZone = ({
  name,
  label,
  file,
  error,
  onChange,
}: IdCardUploadZoneProps) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor={name}
          className={cn(
            "text-sm font-bold text-foreground",
            error && "text-destructive",
          )}
        >
          {label} <span className="text-destructive">*</span>
        </Label>
        {file && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive transition-colors"
            aria-label={`Xóa ${label}`}
          >
            <X className="size-3.5" aria-hidden="true" />
            Xóa ảnh
          </button>
        )}
      </div>

      <div
        className={cn(
          "relative aspect-video rounded-2xl border-2 border-dashed transition-all duration-200 overflow-hidden flex flex-col items-center justify-center bg-surface-1/70 group cursor-pointer",
          error
            ? "border-destructive bg-destructive/5"
            : "border-border/70 hover:border-primary/60 hover:bg-primary/5",
          file && "border-solid border-primary/40 bg-card",
        )}
      >
        {previewUrl && file ? (
          <>
            <img
              src={previewUrl}
              alt={`Xem trước ${label}`}
              className="absolute inset-0 size-full object-contain p-2"
            />
            <div className="absolute inset-0 bg-media-bg/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-sm">
              <Upload className="size-7 text-media-fg" aria-hidden="true" />
              <span className="text-media-fg text-xs font-bold uppercase tracking-widest">
                Thay đổi ảnh
              </span>
            </div>
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-media-bg/75 border border-media-border/20 text-media-fg text-[11px] pointer-events-none">
              <span className="truncate font-medium">{file.name}</span>
              <span className="font-mono tabular-nums shrink-0 opacity-85">
                {formatFileSize(file.size)}
              </span>
            </div>
          </>
        ) : (
          <div className="text-center p-6 space-y-3">
            <div
              className={cn(
                "p-3 rounded-2xl inline-flex border border-border/60 shadow-raised transition-colors",
                error
                  ? "bg-destructive/10 text-destructive border-destructive/25"
                  : "bg-card text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 group-hover:border-primary/25",
              )}
            >
              <FileImage className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">
                Nhấn để tải ảnh lên
              </p>
              <p className="text-xs text-muted-foreground font-medium">
                Hỗ trợ JPG, PNG, WebP (tối đa 5MB)
              </p>
            </div>
          </div>
        )}

        <input
          id={name}
          type="file"
          accept="image/png, image/jpeg, image/webp"
          className="absolute inset-0 opacity-0 cursor-pointer z-10"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onChange(f);
            e.target.value = "";
          }}
        />
      </div>

      {error && (
        <p className="text-xs font-semibold text-destructive flex items-center gap-1.5 animate-in slide-in-from-left-1">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
};

export const BecomeArtistPage = () => {
  const { user } = useAppSelector((state) => state.auth);
  const { submitRequest, isSubmitting } = useVerification();

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<BecomeArtistFormValues>({
    resolver: zodResolver(becomeArtistSchema) as any,
    defaultValues: {
      artistName: "",
      realName: "",
      emailWork: "",
      socialLink: "",
    },
  });

  const frontImageFile = watch("frontImage");
  const backImageFile = watch("backImage");

  const onSubmit = (data: BecomeArtistFormValues) => {
    const formData = new FormData();
    formData.append("artistName", data.artistName);
    formData.append("realName", data.realName);
    formData.append("emailWork", data.emailWork);
    formData.append("socialLinks[]", data.socialLink);
    formData.append("idCardImages", data.frontImage);
    formData.append("idCardImages", data.backImage);
    submitRequest(formData);
  };

  if (user?.role === "artist") {
    return (
      <div className="min-h-screen bg-background py-16 px-4 sm:px-6 pb-28">
        <div className="max-w-xl mx-auto">
          <div className="bg-card border border-border/60 rounded-2xl shadow-floating p-8 text-center space-y-5">
            <div className="inline-flex size-16 items-center justify-center rounded-2xl bg-success/12 border border-success/25 text-success mx-auto">
              <BadgeCheck className="size-8" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-foreground">
                Bạn đã là Nghệ sĩ xác minh
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Tài khoản của bạn đã được cấp quyền Nghệ sĩ trên TVP Music. Bạn
                không cần gửi lại hồ sơ xác minh danh tính.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button asChild className="rounded-xl font-bold shadow-brand gap-2">
                <Link to={CLIENT_PATHS.PROFILE}>
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Quay lại hồ sơ
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 md:py-16 px-4 sm:px-6 pb-28">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <Button asChild variant="ghost" size="sm" className="rounded-full gap-1.5 text-muted-foreground hover:text-foreground">
            <Link to={CLIENT_PATHS.PROFILE}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Quay lại hồ sơ
            </Link>
          </Button>
        </div>

        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 border border-primary/20 rounded-2xl mb-1 shadow-raised">
            <Sparkles className="size-8 text-primary" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-black tracking-tight text-foreground">
            Đăng ký trở thành Nghệ sĩ
          </h1>
          <p className="text-muted-foreground text-base md:text-lg max-w-xl mx-auto font-medium leading-relaxed">
            Xác minh danh tính để nhận huy hiệu tích xanh, truy cập quản lý Nghệ
            sĩ và phân phối âm nhạc của bạn đến hàng triệu người nghe.
          </p>
        </div>

        {/* Main Form Card */}
        <div className="bg-card border border-border/60 rounded-2xl shadow-floating overflow-hidden">
          <div className="bg-surface-1/80 border-b border-border/60 p-4 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Quy trình xác minh bảo mật
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="p-6 md:p-10 space-y-10"
          >
            {/* Section 1 */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 pb-2.5 border-b border-border/60">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground text-sm font-mono tabular-nums font-bold shadow-brand">
                  1
                </span>
                <h2 className="font-display font-bold text-lg text-foreground">
                  Thông tin Nghệ sĩ
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="artistName" className="text-sm font-bold">
                    Nghệ danh <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <User
                      className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="artistName"
                      {...register("artistName")}
                      placeholder="VD: Sơn Tùng M-TP"
                      className={cn(
                        "pl-9 h-11 bg-surface-1/60 border-border/70 font-medium",
                        errors.artistName &&
                          "border-destructive focus-visible:ring-destructive/30",
                      )}
                    />
                  </div>
                  {errors.artistName && (
                    <p className="text-xs font-semibold text-destructive">
                      {errors.artistName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="socialLink" className="text-sm font-bold">
                    Liên kết mạng xã hội chính chủ{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Globe
                      className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="socialLink"
                      {...register("socialLink")}
                      placeholder="https://facebook.com/... hoặc Instagram, Spotify"
                      className={cn(
                        "pl-9 h-11 bg-surface-1/60 border-border/70 font-medium",
                        errors.socialLink &&
                          "border-destructive focus-visible:ring-destructive/30",
                      )}
                    />
                  </div>
                  {errors.socialLink && (
                    <p className="text-xs font-semibold text-destructive">
                      {errors.socialLink.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section 2 */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 pb-2.5 border-b border-border/60">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground text-sm font-mono tabular-nums font-bold shadow-brand">
                  2
                </span>
                <h2 className="font-display font-bold text-lg text-foreground">
                  Thông tin pháp lý
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="realName" className="text-sm font-bold">
                    Họ và tên thật <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="realName"
                    {...register("realName")}
                    placeholder="Theo giấy tờ tùy thân (CCCD / Hộ chiếu)"
                    className={cn(
                      "h-11 bg-surface-1/60 border-border/70 font-medium",
                      errors.realName &&
                        "border-destructive focus-visible:ring-destructive/30",
                    )}
                  />
                  {errors.realName && (
                    <p className="text-xs font-semibold text-destructive">
                      {errors.realName.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emailWork" className="text-sm font-bold">
                    Email công việc <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Mail
                      className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="emailWork"
                      {...register("emailWork")}
                      type="email"
                      placeholder="contact@example.com"
                      className={cn(
                        "pl-9 h-11 bg-surface-1/60 border-border/70 font-medium",
                        errors.emailWork &&
                          "border-destructive focus-visible:ring-destructive/30",
                      )}
                    />
                  </div>
                  {errors.emailWork && (
                    <p className="text-xs font-semibold text-destructive">
                      {errors.emailWork.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section 3 */}
            <section className="space-y-6">
              <div className="flex items-center gap-3 pb-2.5 border-b border-border/60">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground text-sm font-mono tabular-nums font-bold shadow-brand">
                  3
                </span>
                <h2 className="font-display font-bold text-lg text-foreground">
                  Xác minh danh tính (KYC)
                </h2>
              </div>

              <div className="bg-warning/10 border border-warning/25 rounded-2xl p-4 flex gap-3 text-warning">
                <AlertCircle
                  className="size-5 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm font-medium leading-relaxed">
                  <p className="font-bold mb-0.5">Yêu cầu bảo mật</p>
                  <p className="text-foreground/80">
                    Vui lòng tải lên ảnh 2 mặt CCCD hoặc Hộ chiếu rõ nét, không
                    bị lóa sáng. Hồ sơ chỉ được dùng duy nhất cho việc xác minh
                    chính chủ.
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <Controller
                  control={control}
                  name="frontImage"
                  render={({ field: { onChange } }) => (
                    <IdCardUploadZone
                      name="frontImage"
                      label="Mặt trước CCCD"
                      file={frontImageFile}
                      error={errors.frontImage?.message}
                      onChange={onChange}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="backImage"
                  render={({ field: { onChange } }) => (
                    <IdCardUploadZone
                      name="backImage"
                      label="Mặt sau CCCD"
                      file={backImageFile}
                      error={errors.backImage?.message}
                      onChange={onChange}
                    />
                  )}
                />
              </div>
            </section>

            {/* Submit */}
            <div className="pt-6 border-t border-border/60">
              <Button
                type="submit"
                size="lg"
                className="w-full h-13 text-base font-bold shadow-brand hover:opacity-95 transition-all active:scale-[0.99] rounded-xl"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-5 animate-spin" aria-hidden="true" />
                    Đang gửi hồ sơ…
                  </>
                ) : (
                  <>
                    Gửi yêu cầu xác minh
                    <Check className="ml-2 size-5" aria-hidden="true" />
                  </>
                )}
              </Button>
              <p className="text-center text-xs text-muted-foreground mt-4 font-medium">
                Bằng việc gửi yêu cầu, bạn đồng ý với điều khoản dịch vụ và quy
                định xác minh dành cho Nghệ sĩ trên hệ thống.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
