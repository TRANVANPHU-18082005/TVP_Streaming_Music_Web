import React, { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { LONG_PRESS_MS, prefersReducedMotion } from "@/utils/playerLayout";

export const TRACK_LIST_GRID_CLS =
  "grid grid-cols-[44px_minmax(0,1fr)_auto_40px] md:grid-cols-[44px_minmax(0,1.6fr)_minmax(0,0.9fr)_104px_40px] items-center gap-2 sm:gap-3 px-2.5 sm:px-3";

interface TrackRowShellProps {
  id?: string;
  ariaLabel?: string;
  index?: number;
  isActive?: boolean;
  isPlaying?: boolean;
  isSelected?: boolean;
  onPlay?: (e?: React.MouseEvent) => void;
  onSelect?: (id: string, mode: "single" | "range" | "toggle") => void;
  onContextMenu?: (anchor: HTMLElement) => void;
  onNavigate?: (direction: "up" | "down") => void;
  animationDelay?: number;
  style?: React.CSSProperties;
  className?: string;
  left?: React.ReactNode;
  center?: React.ReactNode;
  album?: React.ReactNode;
  actions?: React.ReactNode;
  duration?: React.ReactNode;
}

export const TrackRowShell = ({
  id,
  ariaLabel,
  index,
  isActive,
  isSelected = false,
  onPlay,
  onSelect,
  onContextMenu,
  onNavigate,
  style,
  className,
  left,
  center,
  album,
  actions,
  duration,
}: TrackRowShellProps) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleRowClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, [role='button'], [data-no-row-click]"))
        return;

      if ((e.ctrlKey || e.metaKey) && onSelect && id) {
        onSelect(id, "toggle");
      } else if (e.shiftKey && onSelect && id) {
        onSelect(id, "range");
      } else {
        onPlay?.(e);
      }
    },
    [onPlay, onSelect, id],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      switch (e.key) {
        case "Enter":
          e.preventDefault();
          onPlay?.();
          break;
        case " ":
          e.preventDefault();
          onPlay?.();
          break;
        case "ArrowUp":
          e.preventDefault();
          onNavigate?.("up");
          break;
        case "ArrowDown":
          e.preventDefault();
          onNavigate?.("down");
          break;
        case "Escape":
          rowRef.current?.blur();
          break;
      }
    },
    [onPlay, onNavigate],
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!onContextMenu) return;
      e.preventDefault();
      onContextMenu(e.currentTarget);
    },
    [onContextMenu],
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!onContextMenu) return;
      longPressTimer.current = setTimeout(() => {
        onContextMenu(e.currentTarget as HTMLElement);
      }, LONG_PRESS_MS);
    },
    [onContextMenu],
  );

  const handleTouchEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (longPressTimer.current) clearTimeout(longPressTimer.current);
    };
  }, []);

  return (
    <div
      ref={rowRef}
      data-active={isActive || undefined}
      data-selected={isSelected || undefined}
      data-track-index={index}
      tabIndex={0}
      role="row"
      aria-label={ariaLabel}
      aria-current={isActive ? "true" : undefined}
      aria-selected={isSelected}
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      onContextMenu={handleContextMenu}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchEnd}
      className={cn(
        TRACK_LIST_GRID_CLS,
        "group relative h-[60px] w-full cursor-pointer select-none outline-none",
        "border-b border-border/35",
        "focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset focus-visible:z-10",
        !prefersReducedMotion && "transition-colors duration-100 ease-out",
        isSelected
          ? "bg-primary/10 hover:bg-primary/15"
          : isActive
            ? "bg-primary/[0.07] hover:bg-primary/10"
            : "hover:bg-surface-2/75",
        className,
      )}
      style={style}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-primary"
        />
      )}

      <div className="flex h-full items-center justify-center" role="gridcell">
        {left}
      </div>

      <div className="flex items-center gap-3 min-w-0" role="gridcell">
        {center}
      </div>

      <div className="hidden md:flex items-center min-w-0" role="gridcell">
        {album}
      </div>

      <div
        className="flex items-center justify-end gap-2"
        role="gridcell"
        data-no-row-click=""
      >
        {duration}
      </div>

      <div className="flex items-center justify-center" role="gridcell">
        {actions}
      </div>
    </div>
  );
};

export default TrackRowShell;
