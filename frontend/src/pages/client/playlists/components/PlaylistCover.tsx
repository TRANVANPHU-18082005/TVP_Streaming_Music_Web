import React, { memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ListMusic, PenSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import type { Palette } from "@/utils/color";
import type { IPlaylist } from "@/features/playlist/types";

export interface PlaylistCoverProps {
  playlist: IPlaylist;
  palette: Palette;
  isOwner: boolean;
  isPlaying?: boolean;
  size: "sm" | "lg";
  onEditCover: () => void;
}

export const PlaylistCover = memo<PlaylistCoverProps>(
  ({ playlist, palette, isOwner, isPlaying = false, size, onEditCover }) => {
    const isLg = size === "lg";
    const dim = isLg
      ? "size-[200px] sm:size-[240px] md:size-[290px]"
      : "size-[68px] sm:size-20";

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const haloOpacity = isPlaying
      ? isDark
        ? 0.45
        : 0.14
      : isDark
        ? 0.22
        : 0.08;

    return (
      <div
        className={cn(
          "group relative shrink-0",
          isLg ? "self-center md:self-auto" : "",
        )}
      >
        <div
          aria-hidden="true"
          className="absolute -inset-3 rounded-2xl blur-3xl pointer-events-none transition-opacity duration-700"
          style={{
            backgroundColor: palette.hex,
            opacity: haloOpacity,
            mixBlendMode: isDark ? "screen" : "normal",
          }}
        />

        <AnimatePresence>
          {isPlaying && isLg && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.4 }}
              aria-hidden="true"
              className="absolute -inset-[5px] rounded-2xl pointer-events-none"
              style={{
                background: `conic-gradient(
                  ${palette.r(0.9)} 0deg,
                  ${palette.r(0.1)} 120deg,
                  ${palette.r(0.7)} 240deg,
                  ${palette.r(0.9)} 360deg
                )`,
                animation: "album-ring-spin 4s linear infinite",
              }}
            />
          )}
        </AnimatePresence>

        <div
          className={cn(
            "relative rounded-2xl overflow-hidden border border-border/50 bg-surface-2 shadow-floating",
            "transition-[transform,box-shadow] duration-500 group-hover:scale-[1.012]",
            dim,
            !isLg && "shadow-raised",
          )}
          style={
            isPlaying && isLg
              ? {
                  boxShadow: `0 0 0 3px ${palette.r(0.65)}, 0 24px 60px hsl(var(--media-bg) / 0.55)`,
                }
              : undefined
          }
        >
          {playlist.coverImage ? (
            <img
              src={playlist.coverImage}
              alt={playlist.title}
              className={cn(
                "size-full object-cover transition-[transform,filter] duration-700",
                isLg && "group-hover:scale-105",
                isPlaying && isLg && "saturate-[1.12] brightness-[0.9]",
              )}
              loading={isLg ? "eager" : "lazy"}
              decoding="async"
            />
          ) : (
            <div
              className="size-full flex items-center justify-center"
              style={{
                background: `linear-gradient(135deg, ${palette.r(0.32)} 0%, ${palette.r(0.08)} 100%)`,
              }}
            >
              <ListMusic
                className={cn(
                  "text-muted-foreground/35",
                  isLg ? "size-14" : "size-6",
                )}
                aria-hidden="true"
              />
            </div>
          )}

          <AnimatePresence>
            {isPlaying && isLg && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="absolute inset-0 flex flex-col items-center justify-end pb-5 gap-2 bg-media-bg/65 border border-media-border/25 backdrop-blur-[2px]"
                aria-hidden="true"
              >
                <div className="eq-bars h-7">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className="eq-bar"
                      style={{ background: "hsl(var(--media-fg) / 0.9)" }}
                    />
                  ))}
                </div>
                <span className="text-[9px] font-black text-media-fg/85 uppercase tracking-[0.22em]">
                  Đang phát
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-border/25 pointer-events-none"
          />

          {isLg && isOwner && (
            <button
              type="button"
              onClick={onEditCover}
              aria-label="Chỉnh sửa ảnh bìa"
              className={cn(
                "absolute inset-0 flex flex-col items-center justify-center gap-2",
                "bg-media-bg/65 border border-media-border/25 backdrop-blur-sm opacity-0 group-hover:opacity-100",
                "transition-opacity duration-200 cursor-pointer",
                "focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <PenSquare className="size-7 text-media-fg" aria-hidden="true" />
              <span className="text-media-fg text-[10px] font-bold uppercase tracking-widest">
                Chỉnh sửa
              </span>
            </button>
          )}
        </div>
      </div>
    );
  },
);
PlaylistCover.displayName = "PlaylistCover";

export default PlaylistCover;
