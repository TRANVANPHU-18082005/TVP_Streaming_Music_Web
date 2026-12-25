import React, { lazy, Suspense } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { cn } from "@/lib/utils";
import { UserSelector } from "@/features/user/components/UserSelector";
import { TagInput } from "@/components/ui/tag-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, BadgeCheck } from "lucide-react";
import { WaveformBars } from "@/components/MusicVisualizer";
import { ArtistEditFormValues } from "../../schemas/artist.schema";
import { IArtist } from "../../types";

const NationalitySelector = lazy(() =>
  import("@/components/ui/NationalitySelector").then((m) => ({
    default: m.NationalitySelector,
  })),
);

interface InfoSectionProps {
  form: UseFormReturn<ArtistEditFormValues>;
  artistToEdit?: IArtist | null;
  section?: "basic" | "advanced" | "all";
}

const BIO_MAX = 200;

const InfoSection: React.FC<InfoSectionProps> = ({
  form,
  artistToEdit,
  section = "all",
}) => {
  const {
    register,
    control,
    setValue,
    watch,
    formState: { errors },
  } = form;

  const bioValue = watch("bio") || "";
  const isVerified = Boolean(watch("isVerified"));

  const showBasic = section === "basic" || section === "all";
  const showAdvanced = section === "advanced" || section === "all";

  const labelClass =
    "text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block";

  return (
    <div className="space-y-5">
      {showBasic && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div>
              <Label htmlFor="artist-name" className={labelClass}>
                Tên nghệ sĩ <span className="text-destructive">*</span>
              </Label>
              <Input
                id="artist-name"
                {...register("name")}
                placeholder="VD: Sơn Tùng M-TP"
                className={cn(
                  "h-11 bg-surface-1/60 border-border/70 rounded-xl text-base font-semibold focus-visible:ring-primary/30",
                  errors.name &&
                    "border-destructive focus-visible:ring-destructive/30",
                )}
              />
              {errors.name && (
                <p className="text-xs font-semibold text-destructive mt-1.5 flex items-center gap-1">
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Nationality */}
            <div>
              <Label htmlFor="artist-nationality" className={labelClass}>
                Quốc tịch
              </Label>
              <Controller
                name="nationality"
                control={control}
                render={({ field }) => (
                  <Suspense fallback={<WaveformBars active />}>
                    <NationalitySelector
                      value={field.value}
                      onChange={(val) => {
                        field.onChange(val);
                        setValue("nationality", val, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                      }}
                      className={cn(
                        "w-full",
                        errors.nationality &&
                          "border-destructive bg-destructive/5 ring-1 ring-destructive/20",
                      )}
                    />
                  </Suspense>
                )}
              />
              {errors.nationality && (
                <p className="text-xs font-semibold text-destructive mt-1.5 flex items-center gap-1">
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                  {errors.nationality.message}
                </p>
              )}
            </div>
          </div>

          {/* Bio */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="artist-bio" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Tiểu sử ngắn
              </Label>
              <span
                className={cn(
                  "text-[11px] font-mono tabular-nums",
                  bioValue.length > BIO_MAX
                    ? "text-destructive font-bold"
                    : "text-muted-foreground",
                )}
              >
                {bioValue.length} / {BIO_MAX}
              </span>
            </div>
            <Textarea
              id="artist-bio"
              {...register("bio")}
              rows={3}
              className={cn(
                "resize-none bg-surface-1/60 rounded-xl border-border/70 text-sm focus-visible:ring-primary/30",
                errors.bio &&
                  "border-destructive focus-visible:ring-destructive/30",
              )}
              placeholder="Giới thiệu ngắn gọn về phong cách và hành trình âm nhạc…"
            />
            {errors.bio && (
              <p className="text-xs font-semibold text-destructive mt-1.5 flex items-center gap-1">
                <AlertCircle className="size-3.5" aria-hidden="true" />
                {errors.bio.message}
              </p>
            )}
          </div>

          {/* Quick Verified Toggle */}
          {section === "basic" && (
            <button
              type="button"
              onClick={() =>
                setValue("isVerified", !isVerified, { shouldDirty: true })
              }
              aria-pressed={isVerified}
              className={cn(
                "w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all text-left",
                isVerified
                  ? "bg-info/10 border-info/45"
                  : "bg-surface-1/60 border-border/70 hover:bg-surface-2",
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    "size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                    isVerified
                      ? "bg-info text-primary-foreground"
                      : "bg-surface-2 text-muted-foreground",
                  )}
                >
                  <BadgeCheck className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">
                    Cấp huy hiệu Tích xanh (Nghệ sĩ chính thức)
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    Ưu tiên hiển thị trong tìm kiếm và tăng độ uy tín hồ sơ.
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border",
                  isVerified
                    ? "bg-info/15 text-info border-info/30"
                    : "bg-surface-2 text-muted-foreground border-border/60",
                )}
              >
                {isVerified ? "Đang bật" : "Đang tắt"}
              </span>
            </button>
          )}
        </>
      )}

      {showAdvanced && (
        <div className="grid grid-cols-1 gap-5">
          {/* Aliases */}
          <div>
            <Label className={labelClass}>Tên gọi khác (Biệt danh)</Label>
            <Controller
              name="aliases"
              control={control}
              render={({ field }) => (
                <div
                  className={cn(
                    "rounded-xl border border-border/70 bg-surface-1/60 focus-within:ring-1 focus-within:ring-primary/30",
                    errors.aliases &&
                      "border-destructive focus-within:ring-destructive/30",
                  )}
                >
                  <TagInput
                    value={field.value || []}
                    onChange={(val) => {
                      field.onChange(val);
                      setValue("aliases", val, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                    placeholder="Nhập tên gọi khác rồi nhấn Enter…"
                    className="border-none shadow-none"
                  />
                </div>
              )}
            />
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Giúp người nghe tìm thấy nghệ sĩ bằng biệt danh hoặc tên cũ (tối đa
              10 tên).
            </p>
            {errors.aliases?.message &&
              typeof errors.aliases.message === "string" && (
                <p className="text-xs font-semibold text-destructive mt-1 flex items-center gap-1">
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                  {errors.aliases.message}
                </p>
              )}
          </div>

          {/* Linked User */}
          <div>
            <Label className={labelClass}>Liên kết tài khoản người dùng</Label>
            <Controller
              name="userId"
              control={control}
              render={({ field, fieldState }) => (
                <UserSelector
                  value={field.value || undefined}
                  onChange={(val) => {
                    field.onChange(val);
                    setValue("userId", val, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }}
                  singleSelect
                  error={fieldState.error?.message}
                  initialUsers={artistToEdit?.user ? [artistToEdit.user] : []}
                />
              )}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default InfoSection;
