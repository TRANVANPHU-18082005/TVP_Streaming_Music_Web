import React, { memo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  EllipsisVertical,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import { cn } from "@/lib/utils";

import { RankedTrack } from "@/features/track/hooks/useRealtimeChart";
import { fmtCount, formatDuration } from "@/utils/track-helper";
import { useAppDispatch } from "@/store/hooks";
import { selectPlayer, setIsPlaying, setQueue } from "@/features/player";
import { handleError } from "@/utils/handleError";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import { TrackTitleMarquee } from "@/features/player/components/TrackTitleMarquee";
import { EqualizerBars } from "@/components/MusicVisualizer";
import LazyImage from "./LazyImage";
import { useContextSheet } from "@/app/provider/SheetProvider";

// ─────────────────────────────────────────────────────────────────────────────
// RANK CONFIG
// ─────────────────────────────────────────────────────────────────────────────

interface RankCfg {
  numSize: string;
  numColor: string;
  numGlow: string;
  rowIdle: string;
  rowActive: string;
  accent: string;
  shimmer: string;
}

const RANK_CFG: Record<1 | 2 | 3, RankCfg> = {
  1: {
    numSize: "text-2xl font-black font-display",
    numColor: "text-wave-1",
    numGlow: "[filter:drop-shadow(0_0_10px_hsl(var(--wave-1)/0.45))]",
    rowIdle:
      "bg-wave-1/[0.045] hover:bg-wave-1/[0.085] dark:bg-wave-1/[0.06] dark:hover:bg-wave-1/[0.10]",
    rowActive: "bg-wave-1/[0.11] dark:bg-wave-1/[0.15]",
    accent: "border-l-[3px] border-wave-1",
    shimmer:
      "from-wave-1/[0.07] via-wave-1/[0.02] to-transparent dark:from-wave-1/[0.10]",
  },
  2: {
    numSize: "text-xl font-black font-display",
    numColor: "text-wave-5",
    numGlow: "",
    rowIdle:
      "bg-wave-5/[0.035] hover:bg-wave-5/[0.07] dark:bg-wave-5/[0.05] dark:hover:bg-wave-5/[0.085]",
    rowActive: "bg-wave-5/[0.09] dark:bg-wave-5/[0.13]",
    accent: "border-l-[3px] border-wave-5/75",
    shimmer:
      "from-wave-5/[0.055] via-wave-5/[0.015] to-transparent dark:from-wave-5/[0.085]",
  },
  3: {
    numSize: "text-xl font-black font-display",
    numColor: "text-wave-4",
    numGlow: "",
    rowIdle:
      "bg-wave-4/[0.035] hover:bg-wave-4/[0.07] dark:bg-wave-4/[0.05] dark:hover:bg-wave-4/[0.085]",
    rowActive: "bg-wave-4/[0.09] dark:bg-wave-4/[0.13]",
    accent: "border-l-[3px] border-wave-4/75",
    shimmer:
      "from-wave-4/[0.055] via-wave-4/[0.015] to-transparent dark:from-wave-4/[0.085]",
  },
};

const DEFAULT_CFG: RankCfg = {
  numSize: "text-base font-bold font-mono",
  numColor: "text-muted-foreground/75",
  numGlow: "",
  rowIdle: "hover:bg-accent/55",
  rowActive: "bg-primary/[0.08]",
  accent: "",
  shimmer: "",
};

const getRankCfg = (rank: number): RankCfg =>
  rank <= 3 ? RANK_CFG[rank as 1 | 2 | 3] : DEFAULT_CFG;

// ─────────────────────────────────────────────────────────────────────────────
// RANK BADGE
//
// Receives pre-computed trend + rankDelta from RankedTrack (hook v10/10).
// "Haptic" pulse: key={rankDelta} remounts motion.span each time delta
// changes → initial spring fires once, conveying physical weight.
// trend === "new" → amber ✦ MỚI badge.
// ─────────────────────────────────────────────────────────────────────────────

interface RankBadgeProps {
  trend?: RankedTrack["trend"];
  rankDelta?: number;
}

const BADGE_SPRING = {
  type: "spring" as const,
  stiffness: 600,
  damping: 22,
} as const;

const RankBadge = memo(({ trend = "same", rankDelta = 0 }: RankBadgeProps) => {
  if (trend === "new") {
    return (
      <motion.span
        // key remounts on every "new" entry → spring fires fresh each time
        key="new"
        initial={{ scale: 0.55, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...BADGE_SPRING, delay: 0.08 }}
        aria-label="Bài hát mới vào bảng xếp hạng"
        className={cn(
          "inline-flex items-center gap-0.5 text-[9px] font-semibold tracking-wide",
          "leading-none rounded-full select-none px-1.5 py-0.5",
          "text-warning bg-warning/10 ring-1 ring-warning/25",
        )}
      >
        <Sparkles className="w-2 h-2" aria-hidden="true" />
        Mới
      </motion.span>
    );
  }

  if (trend === "same") {
    return (
      <span
        aria-label="Hạng không thay đổi"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-muted-foreground/45"
      >
        <Minus size={9} strokeWidth={2} aria-hidden="true" />
      </span>
    );
  }

  const isUp = trend === "up";

  return (
    <motion.span
      // key={rankDelta} → remounts whenever delta value changes,
      // firing the spring "haptic" pulse once per rank-change event.
      key={rankDelta}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ ...BADGE_SPRING, delay: 0.1 }}
      aria-label={`Hạng ${isUp ? "tăng" : "giảm"} ${Math.abs(rankDelta)}`}
      className={cn(
        "inline-flex items-center gap-[2px] text-[10px] font-bold font-mono leading-none",
        "select-none px-1.5 py-[2px] rounded-full",
        isUp
          ? "text-success bg-success/10"
          : "text-destructive bg-destructive/10",
      )}
    >
      {isUp ? (
        <TrendingUp size={7} strokeWidth={3} aria-hidden="true" />
      ) : (
        <TrendingDown size={7} strokeWidth={3} aria-hidden="true" />
      )}
      {Math.abs(rankDelta)}
    </motion.span>
  );
});
RankBadge.displayName = "RankBadge";

// ─────────────────────────────────────────────────────────────────────────────
// PLAY COUNT — shows 24h score (unique listeners) instead of all-time playCount
// Falls back to playCount if score is absent (e.g. fallback tracks score = 0)
// Label updated to "24h" to set correct user expectation.
// ─────────────────────────────────────────────────────────────────────────────

const PlayCount = memo(
  ({ score, playCount }: { score: number; playCount: number }) => {
    // Prefer score (24h realtime) when non-zero; fallback to all-time playCount
    const display = score > 0 ? score : playCount;
    const label = score > 0 ? "24h" : "lượt";

    return (
      <div className="hidden sm:flex flex-col items-end gap-[2px]">
        <span className="text-xs font-mono font-semibold tabular-nums leading-none text-foreground/80">
          {fmtCount(display)}
        </span>
        <span className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground/70 leading-none">
          {label}
        </span>
      </div>
    );
  },
);
PlayCount.displayName = "PlayCount";

// ─────────────────────────────────────────────────────────────────────────────
// PROPS
//
// track: RankedTrack (superset of ChartTrack — includes rank/trend/rankDelta/score)
// rankBadge: pre-built badge node from TopFeaturedTracks (optional override).
//   When provided, ChartItem renders it directly and skips internal RankBadge.
//   Keeps ChartItem usable standalone (no rankBadge = renders own badge).
// ─────────────────────────────────────────────────────────────────────────────

export interface ChartItemProps {
  track: RankedTrack;
  rank: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART ITEM — MAIN
// ─────────────────────────────────────────────────────────────────────────────

export const ChartItem = memo(({ track, rank }: ChartItemProps) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { currentTrackId, isPlaying } = useSelector(selectPlayer);

  const [isLoadingPlay, setIsLoadingPlay] = useState(false);
  const isCurrentTrack = currentTrackId === track._id;
  const isActivePlaying = isCurrentTrack && isPlaying;

  const cfg = getRankCfg(rank);
  const isTop3 = rank <= 3;
  const rowBg = isActivePlaying ? cfg.rowActive : cfg.rowIdle;
  const { loadingState } = useSelector(selectPlayer);

  const isGlobalLoading =
    loadingState === "loading" || loadingState === "buffering";

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handlePlayPause = useCallback(
    async (e: React.MouseEvent | React.KeyboardEvent) => {
      e.stopPropagation();
      if (isLoadingPlay) return;

      if (isCurrentTrack) {
        dispatch(setIsPlaying(!isPlaying));
        return;
      }

      setIsLoadingPlay(true);
      try {
        // playerSlice v2 signature: { trackIds, initialMetadata, startIndex }
        dispatch(
          setQueue({
            trackIds: [track._id],
            initialMetadata: [track], // Chèn data trả từ search.service.ts
            startIndex: 0,
            isShuffling: false,
            source: {
              id: track._id,
              type: "chart",
              title: track.title,
            },
          }),
        );
        dispatch(setIsPlaying(true));
      } catch (err) {
        handleError(err, "Không thể phát nhạc. Hãy thử lại.");
      } finally {
        setIsLoadingPlay(false);
      }
    },
    [isLoadingPlay, isCurrentTrack, dispatch, isPlaying, track],
  );
  const { openTrackSheet } = useContextSheet();

  const handleMore = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      openTrackSheet(track);
    },
    [track, openTrackSheet],
  );
  const handleGoToAlbum = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (track.album?.slug) navigate(`/albums/${track.album.slug}`);
    },
    [track.album?.slug, navigate],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handlePlayPause(e);
      }
    },
    [handlePlayPause],
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div
      role="row"
      tabIndex={0}
      aria-label={`${isActivePlaying ? "Tạm dừng" : "Phát"}: ${track.title} – ${track.artist?.name ?? "Ẩn danh"}`}
      aria-pressed={isActivePlaying}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative flex items-center rounded-xl cursor-pointer select-none gap-2 md:gap-3",
        "border border-transparent hover:border-border/50",
        "overflow-hidden transition-colors duration-150 motion-reduce:transition-none outline-none",
        "focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring)/0.5)] focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        rowBg,
        isCurrentTrack && "border-primary/25",
        isTop3 && cfg.accent,
      )}
    >
      {/* Top-3 shimmer */}
      {isTop3 && cfg.shimmer && (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 pointer-events-none bg-linear-to-r rounded-xl",
            cfg.shimmer,
          )}
        />
      )}

      {/* ── RANK column ── */}
      <div className="relative z-10 w-[52px] shrink-0 flex flex-col items-center justify-center gap-[4px] py-3 pl-3 pr-1">
        <div
          className={cn(
            "flex items-center justify-center w-[22px] h-[26px]",
            "leading-none tabular-nums transition-all duration-200",
            !isActivePlaying && cfg.numSize,
            !isActivePlaying && cfg.numColor,
            !isActivePlaying && cfg.numGlow,
          )}
        >
          {isActivePlaying ? (
            <EqualizerBars active color="primary" bars={3} />
          ) : (
            rank
          )}
        </div>

        <RankBadge trend={track.trend} rankDelta={track.rankDelta} />
      </div>

      <LazyImage
        src={track.coverImage}
        alt={track.title}
        isActive={isCurrentTrack}
        isLoading={isGlobalLoading}
        isCurrentPlaying={isActivePlaying}
        onClick={handlePlayPause}
        className="size-11 sm:size-12 rounded-lg"
      />

      <div className="min-w-0 flex-1 overflow-hidden">
        {isCurrentTrack ? (
          <TrackTitleMarquee
            id={track._id}
            title={track.title}
            mainArtist={track.artist}
            featuringArtists={track.featuringArtists}
            className="text-sm"
            artistClassName="text-xs"
          />
        ) : (
          <>
            <Link
              to={`/tracks/${track._id}`}
              title={track.title}
              className={cn(
                "block max-w-full truncate",
                "text-sm font-medium leading-snug mb-0.5",
                "text-foreground/90",
                "group-hover:text-foreground",
                "transition-colors duration-100 motion-reduce:transition-none",
              )}
            >
              {track.title}
            </Link>

            <div className="min-w-0 overflow-hidden">
              <ArtistDisplay
                mainArtist={track.artist}
                featuringArtists={track.featuringArtists}
                className={cn(
                  "block truncate",
                  "text-xs text-muted-foreground",
                  "hover:text-foreground hover:underline underline-offset-2",
                  "transition-colors duration-100 motion-reduce:transition-none",
                )}
              />
            </div>
          </>
        )}
      </div>

      {/* ── ALBUM (lg+ column) ── */}
      {track.album?.title ? (
        <button
          type="button"
          onClick={handleGoToAlbum}
          aria-label={`Đi đến album: ${track.album.title}`}
          className={cn(
            "relative z-10 hidden lg:block w-[172px] xl:w-[208px] shrink-0 px-4",
            "text-xs truncate text-left",
            "text-muted-foreground/80",
            "hover:text-foreground hover:underline underline-offset-2",
            "transition-colors duration-150",
            "focus-visible:outline-none focus-visible:underline",
          )}
        >
          {track.album.title}
        </button>
      ) : (
        <div
          aria-hidden="true"
          className="hidden lg:block w-[172px] xl:w-[208px] shrink-0"
        />
      )}

      {/* ── META + ACTIONS ── */}
      <div className="relative z-10 flex items-center justify-end pr-1 shrink-0 gap-3 min-w-[52px] md:min-w-[120px]">
        {/* 24h score if available, else total playCount */}
        <PlayCount
          score={track.score ?? 0}
          playCount={track.playCount ?? 0}
        />
        <span className="text-xs font-mono tabular-nums w-10 text-right text-muted-foreground/80 leading-none">
          {formatDuration(track.duration)}
        </span>
      </div>
      {/* Actions */}
      <button
        tabIndex={-1}
        aria-label={`Tùy chọn cho ${track.title}`}
        data-no-row-click=""
        className={cn(
          "relative z-10 flex items-center justify-center size-8 mr-2 shrink-0 rounded-full",
          "text-muted-foreground hover:text-foreground",
          "hover:bg-muted/70",
          "transition-all duration-150 motion-reduce:transition-none",
          "opacity-100 md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
        )}
        onClick={handleMore}
      >
        <EllipsisVertical width={14} height={14} />
      </button>
    </div>
  );
});

ChartItem.displayName = "ChartItem";
export default ChartItem;
