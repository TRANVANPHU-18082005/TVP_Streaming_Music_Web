import React, { useMemo, memo, useCallback, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, History, Play, Shuffle } from "lucide-react";

import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/constants";
import { CLIENT_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import SectionAmbient from "@/components/SectionAmbient";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useRecentlyPlayedInfinite } from "@/features/profile/hooks/useProfileQuery";
import { WaveformLoader } from "@/components/ui/MusicLoadingEffects";
import { ITrack } from "@/features/track";
import { QueueSourceType, setQueue } from "@/features/player";
import { useAppDispatch } from "@/store/hooks";

const TrackListLazy = lazy(() =>
  import("@/features/track/components/TrackList").then((m) => ({
    default: m.TrackList,
  })),
);

const PageHero = memo(
  ({
    totalItems,
    canPlay,
    onPlayAll,
    onShuffle,
  }: {
    totalItems: number;
    canPlay: boolean;
    onPlayAll: () => void;
    onShuffle: () => void;
  }) => (
    <header className="section-container pt-8 pb-6 sm:pt-12 sm:pb-8">
      <div className="mb-4">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="rounded-full gap-1.5 text-muted-foreground hover:text-foreground -ml-2"
        >
          <Link to={CLIENT_PATHS.PROFILE}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Quay lại hồ sơ
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-2 mb-3 animate-fade-up animation-fill-both">
        <div className="flex items-center justify-center size-7 rounded-lg bg-primary/12 text-primary border border-primary/20">
          <History className="size-4" aria-hidden="true" />
        </div>
        <span className="text-overline text-primary">Lịch sử</span>
        {totalItems > 0 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums font-bold bg-surface-2 text-muted-foreground border border-border/60">
            {totalItems.toLocaleString("vi-VN")} bài hát đã nghe
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1
            className="text-display-xl font-display text-foreground animate-fade-up animation-fill-both"
            id="history-page-heading"
          >
            Lịch sử nghe nhạc
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Tất cả bài hát bạn vừa thưởng thức gần đây, sắp xếp từ mới nhất.
          </p>
        </div>

        {canPlay && (
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              onClick={onPlayAll}
              className="rounded-full font-bold shadow-brand gap-2 px-5"
            >
              <Play className="size-4 fill-current" aria-hidden="true" />
              Phát tất cả
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onShuffle}
              className="rounded-full font-semibold border-border/70 gap-2"
            >
              <Shuffle className="size-4" aria-hidden="true" />
              Trộn bài
            </Button>
          </div>
        )}
      </div>

      <div className={cn("divider-glow mt-6")} style={{ maxWidth: "32rem" }} />
    </header>
  ),
);
PageHero.displayName = "PageHero";

const TrackHistoryPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const isOnline = useOnlineStatus();
  const onBack = useSmartBack();

  const {
    data: tracksData,
    isLoading: isLoadingTracks,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: tracksError,
    isError,
    refetch: refetchTracks,
  } = useRecentlyPlayedInfinite();

  const allTracks = useMemo<ITrack[]>(
    () => tracksData?.allTracks ?? [],
    [tracksData?.allTracks],
  );
  const totalItems = useMemo(
    () => tracksData?.totalItems ?? 0,
    [tracksData?.totalItems],
  );
  const trackIds = useMemo(() => allTracks.map((t) => t._id), [allTracks]);

  const handleRetry = useCallback(() => refetchTracks?.(), [refetchTracks]);

  const handlePlayAll = useCallback(() => {
    if (!allTracks.length) return;
    dispatch(
      setQueue({
        trackIds,
        initialMetadata: allTracks,
        startIndex: 0,
        isShuffling: false,
        source: {
          id: "recently-played",
          type: "recentlyPlayed" as QueueSourceType,
          title: "Lịch sử nghe nhạc",
          url: CLIENT_PATHS.TRACK_HISTORY,
        },
      }),
    );
  }, [allTracks, trackIds, dispatch]);

  const handleShuffle = useCallback(() => {
    if (!allTracks.length) return;
    const randomStart = Math.floor(Math.random() * allTracks.length);
    dispatch(
      setQueue({
        trackIds,
        initialMetadata: allTracks,
        startIndex: randomStart,
        isShuffling: true,
        source: {
          id: "recently-played",
          type: "recentlyPlayed" as QueueSourceType,
          title: "Lịch sử nghe nhạc",
          url: CLIENT_PATHS.TRACK_HISTORY,
        },
      }),
    );
  }, [allTracks, trackIds, dispatch]);

  const trackListProps = useMemo(
    () => ({
      allTrackIds: trackIds,
      tracks: allTracks,
      totalItems,
      isLoading: isLoadingTracks,
      error: tracksError as Error | null,
      isFetchingNextPage,
      hasNextPage: hasNextPage ?? false,
      onFetchNextPage: fetchNextPage,
      onRetry: refetchTracks,
      source: {
        id: "recently-played",
        type: "recentlyPlayed" as QueueSourceType,
        title: "Nghe gần đây",
        url: CLIENT_PATHS.TRACK_HISTORY,
      },
    }),
    [
      trackIds,
      allTracks,
      totalItems,
      isLoadingTracks,
      tracksError,
      isFetchingNextPage,
      hasNextPage,
      fetchNextPage,
      refetchTracks,
    ],
  );

  const hasResults = allTracks.length > 0;

  if (!isOnline && !hasResults) {
    return (
      <div className="section-container space-y-6 pt-6 pb-16">
        <MusicResult
          variant="error-network"
          onRetry={handleRetry}
          onBack={onBack}
        />
      </div>
    );
  }

  if (isError && !hasResults) {
    return (
      <div className="section-container space-y-6 pt-6 pb-16">
        <QueryErrorResult error={tracksError} onRetry={handleRetry} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-28">
      <SectionAmbient />
      <PageHero
        totalItems={totalItems}
        canPlay={hasResults}
        onPlayAll={handlePlayAll}
        onShuffle={handleShuffle}
      />

      <main
        className="section-container space-y-6"
        aria-labelledby="history-page-heading"
      >
        <section
          className="min-h-[45vh]"
          aria-label="Danh sách lịch sử nghe nhạc"
          aria-busy={isLoadingTracks}
        >
          {!isLoadingTracks && !hasResults ? (
            <MusicResult
              variant="empty-tracks"
              title="Chưa có lịch sử nghe nhạc"
              description="Hãy phát một vài bài hát để hệ thống lưu lại hành trình âm nhạc của bạn."
              action={{
                label: "Khám phá nhạc",
                onClick: () => onBack(),
              }}
            />
          ) : (
            <Suspense fallback={<WaveformLoader />}>
              <TrackListLazy
                {...trackListProps}
                maxHeight="auto"
                moodColor="var(--primary)"
                skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
                staggerAnimation
              />
            </Suspense>
          )}
        </section>
      </main>
    </div>
  );
};

export default memo(TrackHistoryPage);
