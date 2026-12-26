import React, { memo, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Loader2, MoreHorizontal, Shuffle } from "lucide-react";
import { cn } from "@/lib/utils";
import { AlbumLikeButton } from "@/features/interaction/components/LikeButton";
import { getContrastInk, type Palette } from "@/utils/color";
import { IAlbumDetail } from "@/features/album";

const SP_SNAPPY = { type: "spring", stiffness: 440, damping: 28 } as const;

export interface AlbumActionBarProps {
  album: IAlbumDetail;
  handleMoreOptions: (album: IAlbumDetail) => void;
  palette: Palette;
  isLoadingPlay: boolean;
  isLoadingShuffle: boolean;
  isPlaying: boolean;
  hasTracks: boolean;
  density?: "compact" | "full";
  onPlay: (e?: React.MouseEvent) => void;
  onShuffle: () => void;
}

export const AlbumActionBar = memo<AlbumActionBarProps>(
  ({
    album,
    handleMoreOptions,
    palette,
    isLoadingPlay,
    isLoadingShuffle,
    isPlaying,
    hasTracks,
    density = "full",
    onPlay,
    onShuffle,
  }) => {
    const isCompact = density === "compact";
    const playSz = isCompact ? "size-11" : "size-12 sm:size-14";
    const playIconSz = isCompact ? "size-4" : "size-5 sm:size-6";
    const ctrlSz = isCompact ? "size-9" : "size-9 sm:size-11";
    const ctrlIconSz = isCompact ? "size-3.5" : "size-4";
    const canPlay = hasTracks && !isLoadingPlay;
    const canShuffle = hasTracks && !isLoadingShuffle;
    const inkClass =
      getContrastInk(palette.hex) === "dark" ? "text-media-bg" : "text-media-fg";

    const handleMore = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        handleMoreOptions(album);
      },
      [album, handleMoreOptions],
    );

    const playBtnStyle = useMemo<React.CSSProperties>(() => {
      const outline = isPlaying
        ? `${palette.glowShadow}, 0 0 0 5px ${palette.r(0.22)}`
        : palette.glowShadow;
      return {
        backgroundColor: palette.hex,
        boxShadow: outline,
      };
    }, [palette, isPlaying]);

    return (
      <div
        className="flex items-center flex-nowrap gap-2 sm:gap-2.5 min-w-0 flex-1 max-w-full overflow-x-auto no-scrollbar py-2 -my-2 px-1 -mx-1 overscroll-x-contain"
        role="toolbar"
        aria-label="Điều khiển phát album"
      >
        <motion.button
          type="button"
          onClick={onPlay}
          disabled={!canPlay}
          aria-label={isPlaying ? "Tạm dừng album" : "Phát album"}
          aria-pressed={isPlaying}
          className={cn(
            playSz,
            "rounded-full flex items-center justify-center shrink-0 shadow-brand border border-border/20",
            "transition-[box-shadow,transform] duration-300",
            "disabled:opacity-60 disabled:cursor-not-allowed",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
          style={playBtnStyle}
          whileHover={canPlay ? { scale: 1.06 } : undefined}
          whileTap={canPlay ? { scale: 0.93 } : undefined}
          transition={SP_SNAPPY}
        >
          <AnimatePresence mode="wait" initial={false}>
            {isLoadingPlay ? (
              <motion.span
                key="load"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Loader2
                  className={cn(playIconSz, inkClass, "animate-spin")}
                  aria-hidden="true"
                />
              </motion.span>
            ) : isPlaying ? (
              <motion.span
                key="pause"
                initial={{ scale: 0.6, opacity: 0, rotate: -15 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.6, opacity: 0, rotate: 15 }}
                transition={SP_SNAPPY}
              >
                <Pause
                  className={cn(playIconSz, inkClass, "fill-current")}
                  aria-hidden="true"
                />
              </motion.span>
            ) : (
              <motion.span
                key="play"
                initial={{ scale: 0.6, opacity: 0, rotate: 15 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.6, opacity: 0, rotate: -15 }}
                transition={SP_SNAPPY}
              >
                <Play
                  className={cn(playIconSz, inkClass, "fill-current ml-0.5")}
                  aria-hidden="true"
                />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>

        <motion.button
          type="button"
          onClick={onShuffle}
          disabled={!canShuffle}
          aria-label="Phát ngẫu nhiên"
          className={cn(
            ctrlSz,
            "shrink-0 rounded-full flex items-center justify-center border border-border/60 shadow-raised",
            "bg-card/85 backdrop-blur-sm text-foreground/80",
            "hover:text-foreground hover:bg-surface-2 hover:border-border-strong",
            "transition-colors duration-150",
            "disabled:opacity-40 disabled:cursor-not-allowed",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          whileTap={canShuffle ? { scale: 0.9 } : undefined}
          transition={SP_SNAPPY}
        >
          {isLoadingShuffle ? (
            <Loader2
              className={cn(ctrlIconSz, "animate-spin")}
              aria-hidden="true"
            />
          ) : (
            <Shuffle className={ctrlIconSz} aria-hidden="true" />
          )}
        </motion.button>

        <AlbumLikeButton
          id={album?._id}
          variant="detail"
          className={cn("shrink-0", ctrlSz)}
        />

        <button
          type="button"
          className={cn(
            ctrlSz,
            "shrink-0 rounded-full flex items-center justify-center border border-border/60 shadow-raised",
            "bg-card/85 backdrop-blur-sm text-foreground/80",
            "hover:text-foreground hover:bg-surface-2 hover:border-border-strong active:scale-90 transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          aria-label="Tùy chọn khác"
          onClick={handleMore}
        >
          <MoreHorizontal className="size-4 sm:size-5" strokeWidth={2} />
        </button>
      </div>
    );
  },
);

AlbumActionBar.displayName = "AlbumActionBar";

export default AlbumActionBar;
