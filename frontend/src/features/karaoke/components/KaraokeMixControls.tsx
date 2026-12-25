import { Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  clampSyncOffset,
  SYNC_OFFSET_MAX_MS,
  SYNC_OFFSET_MIN_MS,
  SYNC_OFFSET_STEP_MS,
} from "../utils/mixSync";

const OFFSET_PRESETS = [-100, -50, 0, 50, 100] as const;

interface VolumeSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export const KaraokeVolumeSlider = ({
  label,
  value,
  onChange,
  disabled,
}: VolumeSliderProps) => {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs sm:text-sm">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="rounded-full bg-surface-1 border border-border/65 px-2 py-0.5 font-mono tabular-nums text-[11px] font-semibold text-muted-foreground">
          {Math.round(value)}%
        </span>
      </div>
      <Slider
        value={[value]}
        min={0}
        max={100}
        step={1}
        disabled={disabled}
        onValueChange={([next]) => onChange(next ?? 0)}
        aria-label={label}
      />
    </div>
  );
};

interface OffsetSliderProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export const KaraokeOffsetSlider = ({
  value,
  onChange,
  disabled,
}: OffsetSliderProps) => {
  const nudge = (delta: number) => onChange(clampSyncOffset(value + delta));
  const caption =
    value === 0
      ? "Khớp với beat"
      : value > 0
        ? `Giọng trễ ${value} ms`
        : `Giọng sớm ${Math.abs(value)} ms`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-semibold text-foreground">Lệch nhịp</span>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 font-mono tabular-nums text-[11px] font-semibold",
              value === 0
                ? "border-success/25 bg-success/12 text-success"
                : "border-warning/25 bg-warning/12 text-warning",
            )}
          >
            {caption}
          </span>
          {value !== 0 && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(0)}
              aria-label="Đặt lại lệch nhịp"
              className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="size-8 shrink-0 rounded-full border-border/70 bg-surface-1"
          disabled={disabled || value <= SYNC_OFFSET_MIN_MS}
          onClick={() => nudge(-SYNC_OFFSET_STEP_MS)}
          aria-label="Giọng sớm hơn 50 mili giây"
        >
          <Minus className="size-3.5" />
        </Button>
        <Slider
          value={[value]}
          min={SYNC_OFFSET_MIN_MS}
          max={SYNC_OFFSET_MAX_MS}
          step={SYNC_OFFSET_STEP_MS}
          disabled={disabled}
          onValueChange={([next]) => onChange(clampSyncOffset(next ?? 0))}
          aria-label="Lệch nhịp giữa giọng và beat"
        />
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="size-8 shrink-0 rounded-full border-border/70 bg-surface-1"
          disabled={disabled || value >= SYNC_OFFSET_MAX_MS}
          onClick={() => nudge(SYNC_OFFSET_STEP_MS)}
          aria-label="Giọng muộn hơn 50 mili giây"
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {OFFSET_PRESETS.map((preset) => {
          const active = value === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              onClick={() => onChange(preset)}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[11px] font-mono tabular-nums font-semibold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {preset > 0 ? `+${preset}` : preset}ms
            </button>
          );
        })}
      </div>
    </div>
  );
};
