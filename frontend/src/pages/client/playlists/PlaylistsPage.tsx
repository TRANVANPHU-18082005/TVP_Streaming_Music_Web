import React, { useMemo, useState, memo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileUp, ListMusic, Plus } from "lucide-react";

import PublicPlaylistCard from "@/features/playlist/components/PublicPlaylistCard";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { PaginationStrip } from "@/utils/pagination";
import CardSkeleton from "@/components/ui/CardSkeleton";
import PlaylistFilter from "@/features/playlist/components/PlaylistFilter";
import UserPlaylistModal from "@/features/playlist/components/UserPlaylistModal";
import { usePlaylistParams } from "@/features/playlist/hooks/usePlaylistParams";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_GRID_META,
  GRID_LAYOUT,
  staggerDelay,
} from "@/config/constants";
import { cn } from "@/lib/utils";
import SectionAmbient from "@/components/SectionAmbient";
import { useSmartBack } from "@/hooks/useSmartBack";
import {
  Playlistpageskeleton,
  usePlaylistsByUserQuery,
} from "@/features/playlist";
import { useSyncInteractions } from "@/features/interaction";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { AUTH_PATHS, CLIENT_PATHS } from "@/config/paths";
import { useAppSelector } from "@/store/hooks";

const PageHero = memo(
  ({
    totalItems,
    onCreateQuick,
  }: {
    totalItems: number;
    onCreateQuick: () => void;
  }) => (
    <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
        <div className="min-w-0">
          <div
            className="flex items-center gap-2 mb-3 animate-fade-up animation-fill-both"
            style={{ animationDelay: "40ms" }}
          >
            <div className="flex items-center justify-center size-7 rounded-lg bg-primary/10 border border-primary/20 text-primary">
              <ListMusic className="size-4" aria-hidden="true" />
            </div>
            <span className="text-overline text-primary">Danh sách phát</span>
          </div>

          <h1
            className="font-display text-display-xl text-foreground mb-2 animate-fade-up animation-fill-both"
            style={{ animationDelay: "60ms" }}
            id="playlist-page-heading"
          >
            Danh sách phát
          </h1>

          <p
            className="text-section-subtitle mb-5 animate-fade-up animation-fill-both"
            style={{ animationDelay: "90ms" }}
          >
            Tuyển tập từ hệ thống và cộng đồng nghe nhạc.
            {totalItems > 0 && (
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-semibold bg-primary/10 text-primary border border-primary/20">
                {totalItems.toLocaleString()} playlist
              </span>
            )}
          </p>

          <div
            className="divider-glow animate-fade-up animation-fill-both"
            style={{ animationDelay: "100ms", maxWidth: "32rem" }}
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-2.5 shrink-0 animate-fade-up animation-fill-both"
          style={{ animationDelay: "110ms" }}
        >
          <Button
            type="button"
            onClick={onCreateQuick}
            className="rounded-full h-10 px-5 font-bold shadow-brand"
          >
            <Plus className="size-4 mr-1.5" aria-hidden="true" />
            Tạo playlist nhanh
          </Button>
          <Button
            asChild
            variant="outline"
            className="rounded-full h-10 px-4 font-semibold border-border/60 bg-card/80 hover:bg-surface-2 shadow-raised"
          >
            <Link to={CLIENT_PATHS.PLAYLIST_IMPORT}>
              <FileUp className="size-4 mr-1.5 text-primary" aria-hidden="true" />
              Nhập từ danh sách
            </Link>
          </Button>
        </div>
      </div>
    </header>
  ),
);
PageHero.displayName = "PageHero";

const PlaylistGrid = memo(
  ({
    children,
    isFetching,
  }: {
    children: React.ReactNode;
    isFetching?: boolean;
  }) => (
    <div
      className={cn(
        GRID_LAYOUT,
        isFetching && "opacity-75 transition-opacity",
      )}
    >
      {children}
    </div>
  ),
);
PlaylistGrid.displayName = "PlaylistGrid";

const PlaylistPage: React.FC = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAppSelector((s) =>
    Boolean(s.auth.user && s.auth.token),
  );
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);

  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = usePlaylistParams();

  const { data, isLoading, isFetching, isError, error, refetch } =
    usePlaylistsByUserQuery(filterParams);

  const playlists = useMemo(() => data?.playlists ?? [], [data?.playlists]);
  const meta = useMemo(
    () => ({ ...DEFAULT_GRID_META, ...data?.meta }),
    [data?.meta],
  );
  const playlistIds = useMemo(
    () => playlists.map((p) => p._id),
    [playlists],
  );

  useSyncInteractions(playlistIds, "like", "playlist", !isLoading);

  const stableFilterHandlers = useMemo(
    () => ({
      onSearch: handleSearch,
      onFilterChange: handleFilterChange,
      onReset: clearFilters,
    }),
    [handleSearch, handleFilterChange, clearFilters],
  );

  const handleOpenQuickCreate = () => {
    if (!isAuthenticated) {
      navigate(AUTH_PATHS.LOGIN);
      return;
    }
    setIsQuickCreateOpen(true);
  };

  const skeletonCount = meta.pageSize || DEFAULT_GRID_META.pageSize;
  const hasResults = playlists.length > 0;
  const onBack = useSmartBack();
  const isOnline = useOnlineStatus();
  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.type ||
      filterParams.tag ||
      (filterParams.sort && filterParams.sort !== "popular"),
  );

  if (!isOnline) {
    return (
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={onBack}
        />
      </div>
    );
  }

  if (isLoading && !hasResults) {
    return (
      <Playlistpageskeleton
        cardCount={meta.pageSize || DEFAULT_GRID_META.pageSize}
      />
    );
  }

  if (isError && !hasResults) {
    return (
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
        <QueryErrorResult error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-28">
      <SectionAmbient />
      <PageHero
        totalItems={meta.totalItems || 0}
        onCreateQuick={handleOpenQuickCreate}
      />

      <main
        className="section-container space-y-6 sm:space-y-8"
        aria-labelledby="playlist-page-heading"
      >
        <div
          className="rounded-2xl border border-border/60 shadow-raised animate-fade-up animation-fill-both"
          style={{ animationDelay: "80ms" }}
        >
          <PlaylistFilter params={filterParams} {...stableFilterHandlers} />
        </div>

        <section
          className="min-h-[50vh]"
          aria-label="Danh sách phát"
          aria-busy={isLoading || isFetching}
        >
          {isLoading ? (
            <PlaylistGrid>
              <CardSkeleton count={skeletonCount} className="animate-pulse" />
            </PlaylistGrid>
          ) : !hasResults ? (
            !isFiltering ? (
              <MusicResult
                variant="empty-playlists"
                description="Danh sách phát hiện đang trống"
              />
            ) : (
              <MusicResult
                variant="empty-playlists"
                description="Không có kết quả phù hợp! Hãy thử bộ lọc khác"
                onClearFilters={clearFilters}
                onBack={onBack}
              />
            )
          ) : (
            <PlaylistGrid isFetching={isFetching}>
              {playlists.map((playlist, index) => (
                <div
                  key={playlist._id}
                  className="animate-fade-up animation-fill-both"
                  style={{ animationDelay: `${staggerDelay(index)}ms` }}
                >
                  <PublicPlaylistCard playlist={playlist} />
                </div>
              ))}
            </PlaylistGrid>
          )}
        </section>

        {!isLoading && hasResults && (
          <PaginationStrip
            currentPage={meta.page || DEFAULT_GRID_META.page}
            totalPages={meta.totalPages || DEFAULT_GRID_META.totalPages}
            totalItems={meta.totalItems || DEFAULT_GRID_META.totalItems}
            pageSize={meta.pageSize || DEFAULT_GRID_META.pageSize}
            onPageChange={handlePageChange}
          />
        )}
      </main>

      <UserPlaylistModal
        isOpen={isQuickCreateOpen}
        onClose={() => setIsQuickCreateOpen(false)}
      />
    </div>
  );
};

export default memo(PlaylistPage);
