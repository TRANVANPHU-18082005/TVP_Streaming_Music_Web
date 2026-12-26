import React, { memo, useCallback } from "react";
import { Link } from "react-router-dom";
import { EllipsisVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/utils/track-helper";
import { ITrack } from "@/features/track/types";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import { TrackTitleMarquee } from "@/features/player/components/TrackTitleMarquee";
import { TrackLikeButton } from "@/features/interaction/components/LikeButton";
import { useAppSelector } from "@/store/hooks";
import { prefersReducedMotion } from "@/utils/playerLayout";

import TrackRowShell from "./TrackRowShell";
import PlayCell from "./PlayCell";
import LazyImage from "./LazyImage";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface TrackRowProps {
  track: ITrack;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  isSelected?: boolean;
  onPlay: (e?: React.MouseEvent) => void;
  onSelect?: (id: string, mode: "single" | "range" | "toggle") => void;
  onContextMenu?: (track: ITrack) => void;
  onNavigate?: (direction: "up" | "down") => void;
  animationDelay?: number;
  style?: React.CSSProperties;
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom areEqual — prevents re-renders from unrelated parent state
// ─────────────────────────────────────────────────────────────────────────────

function trackRowAreEqual(prev: TrackRowProps, next: TrackRowProps): boolean {
  return (
    prev.track._id === next.track._id &&
    prev.track.title === next.track.title &&
    prev.track.coverImage === next.track.coverImage &&
    prev.index === next.index &&
    prev.isActive === next.isActive &&
    prev.isPlaying === next.isPlaying &&
    prev.isSelected === next.isSelected &&
    prev.onPlay === next.onPlay &&
    prev.onSelect === next.onSelect &&
    prev.onContextMenu === next.onContextMenu &&
    prev.onNavigate === next.onNavigate &&
    prev.animationDelay === next.animationDelay &&
    prev.style?.transform === next.style?.transform &&
    prev.style?.height === next.style?.height
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TrackRow — main export
// ─────────────────────────────────────────────────────────────────────────────

export const TrackRow = memo(
  ({
    track,
    index,
    isActive,
    isPlaying,
    isSelected = false,
    onPlay,
    onSelect,
    onContextMenu,
    onNavigate,
    animationDelay = 0,
    style,
  }: TrackRowProps) => {
    const isTrackLoading = useAppSelector(
      (s) =>
        isActive &&
        (s.player.loadingState === "loading" ||
          s.player.loadingState === "buffering"),
    );

    const handlePlayClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onPlay?.(e);
      },
      [onPlay],
    );

    const handleMore = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onContextMenu?.(track);
      },
      [track, onContextMenu],
    );

    const artistName =
      typeof track.artist === "string"
        ? track.artist
        : track.artist?.name ?? "Nghệ sĩ";

    const center = (
      <>
        <LazyImage
          src={track.coverImage}
          alt={track.title}
          isActive={isActive}
          isLoading={isTrackLoading}
          isCurrentPlaying={isPlaying && isActive}
          onClick={handlePlayClick}
        />

        <div className="min-w-0 flex-1 overflow-hidden">
          {isActive ? (
            <TrackTitleMarquee
              id={track._id}
              title={track.title}
              mainArtist={track.artist}
              featuringArtists={track.featuringArtists}
              className="text-sm font-semibold text-primary"
              artistClassName="text-xs text-muted-foreground"
            />
          ) : (
            <>
              <Link
                to={`/tracks/${track._id}`}
                title={track.title}
                onClick={(e) => e.stopPropagation()}
                data-no-row-click=""
                className={cn(
                  "block max-w-full truncate",
                  "text-sm font-medium leading-snug mb-0.5",
                  "text-foreground hover:text-primary",
                  !prefersReducedMotion && "transition-colors duration-100",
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
                    !prefersReducedMotion && "transition-colors duration-100",
                  )}
                />
              </div>
            </>
          )}
        </div>
      </>
    );

    const albumNode = track.album?.slug ? (
      <Link
        to={`/albums/${track.album.slug}`}
        title={track.album.title}
        tabIndex={-1}
        className={cn(
          "block truncate max-w-full",
          "text-xs text-muted-foreground",
          "hover:text-foreground hover:underline underline-offset-2",
          !prefersReducedMotion && "transition-colors duration-100",
        )}
        onClick={(e) => e.stopPropagation()}
        data-no-row-click=""
      >
        {track.album.title}
      </Link>
    ) : (
      <span className="text-xs text-muted-foreground/70 italic">Single</span>
    );

    const actionsNode = onContextMenu ? (
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Tùy chọn cho ${track.title}`}
        data-no-row-click=""
        className={cn(
          "flex items-center justify-center size-8 rounded-full",
          "text-muted-foreground hover:text-foreground",
          "hover:bg-surface-3/80",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          !prefersReducedMotion && "transition-colors duration-100",
        )}
        onClick={handleMore}
      >
        <EllipsisVertical className="size-4" aria-hidden="true" />
      </button>
    ) : null;

    const durationNode = (
      <>
        <TrackLikeButton
          id={track._id}
          className="p-1.5 hover:bg-surface-3/70 transition-colors"
        />
        <span className="font-mono text-xs tabular-nums text-muted-foreground font-medium w-10 text-right">
          {formatDuration(track.duration)}
        </span>
      </>
    );

    return (
      <TrackRowShell
        id={track._id}
        ariaLabel={`${track.title} - ${artistName}, ${formatDuration(track.duration)}`}
        index={index}
        isActive={isActive}
        isPlaying={isPlaying}
        isSelected={isSelected}
        onPlay={onPlay}
        onSelect={onSelect}
        onContextMenu={onContextMenu ? () => onContextMenu(track) : undefined}
        onNavigate={(dir) => onNavigate?.(dir)}
        animationDelay={animationDelay}
        style={style}
        left={
          <PlayCell
            index={index}
            isActive={isActive}
            isPlaying={isPlaying}
            onPlay={onPlay}
          />
        }
        center={center}
        album={albumNode}
        actions={actionsNode}
        duration={durationNode}
      />
    );
  },
  trackRowAreEqual,
);

TrackRow.displayName = "TrackRow";
export default TrackRow;
