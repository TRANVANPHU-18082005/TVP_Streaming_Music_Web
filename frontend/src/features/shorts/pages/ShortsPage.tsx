import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { shortsApi } from "../api/shortsApi";
import { ShortFeedItem } from "../components/ShortFeedItem";
import { Loader2, Music2, ChevronUp, ChevronDown, TvMinimalPlay } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ForMeHeader } from "@/features/for-me/components/ForMeHeader";
import { useDispatch, useSelector } from "react-redux";
import { setIsPlaying, selectPlayer } from "@/features/player/slice/playerSlice";
import { motion, AnimatePresence } from "framer-motion";
import { CLIENT_PATHS } from "@/config/paths";
import { useAutoTour, SHORTS_TOUR_ID } from "@/features/onboarding";
import { acquireScrollLock } from "@/utils/scrollLock";

const BATCH_SIZE = 10;

// Shimmer placeholder khi load
const ShortShimmer = () => (
  <div className="w-full h-full bg-media-surface snap-start snap-always flex flex-col justify-end p-6 gap-3 animate-pulse">
    <div className="h-4 w-36 rounded-full bg-media-border/10" />
    <div className="h-6 w-56 rounded-full bg-media-border/10" />
    <div className="h-3 w-48 rounded-full bg-media-border/10" />
    <div className="h-1 w-full rounded-full bg-media-border/10 mt-4" />
  </div>
);

export const ShortsPage = () => {
  const { id: pinnedId } = useParams();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showSwipeHint, setShowSwipeHint] = useState(true);
  const [isAutoNext, setIsAutoNext] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const player = useSelector(selectPlayer);

  // Lock document scroll while Shorts full-screen stage is mounted
  useEffect(() => acquireScrollLock("shorts-page"), []);

  // Auto trigger Shorts Tour on first visit
  useAutoTour({
    tourId: SHORTS_TOUR_ID,
    delayMs: 700,
    requiresRoute: "/shorts",
  });


  // ── Pause global player khi vào Shorts ───────────────────────────────────
  useEffect(() => {
    if (player.isPlaying) {
      dispatch(setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Ẩn swipe hint sau 3 giây ─────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setShowSwipeHint(false), 3000);
    return () => clearTimeout(t);
  }, []);

  // ── Infinite Query ────────────────────────────────────────────────────────
  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["shorts-feed"],
    queryFn: ({ pageParam }) =>
      shortsApi.getShortsFeed(BATCH_SIZE, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.data?.nextCursor ?? undefined,
    staleTime: 5 * 60 * 1000,
  });

  const pinnedQuery = useQuery({
    queryKey: ["short", pinnedId],
    queryFn: () => shortsApi.getShortById(pinnedId as string),
    enabled: Boolean(pinnedId),
    retry: false,
  });

  const allShorts = useMemo(() => {
    const feed = data?.pages.flatMap((p) => p.data?.feed ?? []) ?? [];
    const pinned = pinnedQuery.data?.data;
    if (!pinned) return feed;
    return [pinned, ...feed.filter((item) => item._id !== pinned._id)];
  }, [data, pinnedQuery.data]);

  // ── Snap Scroll → activeIndex detection ─────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const commitIndex = () => {
      const height = container.clientHeight;
      if (height === 0) return;
      const index = Math.round(container.scrollTop / height);
      if (index >= 0 && index < allShorts.length) {
        setActiveIndex(index);
        // Ẩn swipe hint khi đã scroll
        if (index > 0) setShowSwipeHint(false);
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
  }, [allShorts.length]);

  // ── URL Syncing (Update ID in URL without reload) ────────────────────────
  useEffect(() => {
    if (allShorts.length > 0 && allShorts[activeIndex]) {
      const activeShortId = allShorts[activeIndex]._id;
      // Tránh replace liên tục nếu url đã đúng
      const currentPath = window.location.pathname;
      const expectedPath = `/${CLIENT_PATHS.SHORTS}/${activeShortId}`;
      if (currentPath !== expectedPath) {
        window.history.replaceState(null, "", expectedPath);
      }
    }
  }, [activeIndex, allShorts]);

  // ── Prefetch trigger ──────────────────────────────────────────────────────
  useEffect(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      allShorts.length > 0 &&
      activeIndex >= allShorts.length - 3
    ) {
      fetchNextPage();
    }
  }, [activeIndex, allShorts.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // ── Programmatic scroll navigation ───────────────────────────────────────
  const scrollToIndex = useCallback(
    (index: number) => {
      const container = containerRef.current;
      if (!container || index < 0 || index >= allShorts.length) return;
      const height = container.clientHeight;
      container.scrollTo({ top: index * height, behavior: "smooth" });
    },
    [allShorts.length],
  );

  const handlePrev = useCallback(() => scrollToIndex(activeIndex - 1), [activeIndex, scrollToIndex]);
  const handleNext = useCallback(() => scrollToIndex(activeIndex + 1), [activeIndex, scrollToIndex]);

  // ── Keyboard navigation ───────────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") { e.preventDefault(); handlePrev(); }
      if (e.key === "ArrowDown") { e.preventDefault(); handleNext(); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handlePrev, handleNext]);

  // ── Loading State (shimmer) ───────────────────────────────────────────────
  if (isLoading || (Boolean(pinnedId) && pinnedQuery.isLoading && !data)) {
    return (
      <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex items-center justify-center">
        <ForMeHeader />
        <div className="relative z-10 w-full h-dvh md:w-[390px] md:h-[min(844px,100svh)] md:rounded-2xl md:overflow-hidden md:shadow-[0_0_80px_hsl(var(--media-bg)/0.85)]">
          <ShortShimmer />
        </div>
        {/* Loading indicator */}
        <div className="absolute bottom-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2 z-20">
          <Loader2 className="w-5 h-5 text-media-fg-muted/60 animate-spin" />
          <p className="text-media-fg-muted/60 text-xs">Đang tải Shorts...</p>
        </div>
      </div>
    );
  }

  // ── Error / Empty State ───────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex flex-col items-center justify-center gap-6 px-4">
        <ForMeHeader />
        <QueryErrorResult error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  if (allShorts.length === 0) {
    return (
      <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex flex-col items-center justify-center gap-6 px-4">
        <ForMeHeader />
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-20 h-20 rounded-2xl bg-media-border/5 flex items-center justify-center border border-media-border/10">
            <TvMinimalPlay className="w-10 h-10 text-media-fg-muted/40" />
          </div>
          <div className="text-center">
            <p className="text-media-fg/90 font-semibold">Chưa có Short nào</p>
            <p className="text-media-fg-muted/70 text-sm mt-1">Hãy tạo Short đầu tiên hoặc quay lại sau nhé!</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/${CLIENT_PATHS.SHORTS_CREATE}`)}
              className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-brand hover:bg-primary/90 transition-colors"
            >
              Tạo Short đầu tiên
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="px-5 py-2.5 media-control rounded-full text-sm font-medium transition-all duration-200"
            >
              Trở về trang chủ
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── Main Render ───────────────────────────────────────────────────────────
  const progressPercent = allShorts.length > 1
    ? (activeIndex / (allShorts.length - 1)) * 100
    : 100;

  return (
    <div className="fixed inset-0 w-full h-dvh media-stage overflow-hidden overscroll-none flex items-center justify-center">
      <ForMeHeader />

      {/* ── Desktop ambient backdrop ─────────────────────────────────────── */}
      <div
        className="hidden md:block absolute inset-0 z-0 bg-gradient-to-br from-media-bg via-media-bg to-media-surface"
        aria-hidden="true"
      />

      {/* ── Phone Frame Wrapper ──────────────────────────────────────────── */}
      <div className="
        relative z-10
        w-full h-dvh
        md:w-[390px] md:h-[min(844px,100svh)]
        md:rounded-2xl md:overflow-hidden
        md:shadow-[0_0_80px_hsl(var(--media-bg)/0.85),0_0_0_1px_hsl(var(--media-border)/0.08)]
      ">
        {/* ── Progress bar at top ─────────────────────────────────────── */}
        <div className="absolute top-0 inset-x-0 z-30 h-[2px] bg-media-border/15">
          <motion.div
            className="h-full bg-media-fg/60 origin-left"
            animate={{ scaleX: progressPercent / 100 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{ transformOrigin: "left center" }}
          />
        </div>



        {/* ── Swipe Up Hint ─────────────────────────────────────────────── */}
        <AnimatePresence>
          {showSwipeHint && allShorts.length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-15 inset-x-0 z-30 flex flex-col items-center gap-1 pointer-events-none"
            >
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
              >
                <ChevronUp className="w-6 h-6 text-media-fg/60" />
              </motion.div>
              <span className="text-media-fg-muted/75 text-[11px] font-medium tracking-wide uppercase">
                Vuốt lên để xem tiếp
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Snap Scroll Container */}
        <div
          ref={containerRef}
          data-tour="shorts-viewport"
          className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar overscroll-none bg-media-bg"
        >

          {allShorts.map((short, index) => {
            const isVisible = Math.abs(index - activeIndex) <= 2;
            
            if (!isVisible) {
              return (
                <div 
                  key={short._id} 
                  className="w-full bg-media-bg snap-start snap-always" 
                  style={{ height: "100%" }} 
                />
              );
            }

            return (
              <ShortFeedItem
                key={short._id}
                short={short}
                isActive={index === activeIndex}
                prefetch={index === activeIndex + 1}
                onEnd={isAutoNext ? handleNext : undefined}
                isAutoNext={isAutoNext}
                onToggleAutoNext={() => setIsAutoNext(!isAutoNext)}
              />
            );
          })}

          {/* Loading indicator khi fetch trang tiếp theo */}
          {isFetchingNextPage && (
            <div className="w-full h-dvh bg-media-bg snap-start snap-always flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-media-fg-muted/70 animate-spin" />
              <p className="text-media-fg-muted/70 text-xs">Đang tải thêm...</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Desktop Nav Buttons (↑↓) ─────────────────────────────────────── */}
      <div className="
        hidden md:flex flex-col gap-3
        absolute z-20
        right-[calc(50%-195px-72px)]
        translate-y-8
      ">
        <button
          id="shorts-nav-prev"
          type="button"
          onClick={handlePrev}
          disabled={activeIndex === 0}
          aria-label="Short trước"
          className="
            w-12 h-12 rounded-full
            media-control
            flex items-center justify-center
            transition-all duration-200
            disabled:opacity-30 disabled:cursor-not-allowed
            hover:scale-110 active:scale-95
          "
        >
          <ChevronUp className="w-5 h-5" />
        </button>

        {/* Indicator dots */}
        <div className="flex flex-col items-center gap-1.5 py-1">
          {allShorts.slice(Math.max(0, activeIndex - 2), activeIndex + 3).map((_, i) => {
            const realIndex = Math.max(0, activeIndex - 2) + i;
            return (
              <motion.div
                key={realIndex}
                animate={{
                  width: realIndex === activeIndex ? 6 : 4,
                  height: realIndex === activeIndex ? 16 : 4,
                  opacity: realIndex === activeIndex ? 1 : 0.3,
                }}
                transition={{ duration: 0.25 }}
                className={realIndex === activeIndex ? "rounded-full bg-primary" : "rounded-full bg-media-fg"}
              />
            );
          })}
        </div>

        <button
          id="shorts-nav-next"
          type="button"
          onClick={handleNext}
          disabled={activeIndex === allShorts.length - 1 && !hasNextPage}
          aria-label="Short tiếp theo"
          className="
            w-12 h-12 rounded-full
            media-control
            flex items-center justify-center
            transition-all duration-200
            disabled:opacity-30 disabled:cursor-not-allowed
            hover:scale-110 active:scale-95
          "
        >
          <ChevronDown className="w-5 h-5" />
        </button>

        {/* Create Short Button */}
        <button
          type="button"
          data-tour="shorts-create-btn"
          onClick={() => navigate(`/${CLIENT_PATHS.SHORTS_CREATE}`)}
          aria-label="Tạo video ngắn"
          title="Tạo video ngắn"
          className="
            w-12 h-12 rounded-full
            bg-primary text-primary-foreground shadow-brand
            border border-media-border/15
            flex items-center justify-center
            transition-all duration-200
            hover:scale-110 active:scale-95 mt-2
          "
        >
          <TvMinimalPlay className="w-5 h-5" />
        </button>
      </div>

      {/* ── Mobile Floating Action: Create Short ────────────────────────── */}
      <div className="md:hidden fixed right-3 bottom-24 z-30">
        <button
          type="button"
          data-tour="shorts-create-btn-mobile"
          onClick={() => navigate(`/${CLIENT_PATHS.SHORTS_CREATE}`)}
          aria-label="Tạo video ngắn"
          title="Tạo video ngắn"
          className="size-11 rounded-full bg-primary text-primary-foreground shadow-brand border border-media-border/20 flex items-center justify-center active:scale-90 transition-transform"
        >
          <TvMinimalPlay className="size-5" />
        </button>
      </div>

      {/* ── Item counter (desktop only) ──────────────────────────────────── */}
      <div className="hidden md:flex absolute bottom-6 right-[calc(50%-195px-72px)] z-20 flex-col items-center gap-0.5">
        <Music2 className="w-4 h-4 text-media-fg-muted/50" />
        <span className="text-media-fg-muted/70 text-[10px] font-mono">
          {activeIndex + 1}/{allShorts.length}
        </span>
      </div>
    </div>
  );
};
