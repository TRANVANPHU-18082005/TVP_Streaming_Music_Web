import React, { useCallback, useRef, memo, useMemo, useState, lazy, Suspense } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  Disc3,
  Heart,
  Radio,
  ListPlus,
  Share2,
  CheckCheck,
  Play,
  Pause,
  MoreHorizontal,
  Sparkles,
  AudioWaveform,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";

import {
  usePublicTrackDetail,
  useRecommendedTracks,
  useSimilarTracks,
} from "@/features/track/hooks/useTracksQuery";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useScrollY } from "@/hooks/useScrollY";
import { useTitleStyle } from "@/hooks/useTitleStyle";
import { useTheme } from "@/hooks/useTheme";

import { ITrack } from "@/features/track/types";
import { APP_CONFIG, SP_GENTLE, SP_HERO, SP_SNAPPY } from "@/config/constants";
import {
  buildPaletteWithColor,
  calibrateAccentForSurface,
  getThemePrimary,
} from "@/utils/color";
import { formatDuration } from "@/utils/track-helper";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import PlayCell from "@/features/track/components/PlayCell";
import LazyImage from "@/features/track/components/LazyImage";
import { WaveformBars } from "@/components/MusicVisualizer";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setIsPlaying,
  setQueue,
  type QueueSourceType,
} from "@/features/player/slice/playerSlice";
import { CLIENT_PATHS } from "@/config/paths";
import { handleError } from "@/utils/handleError";
import { buildShareUrl, shareOrCopy } from "@/utils/share";
import { useContextSheet } from "@/app/provider/SheetProvider";
import { TrackLikeButton } from "@/features/interaction/components/LikeButton";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import { IAlbum } from "@/features/album";
import { IArtist } from "@/features/artist";
import { useSyncInteractions } from "@/features/interaction";

const AiTrackAnalysisModal = lazy(
  () => import("@/features/ai/components/AiTrackAnalysisModal"),
);

// ─────────────────────────────────────────────────────────────────────────────
// MOTION & SKELETONS
// ─────────────────────────────────────────────────────────────────────────────
const SPRING_MEDIUM = { type: "spring", stiffness: 300, damping: 28 } as const;

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { ...SPRING_MEDIUM, delay: Math.min(i * 0.03, 0.24) },
  }),
};

const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.03 } },
};

const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: SP_GENTLE },
};

const TrackRowSkeleton = memo(() => (
  <div className="flex items-center gap-3 px-2 py-2 w-full">
    <Skeleton className="size-10 rounded-lg shrink-0" />
    <div className="flex-1 flex flex-col gap-2 min-w-0">
      <Skeleton className="h-4 w-3/4 rounded" />
      <Skeleton className="h-3 w-1/2 rounded" />
    </div>
    <Skeleton className="size-8 rounded-full shrink-0" />
  </div>
));
TrackRowSkeleton.displayName = "TrackRowSkeleton";

const TrackDetailSkeleton = memo(() => (
  <div className="relative min-h-screen bg-background pb-32" aria-busy="true" aria-label="Đang tải bài hát">
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-10">
      <Skeleton className="h-8 w-24 rounded-lg" />
      <div className="flex flex-col md:flex-row items-center md:items-end gap-8 pt-4">
        <Skeleton className="size-[190px] sm:size-[220px] lg:size-[240px] rounded-2xl shrink-0" />
        <div className="flex-1 w-full space-y-4 text-center md:text-left">
          <Skeleton className="h-6 w-20 rounded-full mx-auto md:mx-0" />
          <Skeleton className="h-12 w-3/4 rounded-xl mx-auto md:mx-0" />
          <Skeleton className="h-5 w-1/2 rounded-lg mx-auto md:mx-0" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="size-14 rounded-full" />
        <Skeleton className="h-11 w-24 rounded-full" />
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="size-11 rounded-full" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  </div>
));
TrackDetailSkeleton.displayName = "TrackDetailSkeleton";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK ROW (narrow primitive selectors — zero needless re-renders)
// ─────────────────────────────────────────────────────────────────────────────
interface TrackRowProps {
  item: ITrack;
  onPlay: (track: ITrack, index: number) => void;
  onAddToPlaylist: (track: ITrack) => void;
  onMoreOptions: (track: ITrack) => void;
  index: number;
}

const TrackRow = memo(
  ({ item, onPlay, onAddToPlaylist, onMoreOptions, index }: TrackRowProps) => {
    const prefersReduced = useReducedMotion();
    const isActive = useAppSelector((s) => s.player.currentTrackId === item._id);
    const isPlaying = useAppSelector(
      (s) => s.player.currentTrackId === item._id && s.player.isPlaying,
    );

    const handleMore = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onMoreOptions(item);
      },
      [item, onMoreOptions],
    );

    const handleAdd = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onAddToPlaylist(item);
      },
      [item, onAddToPlaylist],
    );

    const playWrapper = useCallback(
      (e?: React.MouseEvent) => {
        e?.stopPropagation();
        onPlay(item, index);
      },
      [item, index, onPlay],
    );

    const handleKey = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPlay(item, index);
        }
      },
      [item, index, onPlay],
    );

    return (
      <motion.div
        variants={prefersReduced ? {} : STAGGER_ITEM}
        onClick={playWrapper}
        className={cn(
          "group relative flex items-center gap-3 px-2.5 py-2 rounded-xl transition-colors duration-150 cursor-pointer",
          "border border-transparent hover:bg-surface-2/80 active:bg-surface-2",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive && "bg-primary/10 border-primary/20 hover:bg-primary/15",
        )}
        role="button"
        tabIndex={0}
        onKeyDown={handleKey}
        aria-label={`Phát ${item.title}`}
      >
        <div className="w-6 shrink-0 flex justify-center items-center">
          <PlayCell
            index={index}
            isActive={isActive}
            isPlaying={isPlaying}
            onPlay={playWrapper}
          />
        </div>

        <LazyImage
          src={item.coverImage}
          alt={item.title}
          isActive={isActive}
          isCurrentPlaying={isPlaying}
          isLoading={false}
          onClick={playWrapper}
        />

        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "text-sm font-semibold truncate leading-snug transition-colors",
              isActive
                ? "text-primary"
                : "text-foreground group-hover:text-primary",
            )}
          >
            {item.title}
          </p>
          <div onClick={(e) => e.stopPropagation()} className="min-w-0">
            <ArtistDisplay
              mainArtist={item.artist}
              featuringArtists={item.featuringArtists}
              className="text-xs text-muted-foreground"
            />
          </div>
        </div>

        <span className="hidden sm:inline text-xs font-mono tabular-nums text-muted-foreground shrink-0">
          {formatDuration(item.duration ?? 0)}
        </span>

        <div
          className="flex items-center gap-0.5 shrink-0 opacity-100 md:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleAdd}
            aria-label="Thêm vào playlist"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-surface-2 transition-colors"
          >
            <ListPlus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleMore}
            aria-label="Tùy chọn khác"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    );
  },
);
TrackRow.displayName = "TrackRow";

// ─────────────────────────────────────────────────────────────────────────────
// ARTIST META & STATS
// ─────────────────────────────────────────────────────────────────────────────
const ArtistMeta = memo<{
  artistName?: string;
  artistAvatar?: string;
  releaseYear?: number | string;
  onNavigate?: () => void;
}>(({ artistName, artistAvatar, releaseYear, onNavigate }) => (
  <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap">
    <button
      type="button"
      onClick={onNavigate}
      disabled={!onNavigate}
      className="inline-flex items-center gap-2 group/artist hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full disabled:cursor-default"
      aria-label={`Xem trang nghệ sĩ${artistName ? `: ${artistName}` : ""}`}
    >
      <Avatar className="size-6 border border-border/70 shadow-xs shrink-0">
        <AvatarImage src={artistAvatar} className="object-cover" />
        <AvatarFallback className="text-[10px] font-bold bg-primary/15 text-primary">
          {artistName?.[0] ?? "N"}
        </AvatarFallback>
      </Avatar>
      <span className="font-bold text-sm text-foreground group-hover/artist:underline underline-offset-4">
        {artistName ?? "Nghệ sĩ ẩn danh"}
      </span>
    </button>
    {releaseYear && (
      <>
        <span className="text-muted-foreground/50 text-xs" aria-hidden="true">
          •
        </span>
        <span className="font-semibold text-sm text-muted-foreground font-mono tabular-nums">
          {releaseYear}
        </span>
      </>
    )}
  </div>
));
ArtistMeta.displayName = "ArtistMeta";

const TrackStats = memo<{ playCount: number; duration: number }>(
  ({ playCount, duration }) => (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground font-mono tabular-nums">
      <Disc3 className="size-3.5 opacity-70 shrink-0" aria-hidden="true" />
      {playCount > 0
        ? `${playCount.toLocaleString("vi-VN")} lượt nghe`
        : "Bài hát mới"}
      {duration > 0 ? ` · ${formatDuration(duration)}` : ""}
    </span>
  ),
);
TrackStats.displayName = "TrackStats";

const PlayingPill = memo<{
  isPlaying: boolean;
  paletteHex: string;
  paletteR: (alpha: number) => string;
}>(({ isPlaying, paletteHex, paletteR }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9, y: 4 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.9, y: 4 }}
    transition={SP_SNAPPY}
    className="inline-flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-sm"
    style={{ background: paletteR(0.1), borderColor: paletteR(0.28) }}
  >
    <WaveformBars color={paletteHex} active={isPlaying} />
    <span
      className="text-[10px] font-black uppercase tracking-widest"
      style={{ color: paletteHex }}
    >
      {isPlaying ? "Đang phát" : "Đã tạm dừng"}
    </span>
  </motion.div>
));
PlayingPill.displayName = "PlayingPill";

// ─────────────────────────────────────────────────────────────────────────────
// RELATED ARTIST / ALBUM CARDS (semantic tokens + accessible button)
// ─────────────────────────────────────────────────────────────────────────────
const TrackDetailAlbumCard = memo(
  ({ album, onClick }: { album: IAlbum; onClick: () => void }) => (
    <motion.button
      type="button"
      onClick={onClick}
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={SPRING_MEDIUM}
      className="group relative flex items-center gap-3.5 p-3 rounded-2xl w-full text-left bg-surface-1/60 border border-border/50 hover:bg-card hover:border-primary/35 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative size-16 rounded-xl overflow-hidden shadow-card bg-surface-2 shrink-0 ring-1 ring-border/50">
        <ImageWithFallback
          src={album.coverImage}
          alt={album.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Album
        </span>
        <h3 className="text-sm font-bold truncate text-foreground group-hover:text-primary transition-colors mt-0.5">
          {album.title}
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">
          {album.artist?.name || "Đĩa nhạc"}
        </p>
      </div>
    </motion.button>
  ),
);
TrackDetailAlbumCard.displayName = "TrackDetailAlbumCard";

const TrackDetailArtistCard = memo(
  ({ artist, onClick }: { artist: IArtist; onClick: () => void }) => (
    <motion.button
      type="button"
      onClick={onClick}
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={SPRING_MEDIUM}
      className="group relative flex flex-col items-center gap-2.5 p-3.5 rounded-2xl w-full text-center bg-surface-1/60 border border-border/50 hover:bg-card hover:border-primary/35 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative size-20 rounded-full overflow-hidden shadow-card bg-surface-2 ring-1 ring-border/50">
        <ImageWithFallback
          src={artist.avatar}
          alt={artist.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="w-full min-w-0">
        <h3 className="text-sm font-bold truncate text-foreground group-hover:text-primary transition-colors">
          {artist.name}
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">Nghệ sĩ</p>
      </div>
    </motion.button>
  ),
);
TrackDetailArtistCard.displayName = "TrackDetailArtistCard";

// ─────────────────────────────────────────────────────────────────────────────
// LYRICS SECTION
// ─────────────────────────────────────────────────────────────────────────────
const LyricsSection = memo(
  ({
    lyrics,
    paletteHex,
    paletteR,
  }: {
    lyrics?: string;
    paletteHex: string;
    paletteR: (alpha: number) => string;
  }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    if (!lyrics) return null;

    return (
      <motion.section variants={STAGGER_ITEM} className="relative mt-2 mb-10">
        <div className="flex items-center gap-2 mb-4 px-1">
          <h2 className="text-base font-display font-bold text-foreground">
            Lời bài hát
          </h2>
        </div>
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl border border-border/60 bg-card/70 p-5 sm:p-6 transition-all duration-500 ease-out",
            isExpanded ? "max-h-[2400px]" : "max-h-[300px]",
          )}
        >
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85 md:text-base font-medium">
            {lyrics}
          </p>
          {!isExpanded && (
            <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-card to-transparent pointer-events-none" />
          )}
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="text-xs font-bold uppercase tracking-wider px-5 py-2 rounded-full border bg-card hover:bg-surface-2 transition-colors shadow-xs"
            style={{ borderColor: paletteR(0.25), color: paletteHex }}
          >
            {isExpanded ? "Thu gọn" : "Xem toàn bộ lời bài hát"}
          </button>
        </div>
      </motion.section>
    );
  },
);
LyricsSection.displayName = "LyricsSection";

// ─────────────────────────────────────────────────────────────────────────────
// AI INSIGHTS CARD
// ─────────────────────────────────────────────────────────────────────────────
const AiInsightsCard = memo(
  ({
    metadata,
    paletteHex,
    onOpenModal,
  }: {
    metadata: ITrack["aiMetadata"];
    paletteHex: string;
    onOpenModal: () => void;
  }) => {
    const { resolvedTheme } = useTheme();
    if (!metadata || (!metadata.meaning && !metadata.emotion && !metadata.musicalStyle)) {
      return null;
    }

    const color = calibrateAccentForSurface(
      metadata.colorHex || paletteHex,
      resolvedTheme === "dark" ? "dark" : "light",
      { fallback: paletteHex || "hsl(var(--primary))" },
    );

    return (
      <motion.section variants={STAGGER_ITEM} className="mb-10">
        <div
          className="relative overflow-hidden rounded-2xl p-6 sm:p-7 border shadow-raised backdrop-blur-xl"
          style={{
            backgroundColor: `color-mix(in srgb, ${color} 8%, transparent)`,
            borderColor: `color-mix(in srgb, ${color} 22%, transparent)`,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-24 size-48 rounded-full blur-[80px] pointer-events-none opacity-35"
            style={{ backgroundColor: color }}
          />

          <div className="flex items-center justify-between gap-3 mb-5 relative z-10">
            <div className="flex items-center gap-2">
              <Sparkles className="size-5" style={{ color }} aria-hidden="true" />
              <h2 className="text-base font-display font-bold text-foreground">
                Góc nhìn AI
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenModal}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              <AudioWaveform className="size-3.5" aria-hidden="true" />
              Phân tích sâu
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 relative z-10">
            {metadata.emotion && (
              <div className="space-y-1">
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Cảm xúc
                </h3>
                <p className="text-sm font-semibold text-foreground">
                  {metadata.emotion}
                </p>
              </div>
            )}
            {metadata.musicalStyle && (
              <div className="space-y-1">
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Phong cách
                </h3>
                <p className="text-sm font-semibold text-foreground leading-snug">
                  {metadata.musicalStyle}
                </p>
              </div>
            )}
            {metadata.meaning && (
              <div className="space-y-1 md:col-span-2 pt-1">
                <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Ý nghĩa
                </h3>
                <p className="text-sm font-medium text-foreground/85 leading-relaxed">
                  {metadata.meaning}
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.section>
    );
  },
);
AiInsightsCard.displayName = "AiInsightsCard";

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
const TrackDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const isOnline = useOnlineStatus();
  const handleBack = useSmartBack();
  const scrollY = useScrollY(scrollRef, true);
  const isScrolled = scrollY > 280;

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
  } = usePublicTrackDetail(id ?? "");
  const track = response?.data;

  const dispatch = useAppDispatch();
  const currentTrackId = useAppSelector((s) => s.player.currentTrackId);
  const isGlobalPlaying = useAppSelector((s) => s.player.isPlaying);
  const isThisTrackActive = !!track && currentTrackId === track._id;
  const isThisTrackPlaying = isThisTrackActive && isGlobalPlaying;

  const palette = useMemo(() => buildPaletteWithColor(getThemePrimary()), []);
  const { className: titleCls, style: titleStyle } = useTitleStyle(
    track?.title ?? "",
  );

  const { openTrackSheet, openAddToPlaylistSheet } = useContextSheet();
  const trackIds = useMemo(() => (track?._id ? [track._id] : []), [track?._id]);
  useSyncInteractions(trackIds, "like", "track", !!track?._id);

  const [shared, setShared] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const handlePlaySingleTrack = useCallback(
    (t: ITrack) => {
      if (currentTrackId === t._id) {
        dispatch(setIsPlaying(!isGlobalPlaying));
        return;
      }
      try {
        dispatch(
          setQueue({
            trackIds: [t._id],
            initialMetadata: [t],
            startIndex: 0,
            isShuffling: false,
            source: { id: t._id, type: "single", title: t.title, url: "" },
          }),
        );
      } catch (err) {
        handleError(err, "Không thể phát bài hát này");
      }
    },
    [currentTrackId, isGlobalPlaying, dispatch],
  );

  const handlePlayFromSection = useCallback(
    (
      t: ITrack,
      list: ITrack[],
      index: number,
      source: { id: string; type: QueueSourceType; title: string },
    ) => {
      if (currentTrackId === t._id) {
        dispatch(setIsPlaying(!isGlobalPlaying));
        return;
      }
      try {
        dispatch(
          setQueue({
            trackIds: list.map((x) => x._id),
            initialMetadata: list,
            startIndex: Math.max(0, index),
            isShuffling: false,
            source: { ...source, url: "" },
          }),
        );
      } catch (err) {
        handleError(err, "Không thể phát bài hát này");
      }
    },
    [currentTrackId, isGlobalPlaying, dispatch],
  );

  const handleMainPlayClick = useCallback(() => {
    if (track) handlePlaySingleTrack(track);
  }, [track, handlePlaySingleTrack]);

  const handleShare = useCallback(async () => {
    if (!track) return;
    const url = buildShareUrl(CLIENT_PATHS.TRACK_DETAIL(track._id || track.slug));
    const result = await shareOrCopy({
      title: track.title,
      text: `Nghe "${track.title}" trên TVP Music`,
      url,
    });
    if (result === "copied") {
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  }, [track]);

  // Fixed state ordering: loading -> offline -> error/not-found
  if (isLoading) return <TrackDetailSkeleton />;

  if (!isOnline && !track) {
    return (
      <div className="section-container space-y-6 pt-6 pb-16">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (isError || !track) {
    return (
      <div className="section-container space-y-6 pt-6 pb-16">
        <QueryErrorResult
          error={error}
          missing={!track}
          onRetry={refetch}
          onBack={handleBack}
        />
      </div>
    );
  }

  const releaseYear = track.releaseDate
    ? new Date(track.releaseDate).getFullYear()
    : undefined;
  const mainArtist = typeof track.artist === "object" ? track.artist : undefined;

  return (
    <main
      className="relative min-h-screen bg-background text-foreground overflow-x-clip selection:bg-primary/30 selection:text-primary"
      aria-label={`Bài hát: ${track.title}`}
    >
      {/* Background gradient wash */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[68vh] pointer-events-none transition-colors duration-700"
        style={{ background: palette.heroGradient }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[68vh] bg-gradient-to-b from-transparent via-background/55 to-background pointer-events-none"
      />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-32">
        {/* Back button */}
        <div className="pt-5 pb-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-xl hover:bg-surface-1/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Quay lại
          </button>
        </div>

        {/* Hero */}
        <motion.section
          className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 pt-8 pb-8 md:pt-12 md:pb-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          {/* Cover */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SP_HERO, delay: 0.05 }}
            className="relative size-[188px] sm:size-[220px] lg:size-[240px] shrink-0 rounded-2xl shadow-floating overflow-hidden ring-1 ring-border/50 bg-surface-2"
            style={{
              boxShadow: isThisTrackPlaying
                ? `${palette.glowShadow}, 0 24px 48px -12px ${palette.r(0.32)}`
                : `0 24px 48px -12px ${palette.r(0.24)}`,
            }}
          >
            <ImageWithFallback
              src={track.coverImage}
              alt={track.title}
              className={cn(
                "w-full h-full object-cover transition-transform duration-700 ease-out",
                isThisTrackPlaying && "scale-105",
              )}
            />
            <AnimatePresence>
              {isThisTrackPlaying && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="absolute inset-0 flex flex-col items-center justify-end pb-5 gap-2 bg-gradient-to-t from-media-bg/85 via-media-bg/25 to-transparent"
                  aria-hidden="true"
                >
                  <div className="eq-bars h-7">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span key={i} className="eq-bar bg-media-fg" />
                    ))}
                  </div>
                  <span className="text-[9px] font-black text-media-fg/90 uppercase tracking-[0.22em]">
                    Đang phát
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Meta */}
          <motion.div
            className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SP_HERO, delay: 0.1 }}
          >
            <Badge
              variant="outline"
              className="text-[10px] font-bold uppercase tracking-[0.18em] px-3 py-1 bg-card/70 backdrop-blur-md border-border/70 text-foreground"
            >
              Bài hát
            </Badge>

            <h1
              className={cn(
                "font-display font-black tracking-tighter text-foreground w-full text-center md:text-left",
                titleCls,
              )}
              style={titleStyle}
            >
              {track.title}
            </h1>

            <ArtistMeta
              artistName={mainArtist?.name}
              artistAvatar={mainArtist?.avatar}
              releaseYear={releaseYear}
              onNavigate={
                mainArtist
                  ? () => navigate(`/artists/${mainArtist.slug || mainArtist._id}`)
                  : undefined
              }
            />

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <TrackStats
                playCount={track.playCount || 0}
                duration={track.duration || 0}
              />
              <AnimatePresence>
                {isThisTrackActive && (
                  <PlayingPill
                    isPlaying={isThisTrackPlaying}
                    paletteHex={palette.hex}
                    paletteR={palette.r}
                  />
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.section>

        {/* Sticky action bar */}
        <div
          className={cn(
            "sticky z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-8",
            "flex flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0",
            "transition-[background,box-shadow,border-color] duration-300",
            "top-[var(--navbar-height,64px)]",
            isScrolled
              ? "bg-background/90 backdrop-blur-2xl border-b border-border/60 shadow-raised"
              : "bg-transparent border-b border-transparent",
          )}
        >
          <div
            role="toolbar"
            aria-label="Điều khiển bài hát"
            className="flex items-center flex-nowrap gap-2 sm:gap-2.5 min-w-0 flex-1 max-w-full overflow-x-auto no-scrollbar py-2 -my-2 px-1 -mx-1 overscroll-x-contain"
          >
            <button
              type="button"
              onClick={handleMainPlayClick}
              className="size-12 sm:size-14 shrink-0 rounded-full flex items-center justify-center shadow-brand active:scale-95 transition-all bg-primary text-primary-foreground"
              aria-label={isThisTrackPlaying ? "Tạm dừng" : "Phát nhạc"}
            >
              {isThisTrackPlaying ? (
                <Pause className="size-5 sm:size-6 fill-current" aria-hidden="true" />
              ) : (
                <Play className="size-5 sm:size-6 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <div className="h-10 sm:h-11 px-3 rounded-full shrink-0 flex items-center justify-center border border-border/60 bg-card/85 backdrop-blur-sm shadow-raised hover:bg-surface-2 transition-colors">
              <TrackLikeButton
                id={track._id}
                showCount
                likeCount={track.likeCount}
              />
            </div>

            <button
              type="button"
              onClick={() => openAddToPlaylistSheet(undefined, [track])}
              className="size-10 sm:size-11 shrink-0 rounded-full flex items-center justify-center border border-border/60 bg-card/85 backdrop-blur-sm shadow-raised text-foreground/80 hover:text-primary hover:bg-surface-2 active:scale-95 transition-all"
              aria-label="Thêm vào playlist"
              title="Thêm vào playlist"
            >
              <ListPlus className="size-4 sm:size-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              className="size-10 sm:size-11 shrink-0 rounded-full flex items-center justify-center border border-border/60 bg-card/85 backdrop-blur-sm shadow-raised text-primary hover:bg-primary/10 active:scale-95 transition-all"
              aria-label="Phân tích bài hát bằng AI"
              title="Phân tích AI"
            >
              <Sparkles className="size-4 sm:size-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="size-10 sm:size-11 shrink-0 rounded-full flex items-center justify-center border border-border/60 bg-card/85 backdrop-blur-sm shadow-raised text-foreground/80 hover:text-foreground hover:bg-surface-2 active:scale-95 transition-all"
              aria-label="Chia sẻ bài hát"
            >
              {shared ? (
                <CheckCheck className="size-4 text-success" aria-hidden="true" />
              ) : (
                <Share2 className="size-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openTrackSheet(track)}
              className="size-10 sm:size-11 shrink-0 rounded-full flex items-center justify-center border border-border/60 bg-card/85 backdrop-blur-sm shadow-raised text-foreground/80 hover:text-foreground hover:bg-surface-2 active:scale-95 transition-all"
              aria-label="Tùy chọn khác"
            >
              <MoreHorizontal className="size-4 sm:size-5" aria-hidden="true" />
            </button>
          </div>

          <AnimatePresence>
            {isScrolled && (
              <motion.div
                className="flex items-center gap-2.5 shrink-0 min-w-0 overflow-hidden pointer-events-none select-none"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={SP_GENTLE}
                aria-hidden="true"
              >
                {isThisTrackPlaying && (
                  <span className="hidden sm:flex shrink-0">
                    <WaveformBars color={palette.hex} active={isThisTrackPlaying} />
                  </span>
                )}
                <span className="text-sm font-display font-bold text-foreground truncate min-w-0 max-w-[180px] lg:max-w-[260px] hidden md:block">
                  {track.title}
                </span>
                <div className="size-9 sm:size-10 rounded-lg overflow-hidden shrink-0 border border-border/50">
                  <ImageWithFallback
                    src={track.coverImage}
                    className="size-full object-cover"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Main Content + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10 mt-6">
          <div className="lg:col-span-2 space-y-2 min-w-0">
            <AiInsightsCard
              metadata={track.aiMetadata}
              paletteHex={palette.hex}
              onOpenModal={() => setIsAiModalOpen(true)}
            />
            <LyricsSection
              lyrics={track.plainLyrics}
              paletteHex={palette.hex}
              paletteR={palette.r}
            />

            <div className="space-y-10">
              <RecommendedSection
                excludeTrackId={track._id}
                onPlay={handlePlayFromSection}
              />
              <SimilarSection
                trackId={track._id}
                onPlay={handlePlayFromSection}
              />
            </div>
          </div>

          <aside className="space-y-6">
            {/* Track Details */}
            <div className="p-5 rounded-2xl bg-card border border-border/60 shadow-raised">
              <h3 className="text-sm font-display font-bold text-foreground mb-4">
                Thông tin chi tiết
              </h3>
              <dl className="space-y-3.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">Nghệ sĩ</dt>
                  <dd className="font-semibold text-foreground text-right truncate">
                    {mainArtist?.name || "Nghệ sĩ ẩn danh"}
                  </dd>
                </div>
                {track.featuringArtists && track.featuringArtists.length > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Kết hợp cùng</dt>
                    <dd className="font-semibold text-foreground text-right truncate">
                      {track.featuringArtists
                        .map((fa) => (typeof fa === "object" ? fa.name : ""))
                        .filter(Boolean)
                        .join(", ")}
                    </dd>
                  </div>
                )}
                {track.genres && track.genres.length > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Thể loại</dt>
                    <dd className="font-semibold text-foreground text-right truncate">
                      {track.genres
                        .map((g) => (typeof g === "object" ? g.name : ""))
                        .filter(Boolean)
                        .join(", ")}
                    </dd>
                  </div>
                )}
                {track.releaseDate && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Ngày phát hành</dt>
                    <dd className="font-semibold text-foreground font-mono tabular-nums text-right">
                      {new Date(track.releaseDate).toLocaleDateString("vi-VN")}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground shrink-0">Lượt nghe</dt>
                  <dd className="font-semibold text-foreground font-mono tabular-nums text-right">
                    {(track.playCount || 0).toLocaleString("vi-VN")}
                  </dd>
                </div>
                {track.duration > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground shrink-0">Thời lượng</dt>
                    <dd className="font-semibold text-foreground font-mono tabular-nums text-right">
                      {formatDuration(track.duration)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* AI Vibe Tags */}
            {track.aiMetadata &&
              (track.aiMetadata.moods?.length ||
                track.aiMetadata.contexts?.length) ? (
              <div className="p-5 rounded-2xl bg-card border border-border/60 shadow-raised">
                <h3 className="text-sm font-display font-bold text-foreground mb-3.5">
                  Vibe & Khung cảnh
                </h3>
                <div className="flex flex-wrap gap-2">
                  {track.aiMetadata.moods?.map((mood) => (
                    <Badge
                      key={mood}
                      variant="secondary"
                      className="px-3 py-1 font-medium text-xs"
                    >
                      {mood}
                    </Badge>
                  ))}
                  {track.aiMetadata.contexts?.map((ctx) => (
                    <Badge
                      key={ctx}
                      variant="outline"
                      className="px-3 py-1 font-medium border-border/60 text-muted-foreground text-xs"
                    >
                      {ctx}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Artists */}
            {(mainArtist ||
              (Array.isArray(track.featuringArtists) &&
                track.featuringArtists.length > 0)) && (
              <div className="p-5 rounded-2xl bg-card border border-border/60 shadow-raised space-y-3">
                <h3 className="text-sm font-display font-bold text-foreground">
                  Nghệ sĩ tham gia
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {mainArtist && (
                    <TrackDetailArtistCard
                      artist={mainArtist}
                      onClick={() =>
                        navigate(`/artists/${mainArtist.slug || mainArtist._id}`)
                      }
                    />
                  )}
                  {Array.isArray(track.featuringArtists) &&
                    track.featuringArtists.map((fa) =>
                      typeof fa === "object" ? (
                        <TrackDetailArtistCard
                          key={fa._id || fa.slug}
                          artist={fa}
                          onClick={() => navigate(`/artists/${fa.slug || fa._id}`)}
                        />
                      ) : null,
                    )}
                </div>
              </div>
            )}

            {/* Album */}
            {track.album && typeof track.album === "object" && (
              <div className="p-5 rounded-2xl bg-card border border-border/60 shadow-raised">
                <TrackDetailAlbumCard
                  album={track.album}
                  onClick={() =>
                    navigate(`/albums/${track.album?.slug || track.album?._id}`)
                  }
                />
              </div>
            )}
          </aside>
        </div>

        {/* Footer */}
        <footer className="mt-16 pt-7 border-t border-border/40 pb-8 space-y-1.5 text-xs text-muted-foreground">
          <p className="font-bold text-[10px] uppercase tracking-[0.15em]">
            {new Date(track.createdAt ?? Date.now()).toLocaleDateString("vi-VN", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
          <p>
            © {releaseYear || new Date().getFullYear()}{" "}
            {mainArtist?.name || "TVP Music"}. Bảo lưu mọi quyền.
          </p>
        </footer>
      </div>

      {isAiModalOpen && (
        <Suspense fallback={null}>
          <AiTrackAnalysisModal
            isOpen={isAiModalOpen}
            onClose={() => setIsAiModalOpen(false)}
            track={track}
          />
        </Suspense>
      )}
    </main>
  );
};

export default TrackDetailPage;

// ─────────────────────────────────────────────────────────────────────────────
// RECOMMENDED & SIMILAR SECTIONS
// ─────────────────────────────────────────────────────────────────────────────
const SectionLabel = memo(
  ({
    icon: Icon,
    label,
    count,
  }: {
    icon: React.ElementType;
    label: string;
    count?: number;
  }) => (
    <div className="flex items-center justify-between mb-3.5 px-1">
      <div className="flex items-center gap-2 text-base font-display font-bold text-foreground">
        <Icon className="size-4 text-primary" aria-hidden="true" />
        <h2>{label}</h2>
      </div>
      {count !== undefined && count > 0 && (
        <span className="text-[11px] font-mono tabular-nums font-semibold text-muted-foreground bg-surface-2 px-2 py-0.5 rounded-full border border-border/50">
          {count}
        </span>
      )}
    </div>
  ),
);
SectionLabel.displayName = "SectionLabel";

type SectionPlayFn = (
  track: ITrack,
  list: ITrack[],
  index: number,
  source: { id: string; type: QueueSourceType; title: string },
) => void;

const RecommendedSection = memo(
  ({
    excludeTrackId,
    onPlay,
  }: {
    excludeTrackId?: string;
    onPlay: SectionPlayFn;
  }) => {
    const { openTrackSheet, openAddToPlaylistSheet } = useContextSheet();
    const {
      data: tracks,
      isLoading,
      error,
    } = useRecommendedTracks(APP_CONFIG.SELECTOR_LIMIT, excludeTrackId);
    const list = useMemo(() => tracks ?? [], [tracks]);
    const trackIds = useMemo(() => list.map((t) => t._id), [list]);
    useSyncInteractions(trackIds, "like", "track", !isLoading);

    const handlePlayItem = useCallback(
      (t: ITrack, idx: number) =>
        onPlay(t, list, idx, {
          id: `track-recommended-${excludeTrackId || "default"}`,
          type: "suggestions",
          title: "Có thể bạn thích",
        }),
      [onPlay, list, excludeTrackId],
    );
    const handleMoreOptions = useCallback(
      (t: ITrack) => openTrackSheet(t),
      [openTrackSheet],
    );
    const handleAddToPlaylist = useCallback(
      (t: ITrack) => openAddToPlaylistSheet(undefined, [t]),
      [openAddToPlaylistSheet],
    );

    if (error || (!isLoading && list.length === 0)) return null;

    return (
      <motion.section variants={STAGGER_ITEM}>
        <SectionLabel icon={Heart} label="Có thể bạn thích" count={list.length} />
        <div className="space-y-0.5">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <TrackRowSkeleton key={i} />)
          ) : (
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="show"
              className="space-y-0.5"
            >
              {list.map((item: ITrack, idx: number) => (
                <TrackRow
                  key={item._id}
                  item={item}
                  index={idx}
                  onPlay={handlePlayItem}
                  onAddToPlaylist={handleAddToPlaylist}
                  onMoreOptions={handleMoreOptions}
                />
              ))}
            </motion.div>
          )}
        </div>
      </motion.section>
    );
  },
);
RecommendedSection.displayName = "RecommendedSection";

const SimilarSection = memo(
  ({
    trackId,
    onPlay,
  }: {
    trackId?: string;
    onPlay: SectionPlayFn;
  }) => {
    const { openTrackSheet, openAddToPlaylistSheet } = useContextSheet();
    const {
      data: tracks,
      isLoading,
      error,
    } = useSimilarTracks(trackId ?? "", APP_CONFIG.SELECTOR_LIMIT);
    const list = useMemo(() => tracks ?? [], [tracks]);
    const trackIds = useMemo(() => list.map((t) => t._id), [list]);
    useSyncInteractions(trackIds, "like", "track", !isLoading && !!trackId);

    const handlePlayItem = useCallback(
      (t: ITrack, idx: number) =>
        onPlay(t, list, idx, {
          id: `track-similar-${trackId || "default"}`,
          type: "similar",
          title: "Bài hát tương tự",
        }),
      [onPlay, list, trackId],
    );
    const handleMoreOptions = useCallback(
      (t: ITrack) => openTrackSheet(t),
      [openTrackSheet],
    );
    const handleAddToPlaylist = useCallback(
      (t: ITrack) => openAddToPlaylistSheet(undefined, [t]),
      [openAddToPlaylistSheet],
    );

    if (error || (!isLoading && list.length === 0)) return null;

    return (
      <motion.section variants={STAGGER_ITEM}>
        <SectionLabel icon={Radio} label="Bài hát tương tự" count={list.length} />
        <div className="space-y-0.5">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => <TrackRowSkeleton key={i} />)
          ) : (
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="show"
              className="space-y-0.5"
            >
              {list.map((item: ITrack, idx: number) => (
                <TrackRow
                  key={item._id}
                  item={item}
                  index={idx}
                  onPlay={handlePlayItem}
                  onAddToPlaylist={handleAddToPlaylist}
                  onMoreOptions={handleMoreOptions}
                />
              ))}
            </motion.div>
          )}
        </div>
      </motion.section>
    );
  },
);
SimilarSection.displayName = "SimilarSection";
