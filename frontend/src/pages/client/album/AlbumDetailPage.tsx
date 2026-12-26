import React, {
  useMemo,
  useCallback,
  useRef,
  memo,
  lazy,
  Suspense,
  type FC,
  useEffect,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Disc3, Headphones, Tag } from "lucide-react";
import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  useAlbumDetail,
  useAlbumTracksInfinite,
} from "@/features/album/hooks/useAlbumsQuery";

import { useAlbumPlayback } from "@/features/player/hooks/useAlbumPlayback";
import { formatDuration, formatCount } from "@/utils/track-helper";
import { buildPalette, calibrateAccentForSurface } from "@/utils/color";
import { useScrollY } from "@/hooks/useScrollY";
import { useTitleStyle } from "@/hooks/useTitleStyle";
import { useTheme } from "@/hooks/useTheme";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { APP_CONFIG, SP_GENTLE, SP_HERO, SP_SNAPPY } from "@/config/constants";
import { useContextSheet } from "@/app/provider/SheetProvider";
import {
  AlbumActionBar,
  type AlbumActionBarProps,
} from "./components/AlbumActionBar";
import { AlbumHeroCover } from "./components/AlbumHeroCover";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { WaveformBars } from "@/components/MusicVisualizer";
import { ITrack } from "@/features/track";
import { useSyncInteractions } from "@/features/interaction";
import { AlbumDetailSkeleton, IAlbumDetail } from "@/features/album";
import { QueueSourceType } from "@/features/player";

const LazyTrackList = lazy(() =>
  import("@/features/track/components/TrackList").then((m) => ({
    default: m.TrackList,
  })),
);

const ALBUM_TYPE_LABELS: Record<string, string> = {
  album: "Album",
  single: "Đĩa đơn (Single)",
  ep: "EP",
  compilation: "Tuyển tập",
};

function isUnusableThemeColor(color?: string): boolean {
  const c = color?.trim().toLowerCase();
  return !c || c === "#fff" || c === "#ffffff";
}

function getCSSVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

export interface AlbumDetailPageProps {
  variant?: "page" | "embedded";
  slugOverride?: string;
  onClose?: () => void;
}

const AlbumStats = memo<{
  trackCount: number;
  duration: number;
  playCount?: number;
  inline?: boolean;
  className?: string;
}>(({ trackCount, duration, playCount, inline, className }) => {
  const durationText = duration > 0 ? ` · ${formatDuration(duration)}` : "";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 flex-wrap font-medium",
        inline
          ? "text-sm font-semibold text-foreground/80"
          : "text-xs text-muted-foreground",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
        {!inline && (
          <Disc3 className="size-3.5 text-primary shrink-0" aria-hidden="true" />
        )}
        <span>{trackCount}</span>
        <span className="font-sans">bài hát</span>
        {durationText}
      </span>
      {playCount !== undefined && playCount > 0 && (
        <>
          <span className="text-muted-foreground/50" aria-hidden="true">
            •
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Headphones className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            {formatCount(playCount)}
            <span className="font-sans">lượt nghe</span>
          </span>
        </>
      )}
    </span>
  );
});
AlbumStats.displayName = "AlbumStats";

const ArtistMeta = memo<{
  artistName?: string;
  artistAvatar?: string;
  releaseYear?: number | string;
  onNavigate: () => void;
  size?: "sm" | "md";
}>(({ artistName, artistAvatar, releaseYear, onNavigate, size = "md" }) => {
  const displayName = artistName?.trim() || "Nghệ sĩ ẩn danh";
  const initial = displayName.charAt(0).toUpperCase() || "?";

  return (
    <div
      className={cn(
        "flex items-center gap-2 flex-wrap",
        size === "sm" && "mt-1",
      )}
    >
      <button
        type="button"
        onClick={onNavigate}
        className="flex items-center gap-2 group/artist hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full pr-1"
        aria-label={`Xem trang nghệ sĩ ${displayName}`}
      >
        <Avatar
          className={cn(
            "border border-border/60 shadow-raised shrink-0",
            size === "sm" ? "size-5" : "size-7",
          )}
        >
          <AvatarImage
            src={artistAvatar}
            alt={displayName}
            className="object-cover"
          />
          <AvatarFallback className="text-[9px] font-bold bg-primary/15 text-primary">
            {initial}
          </AvatarFallback>
        </Avatar>
        <span
          className={cn(
            "font-display font-bold text-foreground group-hover/artist:text-primary group-hover/artist:underline underline-offset-4 transition-colors",
            size === "sm" ? "text-[13px]" : "text-sm",
          )}
        >
          {displayName}
        </span>
      </button>

      {releaseYear && (
        <>
          <span className="text-muted-foreground/50 text-xs" aria-hidden="true">
            •
          </span>
          <span
            className={cn(
              "font-mono tabular-nums font-semibold text-muted-foreground",
              size === "sm" ? "text-xs" : "text-sm",
            )}
          >
            {releaseYear}
          </span>
        </>
      )}
    </div>
  );
});
ArtistMeta.displayName = "ArtistMeta";

const PlayingPill = memo<{
  isPlaying: boolean;
  paletteR: (alpha: number) => string;
  accentTextColor: string;
}>(({ isPlaying, paletteR, accentTextColor }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.88, y: 4 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.88, y: 4 }}
    transition={SP_SNAPPY}
    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md bg-card/80 shadow-raised"
    style={{ borderColor: paletteR(0.35) }}
  >
    <WaveformBars color={accentTextColor} active={isPlaying} />
    <span
      className="text-[10px] font-bold uppercase tracking-widest"
      style={{ color: accentTextColor }}
    >
      {isPlaying ? "Đang phát" : "Đã tạm dừng"}
    </span>
  </motion.div>
));
PlayingPill.displayName = "PlayingPill";

const AlbumDetailPage: FC<AlbumDetailPageProps> = ({
  variant = "page",
  slugOverride,
  onClose,
}) => {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = slugOverride ?? paramSlug ?? "";
  const navigate = useNavigate();
  const isEmbedded = variant === "embedded";
  const scrollRef = useRef<HTMLDivElement>(null);
  const isOnline = useOnlineStatus();

  const scrollY = useScrollY(scrollRef, !isEmbedded);
  const isScrolled = scrollY > (isEmbedded ? 160 : 280);

  const { data: album, isLoading, isError, error, refetch } =
    useAlbumDetail(slug);

  const {
    data: tracksData,
    isLoading: isLoadingTracks,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: tracksError,
    refetch: refetchTracks,
  } = useAlbumTracksInfinite(album?._id);

  const {
    togglePlayAlbum,
    shuffleAlbum,
    isThisAlbumActive,
    isThisAlbumPlaying,
    isFetching: isPlaybackFetching,
  } = useAlbumPlayback(album);

  const allTracks = useMemo<ITrack[]>(
    () => tracksData?.allTracks ?? [],
    [tracksData?.allTracks],
  );

  const totalItems = album?.trackIds.length ?? tracksData?.totalItems ?? 0;

  const albumIds = useMemo(() => (album?._id ? [album._id] : []), [album?._id]);
  useSyncInteractions(albumIds, "like", "album", !!album?._id);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const palette = useMemo(() => {
    const raw = isUnusableThemeColor(album?.themeColor)
      ? getCSSVar("--primary", "258 90% 56%")
      : album!.themeColor;
    return buildPalette(raw);
  }, [album?.themeColor]);

  const accentTextColor = useMemo(
    () =>
      calibrateAccentForSurface(palette.hex, isDark ? "dark" : "light", {
        fallback: "hsl(var(--primary))",
      }),
    [palette.hex, isDark],
  );

  const totalDurationSec = useMemo(() => {
    if (album?.totalDuration && album.totalDuration > 0) {
      return album.totalDuration;
    }
    return allTracks.reduce((sum, t) => sum + (t.duration ?? 0), 0);
  }, [album?.totalDuration, allTracks]);

  const { className: titleCls, style: titleStyle } = useTitleStyle(
    album?.title ?? "",
  );

  useEffect(() => {
    void import("@/features/track/components/TrackList");
  }, []);

  const handleBack = useSmartBack();

  const handleNavigateArtist = useCallback(() => {
    const artistSlug =
      typeof album?.artist === "object" ? album?.artist?.slug : undefined;
    if (artistSlug) navigate(`/artists/${artistSlug}`);
  }, [navigate, album?.artist]);

  const { openAlbumSheet } = useContextSheet();
  const handleMoreOptions = useCallback(
    (a: IAlbumDetail) => openAlbumSheet(a),
    [openAlbumSheet],
  );

  const sharedActionBarProps: AlbumActionBarProps = useMemo(
    () => ({
      album: album!,
      handleMoreOptions,
      palette,
      isLoadingPlay: isPlaybackFetching,
      isLoadingShuffle: isPlaybackFetching,
      isPlaying: isThisAlbumPlaying,
      hasTracks: totalItems > 0,
      onPlay: togglePlayAlbum,
      onShuffle: shuffleAlbum,
    }),
    [
      album,
      handleMoreOptions,
      palette,
      isPlaybackFetching,
      isThisAlbumPlaying,
      totalItems,
      togglePlayAlbum,
      shuffleAlbum,
    ],
  );

  const trackListProps = useMemo(
    () => ({
      allTrackIds: album?.trackIds,
      tracks: allTracks,
      totalItems,
      isLoading: isLoadingTracks,
      error: tracksError as Error | null,
      isFetchingNextPage,
      hasNextPage: hasNextPage ?? false,
      onFetchNextPage: fetchNextPage,
      onRetry: refetchTracks,
      source: {
        id: album?._id ?? "",
        type: "album" as QueueSourceType,
        title: album?.title,
        url: `/albums/${album?.slug}`,
      },
    }),
    [
      album?.trackIds,
      album?._id,
      album?.title,
      album?.slug,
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

  // ── Render guards ─────────────────────────────────────────────────────────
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

  if (isLoading && !album) return <AlbumDetailSkeleton variant={variant} />;

  if (isError || !album) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <QueryErrorResult
          error={error}
          missing={!album}
          onRetry={refetch}
          onBack={handleBack}
        />
      </div>
    );
  }

  const typeLabel = ALBUM_TYPE_LABELS[album.type ?? "album"] || "Album";

  const artistMetaNode = (
    <ArtistMeta
      artistName={typeof album.artist === "object" ? album.artist?.name : undefined}
      artistAvatar={
        typeof album.artist === "object" ? album.artist?.avatar : undefined
      }
      releaseYear={album.releaseYear}
      onNavigate={handleNavigateArtist}
      size={isEmbedded ? "sm" : "md"}
    />
  );

  // ─────────────────────────────────────────────────────────────────────────
  // EMBEDDED VARIANT
  // ─────────────────────────────────────────────────────────────────────────
  if (isEmbedded) {
    return (
      <div
        ref={scrollRef}
        className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
        role="region"
        aria-label={`Đĩa nhạc: ${album.title}`}
      >
        <div
          aria-hidden="true"
          className="sticky top-0 h-[200px] pointer-events-none shrink-0 z-0"
          style={{ background: palette.heroGradient }}
        />

        <div className="relative z-10 -mt-[200px] px-4 pb-10">
          {onClose && (
            <div className="pt-4 pb-3">
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1.5 text-sm font-bold text-foreground/75 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg px-2 py-1"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Đóng
              </button>
            </div>
          )}

          <motion.div
            className="flex items-center gap-4 pt-2 pb-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SP_GENTLE}
          >
            <AlbumHeroCover
              src={album.coverImage}
              alt={album.title}
              palette={palette}
              size="sm"
            />

            <div className="min-w-0 flex-1">
              <Badge
                variant="outline"
                className="text-[9px] font-bold uppercase tracking-widest mb-1.5 bg-card/75 border-border/60"
              >
                {typeLabel}
              </Badge>

              <h2 className="font-display text-xl font-black tracking-tight leading-tight truncate text-foreground">
                {album.title}
              </h2>

              {artistMetaNode}

              <AnimatePresence>
                {isThisAlbumPlaying && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="flex items-center gap-1.5 mt-1.5"
                  >
                    <WaveformBars
                      color={accentTextColor}
                      active={isThisAlbumPlaying}
                    />
                    <span
                      className="text-[9px] font-bold uppercase tracking-widest"
                      style={{ color: accentTextColor }}
                    >
                      Đang phát
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <div className="mb-5">
            <AlbumActionBar {...sharedActionBarProps} density="compact" />
          </div>

          <AlbumStats
            trackCount={totalItems || album.totalTracks || 0}
            duration={totalDurationSec}
            playCount={album.playCount}
            className="mb-5"
          />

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

  // ─────────────────────────────────────────────────────────────────────────
  // PAGE VARIANT
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <main
      className="relative min-h-screen bg-background text-foreground overflow-x-clip selection:bg-primary/25 selection:text-primary"
      aria-label={`Đĩa nhạc: ${album.title}`}
    >
      {/* Background gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[66vh] pointer-events-none transition-colors duration-1000"
        style={{ background: palette.heroGradient }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[66vh] bg-gradient-to-b from-transparent via-background/55 to-background pointer-events-none"
      />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-32">
        {/* Back button */}
        <div className="pt-5 pb-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground bg-card/75 hover:bg-card border border-border/60 shadow-raised backdrop-blur-md transition-colors px-3.5 py-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Quay lại
          </button>
        </div>

        {/* Hero */}
        <motion.section
          aria-label="Thông tin đĩa nhạc"
          className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 pt-8 pb-8 md:pt-12 md:pb-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SP_HERO, delay: 0.08 }}
          >
            <AlbumHeroCover
              src={album.coverImage}
              alt={album.title}
              palette={palette}
              isPlaying={isThisAlbumPlaying}
            />
          </motion.div>

          <motion.div
            className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SP_HERO, delay: 0.14 }}
          >
            <Badge
              variant="outline"
              className="text-[10px] font-bold uppercase tracking-[0.16em] px-3 py-1 bg-card/80 backdrop-blur-md border-border/60 text-foreground shadow-raised rounded-full"
            >
              {typeLabel}
            </Badge>

            <div className="overflow-visible min-w-0 w-full">
              <h1
                className={cn(
                  "font-display font-black tracking-tight text-foreground drop-shadow-lg w-full",
                  "text-center md:text-left",
                  titleCls,
                )}
                style={titleStyle}
              >
                {album.title}
              </h1>
            </div>

            {album.description && (
              <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed line-clamp-3">
                {album.description}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-2 mt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised">
                {artistMetaNode}
              </div>
              <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised">
                <AlbumStats
                  trackCount={totalItems || album.totalTracks || 0}
                  duration={totalDurationSec}
                  playCount={album.playCount}
                  inline
                />
              </div>
            </div>

            {album.tags && album.tags.length > 0 && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-1">
                <Tag
                  className="size-3.5 text-muted-foreground mr-0.5"
                  aria-hidden="true"
                />
                {album.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-2/85 border border-border/60 text-foreground/85"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <AnimatePresence>
              {isThisAlbumActive && (
                <PlayingPill
                  isPlaying={isThisAlbumPlaying}
                  paletteR={palette.r}
                  accentTextColor={accentTextColor}
                />
              )}
            </AnimatePresence>
          </motion.div>
        </motion.section>

        {/* Sticky action bar */}
        <div
          className={cn(
            "sticky z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-8",
            "flex flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0",
            "transition-[background,box-shadow,border-color] duration-300",
            "top-[var(--navbar-height,64px)]",
            "shadow-brand-dynamic",
            isScrolled
              ? "bg-background/88 backdrop-blur-2xl border-b border-border/60 shadow-raised"
              : "bg-transparent border-b border-transparent",
          )}
          style={
            {
              "--local-shadow-color": palette.hslChannels ?? "var(--primary)",
            } as React.CSSProperties
          }
        >
          <AlbumActionBar {...sharedActionBarProps} density="full" />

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
                {isThisAlbumPlaying && (
                  <span className="hidden sm:flex shrink-0">
                    <WaveformBars
                      color={accentTextColor}
                      active={isThisAlbumPlaying}
                    />
                  </span>
                )}

                <span className="text-sm font-display font-bold text-foreground/85 truncate min-w-0 max-w-[180px] lg:max-w-[260px] hidden md:block">
                  {album.title}
                </span>

                <div
                  className={cn(
                    "size-9 sm:size-10 rounded-lg overflow-hidden shrink-0 border transition-all duration-300",
                    isThisAlbumPlaying
                      ? "border-transparent"
                      : "border-border/60",
                  )}
                  style={
                    isThisAlbumPlaying
                      ? { boxShadow: `0 0 0 2px ${palette.r(0.7)}` }
                      : undefined
                  }
                >
                  <ImageWithFallback
                    src={album.coverImage || "/images/default-album.png"}
                    alt=""
                    aria-hidden="true"
                    className="size-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Track list */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SP_GENTLE, delay: 0.22 }}
        >
          <Suspense fallback={<WaveformBars active />}>
            <LazyTrackList
              {...trackListProps}
              maxHeight="auto"
              skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
              moodColor={palette.hslChannels}
              staggerAnimation
            />
          </Suspense>
        </motion.div>

        {/* Footer */}
        {allTracks.length > 0 && album.releaseYear && (
          <footer className="mt-14 pt-6 border-t border-border/50 pb-8 space-y-1.5 text-xs text-muted-foreground font-medium">
            <p className="font-bold text-[11px] uppercase tracking-[0.14em] text-foreground/70">
              Phát hành ngày{" "}
              {new Date(album.releaseDate || album.createdAt || Date.now()).toLocaleDateString(
                "vi-VN",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                },
              )}
            </p>
            <p>
              © {album.releaseYear}{" "}
              {typeof album.artist === "object" && album.artist?.name
                ? album.artist.name
                : "Nghệ sĩ ẩn danh"}
              . Bảo lưu mọi quyền.
            </p>
          </footer>
        )}
      </div>
    </main>
  );
};

export default AlbumDetailPage;
