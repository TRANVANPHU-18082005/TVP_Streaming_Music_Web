import React, { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import { Mic2, Sparkles } from "lucide-react";

import { PaginationStrip } from "@/utils/pagination";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import CardSkeleton from "@/components/ui/CardSkeleton";
import PublicArtistCard from "@/features/artist/components/PublicArtistCard";
import { ArtistFilters } from "@/features/artist/components/ArtistFilters";
import { useArtistParams } from "@/features/artist/hooks/useArtistParams";
import {
  DEFAULT_GRID_META,
  GRID_LAYOUT,
  staggerDelay,
} from "@/config/constants";
import { CLIENT_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import SectionAmbient from "@/components/SectionAmbient";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useAppSelector } from "@/store/hooks";
import {
  Artistpageskeleton,
  IArtist,
  useArtistsByUserQuery,
} from "@/features/artist";
import { useSyncInteractions } from "@/features/interaction";
import { Button } from "@/components/ui/button";

// ─────────────────────────────────────────────────────────────────────────────
// PAGE HERO
// ─────────────────────────────────────────────────────────────────────────────
const PageHero = memo(
  ({
    totalItems,
    showBecomeArtistCta,
  }: {
    totalItems: number;
    showBecomeArtistCta: boolean;
  }) => (
    <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
        <div className="min-w-0">
          {/* Eyebrow */}
          <div
            className="flex items-center gap-2 mb-3 animate-fade-up animation-fill-both"
            style={{ animationDelay: "40ms" }}
          >
            <div className="flex items-center justify-center size-7 rounded-lg bg-primary/10 border border-primary/20 text-primary">
              <Mic2 className="size-4" aria-hidden="true" />
            </div>
            <span className="text-overline text-primary">Nghệ sĩ</span>
          </div>

          {/* Title */}
          <h1
            className="font-display text-display-xl text-foreground mb-2 animate-fade-up animation-fill-both"
            style={{ animationDelay: "60ms" }}
            id="artist-page-heading"
          >
            Nghệ Sĩ Nổi Bật
          </h1>

          {/* Subtitle */}
          <p
            className="text-section-subtitle mb-5 animate-fade-up animation-fill-both"
            style={{ animationDelay: "90ms" }}
          >
            Khám phá toàn bộ nghệ sĩ trong hệ sinh thái âm nhạc.
            {totalItems > 0 && (
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums font-semibold bg-primary/10 text-primary border border-primary/20">
                {totalItems.toLocaleString()} nghệ sĩ
              </span>
            )}
          </p>

          {/* Animated brand divider */}
          <div
            className="divider-glow animate-fade-up animation-fill-both"
            style={{ animationDelay: "100ms", maxWidth: "32rem" }}
          />
        </div>

        {showBecomeArtistCta && (
          <div
            className="shrink-0 animate-fade-up animation-fill-both"
            style={{ animationDelay: "110ms" }}
          >
            <Button
              asChild
              variant="outline"
              className="rounded-full h-10 px-5 font-semibold border-primary/30 bg-card/80 text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/50 shadow-raised"
            >
              <Link to={`/${CLIENT_PATHS.BECOME_ARTIST}`}>
                <Sparkles className="size-4 mr-2 text-primary" aria-hidden="true" />
                Trở thành Nghệ sĩ
              </Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  ),
);
PageHero.displayName = "PageHero";

// ─────────────────────────────────────────────────────────────────────────────
// ARTIST PAGE
// ─────────────────────────────────────────────────────────────────────────────
const ArtistPage: React.FC = () => {
  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useArtistParams();

  const { user } = useAppSelector((s) => s.auth);
  const showBecomeArtistCta = !user || user.role === "user";

  const { data, isLoading, isFetching, isError, error, refetch } =
    useArtistsByUserQuery(filterParams);

  const artists = useMemo(() => data?.artists ?? [], [data?.artists]);
  const meta = useMemo(
    () => ({ ...DEFAULT_GRID_META, ...data?.meta }),
    [data?.meta],
  );

  const artistIds = useMemo(
    () => artists.map((a: IArtist) => a._id),
    [artists],
  );
  useSyncInteractions(artistIds, "follow", "artist", !isLoading);

  const stableFilterHandlers = useMemo(
    () => ({
      onSearch: handleSearch,
      onFilterChange: handleFilterChange,
      onReset: clearFilters,
    }),
    [handleSearch, handleFilterChange, clearFilters],
  );

  const onBack = useSmartBack();
  const isOnline = useOnlineStatus();
  const hasResults = artists.length > 0;
  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.nationality ||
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
    return <Artistpageskeleton />;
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
        showBecomeArtistCta={showBecomeArtistCta}
      />

      <main
        className="section-container space-y-6 sm:space-y-8"
        aria-labelledby="artist-page-heading"
      >
        {/* Filter bar */}
        <div
          className={cn(
            "rounded-2xl border border-border/60 shadow-raised",
            "animate-fade-up animation-fill-both",
          )}
          style={{ animationDelay: "80ms" }}
        >
          <ArtistFilters params={filterParams} {...stableFilterHandlers} />
        </div>

        {/* Artist grid */}
        <section
          className="min-h-[50vh] relative"
          aria-label="Danh sách nghệ sĩ"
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
                variant="empty-artists"
                description="Danh sách nghệ sĩ hiện đang trống"
              />
            ) : (
              <MusicResult
                variant="empty-artists"
                description="Không có kết quả phù hợp! Hãy thử bộ lọc khác"
                onClearFilters={clearFilters}
                onBack={onBack}
              />
            )
          ) : (
            <div
              className={cn(
                GRID_LAYOUT,
                isFetching && "opacity-75 transition-opacity",
              )}
            >
              {artists.map((artist, index) => (
                <div
                  key={artist._id}
                  className="animate-fade-up animation-fill-both"
                  style={{ animationDelay: `${staggerDelay(index)}ms` }}
                >
                  <PublicArtistCard artist={artist} />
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

export default memo(ArtistPage);
