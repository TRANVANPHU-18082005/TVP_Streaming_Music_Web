import React, {
  memo,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { useVirtualizer, useWindowVirtualizer } from "@tanstack/react-virtual";
import {
  Clock,
  AlertCircle,
  RotateCcw,
  Music2,
  ListChevronsUpDown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { shallowEqual } from "react-redux";
import { cn } from "@/lib/utils";
import { TrackRow } from "./TrackRow";
import { TRACK_LIST_GRID_CLS } from "./TrackRowShell";
import {
  setQueue,
  setIsPlaying,
  jumpToIndex,
} from "@/features/player/slice/playerSlice";
import type { QueueSourceType } from "@/features/player/slice/playerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ITrack } from "@/features/track/types";
import { useContextSheet } from "@/app/provider/SheetProvider";
import { useSyncInteractionsPaged } from "@/features/interaction/hooks/useSyncInteractionsPaged";
import { prefersReducedMotion } from "@/utils/playerLayout";

// ─────────────────────────────────────────────────────────────
// Module constants
// ─────────────────────────────────────────────────────────────

const ROW_H = 60;
const HEADER_H = 40;
const SKELETON_BATCH = 3;
const DEFAULT_OVERSCAN = 10;
const DEFAULT_MOBILE_PREVIEW_COUNT = 5;
const MOBILE_MEDIA_QUERY = "(max-width: 767px)";
const SCROLL_RESTORE_KEY_PREFIX = "tracklist-scroll:";

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(MOBILE_MEDIA_QUERY).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return isMobile;
}

function hasScrollableAncestor(el: HTMLElement | null): boolean {
  if (typeof window === "undefined" || !el) return false;
  let parent = el.parentElement;
  while (
    parent &&
    parent !== document.body &&
    parent !== document.documentElement
  ) {
    const overflowY = window.getComputedStyle(parent).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") {
      return true;
    }
    parent = parent.parentElement;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export interface TrackListProps {
  tracks: ITrack[];
  allTrackIds?: string[];
  totalItems?: number;
  isLoading?: boolean;
  error?: Error | null;
  isFetchingNextPage?: boolean;
  isFetchNextPageError?: boolean;
  hasNextPage?: boolean;
  onFetchNextPage?: () => void;
  onRetry?: () => void;
  onTrackPlay?: (track: ITrack, index: number) => void;
  className?: string;
  showHeader?: boolean;
  skeletonCount?: number;
  maxHeight?: number | "auto";
  /** Số bài hiển thị thu gọn mặc định trên mobile khi truyền maxHeight. Mặc định 5. */
  mobilePreviewCount?: number;
  overscan?: number;
  staggerAnimation?: boolean;
  moodColor?: string;
  /** Stable ID for scroll restoration. Defaults to "default". */
  listId?: string;
  enableSelection?: boolean;
  /** Optional source context to preserve when playing within a collection */
  source?: { id: string; type: QueueSourceType; title?: string; url?: string };
}

// ─────────────────────────────────────────────────────────────
// useCallbackRef — stable ref wrapper without stale closures
// ─────────────────────────────────────────────────────────────

function useCallbackRef<T extends (...args: never[]) => unknown>(
  fn: T | undefined,
): T {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback(
    (...args: Parameters<T>) => ref.current?.(...args),
    [],
  ) as T;
}

// ─────────────────────────────────────────────────────────────
// TrackSkeletonRow — CSS Grid, matches 60px TrackRow rhythm
// ─────────────────────────────────────────────────────────────

const TrackSkeletonRow = memo(
  ({ index, style }: { index: number; style?: React.CSSProperties }) => {
    const i10 = index % 10;
    const titleW = 42 + (index % 4) * 12;
    const artistW = 26 + (index % 3) * 10;
    const albumW = 38 + (index % 5) * 8;
    const baseOpacity = Math.max(0.32, 1 - i10 * 0.06);
    const delayStyle = (extra = 0) =>
      prefersReducedMotion ? {} : { animationDelay: `${i10 * 50 + extra}ms` };

    return (
      <div
        aria-hidden="true"
        className={cn(
          TRACK_LIST_GRID_CLS,
          "h-[60px] w-full border-b border-border/30 last:border-b-0",
        )}
        style={{ ...style, opacity: baseOpacity }}
      >
        <div className="flex items-center justify-center">
          <div
            className="skeleton size-3.5 rounded-sm bg-surface-3"
            style={delayStyle()}
          />
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <div
            className="skeleton size-10 shrink-0 rounded-lg bg-surface-3"
            style={delayStyle()}
          />
          <div className="flex flex-col gap-1.5 flex-1 min-w-0">
            <div
              className="skeleton h-3 rounded-full bg-surface-3"
              style={{ width: `${titleW}%`, ...delayStyle(60) }}
            />
            <div
              className="skeleton h-2.5 rounded-full bg-surface-2"
              style={{ width: `${artistW}%`, ...delayStyle(120) }}
            />
          </div>
        </div>

        <div className="hidden md:flex items-center min-w-0">
          <div
            className="skeleton h-2.5 rounded-full bg-surface-2"
            style={{ width: `${albumW}%`, ...delayStyle(180) }}
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <div
            className="skeleton size-4 rounded-full bg-surface-2"
            style={delayStyle(220)}
          />
          <div
            className="skeleton h-2.5 w-9 rounded-full bg-surface-3"
            style={delayStyle(250)}
          />
        </div>

        <div className="flex items-center justify-center">
          <div
            className="skeleton size-6 rounded-full bg-surface-2"
            style={delayStyle(270)}
          />
        </div>
      </div>
    );
  },
);
TrackSkeletonRow.displayName = "TrackSkeletonRow";

// ─────────────────────────────────────────────────────────────
// EmptyState
// ─────────────────────────────────────────────────────────────

const EmptyState = memo(() => (
  <div className="flex flex-col items-center justify-center gap-4 py-20 sm:py-24 px-4 animate-fade-up">
    <div className="flex size-14 items-center justify-center rounded-2xl bg-surface-2 border border-border/60 shadow-sm">
      <Music2 className="size-6 text-muted-foreground" aria-hidden="true" />
    </div>
    <div className="text-center space-y-1">
      <p className="text-sm font-semibold text-foreground">Danh sách trống</p>
      <p className="text-xs text-muted-foreground max-w-[240px] mx-auto leading-relaxed">
        Chưa có bài hát nào. Hãy thêm nhạc để bắt đầu thưởng thức.
      </p>
    </div>
  </div>
));
EmptyState.displayName = "EmptyState";

// ─────────────────────────────────────────────────────────────
// ErrorState
// ─────────────────────────────────────────────────────────────

const ErrorState = memo(({ onRetry }: { onRetry?: () => void }) => (
  <div className="flex flex-col items-center justify-center gap-4 py-16 px-4 animate-fade-up">
    <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 border border-destructive/20">
      <AlertCircle className="size-5 text-destructive" aria-hidden="true" />
    </div>
    <div className="text-center space-y-1">
      <p className="text-sm font-semibold text-foreground">
        Không thể tải danh sách
      </p>
      <p className="text-xs text-muted-foreground">
        Đã có lỗi xảy ra khi tải bài hát. Vui lòng thử lại.
      </p>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className={cn(
          "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl",
          "text-xs font-medium text-foreground",
          "bg-surface-2 hover:bg-surface-3 border border-border/60",
          "transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Thử lại
      </button>
    )}
  </div>
));
ErrorState.displayName = "ErrorState";

// ─────────────────────────────────────────────────────────────
// ScrollProgressBar — RAF-driven GPU transform
// ─────────────────────────────────────────────────────────────

const ScrollProgressBar = memo(
  ({
    containerRef,
  }: {
    containerRef: React.RefObject<HTMLDivElement | null>;
  }) => {
    const fillRef = useRef<HTMLDivElement>(null);
    const rafRef = useRef(0);

    useEffect(() => {
      const container = containerRef.current;
      if (!container || prefersReducedMotion) return;

      const update = () => {
        const max = container.scrollHeight - container.clientHeight;
        if (!fillRef.current || max <= 0) {
          if (fillRef.current) fillRef.current.style.transform = "scaleX(0)";
          return;
        }
        const pct = Math.min(1, container.scrollTop / max);
        fillRef.current.style.transform = `scaleX(${pct})`;
      };

      const onScroll = () => {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(update);
      };

      container.addEventListener("scroll", onScroll, { passive: true });
      update();
      return () => {
        cancelAnimationFrame(rafRef.current);
        container.removeEventListener("scroll", onScroll);
      };
    }, [containerRef]);

    if (prefersReducedMotion) return null;

    return (
      <div
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] overflow-hidden"
        aria-hidden="true"
      >
        <div
          ref={fillRef}
          className="h-full origin-left bg-gradient-to-r from-primary/50 via-primary to-primary/50"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    );
  },
);
ScrollProgressBar.displayName = "ScrollProgressBar";

// ─────────────────────────────────────────────────────────────
// ColumnHeaders — unified CSS Grid, sticky frosted glass
// ─────────────────────────────────────────────────────────────

const ColumnHeaders = memo(
  ({
    totalItems,
    loadedCount,
    selectedCount,
    isFixedHeight,
    scrollContainerRef,
    headerAction,
  }: {
    totalItems?: number;
    loadedCount?: number;
    selectedCount?: number;
    isFixedHeight: boolean;
    scrollContainerRef: React.RefObject<HTMLDivElement | null>;
    headerAction?: React.ReactNode;
  }) => {
    const showBadge = !!totalItems && totalItems > 0;
    const isPartial = loadedCount != null && loadedCount < (totalItems ?? 0);

    return (
      <div
        role="rowgroup"
        className={cn(
          "sticky z-20 shrink-0",
          isFixedHeight
            ? "top-0"
            : "top-[var(--navbar-height,64px)] rounded-t-2xl",
          "bg-card/92 backdrop-blur-xl border-b border-border/60",
        )}
      >
        <div
          role="row"
          className={cn(TRACK_LIST_GRID_CLS, "h-10")}
          style={{ height: HEADER_H }}
        >
          <div
            role="columnheader"
            className="flex items-center justify-center"
          >
            <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
              #
            </span>
          </div>

          <div
            role="columnheader"
            className="flex items-center gap-2 min-w-0"
          >
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Bài hát
            </span>
            {selectedCount != null && selectedCount > 0 ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full tabular-nums leading-none text-[10px] font-semibold bg-primary/12 text-primary border border-primary/25">
                {selectedCount} đã chọn
              </span>
            ) : (
              showBadge && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full tabular-nums leading-none text-[10px] font-semibold bg-surface-2 text-muted-foreground border border-border/60">
                  {isPartial ? `${loadedCount} / ${totalItems}` : totalItems}
                </span>
              )
            )}
            {headerAction && <div className="ml-auto shrink-0">{headerAction}</div>}
          </div>

          <div role="columnheader" className="hidden md:flex items-center">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Album
            </span>
          </div>

          <div role="columnheader" className="flex items-center justify-end pr-2">
            <Clock
              className="size-3.5 text-muted-foreground"
              aria-label="Thời lượng"
            />
          </div>

          <div role="columnheader" className="flex items-center justify-center">
            <ListChevronsUpDown
              className="size-3.5 text-muted-foreground"
              aria-label="Tùy chọn"
            />
          </div>
        </div>

        {isFixedHeight && (
          <ScrollProgressBar containerRef={scrollContainerRef} />
        )}
      </div>
    );
  },
);
ColumnHeaders.displayName = "ColumnHeaders";

// ─────────────────────────────────────────────────────────────
// FetchingIndicator
// ─────────────────────────────────────────────────────────────

const FetchingIndicator = memo(() => (
  <div className="flex items-center justify-center gap-2 py-3 animate-fade-up">
    <div className="flex gap-[3px] items-end h-3.5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-[3px] rounded-full bg-primary/70 animate-bounce"
          style={{
            height: `${7 + i * 3}px`,
            animationDelay: prefersReducedMotion ? "0ms" : `${i * 110}ms`,
            animationDuration: "0.8s",
            animationPlayState: prefersReducedMotion ? "paused" : "running",
          }}
        />
      ))}
    </div>
    <span className="text-xs text-muted-foreground font-medium">
      Đang tải thêm bài hát...
    </span>
  </div>
));
FetchingIndicator.displayName = "FetchingIndicator";

// ─────────────────────────────────────────────────────────────
// VirtualTrackRows — GPU translate3d absolute positioning
// ─────────────────────────────────────────────────────────────

interface VirtualTrackRowsProps {
  virtualItems: ReturnType<
    ReturnType<typeof useVirtualizer>["getVirtualItems"]
  >;
  scrollMargin: number;
  tracks: ITrack[];
  activeId: string | null;
  isPlaying: boolean;
  selectedIds: Set<string>;
  staggerAnimation: boolean;
  onPlay: (track: ITrack, index: number) => void;
  onSelect?: (id: string, mode: "single" | "range" | "toggle") => void;
  onContextMenu?: (track: ITrack) => void;
  onNavigate?: (index: number, direction: "up" | "down") => void;
}

function virtualRowsAreEqual(
  prev: VirtualTrackRowsProps,
  next: VirtualTrackRowsProps,
) {
  return (
    prev.virtualItems === next.virtualItems &&
    prev.scrollMargin === next.scrollMargin &&
    prev.tracks === next.tracks &&
    prev.activeId === next.activeId &&
    prev.isPlaying === next.isPlaying &&
    prev.selectedIds === next.selectedIds &&
    prev.staggerAnimation === next.staggerAnimation &&
    prev.onPlay === next.onPlay &&
    prev.onSelect === next.onSelect &&
    prev.onContextMenu === next.onContextMenu &&
    prev.onNavigate === next.onNavigate
  );
}

const VirtualTrackRows = memo(
  ({
    virtualItems,
    scrollMargin,
    tracks,
    activeId,
    isPlaying,
    selectedIds,
    staggerAnimation,
    onPlay,
    onSelect,
    onContextMenu,
    onNavigate,
  }: VirtualTrackRowsProps) => (
    <>
      {virtualItems.map((vRow) => {
        const track = tracks[vRow.index];
        const y = Math.max(0, vRow.start - scrollMargin);
        const rowStyle: React.CSSProperties = {
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: vRow.size,
          transform: `translate3d(0, ${y}px, 0)`,
        };

        if (!track) {
          return (
            <TrackSkeletonRow
              key={`sk-tail-${vRow.index}`}
              index={vRow.index}
              style={rowStyle}
            />
          );
        }

        return (
          <TrackRow
            key={track._id}
            track={track}
            index={vRow.index}
            isActive={activeId === track._id}
            isPlaying={isPlaying}
            isSelected={selectedIds.has(track._id)}
            onPlay={() => onPlay(track, vRow.index)}
            onSelect={onSelect}
            onContextMenu={onContextMenu}
            onNavigate={
              onNavigate ? (dir) => onNavigate(vRow.index, dir) : undefined
            }
            animationDelay={
              staggerAnimation && !prefersReducedMotion
                ? Math.min(vRow.index * 20, 200)
                : 0
            }
            style={rowStyle}
          />
        );
      })}
    </>
  ),
  virtualRowsAreEqual,
);
VirtualTrackRows.displayName = "VirtualTrackRows";

// ─────────────────────────────────────────────────────────────
// TrackList — main export
// ─────────────────────────────────────────────────────────────

export const TrackList = memo(
  ({
    tracks,
    allTrackIds,
    totalItems = 0,
    isLoading = false,
    error = null,
    isFetchingNextPage = false,
    isFetchNextPageError = false,
    hasNextPage = false,
    onFetchNextPage,
    onRetry,
    onTrackPlay,
    className,
    moodColor = "hsl(var(--primary))",
    showHeader = true,
    skeletonCount = 10,
    maxHeight = "auto",
    mobilePreviewCount = DEFAULT_MOBILE_PREVIEW_COUNT,
    overscan = DEFAULT_OVERSCAN,
    staggerAnimation = true,
    listId = "default",
    enableSelection = false,
    source,
  }: TrackListProps) => {
    const dispatch = useAppDispatch();

    // ── Redux state: minimal selector, shallow equal ────────────
    const { currentTrackId, isPlaying, currentSource } = useAppSelector(
      (s) => ({
        currentTrackId: s.player.currentTrackId,
        isPlaying: s.player.isPlaying,
        currentSource: s.player.currentSource,
      }),
      shallowEqual,
    );

    useSyncInteractionsPaged(tracks, "like", "track", !isLoading);

    // ── Local UI state ─────────────────────────────────────────
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [windowScrollMargin, setWindowScrollMargin] = useState(0);
    const [isExpanded, setIsExpanded] = useState(false);
    const [inScrollableAncestor, setInScrollableAncestor] = useState(false);
    const isMobileViewport = useIsMobileViewport();

    const activeId = currentTrackId;
    const outerRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const listViewportRef = useRef<HTMLDivElement>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const lastSelectedIndexRef = useRef<number>(-1);

    useLayoutEffect(() => {
      setInScrollableAncestor(hasScrollableAncestor(outerRef.current));
    }, []);

    const hasFixedHeightProp = maxHeight !== "auto";
    const isMobileCollapsed =
      hasFixedHeightProp && isMobileViewport && !isExpanded;
    const useFixedScrollBox =
      hasFixedHeightProp &&
      ((!isMobileViewport && !isExpanded) ||
        (isMobileViewport && isExpanded && inScrollableAncestor));
    const useWindowMode = !isMobileCollapsed && !useFixedScrollBox;

    const isEmpty = !isLoading && !error && tracks.length === 0;
    const showVirtualList = !isLoading && !error && tracks.length > 0;
    const skeletonRows = isFetchingNextPage ? SKELETON_BATCH : 0;
    const virtualCount = tracks.length + skeletonRows;
    const fixedScrollMargin = showHeader ? HEADER_H : 0;

    const previewTracks = useMemo(
      () =>
        isMobileCollapsed ? tracks.slice(0, mobilePreviewCount) : tracks,
      [isMobileCollapsed, mobilePreviewCount, tracks],
    );
    const showMobileExpandBtn =
      isMobileCollapsed &&
      (tracks.length > mobilePreviewCount || hasNextPage);
    const showDesktopExpandToggle =
      hasFixedHeightProp &&
      !isMobileViewport &&
      !inScrollableAncestor &&
      tracks.length * ROW_H > (maxHeight as number);
    const showCollapseHeaderBtn =
      hasFixedHeightProp && isExpanded && (isMobileViewport || !inScrollableAncestor);

    // ── Stable data refs ────────────────────────────────────────
    const trackIdsRef = useRef<string[]>([]);
    useEffect(() => {
      trackIdsRef.current = allTrackIds ?? tracks.map((t) => t._id);
    }, [allTrackIds, tracks]);

    const tracksRef = useRef<ITrack[]>(tracks);
    useEffect(() => {
      tracksRef.current = tracks;
    }, [tracks]);

    const activeIdRef = useRef(activeId);
    const isPlayingRef = useRef(isPlaying);
    useEffect(() => {
      activeIdRef.current = activeId;
      isPlayingRef.current = isPlaying;
    }, [activeId, isPlaying]);

    const currentSourceRef = useRef(currentSource);
    useEffect(() => {
      currentSourceRef.current = currentSource;
    }, [currentSource]);

    const sourceRef = useRef(source);
    useEffect(() => {
      sourceRef.current = source;
    }, [source]);

    // ── Measure exact document-space scrollMargin (window mode) ─
    const measureWindowScrollMargin = useCallback(() => {
      if (!useWindowMode) return;
      const el = listViewportRef.current ?? scrollContainerRef.current;
      if (!el) return;
      const next = Math.max(
        0,
        Math.round(el.getBoundingClientRect().top + window.scrollY),
      );
      setWindowScrollMargin((prev) => (Math.abs(prev - next) >= 1 ? next : prev));
    }, [useWindowMode]);

    useLayoutEffect(() => {
      measureWindowScrollMargin();
    }, [
      measureWindowScrollMargin,
      showVirtualList,
      showHeader,
      isLoading,
      isExpanded,
      isMobileViewport,
    ]);

    useEffect(() => {
      if (!useWindowMode) return;

      let rafId = 0;
      const scheduleMeasure = () => {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(measureWindowScrollMargin);
      };

      window.addEventListener("resize", scheduleMeasure, { passive: true });

      let ro: ResizeObserver | undefined;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(scheduleMeasure);
        if (document.body) ro.observe(document.body);
        if (outerRef.current) ro.observe(outerRef.current);
      }

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", scheduleMeasure);
        ro?.disconnect();
      };
    }, [useWindowMode, measureWindowScrollMargin]);

    // ── Scroll restoration (fixed-height mode) ──────────────────
    const scrollKey = `${SCROLL_RESTORE_KEY_PREFIX}${listId}`;

    useLayoutEffect(() => {
      if (!useFixedScrollBox || isLoading) return;
      const saved = sessionStorage.getItem(scrollKey);
      if (saved && scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = parseInt(saved, 10);
      }
    }, [useFixedScrollBox, isLoading, scrollKey]);

    useEffect(() => {
      const container = scrollContainerRef.current;
      if (!container || !useFixedScrollBox) return;

      const save = () => {
        sessionStorage.setItem(scrollKey, String(container.scrollTop));
      };

      window.addEventListener("beforeunload", save);
      document.addEventListener("visibilitychange", save);
      return () => {
        save();
        window.removeEventListener("beforeunload", save);
        document.removeEventListener("visibilitychange", save);
      };
    }, [useFixedScrollBox, scrollKey]);

    // ── Stable item keys ────────────────────────────────────────
    const getItemKey = useCallback(
      (index: number) => tracks[index]?._id ?? `sk-tail-${index}`,
      [tracks],
    );

    // ── Virtualizers ────────────────────────────────────────────
    const fixedVirtualizer = useVirtualizer({
      count: useFixedScrollBox ? virtualCount : 0,
      getScrollElement: () =>
        useFixedScrollBox ? scrollContainerRef.current : null,
      estimateSize: () => ROW_H,
      getItemKey,
      overscan,
      scrollMargin: fixedScrollMargin,
      enabled: useFixedScrollBox,
    });

    const windowVirtualizer = useWindowVirtualizer({
      count: useWindowMode ? virtualCount : 0,
      estimateSize: () => ROW_H,
      getItemKey,
      overscan,
      scrollMargin: windowScrollMargin,
      enabled: useWindowMode,
    });

    const virtualizer = useFixedScrollBox ? fixedVirtualizer : windowVirtualizer;
    const activeScrollMargin = useFixedScrollBox
      ? fixedVirtualizer.options.scrollMargin
      : windowVirtualizer.options.scrollMargin;
    const virtualItems = virtualizer.getVirtualItems();
    const totalVirtualH = virtualizer.getTotalSize();

    // ── Infinite scroll sentinel ────────────────────────────────
    const onFetchNextPageStable = useCallbackRef(onFetchNextPage);

    useEffect(() => {
      const sentinel = sentinelRef.current;
      if (!sentinel || !hasNextPage || isFetchingNextPage || isMobileCollapsed) {
        return;
      }

      const root = useFixedScrollBox ? scrollContainerRef.current : null;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) onFetchNextPageStable?.();
        },
        { root, rootMargin: "450px", threshold: 0 },
      );

      observer.observe(sentinel);
      return () => observer.disconnect();
    }, [
      hasNextPage,
      isFetchingNextPage,
      isMobileCollapsed,
      useFixedScrollBox,
      onFetchNextPageStable,
    ]);

    const { openTrackSheet } = useContextSheet();
    const onContextMenu = useCallback(
      (t: ITrack) => openTrackSheet(t),
      [openTrackSheet],
    );

    // ── Stable play handler ─────────────────────────────────────
    const handlePlayTrack = useCallback(
      (track: ITrack, index: number) => {
        if (activeIdRef.current === track._id) {
          dispatch(setIsPlaying(!isPlayingRef.current));
          onTrackPlay?.(track, index);
          return;
        }

        const idxInAll = trackIdsRef.current.indexOf(track._id);
        const resolvedIndex = idxInAll !== -1 ? idxInAll : index;

        const propSource = sourceRef.current;
        const playingSource = currentSourceRef.current;
        const isSameCollection =
          propSource &&
          playingSource &&
          propSource.id === playingSource.id &&
          propSource.type === playingSource.type;

        if (isSameCollection) {
          dispatch(jumpToIndex(resolvedIndex));
          onTrackPlay?.(track, resolvedIndex);
          return;
        }

        dispatch(
          setQueue({
            trackIds: trackIdsRef.current,
            initialMetadata: tracksRef.current,
            startIndex: resolvedIndex,
            isShuffling: false,
            source: propSource ?? {
              id: track._id,
              type: "single",
              title: track.title,
              url: "",
            },
          }),
        );

        onTrackPlay?.(track, resolvedIndex);
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [dispatch],
    );

    // ── Selection handler ───────────────────────────────────────
    const handleSelect = useCallback(
      (id: string, mode: "single" | "range" | "toggle") => {
        if (!enableSelection) return;

        setSelectedIds((prev) => {
          const next = new Set(prev);
          const idx = tracksRef.current.findIndex((t) => t._id === id);

          if (mode === "toggle") {
            if (next.has(id)) {
              next.delete(id);
            } else {
              next.add(id);
              lastSelectedIndexRef.current = idx;
            }
          } else if (mode === "range" && lastSelectedIndexRef.current >= 0) {
            const start = Math.min(lastSelectedIndexRef.current, idx);
            const end = Math.max(lastSelectedIndexRef.current, idx);
            for (let i = start; i <= end; i++) {
              const t = tracksRef.current[i];
              if (t) next.add(t._id);
            }
          } else {
            next.clear();
            next.add(id);
            lastSelectedIndexRef.current = idx;
          }

          return next;
        });
      },
      [enableSelection],
    );

    // ── Keyboard navigation between virtualized rows ────────────
    const handleNavigate = useCallback(
      (currentIndex: number, direction: "up" | "down") => {
        const limit = isMobileCollapsed ? previewTracks.length : tracks.length;
        const targetIndex =
          direction === "up" ? currentIndex - 1 : currentIndex + 1;
        if (targetIndex < 0 || targetIndex >= limit) return;

        if (!isMobileCollapsed) {
          virtualizer.scrollToIndex(targetIndex, { align: "auto" });
        }

        const tryFocus = (retriesLeft: number) => {
          const scope = listViewportRef.current ?? scrollContainerRef.current;
          const el = scope?.querySelector<HTMLElement>(
            `[data-track-index="${targetIndex}"]`,
          );
          if (el) {
            el.focus({ preventScroll: true });
          } else if (retriesLeft > 0) {
            requestAnimationFrame(() => tryFocus(retriesLeft - 1));
          }
        };

        requestAnimationFrame(() => tryFocus(2));
      },
      [isMobileCollapsed, previewTracks.length, tracks.length, virtualizer],
    );

    // ── Escape clears selection ─────────────────────────────────
    useEffect(() => {
      if (!enableSelection) return;
      const handler = (e: KeyboardEvent) => {
        if (e.key === "Escape") setSelectedIds(new Set());
      };
      document.addEventListener("keydown", handler);
      return () => document.removeEventListener("keydown", handler);
    }, [enableSelection]);

    // ── Memoized skeleton indices ───────────────────────────────
    const skeletons = useMemo(
      () => Array.from({ length: skeletonCount }, (_, i) => i),
      [skeletonCount],
    );

    const scrollStyle = useMemo<React.CSSProperties | undefined>(() => {
      if (!useFixedScrollBox) return undefined;
      return {
        maxHeight:
          isMobileViewport && isExpanded && inScrollableAncestor
            ? `min(${maxHeight}px, 55dvh)`
            : `${maxHeight}px`,
        overflowY: "auto",
        overflowX: "hidden",
        overscrollBehavior: "auto",
      };
    }, [
      useFixedScrollBox,
      isMobileViewport,
      isExpanded,
      inScrollableAncestor,
      maxHeight,
    ]);

    const handleExpand = useCallback(() => {
      setIsExpanded(true);
      if (tracks.length <= mobilePreviewCount && hasNextPage) {
        onFetchNextPage?.();
      }
    }, [tracks.length, mobilePreviewCount, hasNextPage, onFetchNextPage]);

    const headerAction = showCollapseHeaderBtn ? (
      <button
        type="button"
        onClick={() => setIsExpanded(false)}
        className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-foreground hover:bg-surface-3 transition-colors"
      >
        Thu gọn
        <ChevronUp className="size-3" aria-hidden="true" />
      </button>
    ) : showDesktopExpandToggle ? (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors"
      >
        Mở rộng
        <ChevronDown className="size-3" aria-hidden="true" />
      </button>
    ) : null;

    const totalDisplayCount = totalItems || tracks.length;
    const expandButtonLabel =
      totalDisplayCount > mobilePreviewCount
        ? `Xem tất cả (${totalDisplayCount} bài)`
        : "Xem thêm bài hát";

    // ─────────────────────────────────────────────────────────
    // RENDER
    // ─────────────────────────────────────────────────────────

    return (
      <div
        ref={outerRef}
        className={cn(
          "relative rounded-2xl flex flex-col",
          "bg-card/80 backdrop-blur-md",
          "border border-border/60",
          "shadow-brand-dynamic",
          useFixedScrollBox ? "overflow-hidden" : "overflow-x-clip",
          !prefersReducedMotion && "animate-fade-up animation-fill-both",
        )}
        style={
          {
            animationDelay: "60ms",
            "--local-shadow-color": moodColor || "hsl(var(--primary))",
          } as React.CSSProperties
        }
        role="grid"
        aria-label="Danh sách bài hát"
        aria-rowcount={totalDisplayCount}
      >
        <div
          ref={scrollContainerRef}
          data-tracklist-scroll=""
          className={cn("relative flex-1 min-w-0", className)}
          style={scrollStyle}
        >
          {/* Sticky column header inside scroll container so columns stay 100% aligned */}
          {showHeader && (
            <ColumnHeaders
              totalItems={totalDisplayCount}
              loadedCount={tracks.length}
              selectedCount={selectedIds.size}
              isFixedHeight={useFixedScrollBox}
              scrollContainerRef={scrollContainerRef}
              headerAction={headerAction}
            />
          )}

          {/* CASE 1 — Initial loading skeleton */}
          {isLoading && (
            <div role="rowgroup" className="divide-y-0">
              {skeletons.map((i) => (
                <TrackSkeletonRow key={`sk-init-${i}`} index={i} />
              ))}
            </div>
          )}

          {/* CASE 2 — Error */}
          {!isLoading && !!error && <ErrorState onRetry={onRetry} />}

          {/* CASE 3 — Empty */}
          {isEmpty && <EmptyState />}

          {/* CASE 4 — Mobile preview (no nested scroll box) or virtualized rows */}
          {showVirtualList && (
            <>
              {isMobileCollapsed ? (
                <div
                  ref={listViewportRef}
                  role="rowgroup"
                  className="relative w-full"
                >
                  {previewTracks.map((track, idx) => (
                    <TrackRow
                      key={track._id}
                      track={track}
                      index={idx}
                      isActive={activeId === track._id}
                      isPlaying={isPlaying}
                      isSelected={selectedIds.has(track._id)}
                      onPlay={() => handlePlayTrack(track, idx)}
                      onSelect={enableSelection ? handleSelect : undefined}
                      onContextMenu={onContextMenu}
                      onNavigate={(dir) => handleNavigate(idx, dir)}
                      animationDelay={
                        staggerAnimation && !prefersReducedMotion
                          ? Math.min(idx * 20, 120)
                          : 0
                      }
                    />
                  ))}
                </div>
              ) : (
                <div
                  ref={listViewportRef}
                  role="rowgroup"
                  className="relative w-full"
                  style={{
                    height: totalVirtualH,
                    contain: "layout style",
                  }}
                >
                  <VirtualTrackRows
                    virtualItems={virtualItems}
                    scrollMargin={activeScrollMargin}
                    tracks={tracks}
                    activeId={activeId}
                    isPlaying={isPlaying}
                    selectedIds={selectedIds}
                    staggerAnimation={staggerAnimation}
                    onPlay={handlePlayTrack}
                    onSelect={enableSelection ? handleSelect : undefined}
                    onContextMenu={onContextMenu}
                    onNavigate={handleNavigate}
                  />
                </div>
              )}

              {/* Infinite scroll trigger */}
              {!isMobileCollapsed && (
                <div
                  ref={sentinelRef}
                  aria-hidden="true"
                  className="h-px w-full"
                />
              )}

              {/* Bottom status bar */}
              <div className="flex items-center justify-center gap-3 min-h-[44px] px-3 py-2 border-t border-border/30 bg-surface-1/40 rounded-b-2xl">
                {showMobileExpandBtn ? (
                  <button
                    type="button"
                    onClick={handleExpand}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-surface-2 px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface-3 active:scale-[0.98] transition-all"
                  >
                    {expandButtonLabel}
                    <ChevronDown className="size-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <>
                    {isFetchingNextPage && <FetchingIndicator />}

                    {isFetchNextPageError && !isFetchingNextPage && (
                      <button
                        type="button"
                        onClick={() => onFetchNextPage?.()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-3 transition-colors"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        Tải thêm thất bại, thử lại
                      </button>
                    )}

                    {!hasNextPage &&
                      !isFetchingNextPage &&
                      !isFetchNextPageError &&
                      tracks.length > 0 && (
                        <p className="font-mono text-[11px] text-muted-foreground tabular-nums font-medium">
                          {tracks.length}
                          {totalItems > 0 && tracks.length < totalItems
                            ? ` / ${totalItems}`
                            : ""}{" "}
                          bài hát
                        </p>
                      )}

                    {hasFixedHeightProp && isExpanded && !isFetchingNextPage && (
                      <button
                        type="button"
                        onClick={() => setIsExpanded(false)}
                        className="inline-flex items-center gap-1 rounded-xl border border-border/60 bg-surface-2 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-3 transition-colors"
                      >
                        Thu gọn
                        <ChevronUp className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  },
);

TrackList.displayName = "TrackList";
export default TrackList;
