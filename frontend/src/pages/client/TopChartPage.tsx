import React, {
  memo,
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  lazy,
  Suspense,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Loader2,
  BarChart2,
  Flame,
  Globe2,
  Info,
  TrendingUp,
  Music2,
  ChevronUp,
  ArrowDown,
} from "lucide-react";

import {
  RankedTrack,
  useRealtimeChart,
} from "@/features/track/hooks/useRealtimeChart";
// Lazy-load heavy track components to split large chart/vendor bundles
const ChartItem = lazy(() =>
  import("@/features/track/components/ChartItem").then((m) => ({
    default: m.default ?? m.ChartItem,
  })),
);
const ChartLine = lazy(() =>
  import("@/features/track/components/ChartLine").then((m) => ({
    default: m.default ?? m.ChartLine,
  })),
);
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import SectionAmbient from "@/components/SectionAmbient";
import TopChartPageSkeleton from "@/features/analytics/components/TopChartPageSkeleton";

import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useNavigate } from "react-router-dom";
import { WaveformLoader } from "@/components/ui/MusicLoadingEffects";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IChartDataPoint } from "@/features/track";
import { useSyncInteractionsPaged } from "@/features/interaction/hooks/useSyncInteractionsPaged";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const INITIAL_VISIBLE = 10;
const EXPO_EASE = [0.22, 1, 0.36, 1] as const;

const RANK_STYLES = [
  { token: "--wave-1", label: "Top 1" },
  { token: "--wave-5", label: "Top 2" },
  { token: "--wave-4", label: "Top 3" },
] as const;

const SKELETON_WIDTHS = [
  { title: "42%", artist: "26%" },
  { title: "55%", artist: "32%" },
  { title: "38%", artist: "20%" },
  { title: "48%", artist: "28%" },
  { title: "61%", artist: "35%" },
  { title: "44%", artist: "24%" },
  { title: "52%", artist: "30%" },
  { title: "39%", artist: "22%" },
  { title: "58%", artist: "34%" },
  { title: "46%", artist: "27%" },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// ANIMATION FACTORIES
// ─────────────────────────────────────────────────────────────────────────────

const fadeUp = (delay = 0, reduced = false) =>
  reduced
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.15 },
      }
    : ({
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { delay, duration: 0.54, ease: EXPO_EASE },
      } as const);

const listItem = (index: number, reduced = false) =>
  reduced
    ? {
        layout: true as const,
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.12 },
      }
    : ({
        layout: true as const,
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, scale: 0.97 },
        transition: {
          type: "spring" as const,
          stiffness: 500,
          damping: 30,
          delay: Math.min(index * 0.028, 0.35),
        },
      } as const);

// ─────────────────────────────────────────────────────────────────────────────
// usePullToRefresh — Production v2 (fully ref-based, zero re-renders)
// ─────────────────────────────────────────────────────────────────────────────

const PULL_THRESHOLD = 72;

interface PullIndicatorHandle {
  indicatorRef: React.RefObject<HTMLDivElement | null>;
  textRef: React.RefObject<HTMLSpanElement | null>;
  arrowRef: React.RefObject<HTMLSpanElement | null>;
}

function usePullToRefresh(
  onRefresh: () => void,
  handle: PullIndicatorHandle,
): void {
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const startY = useRef<number | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const { indicatorRef, textRef, arrowRef } = handle;

    const showIndicator = (progress: number) => {
      const el = indicatorRef.current;
      const txt = textRef.current;
      const arrow = arrowRef.current;
      if (!el) return;

      el.style.opacity = String(Math.min(progress, 1));
      el.style.transform = `translateY(${progress > 0 ? 0 : -32}px)`;
      el.style.display = progress > 0 ? "flex" : "none";

      if (txt)
        txt.textContent = progress >= 1 ? "Thả để làm mới" : "Kéo để làm mới";
      if (arrow)
        arrow.style.transform = `rotate(${progress >= 1 ? 180 : 0}deg)`;
    };

    const hideIndicator = () => {
      const el = indicatorRef.current;
      if (el) {
        el.style.opacity = "0";
        el.style.display = "none";
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (window.scrollY > 4) return;
      startY.current = e.touches[0].clientY;
      progressRef.current = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (startY.current === null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0) {
        startY.current = null;
        hideIndicator();
        return;
      }
      progressRef.current = Math.min(dy / PULL_THRESHOLD, 1);
      showIndicator(progressRef.current);
    };

    const onTouchEnd = () => {
      if (progressRef.current >= 1) onRefreshRef.current();
      startY.current = null;
      progressRef.current = 0;
      hideIndicator();
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [handle]);
}

// ─────────────────────────────────────────────────────────────────────────────
// useSticky — Production v2 (IntersectionObserver, no layout thrash)
// ─────────────────────────────────────────────────────────────────────────────

function useSticky<T extends HTMLElement>(): [React.RefObject<T>, boolean] {
  const ref = useRef<T>(null!);
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setSticky(!entry.isIntersecting),
      { threshold: 0, rootMargin: "0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, sticky];
}

// ─────────────────────────────────────────────────────────────────────────────
// PULL INDICATOR — shown at top of page during pull gesture
// ─────────────────────────────────────────────────────────────────────────────

const PullIndicator = React.forwardRef<
  HTMLDivElement,
  {
    textRef: React.Ref<HTMLSpanElement>;
    arrowRef: React.Ref<HTMLSpanElement>;
  }
>(({ textRef, arrowRef }, ref) => (
  <div
    ref={ref}
    aria-live="polite"
    aria-label="Kéo để làm mới"
    className="fixed top-3 inset-x-0 z-50 flex justify-center pointer-events-none transition-[opacity,transform] duration-150"
    style={{ opacity: 0, display: "none" }}
  >
    <div
      className={cn(
        "flex items-center gap-2 px-3.5 py-1.5 rounded-full",
        "glass-frosted border border-border/40 shadow-raised",
        "text-[11px] font-bold text-primary uppercase tracking-wide",
      )}
    >
      <span ref={arrowRef} className="transition-transform duration-200">
        <ArrowDown className="w-3 h-3" aria-hidden="true" />
      </span>
      <span ref={textRef}>Kéo để làm mới</span>
    </div>
  </div>
));
PullIndicator.displayName = "PullIndicator";

// ─────────────────────────────────────────────────────────────────────────────
// LIVE BADGE
// ─────────────────────────────────────────────────────────────────────────────

const LiveBadge = memo(({ time }: { time: string }) => (
  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold uppercase tracking-widest font-mono tabular-nums shadow-xs select-none">
    <span className="relative flex h-[7px] w-[7px]" aria-hidden="true">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
      <span className="relative inline-flex h-[7px] w-[7px] rounded-full bg-primary" />
    </span>
    Trực tiếp&nbsp;·&nbsp;{time}
  </div>
));
LiveBadge.displayName = "LiveBadge";

// ─────────────────────────────────────────────────────────────────────────────
// LEADER AVATARS
// ─────────────────────────────────────────────────────────────────────────────

const LeaderAvatars = memo(({ tracks }: { tracks: RankedTrack[] }) => {
  if (tracks.length < 3) return null;
  const top3 = tracks.slice(0, 3);
  return (
    <div className="flex items-center gap-3 shrink-0">
      <span
        className="hidden sm:block text-[10px] font-bold text-muted-foreground uppercase tracking-widest"
        aria-hidden="true"
      >
        Top 3
      </span>
      <div className="flex -space-x-2.5" role="list" aria-label="Top 3 bài hát">
        {top3.map((t, i) => (
          <div
            key={t._id}
            role="listitem"
            aria-label={`#${i + 1} — ${t.title} (${RANK_STYLES[i].label})`}
            className="relative group/avatar"
            style={{ zIndex: 3 - i }}
          >
            <div
              className={cn(
                "w-8 h-8 rounded-full overflow-hidden",
                "border-[2.5px] shadow-xs",
                "transition-transform duration-200 ease-out",
                "group-hover/avatar:scale-110 group-hover/avatar:z-10",
              )}
              style={{ borderColor: `hsl(var(${RANK_STYLES[i].token}))` }}
            >
              <ImageWithFallback
                src={t.coverImage}
                alt={`#${i + 1}: ${t.title}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
            <span
              aria-hidden="true"
              className={cn(
                "absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full",
                "flex items-center justify-center",
                "bg-card font-mono text-[9px] font-black leading-none",
                "border shadow-xs",
              )}
              style={{
                borderColor: `hsl(var(${RANK_STYLES[i].token}))`,
                color: `hsl(var(${RANK_STYLES[i].token}))`,
              }}
            >
              {i + 1}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
LeaderAvatars.displayName = "LeaderAvatars";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK SKELETON
// ─────────────────────────────────────────────────────────────────────────────

const TrackSkeleton = memo(({ index }: { index: number }) => {
  const w = SKELETON_WIDTHS[index % SKELETON_WIDTHS.length];
  return (
    <div
      className="flex items-center gap-2 md:gap-3 px-3 py-3 rounded-xl"
      style={{ animationDelay: `${index * 52}ms` }}
      aria-hidden="true"
    >
      <div className="w-[52px] shrink-0 flex flex-col items-center gap-1.5">
        <div className="skeleton h-[18px] w-5 rounded-sm" />
        <div className="skeleton h-3 w-6 rounded-full" />
      </div>
      <div className="skeleton skeleton-cover size-11 sm:size-12 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2 min-w-0">
        <div
          className="skeleton h-3.5 rounded-full"
          style={{ width: w.title }}
        />
        <div
          className="skeleton h-3 rounded-full"
          style={{ width: w.artist }}
        />
      </div>
      <div className="skeleton h-3 rounded-full hidden lg:block w-[172px] xl:w-[208px]" />
      <div className="skeleton h-3 w-10 rounded-full hidden sm:block" />
    </div>
  );
});
TrackSkeleton.displayName = "TrackSkeleton";

const TrackSkeletonList = memo(({ count }: { count: number }) => (
  <div
    className="flex flex-col gap-0.5"
    role="status"
    aria-label="Đang tải danh sách bài hát"
    aria-live="polite"
  >
    {Array.from({ length: count }, (_, i) => (
      <TrackSkeleton key={i} index={i} />
    ))}
  </div>
));
TrackSkeletonList.displayName = "TrackSkeletonList";

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────

const EmptyState = memo(() => (
  <div
    className="flex flex-col items-center justify-center py-24 gap-5 text-center"
    role="status"
    aria-label="Chưa có dữ liệu bảng xếp hạng"
  >
    <div className="relative">
      <div
        className="absolute inset-0 rounded-full bg-primary/10 blur-2xl scale-150 animate-glow-breathe"
        aria-hidden="true"
      />
      <div className="relative w-14 h-14 rounded-2xl flex items-center justify-center glass border border-border/60 shadow-raised">
        <Music2
          className="w-6 h-6 text-muted-foreground"
          aria-hidden="true"
          strokeWidth={1.5}
        />
      </div>
    </div>
    <div className="space-y-1.5">
      <p className="text-sm font-bold text-foreground tracking-tight">
        Chưa có dữ liệu bảng xếp hạng
      </p>
      <p className="text-xs text-muted-foreground max-w-[260px] leading-relaxed">
        Bảng xếp hạng sẽ hiển thị khi có đủ dữ liệu nghe nhạc. Hãy quay lại sau
        nhé.
      </p>
    </div>
  </div>
));
EmptyState.displayName = "EmptyState";

// ─────────────────────────────────────────────────────────────────────────────
// UPDATING BADGE
// ─────────────────────────────────────────────────────────────────────────────

const UpdatingBadge = memo(({ visible }: { visible: boolean }) => (
  <div aria-live="polite" aria-atomic="true">
    <AnimatePresence>
      {visible && (
        <motion.div
          key="updating"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/22 shadow-glow-xs"
        >
          <Loader2
            className="w-3 h-3 animate-spin text-primary"
            aria-hidden="true"
          />
          <span className="text-[10px] font-bold text-primary uppercase tracking-wide">
            Đang cập nhật
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
));
UpdatingBadge.displayName = "UpdatingBadge";

// ─────────────────────────────────────────────────────────────────────────────
// SHOW MORE BUTTON
// ─────────────────────────────────────────────────────────────────────────────

interface ShowMoreButtonProps {
  showAll: boolean;
  totalTracks: number;
  onToggle: () => void;
  reduced: boolean;
}

const ShowMoreButton = memo(
  ({ showAll, totalTracks, onToggle, reduced }: ShowMoreButtonProps) => {
    const remaining = totalTracks - INITIAL_VISIBLE;
    return (
      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.4, ease: EXPO_EASE }}
        className="mt-10 flex justify-center"
      >
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={onToggle}
          aria-expanded={showAll}
          aria-label={
            showAll ? "Thu gọn danh sách" : `Xem tất cả ${totalTracks} bài`
          }
          className="rounded-full gap-2 font-semibold text-xs uppercase tracking-wider shadow-raised hover:shadow-elevated"
        >
          {showAll ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              Thu gọn
            </>
          ) : (
            <>
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              {`Xem thêm ${remaining} bài`}
            </>
          )}
        </Button>
      </motion.div>
    );
  },
);
ShowMoreButton.displayName = "ShowMoreButton";

// ─────────────────────────────────────────────────────────────────────────────
// HERO SECTION
// ─────────────────────────────────────────────────────────────────────────────

interface HeroSectionProps {
  tracks: RankedTrack[];
  chartData: IChartDataPoint[];
  lastUpdated: string;
  reduced: boolean;
  isLoading: boolean;
}

const HeroSection = memo(
  ({
    tracks,
    chartData,
    lastUpdated,
    reduced,
    isLoading,
  }: HeroSectionProps) => (
    <section
      aria-label="Tổng quan bảng xếp hạng"
      className="relative pt-8 pb-8 md:pt-12 md:pb-12 overflow-hidden"
    >
      <div
        className="absolute inset-0 pointer-events-none -z-10"
        aria-hidden="true"
        style={{ contain: "strict" }}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[min(1000px,100%)] h-80 blur-[100px] rounded-full bg-primary/10" />
        <div
          className={cn(
            "absolute top-12 right-[8%] w-[280px] h-[180px] rounded-full blur-[72px]",
            !reduced && "animate-float-slow",
            "bg-wave-2/8",
          )}
        />
        <div
          className={cn(
            "absolute bottom-0 left-[5%] w-[220px] h-[150px] rounded-full blur-[60px]",
            !reduced && "animate-float-slower",
            "bg-wave-3/6",
          )}
        />
        <div
          className="absolute inset-0 opacity-[0.022] dark:opacity-[0.036]"
          style={{
            backgroundImage: [
              "linear-gradient(hsl(var(--foreground)/1) 1px, transparent 1px)",
              "linear-gradient(90deg, hsl(var(--foreground)/1) 1px, transparent 1px)",
            ].join(","),
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <motion.div
          {...fadeUp(0, reduced)}
          className="flex justify-center mb-5"
        >
          <LiveBadge time={lastUpdated} />
        </motion.div>

        <motion.div
          {...fadeUp(0.07, reduced)}
          className="text-center mb-8 md:mb-10"
        >
          <h1 className="font-display font-black tracking-[-0.04em] leading-[0.95] select-none text-[clamp(2.75rem,9vw,5.25rem)]">
            <span className="text-primary">#</span>
            <span className="text-foreground">Charts</span>
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
            Bảng xếp hạng âm nhạc Việt Nam cập nhật theo thời gian thực
          </p>
        </motion.div>

        {/* Chart card — single crisp glass surface with top accent hairline */}
        <motion.div {...fadeUp(0.14, reduced)}>
          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-border/70 bg-card/90 glass-frosted shadow-card">
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent"
            />
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border/50 bg-muted/20 dark:bg-muted/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center bg-primary/10 border border-primary/20">
                  <BarChart2
                    className="w-[18px] h-[18px] text-primary"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold text-foreground tracking-tight leading-tight">
                    Xu hướng 24 giờ
                  </p>
                  <p className="text-xs text-muted-foreground leading-tight mt-0.5 truncate">
                    Lượt nghe theo thời gian thực
                  </p>
                </div>
              </div>
              <LeaderAvatars tracks={tracks} />
            </div>

            <div className="p-4 sm:p-5">
              {/*
                chartAnimationDelay: hero title finishes at ~0.61s.
                Adding 0.2s gap gives the eye time to land before lines draw.
              */}
              <ErrorBoundary name="biểu đồ" size="sm">
                <Suspense
                  fallback={
                    <div className="h-44">
                      <div className="skeleton rounded-xl h-full" />
                    </div>
                  }
                >
                  <ChartLine
                    data={chartData}
                    tracks={tracks}
                    animationDelay={reduced ? 0 : 0.81}
                    isLoading={isLoading}
                  />
                </Suspense>
              </ErrorBoundary>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  ),
);
HeroSection.displayName = "HeroSection";

// ─────────────────────────────────────────────────────────────────────────────
// STICKY LIST HEADER
// ─────────────────────────────────────────────────────────────────────────────

interface StickyHeaderProps {
  totalTracks: number;
  isUpdating: boolean;
  visible: boolean;
}

const StickyHeader = memo(
  ({ totalTracks, isUpdating, visible }: StickyHeaderProps) => (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="sticky-header"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.22, ease: EXPO_EASE }}
          className={cn(
            "sticky top-[56px] lg:top-[64px] z-30",
            "flex items-center justify-between gap-3",
            "px-4 py-2.5 mb-3 rounded-b-xl",
            "bg-background/85 backdrop-blur-xl border-b border-border/60",
            "shadow-raised",
          )}
          aria-label="Tiêu đề danh sách bảng xếp hạng"
        >
          <div className="flex items-center gap-2">
            <Flame
              className="w-4 h-4 shrink-0 text-wave-4"
              aria-hidden="true"
            />
            <span className="font-display font-black tracking-tight text-foreground text-sm">
              Top {totalTracks}
            </span>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-2/80 border border-border/60">
              <Globe2
                className="w-2.5 h-2.5 text-primary shrink-0"
                aria-hidden="true"
              />
              <span className="text-[9px] font-bold text-foreground/80 uppercase tracking-widest">
                Việt Nam
              </span>
            </div>
          </div>
          <UpdatingBadge visible={isUpdating} />
        </motion.div>
      )}
    </AnimatePresence>
  ),
);
StickyHeader.displayName = "StickyHeader";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK LIST SECTION
// ─────────────────────────────────────────────────────────────────────────────

interface TrackListSectionProps {
  tracks: RankedTrack[];
  visibleTracks: RankedTrack[];
  isLoading: boolean;
  isUpdating: boolean;
  showAll: boolean;
  onToggleAll: () => void;
  reduced: boolean;
}

const TrackListSection = memo(
  ({
    tracks,
    visibleTracks,
    isLoading,
    isUpdating,
    showAll,
    onToggleAll,
    reduced,
  }: TrackListSectionProps) => {
    const [anchorRef, isSticky] = useSticky<HTMLDivElement>();
    useSyncInteractionsPaged(visibleTracks, "like", "track", !isLoading);

    return (
      <section
        id="chart-list"
        aria-label="Danh sách bảng xếp hạng"
        className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl mt-2 pb-4"
      >
        <div
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          aria-hidden="true"
        >
          <SectionAmbient />
        </div>

        {/* Sentinel element — useSticky watches this div's top edge */}
        <div ref={anchorRef} aria-hidden="true" />

        {/* Sticky header — fades in once sentinel scrolls past viewport top */}
        <StickyHeader
          totalTracks={tracks.length || INITIAL_VISIBLE}
          isUpdating={isUpdating}
          visible={isSticky}
        />

        {/* Static list controls */}
        <motion.div
          {...fadeUp(0.2, reduced)}
          className="flex items-center justify-between gap-3 mb-6 flex-wrap"
        >
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <Flame
              className="w-[18px] h-[18px] shrink-0 text-wave-4"
              aria-hidden="true"
            />
            <h2 className="font-display font-black tracking-tight text-foreground text-xl sm:text-2xl">
              Top {tracks.length || INITIAL_VISIBLE}
            </h2>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2/80 border border-border/60">
              <Globe2
                className="w-3 h-3 text-primary shrink-0"
                aria-hidden="true"
              />
              <span className="text-[10px] font-bold text-foreground/80 uppercase tracking-widest">
                Việt Nam
              </span>
            </div>
            {!isSticky && <UpdatingBadge visible={isUpdating} />}
          </div>

          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                aria-label="Xem quy tắc xếp hạng"
                className="rounded-full text-muted-foreground hover:text-foreground text-xs font-medium h-8 gap-1.5 shrink-0"
              >
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Quy tắc xếp hạng</span>
                <span className="sm:hidden">Quy tắc</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-popover/95 border-border/70 shadow-floating sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-display text-lg font-bold text-foreground">
                  Quy tắc xếp hạng
                </DialogTitle>
                <DialogDescription className="text-muted-foreground text-sm">
                  Cách hệ thống tính điểm và cập nhật bảng xếp hạng thời gian thực.
                </DialogDescription>
              </DialogHeader>
              <ul className="space-y-3 text-sm text-foreground/90 pt-1">
                <li className="flex gap-2.5">
                  <span
                    className="mt-1.5 size-1.5 rounded-full bg-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Xếp hạng{" "}
                    <strong className="font-semibold">Top 100 bài hát</strong>{" "}
                    nổi bật dựa trên lượt nghe trong{" "}
                    <strong className="font-semibold">24 giờ gần nhất</strong>.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span
                    className="mt-1.5 size-1.5 rounded-full bg-wave-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Mỗi người nghe được tính tối đa{" "}
                    <strong className="font-semibold">1 lượt/bài/giờ</strong>{" "}
                    (múi giờ GMT+7) để đảm bảo công bằng.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span
                    className="mt-1.5 size-1.5 rounded-full bg-wave-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Thứ hạng và biểu đồ Top 3 được làm mới tự động mỗi{" "}
                    <strong className="font-semibold">10 giây</strong> qua kết
                    nối thời gian thực.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span
                    className="mt-1.5 size-1.5 rounded-full bg-muted-foreground/60 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Nếu chưa đủ 100 bài có lượt nghe trong 24 giờ, các vị trí
                    còn lại được bổ sung theo tổng lượt nghe tích lũy.
                  </span>
                </li>
              </ul>
            </DialogContent>
          </Dialog>
        </motion.div>

        {/* Track list */}
        <div
          className={cn(
            "flex flex-col gap-0.5",
            "transition-opacity duration-300 ease-out",
            isUpdating && "opacity-50 pointer-events-none select-none",
          )}
          aria-busy={isUpdating}
        >
          {isLoading ? (
            <TrackSkeletonList count={INITIAL_VISIBLE} />
          ) : tracks.length === 0 ? (
            <EmptyState />
          ) : (
            <Suspense fallback={<TrackSkeletonList count={INITIAL_VISIBLE} />}>
              <AnimatePresence mode="popLayout" initial={false}>
                {visibleTracks.map((track, index) => (
                  <motion.div key={track._id} {...listItem(index, reduced)}>
                    <ChartItem track={track} rank={track.rank} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </Suspense>
          )}
        </div>

        <AnimatePresence>
          {!isLoading && tracks.length > INITIAL_VISIBLE && (
            <ShowMoreButton
              key="show-more"
              showAll={showAll}
              totalTracks={tracks.length}
              onToggle={onToggleAll}
              reduced={reduced}
            />
          )}
        </AnimatePresence>
      </section>
    );
  },
);
TrackListSection.displayName = "TrackListSection";

// ─────────────────────────────────────────────────────────────────────────────
// SKIP TO CONTENT
// ─────────────────────────────────────────────────────────────────────────────

const SkipToContent = memo(() => (
  <a
    href="#chart-list"
    className="sr-only focus:not-sr-only fixed top-3 left-3 z-[200] px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    Chuyển đến danh sách bài hát
  </a>
));
SkipToContent.displayName = "SkipToContent";

// ─────────────────────────────────────────────────────────────────────────────
// TOP CHART PAGE — ORCHESTRATOR
// ─────────────────────────────────────────────────────────────────────────────

export const TopChartPage = () => {
  const {
    tracks = [],
    chartData = [],
    isLoading,
    isUpdating,
    error,
    refetch,
    lastUpdatedAt,
  } = useRealtimeChart();
  const [showAll, setShowAll] = useState(false);
  const reduced = useReducedMotion() ?? false;

  const handleRetry = useCallback(() => refetch?.(), [refetch]);
  const handleToggleAll = useCallback(() => setShowAll((v) => !v), []);

  // Pull-to-refresh refs — imperative, zero re-renders during gesture
  const pullIndicatorRef = useRef<HTMLDivElement>(null);
  const pullTextRef = useRef<HTMLSpanElement>(null);
  const pullArrowRef = useRef<HTMLSpanElement>(null);
  const pullHandle = useMemo(
    () => ({
      indicatorRef: pullIndicatorRef,
      textRef: pullTextRef,
      arrowRef: pullArrowRef,
    }),
    [],
  );
  usePullToRefresh(handleRetry, pullHandle);

  const lastUpdated = useMemo(
    () =>
      new Date(lastUpdatedAt ?? Date.now()).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    [lastUpdatedAt],
  );

  // Slice memoized — re-computes only when tracks ref or showAll changes
  const visibleTracks = useMemo(
    () => (showAll ? tracks : tracks.slice(0, INITIAL_VISIBLE)),
    [tracks, showAll],
  );

  const navigate = useNavigate();

  const hasResults = tracks.length > 0 && chartData.length > 0;
  const isOffline = !useOnlineStatus();
  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  if (isLoading && !hasResults) {
    return <TopChartPageSkeleton />;
  }

  if (isLoading && hasResults) {
    return <WaveformLoader glass={false} text="Đang tải" />;
  }

  if (error && !hasResults) {
    return (
      <main className="min-h-[65vh] section-container flex items-center justify-center py-12">
        <QueryErrorResult error={error} onRetry={refetch} />
      </main>
    );
  }

  if (isOffline) {
    return (
      <main className="min-h-[65vh] section-container flex items-center justify-center py-12">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={handleBack}
        />
      </main>
    );
  }

  return (
    <>
      <SkipToContent />

      {/* Pull-to-refresh indicator — mobile only, zero cost on desktop */}
      <PullIndicator
        ref={pullIndicatorRef}
        textRef={pullTextRef}
        arrowRef={pullArrowRef}
      />

      <main
        id="top-chart-main"
        className="min-h-screen bg-background overflow-x-clip pb-[calc(7rem+env(safe-area-inset-bottom,0px))]"
      >
        {/* Hero never re-renders on live refresh — no isUpdating dependency */}
        <HeroSection
          isLoading={isLoading}
          tracks={tracks}
          chartData={chartData}
          lastUpdated={lastUpdated}
          reduced={reduced}
        />

        {/* Track list — isUpdating re-renders only this tree */}
        <TrackListSection
          tracks={tracks}
          visibleTracks={visibleTracks}
          isLoading={isLoading}
          isUpdating={isUpdating}
          showAll={showAll}
          onToggleAll={handleToggleAll}
          reduced={reduced}
        />
      </main>
    </>
  );
};

export default TopChartPage;
