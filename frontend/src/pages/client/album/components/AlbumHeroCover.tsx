import React, { memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import { Palette } from "@/utils/color";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";

export type AlbumHeroCoverProps = {
  src: string;
  alt: string;
  palette: Palette;
  isPlaying?: boolean;
  size?: "sm" | "lg";
};

export const AlbumHeroCover = memo<AlbumHeroCoverProps>(
  ({ src, alt, palette, isPlaying = false, size = "lg" }) => {
    const isLg = size === "lg";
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
            isLg
              ? "size-[200px] sm:size-[240px] md:size-[280px] lg:size-[300px]"
              : "size-20 shadow-raised",
          )}
          style={
            isPlaying && isLg
              ? {
                  boxShadow: `0 0 0 3px ${palette.r(0.65)}, 0 24px 60px hsl(var(--media-bg) / 0.55)`,
                }
              : undefined
          }
        >
          <ImageWithFallback
            src={src || "/images/default-album.png"}
            alt={alt}
            className={cn(
              "size-full object-cover",
              "transition-[transform,filter] duration-700",
              "group-hover:scale-105",
              isPlaying &&
                isLg &&
                (isDark
                  ? "saturate-[1.15] brightness-[0.88]"
                  : "saturate-[1.08] brightness-[1]"),
            )}
            loading={isLg ? "eager" : "lazy"}
            decoding="async"
          />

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
        </div>
      </div>
    );
  },
);

AlbumHeroCover.displayName = "AlbumHeroCover";

export default AlbumHeroCover;
