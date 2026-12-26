import React, { memo } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { prefersReducedMotion } from "@/utils/playerLayout";
import { cn } from "@/lib/utils";

interface LazyImageProps {
  src: string;
  alt: string;
  isActive: boolean;
  isCurrentPlaying?: boolean;
  isLoading?: boolean;
  onClick: (e: React.MouseEvent) => void;
  className?: string;
}

const LazyImage = memo(
  ({
    src,
    alt,
    isActive,
    isCurrentPlaying,
    isLoading,
    onClick,
    className,
  }: LazyImageProps) => {
    const showLoading = Boolean(isActive && isLoading);
    const showPlaying = Boolean(isActive && isCurrentPlaying && !isLoading);

    return (
      <div
        role="button"
        tabIndex={-1}
        aria-hidden="true"
        className={cn(
          "relative size-10 shrink-0 overflow-hidden rounded-lg bg-surface-2 cursor-pointer select-none",
          "ring-1 transition-[box-shadow,transform] duration-150 ease-out",
          isActive
            ? "ring-primary/70 shadow-sm"
            : "ring-border/50 group-hover:ring-border",
          className,
        )}
        onClick={onClick}
      >
        <ImageWithFallback
          src={src}
          alt={alt}
          width={40}
          height={40}
          loading="eager"
          decoding="async"
          className={cn(
            "size-full object-cover",
            !prefersReducedMotion &&
              "transition-transform duration-300 ease-out group-hover:scale-105",
          )}
        />
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-media-bg/55 text-media-fg",
            !prefersReducedMotion && "transition-opacity duration-150 ease-out",
            showLoading
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
          )}
        >
          {showLoading ? (
            <Loader2 className="size-4 text-media-fg animate-spin" />
          ) : showPlaying ? (
            <Pause className="size-4 text-media-fg fill-current" />
          ) : (
            <Play className="size-4 text-media-fg fill-current ml-0.5" />
          )}
        </div>
      </div>
    );
  },
);

LazyImage.displayName = "LazyImage";
export default LazyImage;
