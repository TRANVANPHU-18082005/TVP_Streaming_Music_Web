import { memo, useMemo } from "react";
import { History } from "lucide-react";
import { useRecentlyPlayedInfinite } from "@/features/profile/hooks/useProfileQuery";
import { APP_CONFIG } from "@/config/constants";
import { ITrack, TrackList } from "@/features/track";
import { QueueSourceType } from "@/features/player/slice/playerSlice";

const RecentlyPlayedTrackList = memo(() => {
  const {
    data: tracksData,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
    refetch,
  } = useRecentlyPlayedInfinite(APP_CONFIG.PAGINATION_LIMIT);

  const allTracks = useMemo(
    () => tracksData?.allTracks ?? [],
    [tracksData?.allTracks],
  );
  const totalItems = useMemo(
    () => tracksData?.totalItems ?? 0,
    [tracksData?.totalItems],
  );
  const allTrackIds = useMemo(
    () => allTracks.map((t: ITrack) => t._id),
    [allTracks],
  );

  const trackListProps = useMemo(
    () => ({
      allTrackIds,
      tracks: allTracks,
      totalItems,
      isLoading,
      error: error as Error | null,
      isFetchingNextPage,
      hasNextPage: hasNextPage ?? false,
      onFetchNextPage: fetchNextPage,
      onRetry: refetch,
      source: {
        id: "recently-played",
        type: "recentlyPlayed" as QueueSourceType,
        title: "Nghe gần đây",
        url: `/tracks/history`,
      },
    }),
    [
      allTrackIds,
      allTracks,
      totalItems,
      isLoading,
      error,
      isFetchingNextPage,
      hasNextPage,
      fetchNextPage,
      refetch,
    ],
  );

  if (!isLoading && totalItems === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[180px] gap-3 text-center rounded-2xl border border-dashed border-border/70 bg-surface-1/50 px-6 py-10">
        <div className="flex items-center justify-center size-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary">
          <History className="size-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-foreground">Chưa có lịch sử nghe</p>
        <p className="text-xs text-muted-foreground max-w-xs">
          Các bài hát bạn vừa nghe sẽ tự động xuất hiện ở đây.
        </p>
      </div>
    );
  }

  return (
    <TrackList
      {...trackListProps}
      moodColor="var(--primary)"
      maxHeight={520}
      skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
      staggerAnimation
    />
  );
});
RecentlyPlayedTrackList.displayName = "RecentlyPlayedTrackList";

export default RecentlyPlayedTrackList;
