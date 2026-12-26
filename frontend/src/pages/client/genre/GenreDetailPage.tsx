import React, {
  useEffect,
  useMemo,
  useCallback,
  useRef,
  memo,
  Suspense,
  type FC,
} from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  ChevronLeft,
  Music4,
  Hash,
  Mic2,
  ListMusic,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { SubGenreGrid } from "@/features/genre/components/SubGenreGrid";
import {
  useGenreDetailQuery,
  useGenreTracksInfinite,
} from "@/features/genre/hooks/useGenresQuery";
import { useGenrePlayback } from "@/features/player/hooks/useGenrePlayback";
import {
  buildPalette,
  calibrateAccentForSurface,
  getCssVariable,
} from "@/utils/color";
import { useTheme } from "@/hooks/useTheme";
import { useScrollY } from "@/hooks/useScrollY";
import { useTitleStyle } from "@/hooks/useTitleStyle";
import type { QueueSourceType } from "@/features/player/slice/playerSlice";

import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { APP_CONFIG, SP_GENTLE, SP_HERO, SP_SNAPPY } from "@/config/constants";
import { useContextSheet } from "@/app/provider/SheetProvider";
import { GenreActionBar, type GenreActionBarProps } from "./components/GenreActionBar";
import { GenreCover } from "./components/GenreCover";
import { formatCount } from "@/utils/track-helper";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { WaveformBars } from "@/components/MusicVisualizer";
import { ITrack } from "@/features/track";
import { Genredetailskeleton, IGenreDetail } from "@/features/genre";

const LazyTrackList = React.lazy(() =>
  import("@/features/track/components/TrackList").then((m) => ({
    default: m.TrackList,
  })),
);

interface GenreDetailPageProps {
  variant?: "page" | "embedded";
  slugOverride?: string;
  onClose?: () => void;
}

const PlayingPill = memo<{
  isActive: boolean;
  isPlaying: boolean;
  palette: ReturnType<typeof buildPalette>;
}>(({ isActive, isPlaying, palette }) => (
  <AnimatePresence>
    {isActive && (
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.88, y: 4 }}
        transition={SP_SNAPPY}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-sm"
        style={{ background: palette.r(0.1), borderColor: palette.r(0.28) }}
      >
        <WaveformBars color={palette.hex} active={isPlaying} />
        <span
          className="text-[10px] font-bold uppercase tracking-widest"
          style={{ color: palette.hex }}
        >
          {isPlaying ? "Đang phát" : "Đã tạm dừng"}
        </span>
      </motion.div>
    )}
  </AnimatePresence>
));
PlayingPill.displayName = "PlayingPill";

const GenreStats = memo<{
  trackCount?: number;
  artistCount?: number;
  variant?: "default" | "inline" | "compact";
  className?: string;
}>(({ trackCount, artistCount, variant = "default", className }) => {
  const hasTrack = (trackCount ?? 0) > 0;
  const hasArtist = (artistCount ?? 0) > 0;
  if (!hasTrack && !hasArtist) return null;

  const isInline = variant === "inline";
  const isCompact = variant === "compact";

  return (
    <div
      className={cn("flex items-center flex-wrap gap-x-2 gap-y-1", className)}
    >
      {hasTrack && (
        <span
          className={cn(
            "flex items-center gap-1.5 font-mono tabular-nums",
            isInline
              ? "text-sm font-semibold text-foreground/80"
              : isCompact
                ? "text-[11px] font-bold text-foreground/70"
                : "text-[13px] font-bold text-foreground/85",
          )}
        >
          <ListMusic
            className="size-3.5 text-muted-foreground shrink-0"
            aria-hidden="true"
          />
          {formatCount(trackCount!)} bài hát
        </span>
      )}
      {hasTrack && hasArtist && (
        <span
          className="text-muted-foreground/40 text-xs hidden sm:inline"
          aria-hidden="true"
        >
          ·
        </span>
      )}
      {hasArtist && (
        <span
          className={cn(
            "flex items-center gap-1.5 font-mono tabular-nums",
            isInline
              ? "text-sm font-medium text-muted-foreground"
              : isCompact
                ? "text-[11px] font-medium text-muted-foreground"
                : "text-[13px] font-medium text-muted-foreground",
          )}
        >
          <Mic2 className="size-3.5 opacity-60 shrink-0" aria-hidden="true" />
          {formatCount(artistCount!)} nghệ sĩ
        </span>
      )}
    </div>
  );
});
GenreStats.displayName = "GenreStats";

const SectionHeader = memo<{
  label: string;
  icon?: React.ReactNode;
  variant?: "page" | "embedded";
}>(({ label, icon, variant = "page" }) => {
  if (variant === "embedded") {
    return (
      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground flex items-center gap-1.5">
        <span
          className="inline-block w-2.5 h-px rounded-full bg-primary/50"
          aria-hidden="true"
        />
        {label}
      </p>
    );
  }
  return (
    <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2 text-foreground">
      {label}
      {icon}
    </h2>
  );
});
SectionHeader.displayName = "SectionHeader";

const CoverThumb = memo<{
  image?: string;
  isPlaying: boolean;
  palette: ReturnType<typeof buildPalette>;
}>(({ image, isPlaying, palette }) => (
  <div
    className={cn(
      "size-9 sm:size-10 rounded-xl overflow-hidden shrink-0 border transition-all duration-300 bg-surface-2 flex items-center justify-center",
      isPlaying ? "border-transparent" : "border-border/50",
    )}
    style={isPlaying ? { boxShadow: `0 0 0 2px ${palette.r(0.7)}` } : undefined}
  >
    {image ? (
      <img src={image} alt="" aria-hidden="true" className="size-full object-cover" />
    ) : (
      <Music4 className="size-4 text-muted-foreground/50" aria-hidden="true" />
    )}
  </div>
));
CoverThumb.displayName = "CoverThumb";

export const GenreDetailPage: FC<GenreDetailPageProps> = ({
  variant = "page",
  slugOverride,
  onClose,
}) => {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = slugOverride ?? paramSlug ?? "";
  const navigate = useNavigate();
  const isEmbedded = variant === "embedded";
  const scrollRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const surface = resolvedTheme === "dark" ? "dark" : "light";

  const scrollY = useScrollY(scrollRef, !isEmbedded);
  const isScrolled = scrollY > (isEmbedded ? 130 : 260);

  const {
    data: genre,
    isLoading,
    isFetching: isFetchingDetail,
    isError,
    error,
    refetch,
  } = useGenreDetailQuery(slug);

  const {
    data: tracksData,
    isLoading: isLoadingTracks,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: tracksError,
    refetch: refetchTracks,
  } = useGenreTracksInfinite(genre?._id);

  const {
    togglePlayGenre,
    shuffleGenre,
    isThisGenreActive,
    isThisGenrePlaying,
    isFetching,
  } = useGenrePlayback(genre);

  const { className: titleCls, style: titleStyle } = useTitleStyle(
    genre?.name ?? "",
  );

  const allTracks = useMemo(
    () => tracksData?.allTracks ?? ([] as ITrack[]),
    [tracksData?.allTracks],
  );

  const totalItems =
    genre?.trackIds?.length ?? genre?.trackCount ?? tracksData?.totalItems ?? 0;

  const palette = useMemo(() => {
    const primaryFallback =
      typeof document !== "undefined" ? getCssVariable("--primary") : "";
    const calibrated = calibrateAccentForSurface(genre?.color, surface, {
      minContrast: 4.5,
      fallback: primaryFallback || "hsl(var(--primary))",
    });
    return buildPalette(calibrated);
  }, [genre?.color, surface]);

  useEffect(() => {
    if (variant === "page") window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug, variant]);

  const handleBack = useSmartBack();

  const { openGenreSheet } = useContextSheet();
  const handleMoreOptions = useCallback(
    (g: IGenreDetail) => openGenreSheet(g),
    [openGenreSheet],
  );

  const sharedActionBarProps: GenreActionBarProps = useMemo(
    () => ({
      genre: genre!,
      handleMoreOptions,
      palette,
      isLoadingPlay: isFetching,
      isLoadingShuffle: isFetching,
      isPlaying: isThisGenrePlaying,
      loadingTracks: isLoadingTracks,
      hasTracks: totalItems > 0,
      onPlay: togglePlayGenre,
      onShuffle: shuffleGenre,
    }),
    [
      genre,
      handleMoreOptions,
      palette,
      isFetching,
      isThisGenrePlaying,
      isLoadingTracks,
      totalItems,
      togglePlayGenre,
      shuffleGenre,
    ],
  );

  const trackListProps = useMemo(
    () => ({
      allTrackIds: genre?.trackIds,
      tracks: allTracks,
      totalItems,
      isLoading: isLoadingTracks,
      error: tracksError as Error | null,
      isFetchingNextPage,
      hasNextPage: hasNextPage ?? false,
      onFetchNextPage: fetchNextPage,
      onRetry: refetchTracks,
      source: {
        id: genre?._id ?? "",
        type: "genre" as QueueSourceType,
        title: genre?.name,
        url: `/genres/${genre?.slug}`,
      },
    }),
    [
      genre?.trackIds,
      allTracks,
      totalItems,
      isLoadingTracks,
      tracksError,
      isFetchingNextPage,
      hasNextPage,
      fetchNextPage,
      refetchTracks,
      genre?._id,
      genre?.name,
      genre?.slug,
    ],
  );

  const isOnline = useOnlineStatus();

  if (!isOnline) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (isLoading && !genre) {
    return <Genredetailskeleton variant={variant} />;
  }

  if (isError || !genre) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <QueryErrorResult error={error} missing={!genre} onRetry={refetch} />
      </div>
    );
  }

  const hasBreadcrumbs = (genre.breadcrumbs?.length ?? 0) > 1;

  // ── EMBEDDED VARIANT ──────────────────────────────────────────────────────
  if (isEmbedded) {
    return (
      <div
        ref={scrollRef}
        className={cn(
          "relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin transition-opacity duration-200",
          isFetchingDetail && "opacity-75",
        )}
        role="region"
        aria-label={`Thể loại: ${genre.name}`}
      >
        <div
          aria-hidden="true"
          className="sticky top-0 h-[160px] shrink-0 pointer-events-none z-0"
          style={{ background: palette.heroGradient }}
        />

        <div className="relative z-10 -mt-[160px] px-4 pb-10">
          {onClose && (
            <div className="flex items-center pt-4 pb-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground/65 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md px-1 py-0.5 -ml-1"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Đóng
              </button>
            </div>
          )}

          <motion.div
            className="flex items-center gap-4 pt-4 pb-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SP_GENTLE}
          >
            <GenreCover
              image={genre.image}
              name={genre.name}
              palette={palette}
              gradient={genre.gradient}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                Thể loại
              </p>
              <h2 className="font-display text-xl font-extrabold tracking-tight leading-tight truncate text-foreground">
                {genre.name}
              </h2>
              <GenreStats
                trackCount={genre.trackCount}
                artistCount={genre.artistCount}
                variant="compact"
                className="mt-1"
              />
              <AnimatePresence>
                {isThisGenrePlaying && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="flex items-center gap-1.5 mt-1.5"
                  >
                    <WaveformBars
                      color={palette.hex}
                      active={isThisGenrePlaying}
                    />
                    <span
                      className="text-[9px] font-bold uppercase tracking-widest"
                      style={{ color: palette.hex }}
                    >
                      Đang phát
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <div className="mb-5">
            <GenreActionBar {...sharedActionBarProps} density="compact" />
          </div>

          {genre.description && (
            <p className="text-sm text-muted-foreground leading-relaxed mb-5 line-clamp-3">
              {genre.description}
            </p>
          )}

          {genre.subGenres?.length > 0 && (
            <div className="mt-6 mb-6">
              <SectionHeader label="Phân nhánh" variant="embedded" />
              <div className="mt-3">
                <SubGenreGrid genres={genre.subGenres} />
              </div>
            </div>
          )}

          <Suspense fallback={<WaveformBars active />}>
            <LazyTrackList
              {...trackListProps}
              maxHeight="auto"
              moodColor={palette.hslChannels}
              skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
              staggerAnimation={false}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  // ── PAGE VARIANT ──────────────────────────────────────────────────────────
  return (
    <main
      className={cn(
        "relative min-h-screen bg-background text-foreground overflow-x-clip pb-32 selection:bg-primary/20 animate-in fade-in duration-500 transition-opacity",
        isFetchingDetail && "opacity-80",
      )}
      aria-label={`Thể loại: ${genre.name}`}
    >
      {/* Background layers */}
      <div
        aria-hidden="true"
        className="absolute inset-0 h-[68vh] pointer-events-none transition-colors duration-700"
        style={{ background: palette.heroGradient }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 h-[68vh] bg-gradient-to-b from-transparent via-background/55 to-background pointer-events-none"
      />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back + Breadcrumb nav */}
        <div className="pt-5 pb-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground/70 hover:text-foreground transition-all duration-200 px-2 py-1 rounded-lg hover:bg-card/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Quay lại
          </button>

          {hasBreadcrumbs && (
            <nav
              aria-label="Đường dẫn thể loại"
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground overflow-x-auto no-scrollbar"
            >
              <Link
                to="/genres"
                className="hover:text-foreground transition-colors whitespace-nowrap"
              >
                Thể loại
              </Link>
              {genre.breadcrumbs.map((crumb, idx) => {
                const isLast = idx === genre.breadcrumbs.length - 1;
                return (
                  <React.Fragment key={crumb._id}>
                    <ChevronRight
                      className="size-3 shrink-0 opacity-60"
                      aria-hidden="true"
                    />
                    {isLast ? (
                      <span className="text-foreground font-semibold whitespace-nowrap">
                        {crumb.name}
                      </span>
                    ) : (
                      <Link
                        to={`/genres/${crumb.slug}`}
                        className="hover:text-foreground transition-colors whitespace-nowrap"
                      >
                        {crumb.name}
                      </Link>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          )}
        </div>

        {/* Hero section */}
        <motion.section
          aria-label="Thông tin thể loại"
          className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 pt-8 pb-8 md:pt-12 md:pb-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SP_HERO, delay: 0.06 }}
          >
            <GenreCover
              image={genre.image}
              name={genre.name}
              palette={palette}
              gradient={genre.gradient}
              isPlaying={isThisGenrePlaying}
              size="lg"
            />
          </motion.div>

          <motion.div
            className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SP_HERO, delay: 0.12 }}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card/70 backdrop-blur-md border border-border/60 text-[10px] font-bold uppercase tracking-[0.16em] text-foreground/85">
              <Hash className="size-3 text-primary" aria-hidden="true" />
              Thể loại âm nhạc
            </div>

            <h1
              className={cn(
                "font-display font-extrabold tracking-tight text-foreground w-full",
                "text-center md:text-left",
                titleCls,
              )}
              style={titleStyle}
            >
              {genre.name}
            </h1>

            {genre.description && (
              <p className="text-muted-foreground text-sm md:text-[15px] font-medium line-clamp-2 max-w-xl mt-0.5">
                {genre.description}
              </p>
            )}

            <GenreStats
              trackCount={genre.trackCount}
              artistCount={genre.artistCount}
              variant="inline"
              className="mt-1 justify-center md:justify-start"
            />

            {!hasBreadcrumbs && genre.parentId && (
              <button
                type="button"
                onClick={() => {
                  const parentSlug =
                    typeof genre.parentId === "object"
                      ? genre.parentId?.slug
                      : undefined;
                  if (parentSlug) navigate(`/genres/${parentSlug}`);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                <ChevronLeft className="size-3" aria-hidden="true" />
                Thuộc dòng nhạc:&nbsp;
                <span className="underline underline-offset-2 text-foreground/80">
                  {typeof genre.parentId === "object"
                    ? genre.parentId?.name
                    : ""}
                </span>
              </button>
            )}

            <PlayingPill
              isActive={isThisGenreActive}
              isPlaying={isThisGenrePlaying}
              palette={palette}
            />
          </motion.div>
        </motion.section>

        {/* Sticky action bar */}
        <div
          className={cn(
            "sticky z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-10",
            "flex flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0",
            "transition-[background,box-shadow,border-color] duration-300",
            "top-[var(--navbar-height,64px)]",
            isScrolled
              ? "bg-background/90 backdrop-blur-2xl border-b border-border/50 shadow-raised"
              : "bg-transparent border-b border-transparent",
          )}
        >
          <GenreActionBar {...sharedActionBarProps} density="full" />

          <AnimatePresence>
            {isScrolled && (
              <motion.div
                className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0 overflow-hidden pointer-events-none select-none"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={SP_GENTLE}
                aria-hidden="true"
              >
                {isThisGenrePlaying && (
                  <span className="hidden sm:flex shrink-0">
                    <WaveformBars
                      color={palette.hex}
                      active={isThisGenrePlaying}
                    />
                  </span>
                )}
                <span className="font-display text-sm font-bold text-foreground truncate min-w-0 max-w-[180px] lg:max-w-[260px] hidden md:block">
                  {genre.name}
                </span>
                <CoverThumb
                  image={genre.image}
                  isPlaying={isThisGenrePlaying}
                  palette={palette}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Content sections */}
        <div className="space-y-14">
          {genre.subGenres?.length > 0 && (
            <motion.section
              aria-label="Phân nhánh"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SP_GENTLE, delay: 0.16 }}
            >
              <SectionHeader
                label={`Phân nhánh của ${genre.name}`}
                icon={
                  <ChevronRight
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                }
              />
              <div className="mt-5">
                <SubGenreGrid genres={genre.subGenres} />
              </div>
            </motion.section>
          )}

          <motion.section
            aria-label="Bài hát nổi bật"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SP_GENTLE, delay: 0.2 }}
          >
            <div className="flex items-center justify-between mb-5">
              <SectionHeader label="Bài hát nổi bật" />
              {!isLoadingTracks && totalItems > 0 && (
                <span className="text-xs font-mono font-bold text-muted-foreground tabular-nums">
                  {formatCount(totalItems)} bài
                </span>
              )}
            </div>
            <Suspense fallback={<WaveformBars active />}>
              <LazyTrackList
                {...trackListProps}
                maxHeight="auto"
                skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
                moodColor={palette.hslChannels}
                staggerAnimation
              />
            </Suspense>
          </motion.section>
        </div>
      </div>
    </main>
  );
};

export default GenreDetailPage;
