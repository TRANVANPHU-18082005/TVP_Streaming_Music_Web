import React, { memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Music2,
  CheckCircle2,
  Play,
  Pause,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";

import { FollowButton } from "@/features/interaction";
import { IArtist } from "../types";
import { useArtistPlayback } from "@/features/player/hooks/useArtistPlayback";
import { useIsMobile } from "@/components/ui/use-mobile";
import {
  PremiumMusicVisualizer,
  WaveformBars,
} from "@/components/MusicVisualizer";

const CARD_HOVER = {
  whileHover: { y: -5, scale: 1.005 },
  transition: {
    type: "spring" as const,
    stiffness: 320,
    damping: 22,
  },
} as const;

function formatNumber(n = 0): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

interface PublicArtistCardProps {
  artist: IArtist;
  variant?: "default" | "compact";
  className?: string;
}

interface ArtistImageProps {
  src: string | undefined;
  alt: string;
  isActive: boolean;
  isPlaying: boolean;
  isFetching: boolean;
  onPlay: (e: React.MouseEvent) => void;
  isMobile: boolean;
}

const ArtistImage = memo(
  ({
    src,
    alt,
    isActive,
    isPlaying,
    isFetching,
    onPlay,
    isMobile,
  }: ArtistImageProps) => (
    <div className="relative aspect-square overflow-hidden bg-surface-2 shrink-0">
      <ImageWithFallback
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={cn(
          "h-full w-full object-cover transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.06]",
          isPlaying && "blur-[2px] opacity-70 scale-105",
        )}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-media-bg/60 via-media-bg/10 to-transparent opacity-25 group-hover:opacity-100 transition-opacity duration-400"
      />

      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute inset-0 h-full flex items-center justify-center z-20 pointer-events-none bg-media-bg/35 backdrop-blur-[2px]"
          >
            <PremiumMusicVisualizer
              active={isPlaying}
              size="md"
              barCount={10}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          "absolute right-2 bottom-3 md:right-3 z-20 transition-all duration-300 ease-out",
          isActive || isFetching
            ? "translate-y-0 opacity-100 scale-100"
            : isMobile
              ? "hidden"
              : "translate-y-3 scale-90 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-hover:scale-100 md:group-focus-within:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:scale-100",
        )}
      >
        <button
          type="button"
          onClick={onPlay}
          disabled={isFetching}
          aria-label={isPlaying ? `Tạm dừng ${alt}` : `Phát nhạc của ${alt}`}
          className={cn(
            "control-btn control-btn--primary size-11 sm:size-12 shadow-brand",
            isActive && "bg-primary text-primary-foreground",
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
            ) : isPlaying ? (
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
        <div className="absolute inset-0 rounded-xl ring-2 ring-primary animate-glow-pulse pointer-events-none" />
      )}
    </div>
  ),
);
ArtistImage.displayName = "ArtistImage";

interface ArtistInfoProps {
  artist: IArtist;
  variant: "default" | "compact";
  isActive: boolean;
  isPlaying: boolean;
}

const ArtistInfo = memo(
  ({ artist, variant, isActive, isPlaying }: ArtistInfoProps) => (
    <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-2.5 sm:gap-3">
      <div className="space-y-1 sm:space-y-1.5 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <h3
            className={cn(
              "font-display font-bold text-base sm:text-[17px] truncate leading-tight flex-1",
              "transition-colors duration-200",
              isActive
                ? "text-primary"
                : "text-foreground group-hover:text-primary",
            )}
          >
            {artist.name}
          </h3>
          {artist.isVerified && (
            <CheckCircle2
              className="size-3.5 sm:size-[18px] text-info shrink-0"
              aria-label="Nghệ sĩ đã xác minh"
              role="img"
            />
          )}
          {isActive && <WaveformBars active={isPlaying} bars={3} />}
        </div>

        <div className="flex items-center gap-2 text-[11px] sm:text-[12px] font-medium text-muted-foreground min-w-0">
          <span className="flex items-center gap-1 shrink-0 font-mono tabular-nums">
            <Users className="size-3 sm:size-3.5" aria-hidden="true" />
            <span>{formatNumber(artist.totalFollowers)}</span>
          </span>
          <span
            className="hidden sm:block size-[3px] rounded-full bg-muted-foreground/40 shrink-0"
            aria-hidden="true"
          />
          <span className="hidden sm:flex items-center gap-1 truncate font-mono tabular-nums">
            <Music2 className="size-3 sm:size-3.5 shrink-0" aria-hidden="true" />
            <span>{formatNumber(artist.totalTracks || 0)}</span>
            <span className="font-sans">bài</span>
          </span>
        </div>

        {variant === "default" && artist.bio && (
          <p
            title={artist.bio}
            className="hidden md:block text-[12.5px] text-muted-foreground/80 line-clamp-2 leading-relaxed mt-1"
          >
            {artist.bio}
          </p>
        )}
      </div>

      <div className="mt-auto">
        <FollowButton artistId={artist._id} />
      </div>
    </div>
  ),
);
ArtistInfo.displayName = "ArtistInfo";

const PublicArtistCard: React.FC<PublicArtistCardProps> = ({
  artist,
  variant = "default",
  className,
}) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const {
    togglePlayArtist,
    isThisArtistActive,
    isThisArtistPlaying,
    isFetching,
  } = useArtistPlayback(artist);

  const handleNavigate = useCallback(() => {
    navigate(`/artists/${artist.slug || artist._id}`);
  }, [navigate, artist.slug, artist._id]);

  const handlePlay = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      togglePlayArtist(e);
    },
    [togglePlayArtist],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleNavigate();
      }
    },
    [handleNavigate],
  );

  return (
    <motion.article
      {...(isMobile ? {} : CARD_HOVER)}
      onClick={handleNavigate}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="article"
      aria-label={`Nghệ sĩ ${artist.name}`}
      className={cn(
        "group relative flex flex-col bg-card rounded-2xl overflow-hidden",
        "h-full cursor-pointer",
        "border border-border/70 hover:border-primary/35",
        "shadow-raised hover:shadow-floating",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        "transition-[border-color,box-shadow] duration-400",
        isThisArtistActive && "bg-primary/[0.06] border-primary/25 shadow-brand",
        className,
      )}
    >
      <ArtistImage
        src={artist.avatar || artist.coverImage}
        alt={artist.name}
        isActive={isThisArtistActive}
        isPlaying={isThisArtistPlaying}
        isFetching={isFetching}
        onPlay={handlePlay}
        isMobile={isMobile}
      />
      <ArtistInfo
        artist={artist}
        variant={variant}
        isActive={isThisArtistActive}
        isPlaying={isThisArtistPlaying}
      />
    </motion.article>
  );
};

export default memo(PublicArtistCard);
