"use client";

import { useCallback, useMemo, memo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Play, Pause, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IAlbum } from "..";
import { AlbumLikeButton } from "@/features/interaction/components/LikeButton";
import { useAlbumPlayback } from "@/features/player/hooks/useAlbumPlayback";
import {
  PremiumMusicVisualizer,
  WaveformBars,
} from "@/components/MusicVisualizer";
import { useIsMobile } from "@/components/ui/use-mobile";

const TYPE_BADGE: Record<string, string> = {
  album: "Album",
  single: "Single",
  ep: "EP",
  compilation: "Tuyển tập",
};

interface PublicAlbumCardProps {
  album: IAlbum;
  className?: string;
}

const PublicAlbumCard = memo<PublicAlbumCardProps>(
  function PublicAlbumCard({ album, className }) {
    const navigate = useNavigate();
    const isMobile = useIsMobile();

    const {
      togglePlayAlbum,
      isThisAlbumActive,
      isThisAlbumPlaying,
      isFetching,
    } = useAlbumPlayback(album);

    const releaseYear = useMemo(
      () => album.releaseYear || new Date().getFullYear(),
      [album.releaseYear],
    );

    const artistObj =
      typeof album.artist === "object" && album.artist !== null
        ? album.artist
        : null;
    const artistName = artistObj?.name || "";
    const artistSlug = artistObj?.slug || artistObj?._id || "";
    const typeLabel = TYPE_BADGE[album.type ?? "album"] || "Album";

    const handleNavigate = useCallback(() => {
      navigate(`/albums/${album.slug || album._id}`);
    }, [navigate, album.slug, album._id]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNavigate();
        }
      },
      [handleNavigate],
    );

    const stopProp = useCallback(
      (e: React.MouseEvent) => e.stopPropagation(),
      [],
    );

    return (
      <article
        onClick={handleNavigate}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="article"
        aria-label={`Đĩa nhạc ${album.title}`}
        className={cn(
          "group cursor-pointer flex flex-col gap-3 relative",
          "album-card !overflow-visible p-2 rounded-2xl border border-transparent transition-all duration-300",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          !isMobile &&
            "hover:bg-surface-1/85 hover:border-border/60 hover:shadow-raised",
          isThisAlbumActive && "bg-primary/[0.06] border-primary/25 shadow-brand",
          className,
        )}
      >
        {/* Artwork */}
        <div
          className={cn(
            "relative aspect-square overflow-hidden rounded-2xl transition-all duration-500",
            "bg-surface-2 border border-border/60 shadow-raised group-hover:shadow-floating",
            isThisAlbumActive
              ? "ring-2 ring-primary shadow-brand"
              : "ring-1 ring-border/40",
          )}
        >
          <ImageWithFallback
            src={album.coverImage}
            alt={album.title}
            className={cn(
              "img-cover transition-transform duration-700",
              !isMobile && "group-hover:scale-105",
              isThisAlbumPlaying && "blur-[2px] opacity-70 scale-105",
            )}
          />

          <AnimatePresence>
            {isThisAlbumActive && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 h-full flex items-center justify-center z-20 pointer-events-none bg-media-bg/35 backdrop-blur-[2px]"
              >
                <PremiumMusicVisualizer
                  active={isThisAlbumPlaying}
                  size="md"
                  barCount={10}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 bg-gradient-to-t from-media-bg/70 via-media-bg/10 to-transparent opacity-55 transition-opacity",
              !isMobile && "group-hover:opacity-80",
            )}
          />

          {/* Type Badge */}
          <span className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-media-bg/70 border border-media-border/20 text-media-fg backdrop-blur-sm">
            {typeLabel}
          </span>

          {/* Like Button */}
          <div className="absolute top-2 right-2 z-20 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
            <AlbumLikeButton id={album._id} variant="card" />
          </div>

          {/* Play Button */}
          <div
            className={cn(
              "absolute right-2.5 bottom-2.5 z-20 transition-all duration-300 ease-out",
              isThisAlbumActive || isFetching
                ? "translate-y-0 opacity-100 scale-100"
                : isMobile
                  ? "hidden"
                  : "translate-y-2 scale-90 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-hover:scale-100 md:group-focus-within:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:scale-100",
            )}
          >
            <button
              type="button"
              onClick={(e) => togglePlayAlbum(e)}
              disabled={isFetching}
              aria-label={
                isThisAlbumPlaying
                  ? `Tạm dừng ${album.title}`
                  : `Phát album ${album.title}`
              }
              className={cn(
                "control-btn control-btn--primary size-11 sm:size-12 shadow-brand",
                isThisAlbumActive && "bg-primary text-primary-foreground",
              )}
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
                ) : isThisAlbumPlaying ? (
                  <motion.div
                    key="pause"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                  >
                    <Pause className="size-5 fill-current" aria-hidden="true" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="play"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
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

          {isFetching && (
            <div className="absolute inset-0 rounded-2xl ring-2 ring-primary animate-glow-pulse pointer-events-none" />
          )}
        </div>

        {/* Info Section */}
        <div className="px-1 flex flex-col gap-1 min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h3
              className={cn(
                "font-display font-bold text-sm sm:text-[15px] truncate transition-colors duration-200 flex-1",
                isThisAlbumActive
                  ? "text-primary"
                  : "text-foreground group-hover:text-primary",
              )}
            >
              {album.title}
            </h3>

            {isThisAlbumActive && (
              <WaveformBars active={isThisAlbumPlaying} bars={3} />
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
            {artistName && artistSlug ? (
              <Link
                to={`/artists/${artistSlug}`}
                onClick={stopProp}
                className="hover:text-primary hover:underline transition-colors truncate"
              >
                {artistName}
              </Link>
            ) : (
              <span className="truncate italic opacity-70">Nghệ sĩ ẩn danh</span>
            )}
            <span className="text-[10px] opacity-40 shrink-0">•</span>
            <span className="font-mono tabular-nums shrink-0">{releaseYear}</span>
          </div>
        </div>
      </article>
    );
  },
  (p, n) =>
    p.album._id === n.album._id &&
    p.album.coverImage === n.album.coverImage &&
    p.album.title === n.album.title &&
    p.album.type === n.album.type,
);

export default PublicAlbumCard;
