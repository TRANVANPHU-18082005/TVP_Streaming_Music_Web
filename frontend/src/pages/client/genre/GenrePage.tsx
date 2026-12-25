import React, { memo, useMemo } from "react";
import { KeyboardMusic } from "lucide-react";

import { GenreCard } from "@/features/genre/components/GenreCard";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { PaginationStrip } from "@/utils/pagination";
import CardSkeleton from "@/components/ui/CardSkeleton";
import { GenreFilters } from "@/features/genre/components/GenreFilters";
import { useGenreParams } from "@/features/genre/hooks/useGenreParams";
import {
  DEFAULT_GRID_META,
  GRID_LAYOUT,
  staggerDelay,
} from "@/config/constants";
import { cn } from "@/lib/utils";
import SectionAmbient from "@/components/SectionAmbient";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Genrepageskeleton, useGenresByUserQuery } from "@/features/genre";

const PageHero = memo(({ totalItems }: { totalItems: number }) => (
  <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
    <div
      className="flex items-center gap-2 mb-3 animate-fade-up animation-fill-both"
      style={{ animationDelay: "40ms" }}
    >
      <div className="flex items-center justify-center size-7 rounded-lg bg-primary/10 border border-primary/20 text-primary">
        <KeyboardMusic className="size-4" aria-hidden="true" />
      </div>
      <span className="text-overline text-primary">Thể loại</span>
    </div>

    <h1
      className="font-display text-display-xl text-foreground mb-2 animate-fade-up animation-fill-both"
      style={{ animationDelay: "60ms" }}
      id="genre-page-heading"
    >
      Thể loại & Tâm trạng
    </h1>

    <p
      className="text-section-subtitle mb-5 animate-fade-up animation-fill-both"
      style={{ animationDelay: "80ms" }}
    >
      Khám phá không gian âm nhạc theo từng dòng nhạc và cảm xúc.
      {totalItems > 0 && (
        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-semibold bg-primary/10 text-primary border border-primary/20">
          {totalItems.toLocaleString("vi-VN")} thể loại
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

const GenrePage: React.FC = () => {
  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useGenreParams();

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGenresByUserQuery(filterParams);

  const genres = useMemo(() => data?.genres ?? [], [data?.genres]);
  const meta = useMemo(
    () => ({ ...DEFAULT_GRID_META, ...data?.meta }),
    [data?.meta],
  );

  const stableFilterHandlers = useMemo(
    () => ({
      onSearch: handleSearch,
      onFilterChange: handleFilterChange,
      onReset: clearFilters,
    }),
    [handleSearch, handleFilterChange, clearFilters],
  );

  const onBack = useSmartBack();
  const hasResults = genres.length > 0;
  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.parentId ||
      filterParams.isTrending !== undefined ||
      (filterParams.sort && filterParams.sort !== "priority"),
  );
  const isOffline = !useOnlineStatus();

  // Offline check FIRST
  if (isOffline) {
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

  // Initial Load
  if (isLoading && !hasResults && !isFiltering) {
    return (
      <Genrepageskeleton
        cardCount={meta.pageSize || DEFAULT_GRID_META.pageSize}
      />
    );
  }

  // Deep Error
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
        aria-labelledby="genre-page-heading"
      >
        {/* Filter bar */}
        <div
          className="animate-fade-up animation-fill-both"
          style={{ animationDelay: "80ms" }}
        >
          <GenreFilters params={filterParams} {...stableFilterHandlers} />
        </div>

        {/* Genre grid */}
        <section
          className="min-h-[50vh]"
          aria-label="Danh sách thể loại"
          aria-busy={isLoading || isFetching}
        >
          {isLoading ? (
            <div className={GRID_LAYOUT}>
              <CardSkeleton
                count={meta.pageSize || DEFAULT_GRID_META.pageSize}
              />
            </div>
          ) : !hasResults ? (
            !isFiltering ? (
              <MusicResult
                variant="empty-genres"
                description="Chưa có thể loại nào"
              />
            ) : (
              <MusicResult
                variant="empty-genres"
                description="Không có kết quả! Thử bộ lọc khác."
                onClearFilters={clearFilters}
                onBack={onBack}
              />
            )
          ) : (
            <div
              className={cn(
                GRID_LAYOUT,
                "transition-opacity duration-200",
                isFetching && "opacity-75",
              )}
            >
              {genres.map((genre, index) => (
                <div
                  key={genre._id}
                  className="animate-fade-up animation-fill-both"
                  style={{ animationDelay: `${staggerDelay(index)}ms` }}
                >
                  <GenreCard genre={genre} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pagination */}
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

export default memo(GenrePage);
