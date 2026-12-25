import React, { useMemo, memo } from "react";
import { Disc3 } from "lucide-react";

import PublicAlbumCard from "@/features/album/components/PublicAlbumCard";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import AlbumFilter from "@/features/album/components/AlbumFilter";
import { useAlbumParams } from "@/features/album/hooks/useAlbumParams";
import {
  DEFAULT_GRID_META,
  GRID_LAYOUT,
  staggerDelay,
} from "@/config/constants";
import { cn } from "@/lib/utils";
import SectionAmbient from "@/components/SectionAmbient";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Albumpageskeleton, useAlbumsByUserQuery } from "@/features/album";
import { useSyncInteractions } from "@/features/interaction";
import PaginationStrip from "@/utils/pagination";
import CardSkeleton from "@/components/ui/CardSkeleton";

const PageHero = memo(({ totalItems }: { totalItems: number }) => (
  <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
    <div
      className="flex items-center gap-2 mb-3 animate-fade-up animation-fill-both"
      style={{ animationDelay: "40ms" }}
    >
      <div className="flex items-center justify-center size-7 rounded-lg bg-primary/10 border border-primary/20 text-primary">
        <Disc3 className="size-4" aria-hidden="true" />
      </div>
      <span className="text-overline text-primary">Bộ sưu tập</span>
    </div>

    <h1
      className="font-display text-display-xl text-foreground mb-2 animate-fade-up animation-fill-both"
      style={{ animationDelay: "60ms" }}
      id="album-page-heading"
    >
      Tuyển tập Đĩa nhạc
    </h1>

    <p
      className="text-section-subtitle mb-5 animate-fade-up animation-fill-both"
      style={{ animationDelay: "90ms" }}
    >
      Khám phá toàn bộ thư viện âm nhạc được biên tập chọn lọc.
      {totalItems > 0 && (
        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-semibold bg-primary/10 text-primary border border-primary/20">
          {totalItems.toLocaleString()} đĩa nhạc
        </span>
      )}
    </p>

    <div
      className="divider-glow animate-fade-up animation-fill-both"
      style={{ animationDelay: "100ms", maxWidth: "32rem" }}
    />
  </header>
));
PageHero.displayName = "PageHero";

const AlbumGrid = memo(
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
AlbumGrid.displayName = "AlbumGrid";

const AlbumPage: React.FC = () => {
  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useAlbumParams();

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAlbumsByUserQuery(filterParams);
  const albums = useMemo(() => data?.albums ?? [], [data?.albums]);
  const meta = useMemo(
    () => ({ ...DEFAULT_GRID_META, ...data?.meta }),
    [data?.meta],
  );
  const albumIds = useMemo(() => albums.map((a) => a._id), [albums]);

  useSyncInteractions(albumIds, "like", "album", !isLoading);

  const stableFilterHandlers = useMemo(
    () => ({
      onSearch: handleSearch,
      onFilterChange: handleFilterChange,
      onReset: clearFilters,
    }),
    [handleSearch, handleFilterChange, clearFilters],
  );

  const hasResults = albums.length > 0;
  const onBack = useSmartBack();
  const isOnline = useOnlineStatus();
  const isFiltering = Boolean(
    filterParams.keyword ||
      (filterParams.type && filterParams.type !== "all") ||
      filterParams.artistId ||
      filterParams.year ||
      (filterParams.sort && filterParams.sort !== "newest"),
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
      <Albumpageskeleton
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
      <PageHero totalItems={meta.totalItems || 0} />

      <main
        className="section-container space-y-6 sm:space-y-8"
        aria-labelledby="album-page-heading"
      >
        <div
          className="rounded-2xl border border-border/60 shadow-raised animate-fade-up animation-fill-both"
          style={{ animationDelay: "80ms" }}
        >
          <AlbumFilter params={filterParams} {...stableFilterHandlers} />
        </div>

        <section
          className="min-h-[50vh]"
          aria-label="Danh sách đĩa nhạc"
          aria-busy={isLoading || isFetching}
        >
          {isLoading ? (
            <div className={cn(GRID_LAYOUT, "animate-pulse")}>
              <CardSkeleton
                count={meta.pageSize || DEFAULT_GRID_META.pageSize}
              />
            </div>
          ) : !hasResults ? (
            !isFiltering ? (
              <MusicResult
                variant="empty-albums"
                description="Danh sách đĩa nhạc hiện đang trống"
              />
            ) : (
              <MusicResult
                variant="empty-albums"
                description="Không có kết quả phù hợp! Hãy thử bộ lọc khác"
                onClearFilters={clearFilters}
                onBack={onBack}
              />
            )
          ) : (
            <AlbumGrid isFetching={isFetching}>
              {albums.map((album, index) => (
                <div
                  key={album._id}
                  className="animate-fade-up animation-fill-both"
                  style={{ animationDelay: `${staggerDelay(index)}ms` }}
                >
                  <PublicAlbumCard album={album} />
                </div>
              ))}
            </AlbumGrid>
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
    </div>
  );
};

export default memo(AlbumPage);
