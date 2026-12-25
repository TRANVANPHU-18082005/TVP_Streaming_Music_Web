import React from "react";
import { Controller } from "react-hook-form";
import {
  Palette,
  Hash,
  Paintbrush,
  AlertCircle,
  RotateCcw,
  Check,
  TrendingUp,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getContrastInk } from "@/utils/color";
import { cn } from "@/lib/utils";
import { GENRE_DEFAULT_COLOR } from "../utils/formMapper";

interface Props {
  register: any;
  control: any;
  setValue: any;
  errors: any;
  watchColor?: string;
  watchGradient?: string;
  watchPriority?: number;
  watchIsTrending?: boolean;
}

const LABEL_CLASS =
  "text-[11px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 w-fit";

const COLOR_SWATCHES = [
  { hex: "#7c3aed", label: "Tím Studio" },
  { hex: "#ec4899", label: "Hồng Neon" },
  { hex: "#e11d48", label: "Đỏ Velvet" },
  { hex: "#f97316", label: "Cam Hoàng Hôn" },
  { hex: "#eab308", label: "Vàng Năng Lượng" },
  { hex: "#10b981", label: "Xanh Mint" },
  { hex: "#0ea5e9", label: "Xanh Đại Dương" },
  { hex: "#4f46e5", label: "Indigo Đêm" },
] as const;

const PRIORITY_PRESETS = [0, 10, 50, 100] as const;

const CURATED_GRADIENTS = [
  {
    label: "Hoàng hôn",
    value: "linear-gradient(135deg, #f97316 0%, #e11d48 100%)",
  },
  {
    label: "Neon Tím",
    value: "linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)",
  },
  {
    label: "Đại dương",
    value: "linear-gradient(135deg, #0ea5e9 0%, #4f46e5 100%)",
  },
  {
    label: "Rừng Mint",
    value: "linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)",
  },
  {
    label: "Nhung đỏ",
    value: "linear-gradient(135deg, #e11d48 0%, #1e1b4b 100%)",
  },
] as const;

const GenreDesignFields: React.FC<Props> = ({
  register,
  control,
  setValue,
  errors,
  watchColor,
  watchGradient,
  watchPriority,
  watchIsTrending,
}) => {
  const activeColor =
    watchColor && /^#[0-9a-fA-F]{6}$/.test(watchColor)
      ? watchColor
      : GENRE_DEFAULT_COLOR;

  const autoGradient = `linear-gradient(135deg, ${activeColor} 0%, #121212 100%)`;

  const gradientPresets = [
    { label: "Tự động", value: autoGradient },
    ...CURATED_GRADIENTS,
  ];

  return (
    <div className="space-y-6">
      {/* ── COLOR SWATCHES + HEX ── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label className={LABEL_CLASS}>
            <Palette className="size-3.5" aria-hidden="true" /> Màu chủ đạo
          </Label>
          <button
            type="button"
            onClick={() =>
              setValue("color", GENRE_DEFAULT_COLOR, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <RotateCcw className="size-3" aria-hidden="true" /> Mặc định
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-surface-1/60">
          {COLOR_SWATCHES.map((swatch) => {
            const isActive =
              (watchColor || "").toLowerCase() === swatch.hex.toLowerCase();
            const isDarkInk = getContrastInk(swatch.hex) === "dark";
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.label}
                aria-label={`Chọn màu ${swatch.label}`}
                onClick={() =>
                  setValue("color", swatch.hex, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={cn(
                  "size-8 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110",
                  isActive
                    ? "border-foreground scale-110 shadow-raised"
                    : "border-transparent",
                )}
                style={{ backgroundColor: swatch.hex }}
              >
                {isActive && (
                  <Check
                    className={cn(
                      "size-4",
                      isDarkInk ? "text-media-bg" : "text-media-fg",
                    )}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          <div className="ml-auto flex items-center gap-2">
            <div className="relative size-8 rounded-lg overflow-hidden border border-border shrink-0 cursor-pointer">
              <input
                type="color"
                value={activeColor}
                onChange={(e) =>
                  setValue("color", e.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                aria-label="Chọn màu tùy chỉnh"
                className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] cursor-pointer"
              />
            </div>
            <Input
              {...register("color")}
              placeholder="#7c3aed"
              className={cn(
                "h-8 w-24 font-mono text-xs uppercase bg-background border-border/70 rounded-lg",
                errors.color && "border-destructive",
              )}
            />
          </div>
        </div>
        {errors.color && (
          <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
            <AlertCircle className="size-3.5" aria-hidden="true" />
            {errors.color.message as string}
          </p>
        )}
      </div>

      {/* ── GRADIENT PRESETS + CSS INPUT ── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="genre-gradient" className={LABEL_CLASS}>
            <Paintbrush className="size-3.5" aria-hidden="true" /> Background
            Gradient CSS
          </Label>
          {watchGradient && (
            <button
              type="button"
              onClick={() =>
                setValue("gradient", "", {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive transition-colors"
            >
              <X className="size-3" aria-hidden="true" /> Xóa gradient
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {gradientPresets.map((preset) => {
            const active = watchGradient === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setValue("gradient", preset.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className={cn(
                  "group flex flex-col gap-1.5 p-1.5 rounded-xl border text-center transition-all",
                  active
                    ? "border-primary bg-primary/10 shadow-raised"
                    : "border-border/60 bg-surface-1/60 hover:border-primary/40",
                )}
              >
                <span
                  className="h-8 w-full rounded-lg border border-border/40"
                  style={{ background: preset.value }}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-semibold text-foreground truncate">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <Input
            id="genre-gradient"
            {...register("gradient")}
            placeholder="linear-gradient(135deg, #7c3aed 0%, #121212 100%)"
            className={cn(
              "h-10 bg-surface-1/60 border-border/70 font-mono text-xs rounded-xl focus-visible:ring-1 focus-visible:ring-primary",
              errors.gradient && "border-destructive",
            )}
          />
          <div
            className="size-10 rounded-xl border border-border/70 shadow-raised shrink-0 relative overflow-hidden bg-surface-2"
            title="Xem trước Gradient"
            aria-hidden="true"
          >
            <div
              className="absolute inset-0"
              style={{ background: watchGradient || activeColor }}
            />
          </div>
        </div>
        {errors.gradient && (
          <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
            <AlertCircle className="size-3.5" aria-hidden="true" />
            {errors.gradient.message as string}
          </p>
        )}
      </div>

      {/* ── PRIORITY ── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="genre-priority" className={LABEL_CLASS}>
            <Hash className="size-3.5" aria-hidden="true" /> Độ ưu tiên hiển
            thị (0–100)
          </Label>
          <span className="text-[11px] text-muted-foreground">
            Số lớn hơn đứng trước
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="genre-priority"
            type="number"
            min={0}
            max={100}
            {...register("priority", { valueAsNumber: true })}
            className={cn(
              "h-10 w-28 bg-surface-1/60 border-border/70 font-mono tabular-nums text-sm font-bold rounded-xl focus-visible:ring-1 focus-visible:ring-primary",
              errors.priority && "border-destructive",
            )}
          />
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRIORITY_PRESETS.map((num) => {
              const active = Number(watchPriority) === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() =>
                    setValue("priority", num, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  className={cn(
                    "h-8 px-3 rounded-lg border text-xs font-mono tabular-nums font-bold transition-colors",
                    active
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 bg-surface-1 text-muted-foreground hover:text-foreground hover:border-border",
                  )}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
        {errors.priority && (
          <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
            <AlertCircle className="size-3.5" aria-hidden="true" />
            {errors.priority.message as string}
          </p>
        )}
      </div>

      {/* ── TRENDING TOGGLE ── */}
      <div
        className={cn(
          "w-full flex items-center justify-between gap-4 p-4 border rounded-2xl transition-all",
          watchIsTrending
            ? "border-warning/40 bg-warning/10 shadow-raised"
            : "border-border/60 bg-surface-1/60",
        )}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={cn(
              "p-2.5 rounded-xl border shrink-0 transition-colors",
              watchIsTrending
                ? "bg-warning/15 text-warning border-warning/30"
                : "bg-surface-2 text-muted-foreground border-border/60",
            )}
          >
            <TrendingUp className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">
              Thể loại thịnh hành (Trending)
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {watchIsTrending
                ? "Đang hiển thị nổi bật trên Trang chủ và mục Khám phá."
                : "Bật để ưu tiên xuất hiện trong khu vực Thể loại nổi bật."}
            </p>
          </div>
        </div>

        <Controller
          control={control}
          name="isTrending"
          render={({ field }) => (
            <Switch
              checked={Boolean(field.value)}
              onCheckedChange={(checked) =>
                setValue("isTrending", Boolean(checked), {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              aria-label="Bật hoặc tắt thể loại thịnh hành"
              className="shrink-0"
            />
          )}
        />
      </div>
    </div>
  );
};

export default GenreDesignFields;
