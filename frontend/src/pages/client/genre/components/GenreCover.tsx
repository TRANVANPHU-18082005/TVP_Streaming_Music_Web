import React, { memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music4 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import type { Palette } from "@/utils/color";

export type GenreCoverProps = {
  image?: string;
  name: string;
  palette: Palette;
  gradient?: string;
  isPlaying?: boolean;
  size?: "sm" | "lg";
};

export const GenreCover = memo<GenreCoverProps>(
  ({ image, name, palette, gradient, isPlaying = false, size = "lg" }) => {
    const isLg = size === "lg";
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const haloOpacity = isPlaying
      ? isDark
        ? 0.48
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
                  ${palette.r(0.12)} 120deg,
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
            "relative overflow-hidden border border-border/50 bg-media-bg",
            "transition-[transform,box-shadow] duration-500 group-hover:scale-[1.012]",
            isLg
              ? "size-[180px] sm:size-[220px] md:size-[260px] lg:size-[300px] rounded-2xl shadow-floating"
              : "size-16 sm:size-20 rounded-xl shadow-raised",
          )}
          style={
            isPlaying && isLg
              ? { boxShadow: `0 0 0 3px ${palette.r(0.65)}` }
              : undefined
          }
        >
          {image ? (
            <img
              src={image}
              alt={name}
              className={cn(
                "size-full object-cover",
                "transition-[transform,filter] duration-700 group-hover:scale-105",
                isPlaying && isLg && "saturate-[1.15] brightness-[0.88]",
              )}
              loading={isLg ? "eager" : "lazy"}
              decoding="async"
            />
          ) : (
            <div
              className="size-full flex items-center justify-center"
              style={{
                background:
                  gradient ||
                  `linear-gradient(135deg, ${palette.r(0.42)} 0%, ${palette.r(0.1)} 100%)`,
              }}
            >
              <Music4
                className={cn(
                  "text-media-fg/40",
                  isLg ? "size-16" : "size-7",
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
                className="absolute inset-0 flex flex-col items-center justify-end pb-5 gap-2"
                style={{
                  background: `linear-gradient(to top, ${palette.r(0.82)} 0%, ${palette.r(0.18)} 55%, transparent 100%)`,
                }}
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
                <span className="text-[9px] font-bold text-media-fg/80 uppercase tracking-[0.22em]">
                  Đang phát
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-media-border/30 pointer-events-none"
          />
        </div>
      </div>
    );
  },
);

GenreCover.displayName = "GenreCover";

export default GenreCover;
