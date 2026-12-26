import { useCallback, useEffect, useRef, useState, type TouchEvent, type WheelEvent } from "react";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Sparkles } from "lucide-react";
import { FeedItem } from "../components/FeedItem";
import { ForMeGenrePicker } from "../components/ForMeGenrePicker";
import { ForMeEndShelf } from "../components/ForMeEndShelf";
import { ForMeHeader } from "../components/ForMeHeader";
import { ForMeSessionBar, type ForMeMood } from "../components/ForMeSessionBar";
import { useForMeFeed } from "../hooks/useForMeFeed";
import {
  appendQueueIds,
  jumpToIndex,
  nextTrack,
  prevTrack,
  removeFromQueue,
  selectPlayer,
  setIsPlaying,
  setQueue,
  upsertMetadataCache,
} from "@/features/player/slice/playerSlice";
import { recommendationApi } from "../api/recommendationApi";
import { CLIENT_PATHS, AUTH_PATHS } from "@/config/paths";
import { PremiumMusicVisualizer } from "@/components/MusicVisualizer";
import { useAppSelector } from "@/store/hooks";
import { useQueryClient } from "@tanstack/react-query";
import type { ITrack } from "@/features/track/types";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import { useAutoTour, FOR_ME_TOUR_ID } from "@/features/onboarding";

const SESSION_LIMIT = 10;

function mergeTracks(current: ITrack[], incoming: ITrack[]): ITrack[] {
  const known = new Set(current.map((track) => track._id));
  const fresh = incoming.filter((track) => !known.has(track._id));
  return fresh.length > 0 ? [...current, ...fresh] : current;
}

function playedRatio(): number {
  const audio = document.getElementById("global-audio-player") as HTMLAudioElement | null;
  if (!audio?.duration || !Number.isFinite(audio.duration)) return 1;
  return audio.currentTime / audio.duration;
}

const TASTE_SKIP_KEY = "tvp-for-me-taste-skip";

export const ForMePage = () => {
  const [mix, setMix] = useState<number | undefined>(undefined);
  const [mood, setMood] = useState<ForMeMood | null>(null);
  const [genreIds, setGenreIds] = useState<string[]>([]);
  const [tasteSkipped, setTasteSkipped] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(TASTE_SKIP_KEY) === "1",
  );

  // Lock document scroll while For Me full-screen stage is mounted
  useEffect(() => acquireScrollLock("for-me-page"), []);

  // Auto trigger For Me Tour on first visit
  useAutoTour({
    tourId: FOR_ME_TOUR_ID,
    delayMs: 700,
    requiresRoute: "/for-me",
  });

  const [refreshing, setRefreshing] = useState(false);
  const replaceQueue = useRef(false);
  const tasteKey = `${mix ?? "default"}|${mood ?? ""}|${genreIds.join(",")}`;
  const seenTaste = useRef(tasteKey);
  const { data, isLoading, isError, error, refetch } = useForMeFeed(SESSION_LIMIT, {
    mix,
    mood: mood ?? undefined,
    genreIds,
  });
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const player = useSelector(selectPlayer);
  const user = useAppSelector((state) => state.auth.user);
  const [sessionTracks, setSessionTracks] = useState<ITrack[] | null>(null);
  const tracks = sessionTracks ?? data?.data?.tracks ?? [];
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const loadingMore = useRef(false);
  const exhausted = useRef(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [relaxMode, setRelaxMode] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const [lyricsOpen, setLyricsOpen] = useState(false);
  const lyricsOpenRef = useRef(false);
  lyricsOpenRef.current = lyricsOpen;
  const gestureLock = useRef(false);
  const touchStartY = useRef<number | null>(null);

  const incoming = data?.data?.tracks;
  const trackKey = tracks.map((track) => track._id).join(",");
  const queueKey = player.originalQueueIds.join(",");
  const sourceIsForMe = player.currentSource?.id === CLIENT_PATHS.FOR_ME;
  const showPicker = Boolean(data?.data?.meta?.needsTaste) && !tasteSkipped && genreIds.length === 0;
  const showPickerRef = useRef(false);
  showPickerRef.current = showPicker;

  useEffect(() => {
    if (seenTaste.current === tasteKey) return;
    seenTaste.current = tasteKey;
    replaceQueue.current = true;
    exhausted.current = false;
    setSessionEnded(false);
    setSessionTracks(null);
  }, [tasteKey]);

  useEffect(() => {
    if (!incoming?.length) return;
    setSessionTracks((current) => current === null ? incoming : mergeTracks(current, incoming));
  }, [incoming]);

  useEffect(() => {
    if (!trackKey || showPicker) return;
    const currentTracks = tracksRef.current;
    if (replaceQueue.current) {
      replaceQueue.current = false;
      dispatch(setQueue({
        trackIds: currentTracks.map((track) => track._id),
        initialMetadata: currentTracks,
        startIndex: 0,
        source: { id: CLIENT_PATHS.FOR_ME, type: "suggestions", title: "Dành cho tôi" },
      }));
      return;
    }
    if (sourceIsForMe && player.originalQueueIds.length > 0) {
      const known = new Set(player.originalQueueIds);
      const fresh = currentTracks.filter((track) => !known.has(track._id));
      if (fresh.length > 0) {
        dispatch(appendQueueIds(fresh.map((track) => track._id)));
      }
      dispatch(upsertMetadataCache(currentTracks));
      return;
    }
    dispatch(setQueue({
      trackIds: currentTracks.map((track) => track._id),
      initialMetadata: currentTracks,
      startIndex: 0,
      source: { id: CLIENT_PATHS.FOR_ME, type: "suggestions", title: "Dành cho tôi" },
    }));
  }, [dispatch, player.originalQueueIds, queueKey, showPicker, sourceIsForMe, trackKey]);

  useEffect(() => {
    const queueLength = sourceIsForMe ? player.activeQueueIds.length : 0;
    const nearEnd = queueLength > 0 && player.currentIndex >= queueLength - 2;
    if (showPicker || !sourceIsForMe || !nearEnd) return;
    if (loadingMore.current || exhausted.current) return;
    loadingMore.current = true;
    const excludeIds = tracksRef.current.map((track) => track._id);
    void recommendationApi.getForMeFeed(SESSION_LIMIT, {
      session: true,
      excludeIds,
      mix,
      mood: mood ?? undefined,
      genreIds,
    })
      .then((response) => {
        const next = (response.data?.tracks ?? []).filter((track) => !excludeIds.includes(track._id));
        if (next.length === 0) {
          exhausted.current = true;
          setSessionEnded(true);
          return;
        }
        setSessionTracks((current) => mergeTracks(current ?? tracksRef.current, next));
      })
      .catch(() => undefined)
      .finally(() => {
        loadingMore.current = false;
      });
  }, [genreIds, mix, mood, player.activeQueueIds.length, player.currentIndex, showPicker, sourceIsForMe]);

  const queueIds = sourceIsForMe && player.activeQueueIds.length > 0
    ? player.activeQueueIds
    : tracks.map((track) => track._id);
  const index = sourceIsForMe
    ? Math.min(Math.max(player.currentIndex, 0), Math.max(queueIds.length - 1, 0))
    : 0;
  const trackById = new Map(tracks.map((track) => [track._id, track]));
  const currentId = queueIds[index];
  const queued = currentId
    ? trackById.get(currentId) ?? player.trackMetadataCache[currentId]
    : undefined;
  const current = queued ?? tracks[0];
  const atEnd = queueIds.length > 0 && index >= queueIds.length - 1;

  useEffect(() => {
    setLyricsOpen(false);
    setControlsVisible(true);
  }, [current?._id]);

  const refreshTaste = useCallback(() => {
    setRefreshing(true);
    replaceQueue.current = true;
    exhausted.current = false;
    setSessionEnded(false);
    setSessionTracks(null);
    void recommendationApi.refreshSession()
      .catch(() => undefined)
      .finally(() => {
        void queryClient.invalidateQueries({ queryKey: ["for-me-feed"] }).finally(() => {
          setRefreshing(false);
        });
      });
  }, [queryClient]);

  const skipTaste = useCallback(() => {
    sessionStorage.setItem(TASTE_SKIP_KEY, "1");
    setTasteSkipped(true);
  }, []);

  const go = useCallback((direction: 1 | -1) => {
    if (gestureLock.current || showPickerRef.current) return;
    gestureLock.current = true;
    if (direction > 0) {
      if (player.currentTrackId && playedRatio() < 0.3) {
        void recommendationApi.sendFeedback(player.currentTrackId, "skip").catch(() => undefined);
      }
      dispatch(nextTrack());
    } else {
      dispatch(prevTrack(0));
    }
    window.setTimeout(() => {
      gestureLock.current = false;
    }, 450);
  }, [dispatch, player.currentTrackId]);

  const dismissCurrent = useCallback(() => {
    const id = player.currentTrackId;
    if (!id) return;
    void recommendationApi.sendFeedback(id, "dismiss").catch(() => undefined);
    dispatch(nextTrack());
    dispatch(removeFromQueue(id));
    setSessionTracks((current) => (current ?? tracksRef.current).filter((track) => track._id !== id));
  }, [dispatch, player.currentTrackId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        go(1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        go(-1);
      } else if (event.key === " ") {
        event.preventDefault();
        dispatch(setIsPlaying(!player.isPlaying));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, go, player.isPlaying]);

  const onWheel = (event: WheelEvent) => {
    const target = event.target as HTMLElement;
    if (lyricsOpenRef.current && target.closest("[data-lyrics]")) return;
    if (target.closest("[role='dialog']")) return;
    if (Math.abs(event.deltaY) < 40) return;
    go(event.deltaY > 0 ? 1 : -1);
  };

  const onTouchStart = (event: TouchEvent) => {
    const target = event.target as HTMLElement;
    if (lyricsOpenRef.current && target.closest("[data-lyrics]")) return;
    if (target.closest("[role='dialog']")) return;
    touchStartY.current = event.touches[0]?.clientY ?? null;
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (touchStartY.current == null) return;
    const target = event.target as HTMLElement;
    if (lyricsOpenRef.current && target.closest("[data-lyrics]")) return;
    if (target.closest("[role='dialog']")) {
      touchStartY.current = null;
      return;
    }
    const endY = event.changedTouches[0]?.clientY ?? touchStartY.current;
    const delta = touchStartY.current - endY;
    touchStartY.current = null;
    if (Math.abs(delta) < 48) return;
    go(delta > 0 ? 1 : -1);
  };

  if (isLoading || (!data && !isError)) {
    return (
      <div className="fixed inset-0 flex h-dvh w-full flex-col items-center justify-center gap-4 media-stage overflow-hidden overscroll-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute size-72 rounded-full bg-primary/12 blur-3xl"
        />
        <ForMeHeader />
        <PremiumMusicVisualizer active />
        <p className="relative text-sm font-medium text-media-fg-muted">
          Đang tải đề xuất của bạn...
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="fixed inset-0 flex h-dvh w-full flex-col items-center justify-center gap-4 media-stage overflow-hidden overscroll-none px-6 text-center">
        <ForMeHeader />
        <QueryErrorResult error={error} onRetry={() => { void refetch(); }} />
      </div>
    );
  }

  if (showPicker) {
    return (
      <div className="fixed inset-0 h-dvh w-full overflow-hidden overscroll-none media-stage">
        <ForMeHeader />
        <ForMeGenrePicker
          onSkip={skipTaste}
          onConfirm={(ids) => setGenreIds(ids)}
        />
      </div>
    );
  }

  if (!current) {
    return (
      <div className="fixed inset-0 flex h-dvh w-full flex-col items-center justify-center gap-4 media-stage overflow-hidden overscroll-none px-6 text-center">
        <ForMeHeader />
        <div className="flex size-14 items-center justify-center rounded-2xl bg-media-surface/80 border border-media-border/15 shadow-raised">
          <Sparkles className="h-6 w-6 text-primary" aria-hidden="true" />
        </div>
        <p className="font-display text-lg font-semibold text-media-fg">
          Chưa có bài hát phù hợp.
        </p>
        <Button asChild variant="secondary" className="rounded-full mt-1">
          <Link to={CLIENT_PATHS.HOME}>Về trang chủ</Link>
        </Button>
      </div>
    );
  }

  const upcoming = queueIds.slice(index + 1, index + 9).map((id, offset) => ({
    id,
    queueIndex: index + 1 + offset,
    track: trackById.get(id) ?? player.trackMetadataCache[id],
  }));
  const neighbors = [queueIds[index - 1], queueIds[index + 1]]
    .map((id) => (id ? trackById.get(id) ?? player.trackMetadataCache[id] : undefined))
    .filter((track): track is ITrack => Boolean(track?.coverImage));

  const hideUI = relaxMode || (lyricsOpen && !controlsVisible);

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden overscroll-none media-stage">
      <div className="absolute inset-x-0 top-0 z-[60] pointer-events-auto">
        <ForMeHeader />
      </div>
      <AnimatePresence>
        {!hideUI && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-x-0 top-0 z-[55] pointer-events-none"
          >
            <div data-tour="for-me-vibes" className="pointer-events-auto">
              <ForMeSessionBar
                mix={mix ?? 0.5}
                mood={mood}
                refreshing={refreshing}
                onMix={setMix}
                onMood={setMood}
                onRefresh={refreshTaste}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!user && sourceIsForMe && index >= 4 && !hideUI && (
        <div className="absolute left-1/2 top-28 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-media-border/15 bg-media-surface/80 px-4 py-2 text-xs text-media-fg backdrop-blur-xl shadow-floating">
          <span>Đăng nhập để giữ gu nghe của bạn.</span>
          <Link to={AUTH_PATHS.LOGIN} className="font-semibold text-primary hover:underline">
            Đăng nhập
          </Link>
        </div>
      )}
      {/* ForMeSessionActions has been moved inside FeedItem as a Drawer */}
      <div className="flex h-full pt-0">
        <div
          data-tour="for-me-radar"
          className={cn(
            "relative min-w-0 flex-1 overscroll-none",
            !lyricsOpen && "touch-none",
          )}
          onWheel={onWheel}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {neighbors.map((track) => (
            <img key={track._id} src={track.coverImage} alt="" className="hidden" />
          ))}
          <FeedItem
            track={current}
            isPlaying={player.isPlaying && player.currentTrackId === current._id}
            lyricsOpen={lyricsOpen}
            relaxMode={relaxMode}
            controlsVisible={controlsVisible}
            onToggleRelaxMode={() => setRelaxMode((prev) => !prev)}
            onToggleControls={() => setControlsVisible((prev) => !prev)}
            onTogglePlay={() => dispatch(setIsPlaying(!(player.isPlaying && player.currentTrackId === current._id)))}
            onToggleLyrics={() => setLyricsOpen((open) => !open)}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            onDismiss={dismissCurrent}
            trackIds={queueIds}
            onAppend={(next) => {
              dispatch(appendQueueIds(next.map((item) => item._id)));
              dispatch(upsertMetadataCache(next));
              setSessionTracks((existing) => mergeTracks(existing ?? tracksRef.current, next));
            }}
          />
        </div>
        {!hideUI && (
          <aside data-tour="for-me-tracks-list" className="hidden w-80 shrink-0 flex-col border-l border-media-border/12 bg-media-surface/65 backdrop-blur-2xl pt-16 lg:flex">
            <div className="flex items-center justify-between px-4 pb-3">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-media-fg-muted">
                Tiếp theo
              </p>
              {upcoming.length > 0 && (
                <span className="rounded-full bg-media-border/10 px-2 py-0.5 font-mono text-[11px] tabular-nums text-media-fg-muted/80">
                  {upcoming.length}
                </span>
              )}
            </div>
            {upcoming.length === 0 ? (
              <p className="px-4 text-sm text-media-fg-muted">
                {sessionEnded ? "Hết phiên này." : "Hết danh sách phiên này."}
              </p>
            ) : (
              <ol className="flex-1 space-y-1 overflow-y-auto px-2 pb-6">
                {upcoming.map(({ id, queueIndex, track }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => dispatch(jumpToIndex(queueIndex))}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-media-border/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    >
                      <ImageWithFallback
                        src={track?.coverImage}
                        alt={track?.title ?? "Bài hát"}
                        className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-media-border/15"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-media-fg">
                          {track?.title ?? "Bài hát"}
                        </span>
                        <span className="block truncate text-xs text-media-fg-muted">
                          {track?.reason ?? "Trong phiên này"}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {sessionEnded ? <ForMeEndShelf /> : null}
          </aside>
        )}
      </div>
      {sessionEnded && atEnd && !hideUI ? (
        <div className="absolute inset-x-0 bottom-16 z-30 max-h-[38vh] overflow-y-auto border-t border-media-border/15 bg-media-surface/92 backdrop-blur-2xl shadow-floating lg:hidden">
          <ForMeEndShelf />
        </div>
      ) : null}
    </div>
  );
};
