import React from "react";
import { type UseFormReturn } from "react-hook-form";
import {
  Globe,
  Lock,
  AlertCircle,
  Palette,
  RotateCcw,
  CalendarDays,
} from "lucide-react";
import { type AlbumFormValues } from "@/features/album/schemas/album.schema";
import { ALBUM_DEFAULT_THEME_COLOR } from "@/features/album/utils/formMapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const TYPE_OPTIONS = [
  { value: "album" as const, label: "Album" },
  { value: "single" as const, label: "Single" },
  { value: "ep" as const, label: "EP" },
  { value: "compilation" as const, label: "Tuyển tập" },
] as const;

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

const DESC_MAX = 200;

interface GeneralInfoSectionProps {
  form: UseFormReturn<AlbumFormValues>;
}

const GeneralInfoSection: React.FC<GeneralInfoSectionProps> = ({ form }) => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const themeColor = watch("themeColor") || ALBUM_DEFAULT_THEME_COLOR;
  const isPublic = Boolean(watch("isPublic"));
  const selectedType = watch("type") || "album";
  const descriptionValue = watch("description") || "";

  const handleSelectColor = (color: string) => {
    setValue("themeColor", color, { shouldDirty: true, shouldValidate: true });
  };

  const handleSetToday = () => {
    const today = new Date().toISOString().split("T")[0];
    setValue("releaseDate", today, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="space-y-1.5">
        <Label
          htmlFor="album-title"
          className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
        >
          Tên đĩa nhạc <span className="text-destructive">*</span>
        </Label>
        <Input
          id="album-title"
          {...register("title")}
          placeholder="VD: Midnight Memories…"
          className={cn(
            "h-11 rounded-xl bg-surface-1/60 border-border/70 focus-visible:ring-primary/30 text-base font-semibold",
            errors.title && "border-destructive focus-visible:ring-destructive/30",
          )}
        />
        {errors.title && (
          <p className="text-xs text-destructive font-semibold flex items-center gap-1.5">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {errors.title.message}
          </p>
        )}
      </div>

      {/* Type Pill Selector */}
      <div className="space-y-1.5">
        <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
          Phân loại phát hành
        </Label>
        <div
          role="group"
          aria-label="Chọn loại đĩa nhạc"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {TYPE_OPTIONS.map((opt) => {
            const active = selectedType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setValue("type", opt.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={cn(
                  "h-10 rounded-xl border text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-brand"
                    : "bg-surface-1/60 text-muted-foreground border-border/70 hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Release Date + Visibility */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="album-release-date"
              className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
            >
              Ngày phát hành
            </Label>
            <button
              type="button"
              onClick={handleSetToday}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
            >
              <CalendarDays className="size-3" aria-hidden="true" />
              Hôm nay
            </button>
          </div>
          <Input
            id="album-release-date"
            type="date"
            {...register("releaseDate")}
            className={cn(
              "h-11 rounded-xl bg-surface-1/60 border-border/70 font-mono tabular-nums font-medium",
              errors.releaseDate && "border-destructive",
            )}
          />
          {errors.releaseDate && (
            <p className="text-xs text-destructive font-semibold flex items-center gap-1.5">
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              {errors.releaseDate.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Trạng thái hiển thị
          </Label>
          <button
            type="button"
            aria-pressed={isPublic}
            onClick={() =>
              setValue("isPublic", !isPublic, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            className={cn(
              "w-full flex items-center justify-between px-3.5 h-11 rounded-xl border transition-all",
              isPublic
                ? "bg-success/10 border-success/40 hover:bg-success/15"
                : "bg-surface-1/60 border-border/70 hover:bg-surface-2",
            )}
          >
            <div className="flex items-center gap-2">
              {isPublic ? (
                <Globe className="size-4 text-success" aria-hidden="true" />
              ) : (
                <Lock className="size-4 text-warning" aria-hidden="true" />
              )}
              <span className="text-sm font-bold text-foreground">
                {isPublic ? "Công khai" : "Riêng tư"}
              </span>
            </div>
            <div
              className={cn(
                "w-9 h-5 rounded-full relative transition-colors duration-200",
                isPublic ? "bg-success" : "bg-muted-foreground/35",
              )}
            >
              <div
                className={cn(
                  "absolute top-[2px] w-4 h-4 bg-card rounded-full transition-all duration-200 shadow-raised",
                  isPublic ? "left-[18px]" : "left-[2px]",
                )}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Theme Color Swatches */}
      <div className="rounded-xl border border-border/60 bg-surface-1/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-primary" aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
              Màu chủ đề
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleSelectColor(ALBUM_DEFAULT_THEME_COLOR)}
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
                value={
                  /^#[0-9a-f]{6}$/i.test(themeColor)
                    ? themeColor
                    : ALBUM_DEFAULT_THEME_COLOR
                }
                onChange={(e) => handleSelectColor(e.target.value)}
                className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] cursor-pointer p-0 m-0"
              />
            </label>
            <Input
              {...register("themeColor")}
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

      {/* Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label
            htmlFor="album-description"
            className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
          >
            Mô tả ngắn
          </Label>
          <span
            className={cn(
              "text-[11px] font-mono tabular-nums",
              descriptionValue.length > DESC_MAX
                ? "text-destructive font-bold"
                : "text-muted-foreground",
            )}
          >
            {descriptionValue.length} / {DESC_MAX}
          </span>
        </div>
        <Textarea
          id="album-description"
          {...register("description")}
          rows={3}
          placeholder="Viết một đoạn ngắn giới thiệu câu chuyện hoặc phong cách của đĩa nhạc…"
          className={cn(
            "resize-none rounded-xl p-3 bg-surface-1/60 border-border/70 focus-visible:ring-primary/30 text-sm",
            errors.description && "border-destructive",
          )}
        />
        {errors.description && (
          <p className="text-xs text-destructive font-semibold flex items-center gap-1.5">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {errors.description.message}
          </p>
        )}
      </div>
    </div>
  );
};

export default GeneralInfoSection;
