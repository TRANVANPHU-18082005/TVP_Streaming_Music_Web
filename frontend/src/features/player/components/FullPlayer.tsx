import {
  useState,
  memo,
  useEffect,
  useRef,
  useCallback,
  startTransition,
  lazy,
  Suspense,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
  useMemo,
} from "react";
import {
  motion,
  useDragControls,
  useMotionValue,
  useTransform,
  AnimatePresence,
  useIsPresent,
  type Variants,
  type TargetAndTransition,
} from "framer-motion";
import {
  ChevronDown,
  MoreHorizontal,
  Shuffle,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  ListMusic,
  Loader2,
  Focus,
  Film,
} from "lucide-react";
import { Clock, Moon } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store/store";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { cn } from "@/lib/utils";
import {
  selectPlayer,
  setIsPlaying,
  nextTrack,
  prevTrack,
  toggleShuffle,
  toggleRepeat,
  toggleAutoplay,
} from "@/features/player/slice/playerSlice";
import { ProgressBar } from "./ProgressBar";
import { ILyricLine, ITrack } from "@/features/track";
import { useLyrics } from "../hooks/useLyrics";
import { usePlainLyrics } from "../hooks/usePlainLyrics";
import { MarqueeContent, MarqueeText } from "./MarqueeText";
import { PlayerBackground } from "@/components/PlayerBackground";
import { TrackLikeButton } from "@/features/interaction/components/LikeButton";
import { EyeViewBadge } from "@/components/ui/LiveViewBadge";
import { useContextSheet } from "@/app/provider/SheetProvider";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import { useSleepTimer } from "@/features/player/sleepTimer/SleepTimerProvider";
import { formatMs } from "@/utils/track-helper";
import FullPlayerSkeleton from "./FullPlayerSkeleton";
import { useSyncInteractions } from "@/features/interaction/hooks/useSyncInteractions";
import { useImageColor } from "@/hooks/useImageColor";
import { WaveformBars } from "@/components/MusicVisualizer";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Lazy-loaded views to keep initial bundle small and improve responsiveness
const MoodFocusViewLazy = lazy(() =>
  import("./MoodFocusView").then((m) => ({
    default: m.MoodFocusView ?? m.default,
  })),
);
const LyricsViewLazy = lazy(() =>
  import("./LyricEngine").then((m) => ({ default: m.LyricsView ?? m.default })),
);
const TrackDetailPanelLazy = lazy(() =>
  import("./TrackDetailPanel").then((m) => ({
    default: m.TrackDetailPanel ?? m.default,
  })),
);
const QueuePanelLazy = lazy(() =>
  import("./Queuepanel").then((m) => ({ default: m.QueuePanel ?? m.default })),
);
const CinematicMoodOverlayLazy = lazy(() =>
  import("./CinematicMoodOverlay").then((m) => ({
    default: m.CinematicMoodOverlay ?? m.default,
  })),
);

// ─────────────────────────────────────────────────────────────────────────────
// CSS — PERF-2: inject synchronously, no FOUC
// ─────────────────────────────────────────────────────────────────────────────

const PLAYER_STYLE_ID = "__fp3-styles__";
const PLAYER_CSS = `
  @keyframes fp-slide-in { from { transform: translateY(100%); } to { transform: translateY(0); } }
  .fp-enter { animation: fp-slide-in 360ms cubic-bezier(0.22,1,0.36,1) both; }
  @keyframes fp-orb-a { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(26px,-14px,0) scale(1.06); } }
  @keyframes fp-orb-b { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(-22px,18px,0) scale(1.05); } }
  .fp-orb-a { animation: fp-orb-a 18s ease-in-out infinite; will-change: transform; }
  .fp-orb-b { animation: fp-orb-b 22s ease-in-out infinite; will-change: transform; }
  @keyframes fp-vinyl-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.018); } }
  .fp-vinyl-playing { animation: fp-vinyl-breathe 3.6s cubic-bezier(0.45,0,0.55,1) infinite; }
  .fp-vinyl-paused  { animation: none; transform: scale(1); transition: transform 0.6s ease-out; }
  @keyframes fp-stagger-up { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
  .fp-stagger > *:nth-child(1) { animation: fp-stagger-up 240ms ease both 0ms; }
  .fp-stagger > *:nth-child(2) { animation: fp-stagger-up 240ms ease both 40ms; }
  .fp-stagger > *:nth-child(3) { animation: fp-stagger-up 240ms ease both 80ms; }
  .fp-stagger > *:nth-child(4) { animation: fp-stagger-up 240ms ease both 120ms; }
  .fp-stagger > *:nth-child(5) { animation: fp-stagger-up 240ms ease both 160ms; }
  .custom-scrollbar::-webkit-scrollbar { display: none; }
  .custom-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
`;

if (typeof document !== "undefined") {
  let s = document.getElementById(PLAYER_STYLE_ID) as HTMLStyleElement | null;
  if (!s) {
    s = document.createElement("style");
    s.id = PLAYER_STYLE_ID;
    document.head.appendChild(s);
  }
  s.textContent = PLAYER_CSS;
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const PHASE_1_DELAY = 360;
const PHASE_2_DELAY = 660;
const DRAG_COLLAPSE_Y = 110;
const DRAG_COLLAPSE_VY = 500;
const SWIPE_THRESHOLD = 48;

const VIEWS = ["mood", "lyrics", "artwork", "info"] as const;
type PlayerView = (typeof VIEWS)[number];

const VIEW_LABEL: Record<PlayerView, string> = {
  mood: "Mood",
  artwork: "Đang phát",
  lyrics: "Lời bài hát",
  info: "Thông tin",
};

const SP = {
  snappy: { type: "spring", stiffness: 440, damping: 28 } as const,
  icon: { type: "spring", stiffness: 360, damping: 28 } as const,
  gentle: { type: "spring", stiffness: 300, damping: 30 } as const,
  queue: { type: "spring", stiffness: 400, damping: 32 } as const,
  swipe: { type: "spring", stiffness: 280, damping: 30, mass: 0.8 } as const,
  sheet: { type: "spring", stiffness: 300, damping: 28, mass: 0.65 } as const,
  pill: { type: "spring", stiffness: 500, damping: 30 } as const,
} as const;

// Stable Framer animate objects — hoisted to avoid allocation per render
const RING_ANIMATE: TargetAndTransition = { opacity: [0.3, 0.75, 0.3] };
const RING_INITIAL = { opacity: 0 } as const;
const RING_EXIT = { opacity: 0 } as const;
const RING_TRANS = {
  duration: 2.4,
  repeat: Infinity,
  ease: "easeInOut",
} as const;

const SWIPE_VARIANTS: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 60 : -60 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -60 : 60 }),
};

// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL SHEET CONTEXT — any child can open a sheet without prop drilling
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// HOOKS
// ─────────────────────────────────────────────────────────────────────────────

function usePhase() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const t1 = setTimeout(
      () => startTransition(() => setPhase(1)),
      PHASE_1_DELAY,
    );
    const t2 = setTimeout(
      () => startTransition(() => setPhase(2)),
      PHASE_2_DELAY,
    );
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  return phase;
}

function useHorizontalSwipe(onSwipe: (dir: "left" | "right") => void) {
  const ref = useRef<{ x: number; y: number; axis: "x" | "y" | null } | null>(
    null,
  );

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    ref.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      axis: null,
    };
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const t = ref.current;
    if (!t || t.axis) return;
    const dx = Math.abs(e.touches[0].clientX - t.x);
    const dy = Math.abs(e.touches[0].clientY - t.y);
    if (dx > 8 || dy > 8) t.axis = dx > dy ? "x" : "y";
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const t = ref.current;
      ref.current = null;
      if (!t || t.axis !== "x") return;
      const dx = e.changedTouches[0].clientX - t.x;
      if (Math.abs(dx) > SWIPE_THRESHOLD) onSwipe(dx > 0 ? "right" : "left");
    },
    [onSwipe],
  );

  return { onTouchStart, onTouchMove, onTouchEnd };
}

function useFocusTrap(
  active: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!active || !containerRef.current) return;
    const el = containerRef.current;
    const focusable = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    first?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      if (
        e.shiftKey
          ? document.activeElement === first
          : document.activeElement === last
      ) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    };
    el.addEventListener("keydown", onKeyDown);
    return () => el.removeEventListener("keydown", onKeyDown);
  }, [active, containerRef]);
}

function useViewportHeight() {
  useEffect(() => {
    const setVh = () =>
      document.documentElement.style.setProperty(
        "--vh",
        `${window.innerHeight * 0.01}px`,
      );
    setVh();
    window.addEventListener("resize", setVh, { passive: true });
    return () => window.removeEventListener("resize", setVh);
  }, []);
}

// ─────────────────────────────────────────────────────────────────────────────
// ISOLATED PROGRESS — PERF-3: reads time via callback, no prop re-render
// ─────────────────────────────────────────────────────────────────────────────

interface IsolatedProgressProps {
  getCurrentTime: () => number;
  duration: number;
  onSeek: (t: number) => void;
  hasLabels?: boolean;
}

interface IsolatedProgressProps {
  getCurrentTime: () => number;
  duration: number;
  onSeek: (t: number) => void;
  hasLabels?: boolean;
  isPlaying: boolean;
}

const IsolatedProgress = memo(
  ({
    getCurrentTime,
    duration,
    onSeek,
    hasLabels,
    isPlaying,
  }: IsolatedProgressProps) => {
    const [currentTime, setCurrentTime] = useState(getCurrentTime);

    useEffect(() => {
      // Sync 1 lần khi pause
      if (!isPlaying) {
        setCurrentTime(getCurrentTime());
        return;
      }
      // Poll chỉ khi đang phát
      const id = setInterval(() => setCurrentTime(getCurrentTime()), 250);
      return () => clearInterval(id);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isPlaying, duration]);

    return (
      <ProgressBar
        currentTime={currentTime}
        duration={duration}
        onSeek={onSeek}
        hasTimeLabels={hasLabels}
      />
    );
  },
);
IsolatedProgress.displayName = "IsolatedProgress";

// ─────────────────────────────────────────────────────────────────────────────
// VINYL DISK
// ─────────────────────────────────────────────────────────────────────────────

const VinylDisk = memo(
  ({ src, isPlaying, accentColor }: { src?: string; isPlaying: boolean; accentColor?: string }) => (
    <div className="relative">
      {/* Outer glow ring — syncs with isPlaying */}
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{
          inset: -6,
          border: `2px solid color-mix(in srgb, ${accentColor ?? "var(--fp-accent, hsl(var(--primary)))"} 42%, transparent)`,
          boxShadow: `0 0 28px color-mix(in srgb, ${accentColor ?? "var(--fp-accent, hsl(var(--primary)))"} 48%, transparent)`,
        }}
        animate={{ opacity: isPlaying ? 1 : 0, scale: isPlaying ? 1 : 0.96 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
      />
      <div
        className={cn(
          "relative aspect-square w-full max-w-[200px] lg:max-w-[300px]",
          "rounded-full overflow-hidden border-[5px] border-media-border/15 ring-1 ring-media-border/10 shadow-[0_24px_64px_hsl(var(--media-bg)/0.72)]",
          isPlaying ? "animate-vinyl-slow" : "pause-animation",
        )}
        style={{ willChange: "transform" }}
        role="img"
        aria-label="Album artwork"
      >
        <ImageWithFallback
          src={src}
          className="size-full object-cover"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 30% 25%, hsl(var(--media-fg) / 0.08) 0%, transparent 55%), radial-gradient(circle at 70% 75%, hsl(var(--media-bg) / 0.28) 0%, transparent 50%)",
          }}
        />
        {[18, 32, 44].map((pct) => (
          <div
            key={pct}
            className="absolute rounded-full border border-media-border/[0.06]"
            style={{
              inset: `${pct}%`,
            }}
          />
        ))}
      </div>
    </div>
  ),
);
VinylDisk.displayName = "VinylDisk";

// ─────────────────────────────────────────────────────────────────────────────
// PLAY BUTTON
// ─────────────────────────────────────────────────────────────────────────────

interface PlayButtonProps {
  isPlaying: boolean;
  isLoading: boolean;
  hasQueue: boolean;
  phase: number;
  size: "md" | "lg";
  onToggle: (e: React.MouseEvent) => void;
}

const PlayButton = memo(
  ({
    isPlaying,
    isLoading,
    hasQueue,
    phase,
    size,
    onToggle,
  }: PlayButtonProps) => {
    const dim = size === "lg" ? 76 : 64;
    const iconSize = size === "lg" ? 38 : 32;
    const sharedCls = cn(
      "control-btn relative flex items-center justify-center rounded-full shadow-lg",
      "bg-primary text-primary-foreground ring-1 ring-primary/25",
      "shadow-brand disabled:opacity-40 disabled:pointer-events-none",
    );
    const content = isLoading ? (
      <Loader2
        style={{ width: iconSize, height: iconSize }}
        className="animate-spin"
      />
    ) : isPlaying ? (
      <Pause
        style={{ width: iconSize, height: iconSize }}
        className="fill-current"
      />
    ) : (
      <Play
        style={{ width: iconSize, height: iconSize }}
        className="fill-current ml-1"
      />
    );

    if (phase < 1) {
      return (
        <button
          onClick={onToggle}
          disabled={!hasQueue}
          style={{ width: dim, height: dim }}
          className={cn(sharedCls, "active:scale-95 transition-transform")}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {content}
        </button>
      );
    }

    return (
      <motion.button
        onClick={onToggle}
        disabled={!hasQueue}
        style={{ width: dim, height: dim }}
        className={sharedCls}
        whileHover={hasQueue ? { scale: 1.06 } : {}}
        whileTap={hasQueue ? { scale: 0.91 } : {}}
        transition={SP.gentle}
        aria-label={isPlaying ? "Pause" : "Play"}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isLoading ? "load" : isPlaying ? "pause" : "play"}
            initial={{ scale: 0.55, opacity: 0, rotate: isPlaying ? 8 : -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.55, opacity: 0 }}
            transition={SP.icon}
            className="flex items-center justify-center"
          >
            {content}
          </motion.span>
        </AnimatePresence>
        <motion.span
          className="absolute inset-0 rounded-full bg-primary-foreground/20 pointer-events-none"
          initial={{ scale: 0, opacity: 0.6 }}
          whileTap={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.42, ease: "easeOut" }}
        />
        <AnimatePresence>
          {isPlaying && (
            <motion.span
              className="absolute inset-0 rounded-full ring-2 ring-primary/35 pointer-events-none"
              initial={RING_INITIAL}
              animate={RING_ANIMATE}
              exit={RING_EXIT}
              transition={RING_TRANS}
            />
          )}
        </AnimatePresence>
      </motion.button>
    );
  },
);
PlayButton.displayName = "PlayButton";

// ─────────────────────────────────────────────────────────────────────────────
// SIDE BUTTON / SKIP BUTTON
// ─────────────────────────────────────────────────────────────────────────────

interface SideButtonProps {
  active: boolean;
  onClick: (e: React.MouseEvent) => void;
  disabled: boolean;
  label: string;
  delay: number;
  phase: number;
  isLg: boolean;
  children: ReactNode;
}

const SideButton = memo(
  ({
    active,
    onClick,
    disabled,
    label,
    delay,
    phase,
    children,
  }: SideButtonProps) => {
    const baseCls = cn(
      "absolute inset-0 flex items-center justify-center rounded-full transition-colors disabled:opacity-25 disabled:pointer-events-none",
      active
        ? "text-[hsl(var(--primary))]"
        : "text-[var(--fp-fg-subtle,hsl(var(--muted-foreground)/0.5))] hover:text-[var(--fp-fg,hsl(var(--foreground)))]",
    );
    if (phase < 1) return null;
    return (
      <motion.button
        onClick={onClick}
        disabled={disabled}
        initial={{ opacity: 0, scale: 0.75 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...SP.icon, delay }}
        whileHover={!disabled ? { scale: 1.14 } : {}}
        whileTap={!disabled ? { scale: 0.84 } : {}}
        className={baseCls}
        aria-label={label}
        aria-pressed={active}
      >
        {children}
        <AnimatePresence>
          {active && (
            <motion.span
              className="absolute bottom-0.5 left-1/2 -translate-x-1/2 size-1 rounded-full bg-primary"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={SP.snappy}
            />
          )}
        </AnimatePresence>
      </motion.button>
    );
  },
);
SideButton.displayName = "SideButton";

interface SkipBtnProps {
  onClick: (e: React.MouseEvent) => void;
  disabled: boolean;
  label: string;
  phase: number;
  children: ReactNode;
}

const SkipBtn = memo(
  ({ onClick, disabled, label, phase, children }: SkipBtnProps) => {
    const baseCls =
      "text-[var(--fp-fg-muted,hsl(var(--foreground)/0.8))] hover:text-[var(--fp-fg,hsl(var(--foreground)))] p-1 disabled:opacity-25 disabled:pointer-events-none";
    if (phase < 1)
      return (
        <button
          onClick={onClick}
          disabled={disabled}
          className={cn(baseCls, "active:scale-90 transition-transform")}
          aria-label={label}
        >
          {children}
        </button>
      );
    return (
      <motion.button
        onClick={onClick}
        disabled={disabled}
        whileHover={!disabled ? { scale: 1.1 } : {}}
        whileTap={!disabled ? { scale: 0.88 } : {}}
        transition={SP.snappy}
        className={baseCls}
        aria-label={label}
      >
        {children}
      </motion.button>
    );
  },
);
SkipBtn.displayName = "SkipBtn";

// ─────────────────────────────────────────────────────────────────────────────
// CONTROLS ROW
// ─────────────────────────────────────────────────────────────────────────────

interface ControlsRowProps {
  size: "md" | "lg";
  phase: number;
  getCurrentTime?: () => number;
}

const ControlsRow = memo(
  ({ size, phase, getCurrentTime }: ControlsRowProps) => {
    const dispatch = useDispatch();
    // Granular selectors — mỗi selector chỉ re-render khi field đó đổi
    const isPlaying = useSelector((s: RootState) => s.player.isPlaying);
    const isShuffling = useSelector((s: RootState) => s.player.isShuffling);
    const repeatMode = useSelector((s: RootState) => s.player.repeatMode);
    const loadingState = useSelector((s: RootState) => s.player.loadingState);
    const activeQueueLen = useSelector(
      (s: RootState) => s.player.activeQueueIds.length,
    );
    const currentIndex = useSelector((s: RootState) => s.player.currentIndex);

    const queueLen = activeQueueLen;
    const hasQueue = queueLen > 0;
    const isLg = size === "lg";
    const skipCls = isLg ? "size-9" : "size-7";
    const sideDim = isLg ? 40 : 36;
    const isLoading =
      loadingState === "loading" || loadingState === "buffering";
    const canPrev =
      hasQueue && (currentIndex > 0 || repeatMode !== "off" || isShuffling);
    const canNext =
      hasQueue &&
      (currentIndex < queueLen - 1 || repeatMode !== "off" || isShuffling);

    const handlePrev = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (canPrev) dispatch(prevTrack(getCurrentTime?.() ?? 0));
      },
      [canPrev, getCurrentTime, dispatch],
    );
    const handleNext = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (canNext) dispatch(nextTrack());
      },
      [canNext, dispatch],
    );
    const handleToggle = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (hasQueue) dispatch(setIsPlaying(!isPlaying));
      },
      [hasQueue, isPlaying, dispatch],
    );
    const handleShuf = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (hasQueue) dispatch(toggleShuffle());
      },
      [hasQueue, dispatch],
    );
    const handleRep = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        if (hasQueue) dispatch(toggleRepeat());
      },
      [hasQueue, dispatch],
    );

    const sideSlotStyle: React.CSSProperties = {
      width: sideDim,
      height: sideDim,
    };

    return (
      <div
        data-tour="fullplayer-controls"
        className="flex items-center justify-between w-full"
        role="group"
        aria-label="Playback controls"
      >
        <div
          className="relative flex items-center justify-center"
          style={sideSlotStyle}
        >
          <SideButton
            active={isShuffling}
            onClick={handleShuf}
            disabled={!hasQueue}
            label="Shuffle"
            delay={0.04}
            phase={phase}
            isLg={isLg}
          >
            <Shuffle className={isLg ? "size-6" : "size-5"} />
          </SideButton>
        </div>
        <SkipBtn
          onClick={handlePrev}
          disabled={!canPrev}
          label="Previous track"
          phase={phase}
        >
          <SkipBack className={cn(skipCls, "fill-current")} />
        </SkipBtn>
        <PlayButton
          isPlaying={isPlaying}
          isLoading={isLoading}
          hasQueue={hasQueue}
          phase={phase}
          size={size}
          onToggle={handleToggle}
        />
        <SkipBtn
          onClick={handleNext}
          disabled={!canNext}
          label="Next track"
          phase={phase}
        >
          <SkipForward className={cn(skipCls, "fill-current")} />
        </SkipBtn>
        <div
          className="relative flex items-center justify-center"
          style={sideSlotStyle}
        >
          <SideButton
            active={repeatMode !== "off"}
            onClick={handleRep}
            disabled={!hasQueue}
            label="Repeat"
            delay={0.08}
            phase={phase}
            isLg={isLg}
          >
            <AnimatePresence mode="wait" initial={false}>
              {repeatMode === "one" ? (
                <motion.span
                  key="r1"
                  initial={{ scale: 0.7, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0.7, rotate: 20 }}
                  transition={SP.icon}
                >
                  <Repeat1 className={isLg ? "size-6" : "size-5"} />
                </motion.span>
              ) : (
                <motion.span
                  key="rall"
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.7 }}
                  transition={SP.icon}
                >
                  <Repeat className={isLg ? "size-6" : "size-5"} />
                </motion.span>
              )}
            </AnimatePresence>
          </SideButton>
        </div>
      </div>
    );
  },
);
ControlsRow.displayName = "ControlsRow";

// ─────────────────────────────────────────────────────────────────────────────
// TOOLBAR
// ─────────────────────────────────────────────────────────────────────────────

interface ToolbarProps {
  showQueue: boolean;
  onToggleQueue: () => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  bitrate: number;
  // Cinematic Mood Video
  hasMoodVideo: boolean;
  isCinematic: boolean;
  onToggleCinematic: () => void;
}

const Toolbar = memo(
  ({
    showQueue,
    onToggleQueue,
    focusMode,
    onToggleFocus,
    bitrate = 320,
    hasMoodVideo,
    isCinematic,
    onToggleCinematic,
  }: ToolbarProps) => {
    const dispatch = useDispatch();
    const autoplayEnabled = useSelector(
      (s: RootState) => s.player.autoplayEnabled,
    );
    const { openSleepTimerSheet } = useContextSheet();
    const sleep = useSleepTimer();

    const items = [
      {
        icon: <Focus className="size-5" />,
        label: focusMode ? "Exit focus" : "Focus mode",
        title: focusMode ? "Thoát Focus Mode" : "Bật Focus Mode",
        active: focusMode,
        onClick: onToggleFocus,
        disabled: false,
      },
      {
        icon: (
          <div
            className="px-2 py-0.5 rounded-lg border bg-media-surface/55 border-media-border/14"
          >
            <span className="text-[10px] font-mono tabular-nums font-bold tracking-wide text-media-fg-muted">
              {bitrate ? `${bitrate}k` : "--k"}
            </span>
          </div>
        ),
        label: "Bitrate",
        title: `Bitrate: ${bitrate ?? 0} kbps`,
        active: false,
        onClick: undefined as (() => void) | undefined,
        disabled: true,
      },
      {
        icon: <Play className="size-5" />,
        label: autoplayEnabled ? "Autoplay On" : "Autoplay Off",
        title: autoplayEnabled
          ? "Tắt tự động phát"
          : "Bật tự động phát khi hết nhạc",
        active: autoplayEnabled,
        onClick: () => dispatch(toggleAutoplay()),
        disabled: false,
      },
      {
        icon: <ListMusic className="size-5" />,
        label: showQueue ? "Hide queue" : "Show queue",
        title: showQueue ? "Ẩn hàng chờ" : "Xem hàng chờ",
        active: showQueue,
        onClick: onToggleQueue,
        disabled: false,
      },
    ];

    // Cinematic button items — always show to allow picking any mood video
    const cinematicItem = {
      icon: <Film className="size-5" />,
      label: isCinematic ? "Thoát Cinematic" : "Cinematic",
      title: isCinematic
        ? "Thoát chế độ toàn cảnh"
        : hasMoodVideo
          ? "Xem toàn cảnh Mood Video"
          : "Xem toàn cảnh (chọn video)",
      active: isCinematic,
      onClick: onToggleCinematic,
      disabled: false,
    };

    return (
      <div
        data-tour="fullplayer-utilities"
        className="fp-stagger flex items-center justify-between pt-3"
        style={{
          borderTop: "1px solid var(--fp-border, hsl(var(--border) / 0.12))",
        }}
        role="toolbar"
        aria-label="Player tools"
      >
        <div data-tour="fullplayer-sleep-timer" className="flex items-center gap-2 relative z-[100]">
          {/** Sleep timer sheet trigger */}
          <button
            onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              openSleepTimerSheet();
            }}
            title={
              sleep.active
                ? `Hẹn giờ ngủ — ${formatMs(sleep.remainingMs)} còn lại`
                : "Hẹn giờ ngủ"
            }
            className={cn(
              "p-2 rounded-xl transition-colors relative",
              sleep.active
                ? "bg-primary/20 text-primary border border-primary/30 shadow-sm shadow-primary/20"
                : "text-[var(--fp-fg-subtle)] hover:text-[var(--fp-fg)] hover:bg-[var(--fp-hover-bg)]",
            )}
          >
            {sleep.active ? (
              <Moon className="size-5 text-primary" />
            ) : (
              <Clock className="size-5" />
            )}
            {sleep.active && (
              <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground font-mono tabular-nums text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none shadow-sm shadow-primary/40">
                {Math.max(1, Math.ceil(sleep.remainingMs / 60000))}m
              </span>
            )}
          </button>
        </div>

        {items.map(({ icon, label, title, active, onClick, disabled }) => (
          <motion.button
            key={label}
            whileHover={!disabled ? { scale: 1.12 } : {}}
            whileTap={!disabled ? { scale: 0.86 } : {}}
            transition={SP.snappy}
            onClick={onClick}
            title={title}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            className={cn(
              "p-2 rounded-xl transition-colors",
              "disabled:opacity-30 disabled:cursor-not-allowed",
              active
                ? "text-primary bg-primary/12 shadow-[0_0_12px_hsl(var(--brand-glow)/0.2)]"
                : "text-[var(--fp-fg-subtle)] hover:text-[var(--fp-fg)] hover:bg-[var(--fp-hover-bg)]",
            )}
          >
            {icon}
          </motion.button>
        ))}

        {/* ── Cinematic Mood Video button ── */}
        <motion.button
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.86 }}
          transition={SP.snappy}
          onClick={(e) => { e.stopPropagation(); cinematicItem.onClick(); }}
          title={cinematicItem.title}
          aria-label={cinematicItem.label}
          aria-pressed={cinematicItem.active}
          className={cn(
            "p-2 rounded-xl transition-colors",
            cinematicItem.active
              ? "text-primary bg-primary/12 shadow-[0_0_12px_hsl(var(--brand-glow)/0.2)]"
              : "text-[var(--fp-fg-subtle)] hover:text-[var(--fp-fg)] hover:bg-[var(--fp-hover-bg)]",
          )}
        >
          {cinematicItem.icon}
        </motion.button>
      </div>
    );
  },
);
Toolbar.displayName = "Toolbar";

// ─────────────────────────────────────────────────────────────────────────────
// VIEW HEADER
// ─────────────────────────────────────────────────────────────────────────────

interface ViewHeaderProps {
  currentView: PlayerView;
  phase: number;
  handleMoreOptions: (e: React.MouseEvent) => void;
  setView: Dispatch<SetStateAction<PlayerView>>;
  setSwipeDir: Dispatch<SetStateAction<number>>;
  onCollapse: () => void;
  onDragPointerDown?: (e: React.PointerEvent) => void;
  track: ITrack;
}

const ViewHeader = memo(
  ({
    handleMoreOptions,
    currentView,
    phase,
    setView,
    setSwipeDir,
    onCollapse,
    onDragPointerDown,
  }: ViewHeaderProps) => {
    const handleViewChange = useCallback(
      (v: PlayerView) => {
        setSwipeDir(VIEWS.indexOf(v) > VIEWS.indexOf(currentView) ? -1 : 1);
        setView(v);
      },
      [currentView, setView, setSwipeDir],
    );
    const { currentSource } = useSelector(selectPlayer);

    return (
      <header
        onPointerDown={onDragPointerDown}
        className="relative flex items-center justify-between px-4 h-16 shrink-0 bg-transparent touch-none lg:touch-auto"
      >
        <div
          className="lg:hidden absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-media-fg/30 pointer-events-none"
          aria-hidden="true"
        />
        <button
          data-tour="fullplayer-collapse"
          onClick={onCollapse}
          className="flex items-center justify-center size-10 rounded-full text-[var(--fp-fg-muted)] hover:text-[var(--fp-fg)] hover:bg-[var(--fp-hover-bg)] active:scale-90 transition-all"
          aria-label="Close player"
        >
          <ChevronDown className="size-7" strokeWidth={2} />
        </button>

        <div className="flex flex-col items-center gap-1">
          {phase >= 1 ? (
            <AnimatePresence mode="wait">
              <motion.span
                key={currentView}
                initial={{ opacity: 0, y: -4, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 4, filter: "blur(4px)" }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--fp-fg-muted)] truncate"
                aria-live="polite"
              >
                {currentView === "artwork"
                  ? currentSource?.type === "single"
                    ? VIEW_LABEL[currentView]
                    : "PHÁT TỪ"
                  : VIEW_LABEL[currentView]}
              </motion.span>
            </AnimatePresence>
          ) : (
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--fp-fg-muted)] truncate">
              {VIEW_LABEL[currentView]}
            </span>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity: 0, y: -4, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 4, filter: "blur(4px)" }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="max-w-50"
            >
              {currentView === "artwork" &&
                currentSource &&
                currentSource?.type !== "single" && (
                  <MarqueeText
                    text={`${currentSource?.type}: ${currentSource?.title}  `}
                    className="text-[10px] font-bold uppercase tracking-widest text-media-fg/80"
                    speed={38}
                    pauseMs={1600}
                  />
                )}
            </motion.div>
          </AnimatePresence>

          <div
            data-tour="fullplayer-tabs"
            className="flex gap-1.5"
            role="tablist"
            aria-label="Player views"
          >
            {VIEWS.map((v) => (
              <motion.button
                key={v}
                data-tour={`fullplayer-tab-${v}`}
                role="tab"
                aria-selected={currentView === v}
                aria-label={VIEW_LABEL[v]}
                onClick={() => handleViewChange(v)}
                animate={{
                  width: currentView === v ? 20 : 6,
                  opacity: currentView === v ? 1 : 0.35,
                }}
                transition={SP.pill}
                className={cn(
                  "h-[3px] rounded-full cursor-pointer transition-colors",
                  currentView === v ? "bg-media-fg" : "bg-media-fg/35",
                )}
              />
            ))}
          </div>
        </div>

        <button
          data-tour="fullplayer-more-options"
          className="flex items-center justify-center size-10 rounded-full text-[var(--fp-fg-muted)] hover:text-[var(--fp-fg)] hover:bg-[var(--fp-hover-bg)] active:scale-90 transition-all"
          aria-label="More options"
          onClick={handleMoreOptions}
        >
          <MoreHorizontal className="size-6" strokeWidth={2} />
        </button>
      </header>
    );
  },
);
ViewHeader.displayName = "ViewHeader";

// ─────────────────────────────────────────────────────────────────────────────
// MOOD FLOATING BAR (With Tooltips for immersive Mood Video View)
// ─────────────────────────────────────────────────────────────────────────────

interface MoodFloatingBarProps {
  currentView: PlayerView;
  setView: Dispatch<SetStateAction<PlayerView>>;
  setSwipeDir: Dispatch<SetStateAction<number>>;
  onCollapse: () => void;
  handleMoreOptions: (e: React.MouseEvent) => void;
}

const MoodFloatingBar = memo(
  ({
    currentView,
    setView,
    setSwipeDir,
    onCollapse,
    handleMoreOptions,
  }: MoodFloatingBarProps) => {
    const handleViewChange = useCallback(
      (v: PlayerView) => {
        setSwipeDir(VIEWS.indexOf(v) > VIEWS.indexOf(currentView) ? -1 : 1);
        setView(v);
      },
      [currentView, setView, setSwipeDir],
    );

    const tooltipLabels: Record<PlayerView, string> = {
      mood: "Mood Video: Không gian hình ảnh nghệ thuật",
      lyrics: "Chuyển sang Lời bài hát Karaoke",
      artwork: "Chuyển sang Đĩa than đang phát",
      info: "Xem thông tin bài hát & Audio specs",
    };

    return (
      <header className="absolute top-3 inset-x-3 z-30 flex items-center justify-between pointer-events-auto select-none">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              data-tour="fullplayer-collapse"
              onClick={onCollapse}
              className="flex items-center justify-center size-9 rounded-full media-control shadow-md cursor-pointer active:scale-90 transition-all"
              aria-label="Thu nhỏ trình phát"
            >
              <ChevronDown className="size-5" strokeWidth={2.2} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs font-medium">
            Thu nhỏ trình phát
          </TooltipContent>
        </Tooltip>

        <div
          data-tour="fullplayer-tabs"
          className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-media-bg/55 backdrop-blur-md border border-media-border/15 shadow-lg"
          role="tablist"
          aria-label="Chuyển chế độ hiển thị"
        >
          {VIEWS.map((v) => {
            const isActive = currentView === v;
            return (
              <Tooltip key={v}>
                <TooltipTrigger asChild>
                  <button
                    data-tour={`fullplayer-tab-${v}`}
                    role="tab"
                    aria-selected={isActive}
                    aria-label={VIEW_LABEL[v]}
                    onClick={() => handleViewChange(v)}
                    className="relative p-1.5 cursor-pointer flex items-center justify-center group"
                  >
                    <motion.span
                      animate={{
                        width: isActive ? 20 : 6,
                        opacity: isActive ? 1 : 0.35,
                      }}
                      transition={SP.pill}
                      className={cn(
                        "h-[3px] rounded-full transition-colors",
                        isActive ? "bg-media-fg" : "bg-media-fg/45 group-hover:bg-media-fg/80",
                      )}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs font-medium">
                  {tooltipLabels[v]}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              data-tour="fullplayer-more-options"
              onClick={handleMoreOptions}
              className="flex items-center justify-center size-9 rounded-full media-control shadow-md cursor-pointer active:scale-90 transition-all"
              aria-label="Tuỳ chọn mở rộng"
            >
              <MoreHorizontal className="size-5" strokeWidth={2.2} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs font-medium">
            Tuỳ chọn mở rộng
          </TooltipContent>
        </Tooltip>
      </header>
    );
  },
);
MoodFloatingBar.displayName = "MoodFloatingBar";

// ─────────────────────────────────────────────────────────────────────────────
// SWIPEABLE VIEWS — PERF-4: currentTime only passed to active view
// ─────────────────────────────────────────────────────────────────────────────

interface SwipeableViewsProps {
  lyrics: ILyricLine[] | null;
  loadingLyrics: boolean;
  currentTime: number;
  currentView: PlayerView;
  direction: number;
  showQueue: boolean;
  accentColor: string;
  toggleQueue: () => void;
  onQueueDragStateChange: (isDragging: boolean) => void;
  onArtworkPointerDown?: (e: React.PointerEvent) => void;
  track: ITrack;
  isPlaying: boolean;
  phase: number;
  swipeHandlers: ReturnType<typeof useHorizontalSwipe>;
  onSeek: (t: number) => void;
  focusMode: boolean;
  plainLyrics?: string;
}

const SwipeableViews = memo(
  ({
    lyrics,
    showQueue,
    accentColor,
    toggleQueue,
    onQueueDragStateChange,
    onArtworkPointerDown,
    loadingLyrics,
    currentTime,
    currentView,
    direction,
    track,
    isPlaying,
    phase,
    swipeHandlers,
    onSeek,
    focusMode,
    plainLyrics,
  }: SwipeableViewsProps) => (
    <main
      className="relative flex-1 overflow-hidden touch-pan-y bg-transparent"
      {...swipeHandlers}
    >
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        {!showQueue && currentView === "artwork" && (
          <motion.div
            key="artwork"
            custom={direction}
            variants={SWIPE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SP.swipe}
            onPointerDown={onArtworkPointerDown}
            className="absolute inset-0 flex items-center justify-center p-8 lg:p-10"
          >
            <AnimatePresence>
              {phase >= 1 && (
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1 }}
                  style={{
                    background:
                      "radial-gradient(ellipse 60% 60% at 50% 50%, color-mix(in srgb, var(--fp-accent, hsl(var(--primary))) 22%, transparent) 0%, transparent 72%)",
                  }}
                />
              )}
            </AnimatePresence>
            <VinylDisk src={track.coverImage} isPlaying={isPlaying} accentColor={accentColor} />
          </motion.div>
        )}

        {currentView === "lyrics" && (
          <motion.div
            key="lyrics"
            custom={direction}
            variants={SWIPE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SP.swipe}
            className="absolute inset-0 bg-transparent"
          >
            <ErrorBoundary name="lời bài hát" size="sm" resetKeys={[track._id]}>
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-foreground">
                    <WaveformBars color={accentColor} active={true} />
                  </div>
                }
              >
                <LyricsViewLazy
                  paddingForMe={36}
                  isPlaying={isPlaying}
                  lyricType={track.lyricType}
                  plainLyrics={plainLyrics}
                  syncedLines={lyrics ?? []}
                  karaokeLines={lyrics ?? []}
                  currentTime={currentTime}
                  onSeek={onSeek}
                  accentColor={accentColor}
                  surface="media"
                  loading={loadingLyrics}
                  focusRadius={focusMode ? 1 : 0}
                />
              </Suspense>
            </ErrorBoundary>
          </motion.div>
        )}

        {currentView === "mood" && !showQueue && (
          <motion.div
            key="mood"
            custom={direction}
            variants={SWIPE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={SP.swipe}
            className="absolute inset-0 bg-transparent"
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-foreground">
                  <WaveformBars color={accentColor} active={true} />
                </div>
              }
            >
              <MoodFocusViewLazy
                lyrics={lyrics ?? []}
                loading={loadingLyrics}
                track={track}
                currentTime={currentTime}
                isPlaying={isPlaying}
              />
            </Suspense>
          </motion.div>
        )}

        {currentView === "info" && !showQueue && (
          <motion.div
            key="track-detail"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={SP.queue}
            className="absolute inset-0 flex flex-col z-50"
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-foreground">
                  <WaveformBars color={accentColor} active={true} />
                </div>
              }
            >
              <TrackDetailPanelLazy track={track} direction={direction} />
            </Suspense>
          </motion.div>
        )}
        {showQueue && (
          /* Queue view — slides in when showQueue is active */
          <motion.div
            key="queue-panel"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={SP.queue}
            className="absolute inset-0 flex flex-col z-50"
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-foreground">
                  <WaveformBars color={accentColor} active={true} />
                </div>
              }
            >
              <QueuePanelLazy
                showCloseButton
                onClose={toggleQueue}
                onDragStateChange={onQueueDragStateChange}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  ),
);
SwipeableViews.displayName = "SwipeableViews";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK INFO ROW
// ─────────────────────────────────────────────────────────────────────────────

const TrackInfoRow = memo(
  ({
    track,
    phase,
    size,
    listenCount,
  }: {
    track: ITrack;
    phase: number;
    size?: "sm";
    listenCount: number;
  }) => (
    <div className="flex items-center gap-3">
      {size === "sm" && (
        <div className="size-10 rounded-xl overflow-hidden shrink-0 ring-1 ring-border">
          <ImageWithFallback
            src={track.coverImage}
            alt=""
            className="size-full object-cover"
          />
        </div>
      )}
      {size !== "sm" && <EyeViewBadge size="sm" count={listenCount} />}
      <div className={cn("flex-1 min-w-0", size !== "sm" && "text-center")}>
        <MarqueeText
          text={track.title}
          className={cn(
            "w-full min-w-0 font-display font-bold tracking-tight text-media-fg",
            size === "sm" ? "text-sm" : "text-lg",
          )}
          speed={34}
          pauseMs={1600}
        />
        <MarqueeContent
          className={cn(
            "w-full min-w-0 text-xs mt-0.5",
            size !== "sm" && "text-center",
          )}
          speed={30}
          pauseMs={1800}
        >
          <ArtistDisplay
            mainArtist={track.artist}
            featuringArtists={track.featuringArtists}
            variant="media"
            singleLine
            className="text-xs"
          />
        </MarqueeContent>
      </div>
      {phase >= 1 ? (
        <div data-tour="fullplayer-like">
          <TrackLikeButton id={track._id} />
        </div>
      ) : (
        <div
          className={size === "sm" ? "size-5" : "size-6"}
          aria-hidden="true"
        />
      )}
    </div>
  ),
);
TrackInfoRow.displayName = "TrackInfoRow";

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export interface FullPlayerProps {
  track: ITrack;
  listenCount: number;
  duration: number;
  isLoading: boolean;
  onSeek: (time: number) => void;
  onCollapse: () => void;
  getCurrentTime: () => number;
  isPlaying: boolean;
}

const FullPlayerComponent = ({
  track,
  duration,
  listenCount,
  isLoading,
  onSeek,
  onCollapse,
  getCurrentTime,
  isPlaying,
}: FullPlayerProps) => {
  const [currentView, setCurrentView] = useState<PlayerView>("artwork");
  const [swipeDir, setSwipeDir] = useState(0);
  const [showQueue, setShowQueue] = useState(false);
  const [isQueueDragging, setIsQueueDragging] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [isCinematic, setIsCinematic] = useState(false);
  // Keep-alive: track views đã mount, không bao giờ unmount sau lần đầu
  const [mountedViews, setMountedViews] = useState<Set<PlayerView>>(
    () => new Set<PlayerView>(["artwork"]),
  );
  const { color: rawAccent, darkAccent } = useImageColor(track.coverImage);
  const accentColor = darkAccent || rawAccent || "hsl(var(--primary))";
  const trackIds = useMemo(() => (track?._id ? [track._id] : []), [track?._id]);
  useSyncInteractions(trackIds, "like", "track", !!track?._id);
  const phase = usePhase();
  useViewportHeight();
  // LOCAL currentTime: poll via getCurrentTime() so parent time ticks
  // don't force FullPlayer re-renders. Updates at ~4Hz when playing.
  const [currentTime, setCurrentTime] = useState(getCurrentTime);
  useEffect(() => {
    if (!isPlaying) {
      setCurrentTime(getCurrentTime());
      return;
    }
    const id = setInterval(() => setCurrentTime(getCurrentTime()), 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, duration]);

  // ── Sheet delegation: use global sheet context (centralized rendering)
  const { openTrackSheet, hasActiveSheet } = useContextSheet();

  const handleMoreOptions = useCallback(
    (t: ITrack) => openTrackSheet(t),
    [openTrackSheet],
  );

  const queueSheetRef = useRef<HTMLElement>(null);
  // Lazy fetch: chỉ fetch khi user vào tab Lyrics hoặc Mood
  const lyricsEnabled =
    currentView === "lyrics" || currentView === "mood" || isCinematic;
  const rawLyricSrc = track.lyricUrl;
  const LyricSrc = rawLyricSrc;
  // The lyric JSON is small and module-cached: fetch it as soon as the full
  // player is open so the Lyrics tab and Cinematic mode show lines immediately.
  const { lyrics, loading } = useLyrics(LyricSrc, true);
  const plainLyrics = usePlainLyrics(track, lyricsEnabled);

  const dispatch = useDispatch();
  // Tapping a lyric line seeks and starts playback right away, and moves the
  // highlight now instead of waiting for the next 250ms time poll.
  const handleLyricSeek = useCallback(
    (t: number) => {
      onSeek(t);
      setCurrentTime(t);
      if (!isPlaying) dispatch(setIsPlaying(true));
    },
    [onSeek, isPlaying, dispatch],
  );

  // Lazy mount: khi chuyển view, thêm vào Set (không bao giờ unmount)
  useEffect(() => {
    setMountedViews((prev) => {
      if (prev.has(currentView)) return prev;
      const next = new Set(prev);
      next.add(currentView);
      return next;
    });
  }, [currentView]);

  useFocusTrap(showQueue, queueSheetRef as React.RefObject<HTMLElement>);

  // PERF: merged Escape handlers — let Queue drag/Cinematic/Sheet block/close first, then Queue, then FullPlayer
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isQueueDragging || isCinematic || hasActiveSheet) return;
      if (showQueue) {
        setShowQueue(false);
        return;
      }
      onCollapse();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [isQueueDragging, isCinematic, hasActiveSheet, showQueue, onCollapse]);

  // Prefetch heavy view chunks shortly after mount to reduce latency on first open
  useEffect(() => {
    const id = window.setTimeout(() => {
      void import("./LyricEngine");
      void import("./MoodFocusView");
      void import("./TrackDetailPanel");
      void import("./Queuepanel");
    }, 180);
    return () => clearTimeout(id);
  }, []);

  const dragControls = useDragControls();
  const dragY = useMotionValue(0);
  const cardScale = useTransform(dragY, [0, 300], [1, 0.94]);
  const rimOpacity = useTransform(dragY, [0, 80, 300], [0, 0, 0.45]);
  const bgOpacity = useTransform(dragY, [0, 300], [1, 0.5]);

  const canSwipeCollapse =
    !showQueue && !isCinematic && !hasActiveSheet && !isQueueDragging;

  const handleCollapsePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!canSwipeCollapse) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'button, a, input, textarea, [role="slider"], [role="tab"], [data-no-player-drag]',
        )
      ) {
        return;
      }
      dragControls.start(e);
    },
    [canSwipeCollapse, dragControls],
  );

  const handleViewSwipe = useCallback(
    (dir: "left" | "right") => {
      if (showQueue || isQueueDragging) return;
      setCurrentView((cur) => {
        const i = VIEWS.indexOf(cur);
        if (dir === "right" && i > 0) {
          setSwipeDir(1);
          return VIEWS[i - 1];
        }
        if (dir === "left" && i < VIEWS.length - 1) {
          setSwipeDir(-1);
          return VIEWS[i + 1];
        }
        return cur;
      });
    },
    [showQueue, isQueueDragging],
  );

  const swipeHandlers = useHorizontalSwipe(handleViewSwipe);
  const toggleQueue = useCallback(() => {
    setShowQueue((v) => {
      if (v) setIsQueueDragging(false);
      return !v;
    });
  }, []);
  const toggleFocus = useCallback(() => setFocusMode((v) => !v), []);
  const toggleCinematic = useCallback(() => setIsCinematic((v) => !v), []);
  const isArtwork = currentView === "artwork";
  if (isLoading) {
    return <FullPlayerSkeleton key="skeleton" onCollapse={onCollapse} />;
  }
  return (
    <motion.div
      className="fp-surface fixed inset-0 z-[60] flex flex-col h-dvh overflow-hidden select-none bg-media-bg isolate"
      style={{
        y: dragY,
        scale: cardScale,
        ["--fp-accent" as string]: accentColor,
      }}
      drag={canSwipeCollapse ? "y" : false}
      dragListener={false}
      dragControls={dragControls}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.13 }}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (
          canSwipeCollapse &&
          (info.offset.y > DRAG_COLLAPSE_Y || info.velocity.y > DRAG_COLLAPSE_VY)
        ) {
          onCollapse();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Now playing: ${track.title}`}
    >
      <PlayerBackground
        coverImage={track.coverImage}
        dominantColor={accentColor}
        focusMode={focusMode}
        isPlaying={isPlaying}
      />
      <motion.div
        className="absolute inset-0 bg-overlay pointer-events-none z-0"
        style={{ opacity: rimOpacity }}
        aria-hidden="true"
      />

      <motion.div
        className="mx-auto w-full h-full relative z-10 flex flex-col lg:flex-row lg:items-stretch lg:max-w-4xl xl:max-w-5xl"
        style={{ opacity: bgOpacity }}
      >
        {/* ── LEFT PANEL ── */}
        <div className="flex flex-col flex-1 min-h-0 lg:flex-initial lg:w-[50%] xl:w-[55%] relative">
          {/* Fix: ViewHeader chỉ render 1 instance duy nhất */}
          {currentView !== "mood" && !showQueue && (
            <ViewHeader
              track={track}
              handleMoreOptions={(e: React.MouseEvent) => {
                e.stopPropagation();
                e.preventDefault();
                handleMoreOptions(track);
              }}
              currentView={currentView}
              phase={phase}
              setView={setCurrentView}
              setSwipeDir={setSwipeDir}
              onCollapse={onCollapse}
              onDragPointerDown={handleCollapsePointerDown}
            />
          )}

          {/* Floating Glassmorphic Mood Bar with Tooltips khi ở tab Mood */}
          {currentView === "mood" && !showQueue && (
            <MoodFloatingBar
              currentView={currentView}
              setView={setCurrentView}
              setSwipeDir={setSwipeDir}
              onCollapse={onCollapse}
              handleMoreOptions={(e: React.MouseEvent) => {
                e.stopPropagation();
                e.preventDefault();
                handleMoreOptions(track);
              }}
            />
          )}

          <SwipeableViews
            accentColor={accentColor}
            showQueue={showQueue}
            toggleQueue={toggleQueue}
            onQueueDragStateChange={setIsQueueDragging}
            onArtworkPointerDown={handleCollapsePointerDown}
            lyrics={lyrics}
            loadingLyrics={loading}
            currentTime={currentTime}
            currentView={currentView}
            direction={swipeDir}
            track={track}
            isPlaying={isPlaying}
            phase={phase}
            swipeHandlers={swipeHandlers}
            onSeek={handleLyricSeek}
            focusMode={focusMode}
            plainLyrics={plainLyrics}
          />

          {/* ── MOBILE CONTROLS ── */}
          <div className="lg:hidden bg-transparent">
            {isArtwork && !showQueue && (
              <div className="px-6 pb-2 pt-2 space-y-5 shrink-0 bg-transparent">
                <TrackInfoRow
                  track={track}
                  phase={phase}
                  listenCount={listenCount}
                />
                {/* Divider */}
                <div className="divider-glow" aria-hidden="true" />
                <div data-tour="fullplayer-progress">
                  <IsolatedProgress
                    getCurrentTime={getCurrentTime}
                    duration={duration}
                    onSeek={onSeek}
                    hasLabels
                    isPlaying={isPlaying}
                  />
                </div>
                <ControlsRow
                  size="lg"
                  phase={phase}
                  getCurrentTime={getCurrentTime}
                />
                {phase >= 1 && (
                  <Toolbar
                    bitrate={track.bitrate}
                    showQueue={showQueue}
                    onToggleQueue={toggleQueue}
                    focusMode={focusMode}
                    onToggleFocus={toggleFocus}
                    hasMoodVideo={!!track.moodVideo?.videoUrl}
                    isCinematic={isCinematic}
                    onToggleCinematic={toggleCinematic}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT PANEL (desktop) ── */}
        <div
          className="hidden lg:flex flex-col lg:w-[50%] xl:w-[45%] border-l overflow-hidden relative bg-media-bg/20 backdrop-blur-[2px]"
          style={{ borderColor: "var(--fp-border)" }}
        >
          <AnimatePresence mode="wait" initial={false}>
            {/* Controls view */}
            <motion.div
              key="controls"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={SP.queue}
              className="absolute inset-0 shrink-0 px-10 pt-16 pb-6 flex flex-col"
            >
              <div className="flex items-start justify-between gap-4 mb-6">
                <div className="min-w-0 flex-1">
                  <MarqueeText
                    text={track.title}
                    className="font-display text-3xl font-bold text-media-fg leading-tight tracking-tight"
                    speed={34}
                    pauseMs={1600}
                  />
                  <MarqueeContent
                    className="text-sm sm:text-base mt-1.5"
                    speed={30}
                    pauseMs={1800}
                  >
                    <ArtistDisplay
                      mainArtist={track.artist}
                      featuringArtists={track.featuringArtists}
                      variant="media"
                      singleLine
                      className="text-sm sm:text-base font-medium"
                    />
                  </MarqueeContent>
                </div>
                {phase >= 1 ? (
                  <div className="flex justify-center gap-2">
                    <EyeViewBadge size="sm" count={listenCount} />
                    <TrackLikeButton
                      id={track._id}
                      showCount
                      likeCount={track.likeCount}
                    />
                  </div>
                ) : (
                  <div className="size-7" aria-hidden="true" />
                )}
              </div>

              <IsolatedProgress
                getCurrentTime={getCurrentTime}
                duration={duration}
                onSeek={onSeek}
                hasLabels
                isPlaying={isPlaying}
              />

              <div className="mt-8">
                <ControlsRow
                  size="lg"
                  phase={phase}
                  getCurrentTime={getCurrentTime}
                />
              </div>
              {phase >= 1 && (
                <div className="mt-8">
                  <Toolbar
                    bitrate={track.bitrate}
                    showQueue={showQueue}
                    onToggleQueue={toggleQueue}
                    focusMode={focusMode}
                    onToggleFocus={toggleFocus}
                    hasMoodVideo={!!track.moodVideo?.videoUrl}
                    isCinematic={isCinematic}
                    onToggleCinematic={toggleCinematic}
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ── GLOBAL PLAYER SHEETS — rendered once, shared via context ── */}
      {/* Mobile: QueueSheet slides up from bottom. Desktop: shown inline in right panel (see above). */}

      {/* Queue sheet — mobile only (lg:hidden via max-w gate inside the sheet) */}
      {/* <div className="lg:hidden">
        <QueueSheet isOpen={showQueue} onClose={toggleQueue} />
      </div> */}

      {/* OptionSheet handled globally by ContextSheetProvider */}

      {/* ── CINEMATIC MOOD VIDEO OVERLAY ── */}
      <AnimatePresence>
        {isCinematic && (
          <CinematicMoodShell key="cinematic-mood-shell">
            <Suspense fallback={null}>
              <CinematicMoodOverlayLazy
                track={track}
                isPlaying={isPlaying}
                duration={duration}
                getCurrentTime={getCurrentTime}
                onSeek={onSeek}
                onClose={() => setIsCinematic(false)}
                lyrics={lyrics}
                accentColor={accentColor}
              />
            </Suspense>
          </CinematicMoodShell>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

function CinematicMoodShell({ children }: { children: ReactNode }) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={
        isPresent
          ? "fixed inset-0 z-[200]"
          : "fixed inset-0 z-[200] pointer-events-none [&_*]:pointer-events-none"
      }
    >
      {children}
    </motion.div>
  );
}

export const FullPlayer = memo(
  FullPlayerComponent,
  (prev: FullPlayerProps, next: FullPlayerProps) =>
    prev.track._id === next.track._id &&
    prev.isLoading === next.isLoading &&
    prev.listenCount === next.listenCount &&
    prev.duration === next.duration &&
    prev.isPlaying === next.isPlaying &&
    prev.onSeek === next.onSeek &&
    prev.getCurrentTime === next.getCurrentTime &&
    prev.onCollapse === next.onCollapse,
);

export default FullPlayer;
