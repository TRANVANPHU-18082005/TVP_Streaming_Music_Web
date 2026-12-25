import { memo, useEffect } from "react";
import { motion } from "framer-motion";
import { ChevronDown, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// PRIMITIVE — tokenized skeleton block (uses .skeleton from index.css)
// ─────────────────────────────────────────────────────────────────────────────

interface ShimmerProps {
  className?: string;
  rounded?: "sm" | "md" | "lg" | "full";
}

const Shimmer = memo(({ className, rounded = "md" }: ShimmerProps) => {
  const radiusMap = {
    sm: "rounded",
    md: "rounded-md",
    lg: "rounded-xl",
    full: "rounded-full",
  };
  return (
    <div
      className={cn("skeleton", radiusMap[rounded], className)}
      aria-hidden="true"
    />
  );
});
Shimmer.displayName = "Shimmer";

// ─────────────────────────────────────────────────────────────────────────────
// HEADER — interactive collapse / close buttons + sleek status pill
// ─────────────────────────────────────────────────────────────────────────────

interface SkeletonHeaderProps {
  onCollapse?: () => void;
}

const SkeletonHeader = memo(({ onCollapse }: SkeletonHeaderProps) => (
  <header className="flex items-center justify-between px-4 h-16 shrink-0 gap-2">
    <button
      type="button"
      onClick={onCollapse}
      disabled={!onCollapse}
      aria-label="Thu nhỏ trình phát"
      title="Thu nhỏ trình phát"
      className="flex items-center justify-center size-10 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-40 disabled:pointer-events-none"
    >
      <ChevronDown className="size-7" strokeWidth={2} />
    </button>

    <div className="flex flex-col items-center gap-2 min-w-0">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-1/80 border border-border/60 text-[11px] font-medium text-muted-foreground">
        <Loader2 className="size-3 text-primary animate-spin shrink-0" />
        <span className="truncate">Đang tải bài hát...</span>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {[20, 6, 6, 6].map((w, i) => (
          <span
            key={i}
            className={cn(
              "h-[3px] rounded-full",
              i === 0 ? "bg-primary/50" : "bg-foreground/15",
            )}
            style={{ width: w }}
          />
        ))}
      </div>
    </div>

    <button
      type="button"
      onClick={onCollapse}
      disabled={!onCollapse}
      aria-label="Đóng trình phát"
      title="Đóng"
      className="flex items-center justify-center size-10 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-40 disabled:pointer-events-none"
    >
      <X className="size-5" strokeWidth={2} />
    </button>
  </header>
));
SkeletonHeader.displayName = "SkeletonHeader";

// ─────────────────────────────────────────────────────────────────────────────
// VINYL SKELETON — responsive ring + concentric grooves + spindle hole
// ─────────────────────────────────────────────────────────────────────────────

const SkeletonVinylDisk = memo(() => (
  <div className="flex items-center justify-center w-full p-8 lg:p-10">
    <div className="relative aspect-square w-[200px] sm:w-[232px] lg:w-[292px]">
      {/* Subtle brand halo */}
      <div
        className="absolute -inset-2 rounded-full border border-primary/20 shadow-[0_0_28px_hsl(var(--primary)/0.14)] pointer-events-none"
        aria-hidden="true"
      />

      {/* Vinyl disc */}
      <div
        className="relative size-full rounded-full skeleton border-[5px] border-border/80 shadow-brand overflow-hidden flex items-center justify-center"
        aria-hidden="true"
      >
        <div className="absolute inset-[18%] rounded-full border border-foreground/[0.05] pointer-events-none" />
        <div className="absolute inset-[32%] rounded-full border border-foreground/[0.05] pointer-events-none" />
        <div className="relative z-10 size-7 rounded-full bg-media-bg border border-border/80 shadow-inner" />
      </div>
    </div>
  </div>
));
SkeletonVinylDisk.displayName = "SkeletonVinylDisk";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK INFO ROW SKELETON (mobile)
// ─────────────────────────────────────────────────────────────────────────────

const SkeletonTrackInfoRow = memo(() => (
  <div className="flex items-center gap-3">
    <Shimmer rounded="lg" className="h-6 w-12 shrink-0" />

    <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
      <Shimmer className="h-4 w-3/5 max-w-[200px]" />
      <Shimmer className="h-3 w-2/5 max-w-[130px]" />
    </div>

    <Shimmer rounded="full" className="size-8 shrink-0" />
  </div>
));
SkeletonTrackInfoRow.displayName = "SkeletonTrackInfoRow";

// ─────────────────────────────────────────────────────────────────────────────
// PROGRESS BAR SKELETON
// ─────────────────────────────────────────────────────────────────────────────

const SkeletonProgress = memo(({ hasLabels }: { hasLabels?: boolean }) => (
  <div className="space-y-2">
    <div className="relative h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
      <div
        className="h-full w-1/3 bg-primary/30 rounded-full animate-progress"
        aria-hidden="true"
      />
    </div>
    {hasLabels && (
      <div className="flex justify-between">
        <Shimmer className="h-2.5 w-8" />
        <Shimmer className="h-2.5 w-8" />
      </div>
    )}
  </div>
));
SkeletonProgress.displayName = "SkeletonProgress";

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLS ROW SKELETON — brand-tinted center loading button
// ─────────────────────────────────────────────────────────────────────────────

const SkeletonControlsRow = memo(() => (
  <div className="flex items-center justify-between w-full max-w-md mx-auto">
    <Shimmer rounded="full" className="size-9" />
    <Shimmer rounded="full" className="size-8" />
    <div
      className="size-16 lg:size-[72px] rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shadow-brand"
      aria-hidden="true"
    >
      <Loader2 className="size-6 text-primary animate-spin" />
    </div>
    <Shimmer rounded="full" className="size-8" />
    <Shimmer rounded="full" className="size-9" />
  </div>
));
SkeletonControlsRow.displayName = "SkeletonControlsRow";

// ─────────────────────────────────────────────────────────────────────────────
// TOOLBAR SKELETON — 6 slots matching FullPlayer's Toolbar
// ─────────────────────────────────────────────────────────────────────────────

const SkeletonToolbar = memo(() => (
  <div className="flex items-center justify-between pt-3 border-t border-border/60">
    <Shimmer rounded="lg" className="size-9" />
    <Shimmer rounded="lg" className="size-9" />
    <Shimmer rounded="lg" className="h-7 w-12" />
    <Shimmer rounded="lg" className="size-9" />
    <Shimmer rounded="lg" className="size-9" />
    <Shimmer rounded="lg" className="size-9" />
  </div>
));
SkeletonToolbar.displayName = "SkeletonToolbar";

// ─────────────────────────────────────────────────────────────────────────────
// DESKTOP RIGHT PANEL SKELETON
// ─────────────────────────────────────────────────────────────────────────────

const SkeletonDesktopRightPanel = memo(() => (
  <div className="hidden lg:flex flex-col lg:w-[50%] xl:w-[45%] border-l border-border/60 overflow-hidden relative">
    <div className="absolute inset-0 shrink-0 px-10 pt-16 pb-6 flex flex-col">
      {/* Track title + artist + badges */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="min-w-0 flex-1 space-y-2.5">
          <Shimmer className="h-8 w-4/5" />
          <Shimmer className="h-4 w-2/5" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Shimmer rounded="lg" className="h-6 w-12" />
          <Shimmer rounded="full" className="size-8" />
        </div>
      </div>

      {/* Progress */}
      <SkeletonProgress hasLabels />

      {/* Controls */}
      <div className="mt-8">
        <SkeletonControlsRow />
      </div>

      {/* Toolbar */}
      <div className="mt-8">
        <SkeletonToolbar />
      </div>
    </div>
  </div>
));
SkeletonDesktopRightPanel.displayName = "SkeletonDesktopRightPanel";

// ─────────────────────────────────────────────────────────────────────────────
// FULL PLAYER SKELETON — public export
// ─────────────────────────────────────────────────────────────────────────────

export interface FullPlayerSkeletonProps {
  /** Called when user clicks close/collapse, presses Escape, or swipes down */
  onCollapse?: () => void;
  visible?: boolean;
}

export const FullPlayerSkeleton = memo(
  ({ onCollapse, visible = true }: FullPlayerSkeletonProps) => {
    useEffect(() => {
      if (!visible || !onCollapse) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          onCollapse();
        }
      };
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }, [visible, onCollapse]);

    if (!visible) return null;

    return (
      <motion.div
        initial={{ y: "100%", opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="fp-surface fixed inset-0 z-[60] flex flex-col h-dvh overflow-hidden select-none bg-media-bg isolate"
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.13 }}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 500) onCollapse?.();
        }}
        role="status"
        aria-label="Đang tải trình phát nhạc"
        aria-busy="true"
      >
        {/* Subtle ambient background glow matching PlayerBackground */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 65% 50% at 50% 25%, hsl(var(--primary) / 0.10) 0%, transparent 72%)",
          }}
          aria-hidden="true"
        />

        <div className="mx-auto w-full h-full relative z-10 flex flex-col lg:flex-row lg:items-stretch lg:max-w-4xl xl:max-w-5xl">
          {/* ── LEFT PANEL ── */}
          <div className="flex flex-col flex-1 min-h-0 lg:flex-initial lg:w-[50%] xl:w-[55%]">
            <SkeletonHeader onCollapse={onCollapse} />

            {/* Vinyl placeholder */}
            <main className="relative flex-1 overflow-hidden flex items-center justify-center">
              <SkeletonVinylDisk />
            </main>

            {/* ── MOBILE BOTTOM CONTROLS ── */}
            <div className="lg:hidden bg-transparent">
              <div className="px-6 pb-6 pt-2 space-y-5 shrink-0">
                <SkeletonTrackInfoRow />
                <div className="h-px w-full bg-border/50" aria-hidden="true" />
                <SkeletonProgress hasLabels />
                <SkeletonControlsRow />
                <SkeletonToolbar />
              </div>
            </div>
          </div>

          {/* ── RIGHT PANEL (desktop) ── */}
          <SkeletonDesktopRightPanel />
        </div>
      </motion.div>
    );
  },
);

FullPlayerSkeleton.displayName = "FullPlayerSkeleton";
export default FullPlayerSkeleton;
