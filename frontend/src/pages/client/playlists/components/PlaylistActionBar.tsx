import React, { memo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  Loader2,
  Shuffle,
  ListMusic,
  MoreHorizontal,
  PenSquare,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PlaylistLikeButton } from "@/features/interaction/components/LikeButton";
import { getContrastInk, type Palette } from "@/utils/color";
import type { IPlaylistDetail } from "@/features/playlist/types";

export interface PlaylistActionBarProps {
  playlist: IPlaylistDetail;
  handleMoreOptions: (playlist: IPlaylistDetail) => void;
  palette: Palette;
  isLoadingPlay: boolean;
  isLoadingShuffle: boolean;
  isPlaying: boolean;
  hasTracks: boolean;
  isOwner: boolean;
  density?: "compact" | "full";
  onPlay: (e?: React.MouseEvent) => void;
  onShuffle: () => void;
  onManageTracks: () => void;
  onEditMeta?: () => void;
  onDelete?: () => void;
}

const SP_SNAPPY = { type: "spring", stiffness: 440, damping: 28 } as const;

const ActionIconButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    className={cn(
      "size-9 sm:size-11 shrink-0 rounded-full flex items-center justify-center shadow-raised",
      "border border-border/60 bg-card/85 backdrop-blur-sm",
      "text-foreground/80 hover:text-foreground hover:bg-surface-2 hover:border-border-strong",
      "transition-all duration-150 active:scale-90",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      "disabled:opacity-40 disabled:cursor-not-allowed",
      className,
    )}
    {...props}
  >
    {children}
  </button>
));
ActionIconButton.displayName = "ActionIconButton";

export const PlaylistActionBar = memo<PlaylistActionBarProps>(
  ({
    playlist,
    handleMoreOptions,
    palette,
    isLoadingPlay,
    isLoadingShuffle,
    isPlaying,
    hasTracks,
    isOwner,
    density = "full",
    onPlay,
    onShuffle,
    onManageTracks,
    onEditMeta,
    onDelete,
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
        handleMoreOptions(playlist);
      },
      [playlist, handleMoreOptions],
    );

    return (
      <div
        className="flex items-center flex-nowrap gap-2 sm:gap-2.5 min-w-0 flex-1 max-w-full overflow-x-auto no-scrollbar py-2 -my-2 px-1 -mx-1 overscroll-x-contain"
        role="toolbar"
        aria-label="Điều khiển phát playlist"
      >
        <motion.button
          type="button"
          onClick={onPlay}
          disabled={!canPlay}
          aria-label={isPlaying ? "Tạm dừng playlist" : "Phát playlist"}
          aria-pressed={isPlaying}
          className={cn(
            playSz,
            "rounded-full flex items-center justify-center shrink-0 shadow-brand border border-border/20",
            "transition-[box-shadow,transform] duration-300",
            "disabled:opacity-60 disabled:cursor-not-allowed",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
          style={{
            backgroundColor: palette.hex,
            boxShadow: isPlaying
              ? `${palette.glowShadow}, 0 0 0 5px ${palette.r(0.22)}`
              : palette.glowShadow,
          }}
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

        <ActionIconButton
          onClick={onShuffle}
          disabled={!canShuffle}
          aria-label="Phát ngẫu nhiên"
          className={ctrlSz}
        >
          {isLoadingShuffle ? (
            <Loader2
              className={cn(ctrlIconSz, "animate-spin")}
              aria-hidden="true"
            />
          ) : (
            <Shuffle className={ctrlIconSz} aria-hidden="true" />
          )}
        </ActionIconButton>

        <PlaylistLikeButton
          id={playlist._id}
          variant="detail"
          className={cn("shrink-0", ctrlSz)}
        />

        {isOwner && (
          <>
            <ActionIconButton
              onClick={onManageTracks}
              aria-label="Quản lý bài hát"
              title="Quản lý bài hát"
              className={ctrlSz}
            >
              <ListMusic className={ctrlIconSz} aria-hidden="true" />
            </ActionIconButton>

            {!isCompact && onEditMeta && (
              <ActionIconButton
                onClick={onEditMeta}
                aria-label="Chỉnh sửa thông tin"
                title="Chỉnh sửa thông tin"
                className={cn(ctrlSz, "hidden md:inline-flex")}
              >
                <PenSquare className={ctrlIconSz} aria-hidden="true" />
              </ActionIconButton>
            )}

            {!isCompact && onDelete && (
              <ActionIconButton
                onClick={onDelete}
                aria-label="Xóa danh sách phát"
                title="Xóa danh sách phát"
                className={cn(
                  ctrlSz,
                  "hidden md:inline-flex hover:text-destructive hover:bg-destructive/10 hover:border-destructive/35",
                )}
              >
                <Trash2 className={ctrlIconSz} aria-hidden="true" />
              </ActionIconButton>
            )}
          </>
        )}

        <ActionIconButton
          onClick={handleMore}
          aria-label="Tùy chọn khác"
          className={ctrlSz}
        >
          <MoreHorizontal className="size-4 sm:size-5" strokeWidth={2} />
        </ActionIconButton>
      </div>
    );
  },
);
PlaylistActionBar.displayName = "PlaylistActionBar";

export default PlaylistActionBar;
