import React from "react";
import { motion } from "framer-motion";
import { MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/utils/track-helper";
import PlayCell from "@/features/track/components/PlayCell";
import LazyImage from "@/features/track/components/LazyImage";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import { ITrack } from "@/features/track";
import { fadeUp, SPRING_MEDIUM } from "../types";

export interface TrackRowProps {
  track: ITrack;
  index: number;
  isCurrentPlaying: boolean;
  isActive: boolean;
  isLoadingThis: boolean;
  onPlay: (e?: React.MouseEvent) => void;
  onMore: (e: React.MouseEvent) => void;
  highlightHtml?: string;
}

const SearchTrackRow = React.memo(
  ({
    track,
    index,
    isCurrentPlaying,
    isActive,
    isLoadingThis,
    onPlay,
    onMore,
    highlightHtml,
  }: TrackRowProps) => {
    return (
      <motion.div
        custom={index}
        variants={fadeUp}
        onClick={onPlay}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onPlay();
          }
        }}
        className={cn(
          "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer",
          "border border-transparent transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "bg-primary/10 border-primary/20 hover:bg-primary/15"
            : "hover:bg-surface-2/80",
        )}
      >
        {isCurrentPlaying && (
          <motion.div
            layoutId="search-track-accent"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-7 bg-primary rounded-r-full"
            transition={SPRING_MEDIUM}
          />
        )}

        <div className="w-6 shrink-0 flex justify-center items-center">
          <PlayCell
            index={index}
            isActive={isActive}
            isPlaying={isCurrentPlaying}
            onPlay={onPlay}
          />
        </div>

        <LazyImage
          src={track.coverImage}
          alt={track.title}
          isActive={isActive}
          isCurrentPlaying={isCurrentPlaying}
          isLoading={isLoadingThis}
          onClick={onPlay}
        />

        <div className="flex-1 min-w-0">
          <Link
            to={`/tracks/${track._id}`}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "block text-sm font-bold truncate leading-tight transition-colors hover:underline",
              isActive
                ? "text-primary"
                : "text-foreground group-hover:text-primary",
            )}
            dangerouslySetInnerHTML={{ __html: highlightHtml || track.title }}
          />
          <div onClick={(e) => e.stopPropagation()} className="min-w-0">
            <ArtistDisplay
              mainArtist={track.artist}
              featuringArtists={track.featuringArtists}
              className="text-xs flex gap-1 items-center text-muted-foreground mt-0.5 truncate max-w-[240px]"
            />
          </div>
        </div>

        {track.album?.slug ? (
          <Link
            to={`/albums/${track.album.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="hidden md:block text-xs text-muted-foreground hover:text-foreground hover:underline truncate max-w-[150px] shrink-0 px-3 transition-colors"
          >
            {track.album.title || "Single"}
          </Link>
        ) : (
          <span className="hidden md:block text-xs text-muted-foreground/70 truncate max-w-[150px] shrink-0 px-3">
            Single
          </span>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:block text-xs font-mono text-muted-foreground tabular-nums">
            {formatDuration(track.duration ?? 0)}
          </span>
          <button
            type="button"
            aria-label="Tùy chọn bài hát"
            onClick={onMore}
            className="opacity-100 md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity p-1.5 rounded-full text-muted-foreground hover:bg-surface-2 hover:text-primary"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    );
  },
);

SearchTrackRow.displayName = "SearchTrackRow";
export default SearchTrackRow;
