import { useEffect, useRef, useCallback, useState } from "react";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useMashupFeed } from "../hooks/useMashups";
import { MashupFeedItem } from "../components/MashupFeedItem";
import { Loader2, ChevronUp, ChevronDown, Layers } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ForMeHeader } from "@/features/for-me/components/ForMeHeader";
import { useDispatch, useSelector } from "react-redux";
import { setIsPlaying, selectPlayer } from "@/features/player/slice/playerSlice";
import { CLIENT_PATHS } from "@/config/paths";
import { useAutoTour, MASHUP_TOUR_ID } from "@/features/onboarding";
import { acquireScrollLock } from "@/utils/scrollLock";
import { motion } from "framer-motion";

const BATCH_SIZE = 10;

const MashupShimmer = () => (
  <div className="w-full h-full bg-media-surface snap-start snap-always flex flex-col justify-end p-5 gap-3 animate-pulse">
    <div className="h-5 w-44 rounded-full bg-media-border/10" />
    <div className="h-6 w-56 rounded-full bg-media-border/10" />
    <div className="h-3 w-40 rounded-full bg-media-border/10" />
    <div className="flex gap-1.5 mt-3">
      <div className="h-1 flex-1 rounded-full bg-media-border/10" />
      <div className="h-1 flex-1 rounded-full bg-media-border/10" />
      <div className="h-1 flex-1 rounded-full bg-media-border/10" />
    </div>
  </div>
);

export const MashupFeedPage = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoNext, setIsAutoNext] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const player = useSelector(selectPlayer);

  // Lock document scroll while Mashup full-screen stage is mounted
  useEffect(() => acquireScrollLock("mashup-feed-page"), []);

  // Auto trigger Mashup Tour on first visit
  useAutoTour({
    tourId: MASHUP_TOUR_ID,
    delayMs: 700,
    requiresRoute: "/mashups",
  });

  // Pause global player when entering Mashup feed
  useEffect(() => {
    if (player.isPlaying) {
      dispatch(setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useMashupFeed(BATCH_SIZE);

  const allMashups = data?.pages.flatMap((p) => p.data?.feed ?? []) ?? [];

  // Snap scroll -> activeIndex detection
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const commitIndex = () => {
      const height = container.clientHeight;
      if (height === 0) return;
      const index = Math.round(container.scrollTop / height);
      if (index >= 0 && index < allMashups.length) {
        setActiveIndex(index);
      }
    };

    const supportsScrollEnd = "onscrollend" in window;
    let debounceTimer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(commitIndex, 150);
    };

    if (supportsScrollEnd) {
      container.addEventListener("scrollend", commitIndex, { passive: true });
    } else {
      container.addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      if (supportsScrollEnd) {
        container.removeEventListener("scrollend", commitIndex);
      } else {
        container.removeEventListener("scroll", onScroll);
        clearTimeout(debounceTimer);
      }
    };
  }, [allMashups.length]);

  // Prefetch next batch near end
  useEffect(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      allMashups.length > 0 &&
      activeIndex >= allMashups.length - 3
    ) {
      void fetchNextPage();
    }
  }, [activeIndex, allMashups.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const container = containerRef.current;
      if (!container || index < 0 || index >= allMashups.length) return;
      const height = container.clientHeight;
      container.scrollTo({ top: index * height, behavior: "smooth" });
    },
    [allMashups.length],
  );

  const handlePrev = useCallback(
    () => scrollToIndex(activeIndex - 1),
    [activeIndex, scrollToIndex],
  );
  const handleNext = useCallback(
    () => scrollToIndex(activeIndex + 1),
    [activeIndex, scrollToIndex],
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        handlePrev();
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handlePrev, handleNext]);

  // ── Loading State (clean phone shimmer) ─────────────────────────────────
  if (isLoading) {
    return (
      <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex items-center justify-center">
        <ForMeHeader />
        <div className="relative z-10 w-full h-dvh md:w-[390px] md:h-[min(844px,100svh)] md:rounded-2xl md:overflow-hidden md:shadow-[0_0_80px_hsl(var(--media-bg)/0.85)]">
          <MashupShimmer />
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 z-20 pointer-events-none">
          <Loader2 className="size-5 text-media-fg-muted/70 animate-spin" />
          <p className="text-media-fg-muted/70 text-xs">Đang tải Mashups...</p>
        </div>
      </div>
    );
  }

  // ── Error State ─────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex flex-col items-center justify-center gap-4 px-4">
        <ForMeHeader />
        <QueryErrorResult error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  // ── Empty State ─────────────────────────────────────────────────────────
  if (allMashups.length === 0) {
    return (
      <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex flex-col items-center justify-center gap-5 px-4 text-center">
        <ForMeHeader />
        <div className="size-20 rounded-2xl bg-media-border/5 flex items-center justify-center border border-media-border/10">
          <Layers className="size-10 text-media-fg-muted/45" />
        </div>
        <div>
          <p className="text-media-fg font-semibold">Chưa có Mashup nào</p>
          <p className="text-media-fg-muted/75 text-sm mt-1">
            Hãy tạo bản phối Mashup đầu tiên của bạn!
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`)}
            className="px-5 py-2.5 bg-primary text-primary-foreground font-semibold rounded-full text-sm hover:brightness-105 transition-all flex items-center gap-2 shadow-brand"
          >
            <Layers className="size-4" />
            Tạo Mashup ngay
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="px-4 py-2.5 media-control rounded-full text-sm font-medium transition-colors"
          >
            Trở về trang chủ
          </button>
        </div>
      </div>
    );
  }

  // ── Main Render ─────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex items-center justify-center">
      {/* Mount ForMeHeader directly (never inside pointer-events-none) so MobileDrawer stays interactive */}
      <ForMeHeader />

      {/* Non-wrapping tour anchor matching header bar geometry */}
      <div
        data-tour="mashup-feed-header"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 z-30"
        aria-hidden="true"
      />

      {/* Desktop ambient backdrop */}
      <div
        className="hidden md:block absolute inset-0 z-0 bg-gradient-to-br from-media-bg via-media-bg to-media-surface"
        aria-hidden="true"
      />

      {/* Mobile compact Create pill (top-left, clear of right action rail & header) */}
      <div className="md:hidden fixed top-16 left-3 z-30">
        <button
          type="button"
          data-tour="mashup-create-btn-mobile"
          onClick={() => navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`)}
          aria-label="Tạo Mashup"
          className="inline-flex items-center gap-1.5 rounded-full media-control px-3 py-1.5 text-xs font-semibold text-media-fg backdrop-blur-md active:scale-95 transition-transform"
        >
          <Layers className="size-3.5 text-primary" />
          Tạo
        </button>
      </div>

      {/* Phone Frame Wrapper */}
      <div
        className="
          relative z-10
          w-full h-dvh
          md:w-[390px] md:h-[min(844px,100svh)]
          md:rounded-2xl md:overflow-hidden
          md:shadow-[0_0_80px_hsl(var(--media-bg)/0.85),0_0_0_1px_hsl(var(--media-border)/0.08)]
        "
      >
        {/* Snap Scroll Container */}
        <div
          ref={containerRef}
          data-tour="mashup-track-card"
          className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar overscroll-none bg-media-bg"
        >
          {allMashups.map((mashup, index) => {
            // Virtualize slides to avoid exhausting browser AudioContext limit
            const isNearby = Math.abs(index - activeIndex) <= 1;
            if (!isNearby) {
              return (
                <div
                  key={mashup._id}
                  className="w-full bg-media-bg snap-start snap-always"
                  style={{ height: "100%" }}
                />
              );
            }

            return (
              <MashupFeedItem
                key={mashup._id}
                mashup={mashup}
                isActive={index === activeIndex}
                onEnd={isAutoNext ? handleNext : undefined}
                isAutoNext={isAutoNext}
                onToggleAutoNext={() => setIsAutoNext((v) => !v)}
              />
            );
          })}

          {isFetchingNextPage && (
            <div className="w-full h-dvh bg-media-bg snap-start snap-always flex flex-col items-center justify-center gap-2">
              <Loader2 className="size-7 text-media-fg-muted animate-spin" />
              <p className="text-xs text-media-fg-muted">Đang tải thêm...</p>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Nav Buttons (↑↓) */}
      <div
        className="
          hidden md:flex flex-col gap-3
          absolute z-20
          right-[calc(50%-195px-72px)]
          translate-y-8
        "
      >
        <button
          type="button"
          onClick={handlePrev}
          disabled={activeIndex === 0}
          aria-label="Mashup trước"
          className="size-12 rounded-full media-control flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-110 active:scale-95"
        >
          <ChevronUp className="size-5" />
        </button>

        {/* Indicator dots */}
        <div
          data-tour="mashup-filter-tabs"
          className="flex flex-col items-center gap-1.5 py-1"
        >
          {allMashups
            .slice(Math.max(0, activeIndex - 2), activeIndex + 3)
            .map((_, i) => {
              const realIndex = Math.max(0, activeIndex - 2) + i;
              const active = realIndex === activeIndex;
              return (
                <motion.div
                  key={realIndex}
                  animate={{
                    width: active ? 6 : 4,
                    height: active ? 16 : 4,
                    opacity: active ? 1 : 0.3,
                  }}
                  transition={{ duration: 0.25 }}
                  className={
                    active
                      ? "rounded-full bg-primary"
                      : "rounded-full bg-media-fg"
                  }
                />
              );
            })}
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={activeIndex === allMashups.length - 1 && !hasNextPage}
          aria-label="Mashup tiếp theo"
          className="size-12 rounded-full media-control flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-110 active:scale-95"
        >
          <ChevronDown className="size-5" />
        </button>

        <button
          type="button"
          data-tour="mashup-create-btn"
          onClick={() => navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`)}
          aria-label="Tạo Mashup"
          title="Tạo Mashup"
          className="size-12 rounded-full bg-primary text-primary-foreground shadow-brand border border-media-border/15 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 mt-2"
        >
          <Layers className="size-5" />
        </button>
      </div>

      {/* Item counter (desktop only) */}
      <div className="hidden md:block absolute bottom-6 right-[calc(50%-195px-72px)] z-20 text-media-fg-muted text-xs font-mono tabular-nums">
        {activeIndex + 1}/{allMashups.length}
      </div>
    </div>
  );
};
