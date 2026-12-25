import React, { useState, useEffect } from "react";
import { type UseFormReturn } from "react-hook-form";
import {
  Camera,
  ImageIcon,
  Trash2,
  User,
  AlertCircle,
  Palette,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ArtistFormValues } from "../../schemas/artist.schema";

const DEFAULT_THEME_COLOR = "#7c3aed";

const THEME_SWATCHES = [
  { label: "Tím thương hiệu", value: "#7c3aed" },
  { label: "Hồng rực rỡ", value: "#ec4899" },
  { label: "Đỏ ruby", value: "#e11d48" },
  { label: "Cam hoàng hôn", value: "#f97316" },
  { label: "Vàng hổ phách", value: "#eab308" },
  { label: "Xanh ngọc", value: "#10b981" },
  { label: "Xanh dương", value: "#0ea5e9" },
  { label: "Chàm đậm", value: "#4f46e5" },
] as const;

interface ImageSectionProps {
  form: UseFormReturn<ArtistFormValues>;
  initialData?: ArtistFormValues | null;
}

const ImageSection: React.FC<ImageSectionProps> = ({ form, initialData }) => {
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    typeof initialData?.avatar === "string" ? initialData.avatar : null,
  );
  const [coverPreview, setCoverPreview] = useState<string | null>(
    typeof initialData?.coverImage === "string" ? initialData.coverImage : null,
  );

  const {
    formState: { errors },
    watch,
    setValue,
  } = form;

  const MAX_FILE_SIZE = 5 * 1024 * 1024;
  const avatarValue = watch("avatar");
  const coverValue = watch("coverImage");
  const themeColor = watch("themeColor") || DEFAULT_THEME_COLOR;

  useEffect(() => {
    if (avatarValue instanceof File) {
      const url = URL.createObjectURL(avatarValue);
      setAvatarPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    if (typeof avatarValue === "string" && avatarValue.length > 0) {
      setAvatarPreview(avatarValue);
    } else {
      setAvatarPreview(null);
    }
  }, [avatarValue]);

  useEffect(() => {
    if (coverValue instanceof File) {
      const url = URL.createObjectURL(coverValue);
      setCoverPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    if (typeof coverValue === "string" && coverValue.length > 0) {
      setCoverPreview(coverValue);
    } else {
      setCoverPreview(null);
    }
  }, [coverValue]);

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "avatar" | "coverImage",
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error("Dung lượng ảnh phải nhỏ hơn 5MB");
    }

    setValue(field, file, { shouldDirty: true, shouldValidate: true });
    e.target.value = "";
  };

  const handleRemove = (
    e: React.MouseEvent,
    field: "avatar" | "coverImage",
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setValue(field, null, { shouldDirty: true, shouldValidate: true });
  };

  const handleSelectColor = (color: string) => {
    setValue("themeColor", color, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="space-y-4">
      {/* Cover + Overlapping Avatar */}
      <div className="relative pb-14">
        <div
          className={cn(
            "group relative w-full h-40 sm:h-48 rounded-2xl bg-surface-2 border border-border/60 overflow-hidden flex items-center justify-center",
            errors.coverImage && "border-destructive bg-destructive/5",
          )}
        >
          {coverPreview ? (
            <>
              <img
                src={coverPreview}
                className={cn(
                  "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105",
                  errors.coverImage && "opacity-50",
                )}
                alt="Ảnh bìa nghệ sĩ"
              />
              <div className="absolute inset-0 bg-media-bg/65 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-2.5 backdrop-blur-[2px]">
                <label className="cursor-pointer inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-media-surface/90 border border-media-border/25 text-media-fg text-xs font-semibold hover:bg-media-surface transition-colors">
                  <Camera className="size-4" aria-hidden="true" />
                  Đổi ảnh bìa
                  <input
                    type="file"
                    className="hidden"
                    accept="image/jpeg, image/png, image/webp"
                    onChange={(e) => handleFile(e, "coverImage")}
                  />
                </label>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="size-9 rounded-xl"
                  aria-label="Xóa ảnh bìa"
                  onClick={(e) => handleRemove(e, "coverImage")}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </>
          ) : (
            <label className="flex flex-col items-center justify-center w-full h-full border-2 border-dashed border-border/60 rounded-2xl hover:bg-surface-1 hover:border-primary/50 transition-all cursor-pointer">
              <div className="p-2.5 rounded-xl bg-card border border-border/60 shadow-raised mb-2 text-muted-foreground group-hover:text-primary transition-colors">
                <ImageIcon className="size-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold text-foreground">
                Tải ảnh bìa
              </span>
              <span className="text-[11px] text-muted-foreground mt-0.5">
                Khuyến nghị 1920 × 600 px (tối đa 5MB)
              </span>
              <input
                type="file"
                className="hidden"
                accept="image/jpeg, image/png, image/webp"
                onChange={(e) => handleFile(e, "coverImage")}
              />
            </label>
          )}
        </div>

        {errors.coverImage && (
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-destructive font-semibold">
            <AlertCircle className="size-3.5" aria-hidden="true" />
            {errors.coverImage.message as string}
          </div>
        )}

        {/* Avatar */}
        <div className="absolute bottom-0 left-5 z-10 flex items-end gap-3">
          <div
            className={cn(
              "group/avatar relative size-26 sm:size-28 rounded-full border-4 border-card bg-surface-2 shadow-floating overflow-hidden",
              errors.avatar && "border-destructive ring-2 ring-destructive/40",
            )}
          >
            {avatarPreview ? (
              <>
                <img
                  src={avatarPreview}
                  className={cn(
                    "w-full h-full object-cover",
                    errors.avatar && "opacity-50",
                  )}
                  alt="Ảnh đại diện nghệ sĩ"
                />
                <div className="absolute inset-0 bg-media-bg/65 opacity-0 group-hover/avatar:opacity-100 transition-all flex items-center justify-center gap-2 backdrop-blur-[1px]">
                  <label
                    aria-label="Đổi ảnh đại diện"
                    className="p-2 bg-media-surface/85 border border-media-border/25 rounded-full hover:bg-media-surface transition-colors cursor-pointer text-media-fg"
                  >
                    <Camera className="size-4" aria-hidden="true" />
                    <input
                      type="file"
                      className="hidden"
                      accept="image/jpeg, image/png, image/webp"
                      onChange={(e) => handleFile(e, "avatar")}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Xóa ảnh đại diện"
                    onClick={(e) => handleRemove(e, "avatar")}
                    className="p-2 bg-destructive/90 rounded-full hover:bg-destructive text-destructive-foreground transition-colors"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer hover:bg-surface-1 transition-colors">
                <User
                  className="size-7 text-muted-foreground mb-1"
                  aria-hidden="true"
                />
                <span className="text-[10px] font-bold uppercase text-muted-foreground">
                  Ảnh đại diện
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/jpeg, image/png, image/webp"
                  onChange={(e) => handleFile(e, "avatar")}
                />
              </label>
            )}
          </div>

          <div className="pb-2 hidden sm:block">
            <p className="text-xs font-bold text-foreground">Ảnh đại diện</p>
            <p className="text-[11px] text-muted-foreground">
              Tỷ lệ 1:1 · JPG, PNG hoặc WebP
            </p>
          </div>
        </div>
      </div>

      {errors.avatar && (
        <p className="text-xs text-destructive font-semibold flex items-center gap-1.5">
          <AlertCircle className="size-3.5" aria-hidden="true" />
          {errors.avatar.message as string}
        </p>
      )}

      {/* Theme Color Picker */}
      <div className="rounded-xl border border-border/60 bg-surface-1/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-primary" aria-hidden="true" />
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              Màu chủ đề
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleSelectColor(DEFAULT_THEME_COLOR)}
            className="h-7 px-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3 mr-1" aria-hidden="true" />
            Mặc định
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {THEME_SWATCHES.map((swatch) => {
            const active =
              themeColor.toLowerCase() === swatch.value.toLowerCase();
            return (
              <button
                key={swatch.value}
                type="button"
                title={swatch.label}
                aria-label={`Chọn màu ${swatch.label}`}
                aria-pressed={active}
                onClick={() => handleSelectColor(swatch.value)}
                className={cn(
                  "size-7 rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-foreground scale-110 shadow-raised"
                    : "border-card",
                )}
                style={{ backgroundColor: swatch.value }}
              />
            );
          })}

          <div className="flex items-center gap-2 ml-auto">
            <label
              className="relative size-8 rounded-lg overflow-hidden border border-border/70 shadow-raised cursor-pointer shrink-0"
              title="Chọn màu tùy ý"
            >
              <input
                type="color"
                value={/^#[0-9a-f]{6}$/i.test(themeColor) ? themeColor : DEFAULT_THEME_COLOR}
                onChange={(e) => handleSelectColor(e.target.value)}
                className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] cursor-pointer p-0 m-0"
              />
            </label>
            <Input
              {...form.register("themeColor")}
              aria-label="Mã màu hex"
              placeholder="#7c3aed"
              className={cn(
                "h-8 w-24 font-mono tabular-nums text-xs bg-card border-border/70 uppercase",
                errors.themeColor && "border-destructive",
              )}
            />
          </div>
        </div>

        {errors.themeColor && (
          <p className="text-[11px] font-semibold text-destructive flex items-center gap-1">
            <AlertCircle className="size-3" aria-hidden="true" />
            {errors.themeColor.message as string}
          </p>
        )}
      </div>
    </div>
  );
};

export default ImageSection;
