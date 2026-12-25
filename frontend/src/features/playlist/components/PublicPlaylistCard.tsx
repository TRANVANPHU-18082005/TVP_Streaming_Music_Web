import { useCallback, memo } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Pause, ListMusic, Loader2, Lock, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IPlaylist } from "../types";
import { PlaylistLikeButton } from "@/features/interaction/components/LikeButton";
import { usePlaylistPlayback } from "@/features/player/hooks/usePlaylistPlayback";
import {
  PremiumMusicVisualizer,
  WaveformBars,
} from "@/components/MusicVisualizer";
import { useIsMobile } from "@/components/ui/use-mobile";

interface PublicPlaylistCardProps {
  playlist: IPlaylist;
  className?: string;
}

const PublicPlaylistCard = memo<PublicPlaylistCardProps>(
  function PublicPlaylistCard({ playlist, className }) {
    const navigate = useNavigate();
    const isMobile = useIsMobile();

    const {
      togglePlayPlaylist,
      isThisPlaylistActive,
      isThisPlaylistPlaying,
      isFetching,
    } = usePlaylistPlayback(playlist);

    const handleNavigate = useCallback(() => {
      navigate(`/playlists/${playlist._id}`);
    }, [navigate, playlist._id]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNavigate();
        }
      },
      [handleNavigate],
    );

    const creatorName = playlist.isSystem
      ? "TVP Music"
      : playlist.user?.fullName || "Ẩn danh";

    return (
      <article
        onClick={handleNavigate}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`Mở playlist ${playlist.title || "danh sách phát"}`}
        className={cn(
          "group cursor-pointer flex flex-col gap-3 relative",
          "album-card !overflow-visible p-2 rounded-2xl border border-transparent transition-all duration-300",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          !isMobile &&
            "hover:bg-surface-1/85 hover:border-border/60 hover:shadow-raised",
          isThisPlaylistActive &&
            "bg-primary/[0.06] border-primary/25 shadow-brand",
          className,
        )}
      >
        {/* Artwork */}
        <div
          className={cn(
            "relative aspect-square overflow-hidden rounded-2xl transition-all duration-500",
            "bg-surface-2 border border-border/60 shadow-raised group-hover:shadow-floating",
            isThisPlaylistActive
              ? "ring-2 ring-primary shadow-brand"
              : "ring-1 ring-border/40",
          )}
        >
          {playlist.coverImage ? (
            <ImageWithFallback
              src={playlist.coverImage}
              alt={playlist.title}
              className={cn(
                "size-full object-cover transition-transform duration-700 ease-out",
                !isMobile && "group-hover:scale-105",
                isThisPlaylistPlaying && "blur-[2px] opacity-70 scale-105",
              )}
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-gradient-to-br from-surface-2 via-surface-1 to-accent">
              <ListMusic
                className="size-12 text-muted-foreground/30"
                aria-hidden="true"
              />
            </div>
          )}

          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 bg-gradient-to-t from-media-bg/70 via-media-bg/10 to-transparent opacity-55 transition-opacity",
              !isMobile && "group-hover:opacity-80",
            )}
          />

          {/* Top-left badges */}
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
            {playlist.isSystem && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-primary/85 text-primary-foreground backdrop-blur-sm border border-media-border/20">
                <Sparkles className="size-2.5" aria-hidden="true" />
                TVP Music
              </span>
            )}
            {playlist.visibility === "private" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-media-bg/75 text-media-fg backdrop-blur-sm border border-media-border/20">
                <Lock className="size-2.5" aria-hidden="true" />
                Riêng tư
              </span>
            )}
          </div>

          {/* Active visualizer */}
          <AnimatePresence>
            {isThisPlaylistActive && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 h-full flex items-center justify-center z-20 pointer-events-none bg-media-bg/35 backdrop-blur-[2px]"
              >
                <PremiumMusicVisualizer
                  active={isThisPlaylistPlaying}
                  size="md"
                  barCount={10}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Play button */}
          <div
            className={cn(
              "absolute right-2.5 bottom-2.5 z-30 transition-all duration-300 ease-out",
              isThisPlaylistActive || isFetching
                ? "translate-y-0 opacity-100 scale-100"
                : isMobile
                  ? "hidden"
                  : "translate-y-2 scale-90 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-hover:scale-100 md:group-focus-within:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:scale-100",
            )}
          >
            <button
              type="button"
              disabled={isFetching}
              onClick={(e) => togglePlayPlaylist(e)}
              className={cn(
                "control-btn control-btn--primary size-11 sm:size-12 shadow-brand",
                isThisPlaylistActive && "bg-primary text-primary-foreground",
              )}
              aria-label={
                isThisPlaylistPlaying
                  ? `Tạm dừng ${playlist.title}`
                  : `Phát playlist ${playlist.title}`
              }
              aria-pressed={isThisPlaylistPlaying}
            >
              <AnimatePresence mode="wait">
                {isFetching ? (
                  <motion.div
                    key="loader"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                  </motion.div>
                ) : isThisPlaylistPlaying ? (
                  <motion.div
                    key="pause"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.5 }}
                  >
                    <Pause className="size-5 fill-current" aria-hidden="true" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="play"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.5 }}
                  >
                    <Play
                      className="size-5 ml-0.5 fill-current"
                      aria-hidden="true"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          </div>

          {/* Like button */}
          <div className="absolute top-2 right-2 z-30 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
            <PlaylistLikeButton id={playlist._id} variant="card" />
          </div>
        </div>

        {/* Info */}
        <div className="flex flex-col gap-0.5 px-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3
              className={cn(
                "font-display text-sm font-bold truncate transition-colors duration-200 flex-1",
                isThisPlaylistActive
                  ? "text-primary"
                  : "text-foreground group-hover:text-primary",
              )}
            >
              {playlist.title}
            </h3>

            {isThisPlaylistActive && (
              <WaveformBars
                color="primary"
                active={isThisPlaylistPlaying}
                bars={3}
              />
            )}
          </div>

          <p className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
            <span className="truncate">{creatorName}</span>
            <span className="size-0.5 rounded-full bg-muted-foreground/50 shrink-0" />
            <span className="font-mono tabular-nums shrink-0">
              {playlist.totalTracks || 0} bài
            </span>
          </p>
        </div>
      </article>
    );
  },
  (p, n) =>
    p.playlist._id === n.playlist._id &&
    p.playlist.title === n.playlist.title &&
    p.playlist.coverImage === n.playlist.coverImage &&
    p.playlist.visibility === n.playlist.visibility &&
    p.playlist.totalTracks === n.playlist.totalTracks,
);

export default PublicPlaylistCard;
