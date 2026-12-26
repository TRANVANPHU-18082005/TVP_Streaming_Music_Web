import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MoreHorizontal,
  Play,
  SkipBack,
  SkipForward,
  Minimize2,
  X,
  Sparkles,
  Compass,
  History,
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { ForMeProgressBar } from "./ForMeProgressBar";
import { ForMeLyrics } from "./ForMeLyrics";
import { ForMeSheet } from "./ForMeSheet";
import { useImageColor } from "@/hooks/useImageColor";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { MarqueeContent, MarqueeText } from "@/features/player/components/MarqueeText";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import type { ITrack } from "@/features/track/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface FeedItemProps {
  track: ITrack;
  isPlaying: boolean;
  lyricsOpen: boolean;
  onTogglePlay: () => void;
  onToggleLyrics: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDismiss: () => void;
  trackIds: string[];
  onAppend: (tracks: ITrack[]) => void;
  relaxMode: boolean;
  controlsVisible: boolean;
  onToggleRelaxMode: () => void;
  onToggleControls: () => void;
}

export const FeedItem = ({
  track,
  isPlaying,
  lyricsOpen,
  onTogglePlay,
  onToggleLyrics,
  onPrev,
  onNext,
  onDismiss,
  trackIds,
  onAppend,
  relaxMode,
  controlsVisible,
  onToggleRelaxMode,
  onToggleControls,
}: FeedItemProps) => {
  const navigate = useNavigate();
  const { darkAccent } = useImageColor(track.coverImage);
  const accentColor = darkAccent || undefined;
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const artistSlug = typeof track.artist === "object" ? track.artist?.slug : undefined;
  const artistAvatar = typeof track.artist === "object" ? track.artist?.avatar : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden media-stage flex flex-col">
      {/* BACKGROUND */}
      <div
        className="absolute inset-0 z-0 scale-110 opacity-60"
        style={{
          backgroundImage: `url(${track.coverImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "blur(60px) saturate(1.5)",
        }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-media-bg/55 via-media-bg/45 to-media-bg/95" />

      {/* FULL SCREEN LYRICS (z-40) */}
      <AnimatePresence>
        {lyricsOpen && (
          <motion.div
            data-lyrics
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-media-bg/75 backdrop-blur-2xl pointer-events-auto overscroll-none"
            onClick={onToggleControls}
          >
            <ForMeLyrics track={track} isActive isPlaying={isPlaying} accentColor={accentColor} />

            <AnimatePresence>
              {controlsVisible && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLyrics();
                  }}
                  className="absolute right-4 top-[72px] z-50 flex h-10 w-10 items-center justify-center rounded-full media-control shadow-lg md:right-8"
                  aria-label="Đóng lời bài hát"
                >
                  <X className="h-5 w-5" />
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>



      {/* RELAX MODE EXIT BUTTON */}
      <AnimatePresence>
        {relaxMode && !lyricsOpen && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={onToggleRelaxMode}
            className="absolute right-4 md:right-8 top-[72px] z-50 flex h-10 w-10 items-center justify-center rounded-full media-control shadow-lg pointer-events-auto"
            aria-label="Thoát thư giãn"
          >
            <Minimize2 className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* FOREGROUND CONTENT */}
      <div className={cn("relative z-10 flex flex-1 flex-col px-4 pt-[110px] pb-6 md:px-12 md:pb-10 pointer-events-none w-full h-full transition-opacity duration-300",
        (lyricsOpen && !controlsVisible) ? "opacity-0" : "opacity-100"
      )}>

        {/* CENTER: COVER IMAGE & RELAX INFO */}
        <div className={cn("flex flex-1 items-center pointer-events-auto", relaxMode ? "flex-col justify-start pt-8 md:pt-16 gap-6" : "justify-center")}>
          <motion.button
            type="button"
            data-tour="for-me-flow-btn"
            aria-label={isPlaying ? "Tạm dừng" : "Phát"}
            animate={isPlaying ? { scale: 1 } : { scale: 0.95 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="group relative cursor-pointer outline-none"
            onClick={onTogglePlay}
          >
            <div className="absolute inset-0 scale-105 rounded-2xl bg-media-border/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-40" />
            <motion.div
              layout
              transition={{ type: "spring", bounce: 0.15, duration: 0.6 }}
              className={cn("relative overflow-hidden shadow-floating",
                 relaxMode 
                   ? "h-40 w-40 sm:h-48 sm:w-48 rounded-full ring-1 ring-media-border/15" 
                   : "h-[260px] w-[260px] sm:h-[320px] sm:w-[320px] lg:h-[420px] lg:w-[420px] rounded-2xl ring-1 ring-media-border/20"
              )}
            >
              <ImageWithFallback src={track.coverImage} className={cn("h-full w-full object-cover transition-transform duration-1000", relaxMode && isPlaying ? "animate-vinyl-slow" : "")} />
              <AnimatePresence>
                {!isPlaying && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center bg-media-bg/45 backdrop-blur-[2px]"
                  >
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-media-border/20 backdrop-blur-md shadow-lg">
                      <Play className="ml-1.5 h-10 w-10 fill-media-fg text-media-fg" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.button>

          {/* RELAX MODE INFO */}
          <AnimatePresence>
            {relaxMode && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="flex flex-col items-center text-center px-4 w-full max-w-[500px]">
                <div className="w-full overflow-hidden">
                  <MarqueeText
                    text={track.title}
                    className="font-display text-2xl font-bold text-media-fg md:text-3xl w-full text-center"
                    speed={30}
                    pauseMs={1600}
                  />
                </div>
                <MarqueeContent
                  className="mt-1 text-base font-medium w-full text-center"
                  speed={28}
                  pauseMs={1800}
                >
                  <ArtistDisplay
                    mainArtist={track.artist}
                    featuringArtists={track.featuringArtists}
                    variant="media"
                    singleLine
                    className="text-base font-medium"
                  />
                </MarqueeContent>
              </motion.div>
            )}
          </AnimatePresence>

          {/* RELAX MODE LYRICS */}
          <AnimatePresence>
            {relaxMode && !lyricsOpen && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full flex-1 relative pointer-events-none mt-2 pb-6">
                <ForMeLyrics track={track} isActive isPlaying={isPlaying} accentColor={accentColor} mini />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* BOTTOM SECTION (Info + Progress) */}
        {!relaxMode && (
          <div className="relative mx-auto mt-6 flex w-full max-w-[500px] lg:max-w-[700px] flex-col gap-6 md:gap-8 pointer-events-none">

          {/* Metadata & Actions */}
          <div className="flex items-end justify-between gap-4">
            {/* LEFT: Track Info (z-10, will be covered by lyrics) */}
            <div className="relative z-10 flex min-w-0 flex-1 flex-col items-start overflow-hidden pointer-events-auto">
              {track.reason && (
                <span
                  className={cn(
                    "mb-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-xs",
                    track.reasonCode === "hidden_gem"
                      ? "border-primary/40 bg-primary/25 text-media-fg"
                      : track.reasonCode === "catalog_revival"
                        ? "border-info/40 bg-info/25 text-media-fg"
                        : track.reasonCode === "rediscover"
                          ? "border-warning/40 bg-warning/25 text-media-fg"
                          : track.reasonCode === "co_listen"
                            ? "border-success/40 bg-success/25 text-media-fg"
                            : "border-primary/35 bg-primary/20 text-media-fg",
                  )}
                >
                  {track.reasonCode === "hidden_gem" && (
                    <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                  )}
                  {track.reasonCode === "catalog_revival" && (
                    <Compass className="size-3 shrink-0" aria-hidden="true" />
                  )}
                  {track.reasonCode === "rediscover" && (
                    <History className="size-3 shrink-0" aria-hidden="true" />
                  )}
                  {track.reasonCode === "co_listen" && (
                    <Users className="size-3 shrink-0" aria-hidden="true" />
                  )}
                  {track.reason}
                </span>
              )}
              <div className="w-full">
                <MarqueeText
                  text={track.title}
                  className="font-display text-2xl font-bold tracking-tight text-media-fg md:text-3xl lg:text-4xl"
                  speed={38}
                  pauseMs={1600}
                />
              </div>
              <div className="mt-1 flex items-center gap-3 w-full">
                {artistAvatar && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/artists/${artistSlug}`);
                    }}
                    className="shrink-0 overflow-hidden rounded-full border border-media-border/20 shadow-sm transition-transform active:scale-95"
                  >
                    <ImageWithFallback src={artistAvatar} className="h-6 w-6 object-cover" />
                  </button>
                )}
                <div className="flex-1 min-w-0 overflow-hidden">
                  <MarqueeContent
                    className="text-base md:text-lg font-medium"
                    speed={30}
                    pauseMs={1800}
                  >
                    <ArtistDisplay
                      mainArtist={track.artist}
                      featuringArtists={track.featuringArtists}
                      variant="media"
                      singleLine
                      className="text-base md:text-lg font-medium"
                    />
                  </MarqueeContent>
                </div>
              </div>
            </div>

            {/* RIGHT: Actions (z-30) */}
            {!relaxMode && (
              <div className="relative z-50 flex shrink-0 items-center gap-2 md:gap-3 pointer-events-auto">
                <TooltipProvider delayDuration={200}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        data-tour="for-me-more-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsSheetOpen(true);
                        }}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full media-control active:scale-90 md:h-12 md:w-12 pointer-events-auto"
                      >
                        <MoreHorizontal className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2.5} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-media-surface text-media-fg border-media-border/15 rounded-lg text-xs font-medium">
                      <p>Thêm</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
          </div>

          {/* Progress Bar & Prev/Next (z-30) */}
          {!relaxMode && (
            <div className="relative z-50 flex items-center gap-3 pointer-events-auto w-full">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Bài trước"
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-media-fg-muted transition-colors hover:bg-media-border/10 hover:text-media-fg active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <SkipBack className="h-5 w-5 fill-current" aria-hidden="true" />
              </button>
              <div className="flex-1">
                <ForMeProgressBar duration={track.duration || 0} />
              </div>
              <button
                type="button"
                onClick={onNext}
                aria-label="Bài tiếp theo"
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-media-fg-muted transition-colors hover:bg-media-border/10 hover:text-media-fg active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <SkipForward className="h-5 w-5 fill-current" aria-hidden="true" />
              </button>
            </div>
          )}

          </div>
        )}
      </div>

      <ForMeSheet
        track={track}
        trackIds={trackIds}
        onAppend={onAppend}
        onDismiss={onDismiss}
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        onToggleRelaxMode={onToggleRelaxMode}
        onToggleLyrics={onToggleLyrics}
        lyricsOpen={lyricsOpen}
        relaxMode={relaxMode}
      />
    </div>
  );
};
