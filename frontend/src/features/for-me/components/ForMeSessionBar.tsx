import { memo, useState } from "react";
import {
  Compass,
  History,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type ForMeMood = "focus" | "sad" | "energy";

const MOODS: { id: ForMeMood; label: string }[] = [
  { id: "focus", label: "Tập trung" },
  { id: "sad", label: "Buồn" },
  { id: "energy", label: "Năng lượng" },
];

interface ForMeSessionBarProps {
  mix: number;
  mood: ForMeMood | null;
  refreshing: boolean;
  onMix: (mix: number) => void;
  onMood: (mood: ForMeMood | null) => void;
  onRefresh: () => void;
}

export const ForMeSessionBar = memo(
  ({
    mix,
    mood,
    refreshing,
    onMix,
    onMood,
    onRefresh,
  }: ForMeSessionBarProps) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const hasActiveFilter = mood !== null || Math.abs(mix - 0.5) > 0.01;
    const isRediscoverPreset = mix <= 0.2;
    const isDeepCutPreset = mix >= 0.85;

    return (
      <div className="pointer-events-auto absolute left-4 top-[72px] z-30 flex md:left-8">
        <AnimatePresence mode="wait">
          {!isExpanded ? (
            <motion.button
              key="collapsed"
              type="button"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsExpanded(true)}
              className="relative flex h-10 w-10 items-center justify-center rounded-full media-control backdrop-blur-xl shadow-raised transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              aria-label="Mở tùy chỉnh phiên nghe"
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
              {hasActiveFilter && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-media-bg"
                />
              )}
            </motion.button>
          ) : (
            <motion.div
              key="expanded"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="flex w-full max-w-[calc(100vw-32px)] lg:max-w-fit items-center gap-1.5 overflow-hidden rounded-full border border-media-border/15 bg-media-surface/80 p-1.5 backdrop-blur-2xl shadow-floating"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-2">
                <label className="flex shrink-0 items-center gap-2 rounded-full bg-media-border/10 px-3 py-1.5 text-[11px] font-medium text-media-fg transition-colors hover:bg-media-border/15">
                  <span>Quen thuộc</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={mix}
                    aria-label="Quen thuộc hoặc khám phá"
                    onChange={(event) => onMix(Number(event.target.value))}
                    className="w-16 sm:w-20 accent-primary"
                  />
                  <span>Khám phá</span>
                </label>

                <button
                  type="button"
                  aria-pressed={isRediscoverPreset}
                  onClick={() => onMix(isRediscoverPreset ? 0.5 : 0.15)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                    isRediscoverPreset
                      ? "bg-warning/20 text-warning border border-warning/40 shadow-glow-xs"
                      : "bg-transparent text-media-fg-muted hover:bg-media-border/10 hover:text-media-fg",
                  )}
                >
                  <History className="size-3" aria-hidden="true" />
                  Hồi ức
                </button>

                <button
                  type="button"
                  aria-pressed={isDeepCutPreset}
                  onClick={() => onMix(isDeepCutPreset ? 0.5 : 0.9)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                    isDeepCutPreset
                      ? "bg-info/20 text-info border border-info/40 shadow-glow-xs"
                      : "bg-transparent text-media-fg-muted hover:bg-media-border/10 hover:text-media-fg",
                  )}
                >
                  <Compass className="size-3" aria-hidden="true" />
                  Đào kho sâu
                </button>

                <div
                  className="mx-0.5 h-4 w-px shrink-0 bg-media-border/15"
                  aria-hidden="true"
                />

                {MOODS.map((item) => {
                  const active = mood === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onMood(active ? null : item.id)}
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                        active
                          ? "bg-primary text-primary-foreground shadow-glow-xs"
                          : "bg-transparent text-media-fg-muted hover:bg-media-border/10 hover:text-media-fg",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}

                <div
                  className="mx-0.5 h-4 w-px shrink-0 bg-media-border/15"
                  aria-hidden="true"
                />

                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={refreshing}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-media-border/10 px-3 py-1.5 text-[11px] font-medium text-media-fg transition-colors hover:bg-media-border/20 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <RefreshCw
                    className={cn("size-3", refreshing && "animate-spin")}
                    aria-hidden="true"
                  />
                  Làm mới
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-media-border/10 text-media-fg-muted transition-colors hover:bg-media-border/20 hover:text-media-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  },
);

ForMeSessionBar.displayName = "ForMeSessionBar";
