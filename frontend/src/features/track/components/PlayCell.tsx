import React, { memo, useCallback } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { EqualizerBars } from "@/components/MusicVisualizer";
import { prefersReducedMotion } from "@/utils/playerLayout";

interface PlayCellProps {
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: (e?: React.MouseEvent) => void;
}

export const PlayCell = memo(
  ({ index, isActive, isPlaying, onPlay }: PlayCellProps) => {
    const showBars = isActive && isPlaying;

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onPlay?.();
        }
      },
      [onPlay],
    );

    const handleClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onPlay?.(e);
      },
      [onPlay],
    );

    const transitionCls = prefersReducedMotion
      ? ""
      : "transition-[opacity,transform] duration-150 ease-out";

    return (
      <div
        role="button"
        tabIndex={-1}
        aria-label={
          showBars ? `Tạm dừng bài ${index + 1}` : `Phát bài ${index + 1}`
        }
        aria-pressed={showBars}
        className="relative flex size-full items-center justify-center cursor-pointer select-none outline-none"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {showBars ? (
          <>
            <span
              className={cn(
                "flex items-center justify-center",
                transitionCls,
                "opacity-100 scale-100 group-hover:opacity-0 group-hover:scale-75 group-focus-visible:opacity-0",
              )}
              aria-hidden="true"
            >
              <EqualizerBars active color="primary" bars={3} />
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 flex items-center justify-center pointer-events-none",
                transitionCls,
                "opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100",
              )}
            >
              <Pause className="size-3.5 fill-current text-primary" />
            </span>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "font-mono text-xs font-medium tabular-nums leading-none pointer-events-none",
                isActive ? "text-primary font-semibold" : "text-muted-foreground",
                transitionCls,
                "opacity-100 scale-100 group-hover:opacity-0 group-hover:scale-75 group-focus-visible:opacity-0",
              )}
            >
              {index + 1}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 flex items-center justify-center pointer-events-none",
                transitionCls,
                "opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100",
              )}
            >
              <Play
                className={cn(
                  "size-3.5 fill-current ml-0.5",
                  isActive ? "text-primary" : "text-foreground",
                )}
              />
            </span>
          </>
        )}
      </div>
    );
  },
);

PlayCell.displayName = "PlayCell";
export default PlayCell;
