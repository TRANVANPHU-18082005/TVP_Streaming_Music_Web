// src/features/onboarding/components/CompassTourButton.tsx
import React, { memo } from "react";
import { motion } from "framer-motion";
import { Compass, ChevronRight } from "lucide-react";
import { useTour } from "../context/OnboardingContext";
import { WELCOME_TOUR_ID } from "../config/welcomeTourSteps";
import { PLAYER_TOUR_ID } from "../config/playerTourSteps";
import { cn } from "@/lib/utils";

export interface CompassTourButtonProps {
  variant?: "header" | "floating" | "drawer";
  surface?: "default" | "media";
  className?: string;
  onClick?: () => void;
}

export const CompassTourButton = memo(
  ({
    variant = "header",
    surface = "default",
    className,
    onClick,
  }: CompassTourButtonProps) => {
    const { openTourCenter, hasSeenTour, hasActivePlayer } = useTour();

    const handleClick = () => {
      if (onClick) {
        onClick();
      } else {
        openTourCenter();
      }
    };

    const hasUnseen =
      !hasSeenTour(WELCOME_TOUR_ID) ||
      (hasActivePlayer && !hasSeenTour(PLAYER_TOUR_ID));

    // Variant 1: Drawer Button (Mobile Navigation Drawer)
    if (variant === "drawer") {
      return (
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            "group w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl",
            "bg-surface-1 hover:bg-surface-2",
            "border border-border/70 hover:border-primary/35",
            "transition-all duration-200 active:scale-[0.98]",
            className,
          )}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/12 text-primary border border-primary/20 shrink-0">
              <Compass className="size-4.5 group-hover:rotate-45 transition-transform duration-300" />
            </div>
            <div className="flex flex-col text-left min-w-0 flex-1">
              <span className="font-semibold text-[13.5px] text-foreground truncate">
                Khám phá tính năng
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                Hướng dẫn sử dụng &amp; Mẹo hay
              </span>
            </div>
          </div>

          {hasUnseen ? (
            <span className="shrink-0 text-[10px] bg-primary/12 text-primary border border-primary/25 font-semibold px-2 py-0.5 rounded-full">
              Mới
            </span>
          ) : (
            <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
          )}
        </button>
      );
    }

    // Variant 2: Floating Button (Pages without Header or as a quick bottom-right FAB)
    if (variant === "floating") {
      return (
        <motion.button
          type="button"
          onClick={handleClick}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          title="Hướng dẫn & Khám phá TVP Music"
          aria-label="Hướng dẫn & Khám phá TVP Music"
          className={cn(
            "fixed bottom-24 right-4 z-40 sm:bottom-28 sm:right-6 md:bottom-8 md:right-8",
            "group flex items-center justify-center gap-2 p-2.5 sm:px-3.5 sm:py-2 rounded-full",
            "glass-heavy border border-border/80 shadow-floating text-foreground",
            "hover:border-primary/45 hover:bg-surface-2/90 transition-all",
            className,
          )}
        >
          <div className="relative flex items-center justify-center">
            <Compass className="size-4.5 text-primary group-hover:rotate-45 transition-transform duration-300" />
            {hasUnseen && (
              <span className="absolute -top-0.5 -right-0.5 flex size-2 rounded-full bg-primary ring-2 ring-background" />
            )}
          </div>

          <span className="hidden sm:inline text-[13px] font-semibold tracking-tight">
            Khám phá
          </span>
        </motion.button>
      );
    }

    // Variant 3: Header Button (matches AiHubButton h-9 rounded-full rhythm)
    const isMedia = surface === "media";

    return (
      <button
        type="button"
        data-tour="tour-help-trigger"
        onClick={handleClick}
        title="Hướng dẫn & Khám phá tính năng"
        aria-label="Hướng dẫn & Khám phá tính năng"
        className={cn(
          "group relative flex items-center justify-center gap-2 h-9 rounded-full transition-all duration-200 outline-none",
          "focus-visible:ring-2 focus-visible:ring-primary/50 active:scale-95",
          "size-9 lg:w-auto lg:px-3.5",
          isMedia
            ? "media-control text-media-fg border-media-border/20"
            : [
                "text-muted-foreground hover:text-foreground hover:bg-accent/70",
                "lg:bg-surface-1/85 lg:border lg:border-border/70 lg:text-foreground",
                "lg:hover:bg-surface-2 lg:hover:border-primary/40 lg:shadow-sm",
              ],
          className,
        )}
      >
        <div className="relative flex items-center justify-center">
          <Compass
            className={cn(
              "size-4 group-hover:rotate-45 transition-transform duration-300",
              isMedia ? "text-media-fg" : "text-primary",
            )}
          />
          {hasUnseen && (
            <span
              className={cn(
                "absolute -top-0.5 -right-0.5 flex size-2 rounded-full bg-primary ring-2",
                isMedia ? "ring-media-bg" : "ring-background",
              )}
            />
          )}
        </div>

        <span className="hidden lg:inline text-[13px] font-semibold tracking-tight whitespace-nowrap">
          Khám phá
        </span>
      </button>
    );
  },
);

CompassTourButton.displayName = "CompassTourButton";
