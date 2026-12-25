"use client";

import { memo, useMemo, useCallback } from "react";
import { TrendingUp, Play, Pause, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IGenre } from "../types";
import { useGenrePlayback } from "@/features/player/hooks/useGenrePlayback";
import {
  PremiumMusicVisualizer,
  WaveformBars,
} from "@/components/MusicVisualizer";
import { useIsMobile } from "@/components/ui/use-mobile";

interface GenreCardProps {
  genre: IGenre;
  className?: string;
  size?: "md" | "lg";
}

export const GenreCard = memo<GenreCardProps>(
  function GenreCard({ genre, className, size = "md" }) {
    const {
      togglePlayGenre,
      isThisGenreActive,
      isThisGenrePlaying,
      isFetching,
    } = useGenrePlayback(genre);
    const isMobile = useIsMobile();

    const moodColorStyle = useMemo(() => {
      const style: React.CSSProperties & { "--local-shadow-color"?: string } = {
        "--local-shadow-color": genre.color || "var(--primary)",
        ...(genre.gradient
          ? { background: genre.gradient }
          : { backgroundColor: genre.color || "hsl(var(--surface-2))" }),
      };
      return style;
    }, [genre.color, genre.gradient]);

    const handleQuickPlay = useCallback(
      (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        togglePlayGenre();
      },
      [togglePlayGenre],
    );

    return (
      <article
        className={cn(
          "group cursor-pointer flex flex-col gap-3 relative",
          "genre-card !overflow-visible p-2 rounded-2xl border border-transparent transition-all duration-300",
          !isMobile && "hover:bg-surface-1/80 hover:border-border/60",
          isThisGenreActive && "bg-primary/[0.06] border-primary/25 shadow-raised",
          className,
        )}
      >
        <Link
          to={`/genres/${genre.slug}`}
          className={cn(
            "genre-card block aspect-square relative isolate overflow-hidden rounded-2xl transition-all duration-500 bg-media-bg",
            isThisGenreActive
              ? "ring-2 ring-primary shadow-brand"
              : "ring-1 ring-border/50",
          )}
          style={moodColorStyle}
        >
          <ImageWithFallback
            src={genre.image}
            alt={genre.name}
            className={cn(
              "img-cover transition-transform duration-700",
              !isMobile && "group-hover:scale-105",
              isThisGenrePlaying && "blur-[2px] opacity-70 scale-105",
            )}
          />

          <AnimatePresence>
            {isThisGenreActive && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 h-full flex items-center justify-center z-20 pointer-events-none bg-media-bg/35 backdrop-blur-[2px]"
              >
                <PremiumMusicVisualizer
                  active={isThisGenrePlaying}
                  size={size === "lg" ? "md" : "sm"}
                  barCount={size === "lg" ? 24 : 16}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className={cn(
              "absolute inset-0 bg-gradient-to-t from-media-bg/75 via-media-bg/15 to-transparent opacity-60 transition-opacity",
              !isMobile && "group-hover:opacity-80",
            )}
          />

          {genre.isTrending && (
            <div className="absolute top-2.5 left-2.5 z-20">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-overlay/75 backdrop-blur-md text-[10px] font-bold text-media-fg border border-media-border/40">
                <TrendingUp className="size-3 text-warning" aria-hidden="true" />
                HOT
              </span>
            </div>
          )}

          <div
            className={cn(
              "absolute right-2.5 bottom-2.5 sm:right-3 sm:bottom-3 z-20 transition-all duration-300 ease-out",
              isThisGenreActive || isFetching
                ? "translate-y-0 opacity-100 scale-100"
                : isMobile
                  ? "hidden"
                  : "translate-y-3 opacity-0 scale-90 group-hover:translate-y-0 group-hover:opacity-100 group-hover:scale-100",
            )}
          >
            <button
              type="button"
              onClick={handleQuickPlay}
              disabled={isFetching}
              aria-label={
                isThisGenrePlaying
                  ? `Tạm dừng ${genre.name}`
                  : `Phát ${genre.name}`
              }
              className={cn(
                "control-btn control-btn--primary size-11 sm:size-12 shadow-brand",
                isThisGenreActive && "bg-primary text-primary-foreground",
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
                ) : isThisGenrePlaying ? (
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
                    <Play className="size-5 ml-0.5 fill-current" aria-hidden="true" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          </div>

          {isFetching && (
            <div className="absolute inset-0 rounded-2xl ring-2 ring-primary animate-glow-pulse pointer-events-none" />
          )}
        </Link>

        <div className="px-1 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h3
              className={cn(
                "font-display text-track-title font-bold truncate transition-colors duration-200 flex-1",
                isThisGenreActive
                  ? "text-primary"
                  : "text-foreground group-hover:text-primary",
              )}
            >
              {genre.name}
            </h3>

            {isThisGenreActive && (
              <WaveformBars
                active={isThisGenrePlaying}
                bars={3}
                color="primary"
              />
            )}
          </div>

          <div className="flex items-center gap-1.5 text-track-meta truncate">
            {genre.color && (
              <span
                className="size-2 rounded-full shrink-0 border border-border/60"
                style={{ backgroundColor: genre.color }}
                aria-hidden="true"
              />
            )}
            {genre.description ? (
              <span className="truncate">{genre.description}</span>
            ) : (
              <span className="font-mono tabular-nums text-duration">
                {(genre.trackCount ?? 0).toLocaleString("vi-VN")} bài hát
              </span>
            )}
          </div>
        </div>
      </article>
    );
  },
  (p, n) =>
    p.genre._id === n.genre._id &&
    p.genre.slug === n.genre.slug &&
    p.genre.image === n.genre.image &&
    p.genre.name === n.genre.name &&
    p.genre.description === n.genre.description &&
    p.genre.color === n.genre.color &&
    p.genre.gradient === n.genre.gradient &&
    p.genre.isTrending === n.genre.isTrending &&
    p.genre.trackCount === n.genre.trackCount &&
    p.size === n.size,
);

export default GenreCard;
