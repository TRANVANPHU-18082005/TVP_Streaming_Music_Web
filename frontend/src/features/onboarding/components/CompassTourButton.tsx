// src/features/onboarding/components/CompassTourButton.tsx
import React, { memo } from "react";
import { motion } from "framer-motion";
import { Compass, Sparkles } from "lucide-react";
import { useTour } from "../context/OnboardingContext";
import { WELCOME_TOUR_ID } from "../config/welcomeTourSteps";
import { PLAYER_TOUR_ID } from "../config/playerTourSteps";
import { cn } from "@/lib/utils";

export interface CompassTourButtonProps {
  variant?: "header" | "floating" | "drawer";
  className?: string;
  onClick?: () => void;
}

export const CompassTourButton = memo(
  ({ variant = "header", className, onClick }: CompassTourButtonProps) => {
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
            "w-full flex items-center justify-between p-3 sm:px-4 sm:py-3 rounded-2xl",
            "bg-gradient-to-r from-primary/15 via-primary/10 to-transparent",
            "border border-primary/25 text-foreground font-semibold text-[13.5px]",
            "hover:bg-primary/20 transition-all duration-200 active:scale-[0.98]",
            className
          )}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
            <div className="flex size-8.5 items-center justify-center rounded-xl bg-primary/20 text-primary shrink-0">
              <Compass className="size-4.5 animate-spin-slow" />
            </div>
            <div className="flex flex-col text-left min-w-0 flex-1">
              <span className="font-bold text-sm text-foreground truncate">
                Khám phá tính năng
              </span>
              <span className="text-[11px] text-muted-foreground font-normal truncate">
                Hướng dẫn sử dụng & Mẹo hay
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasUnseen && (
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
            )}
            <span className="text-[10px] bg-primary text-primary-foreground font-bold px-2 py-0.5 rounded-full shadow-sm">
              Mới
            </span>
          </div>
        </button>
      );
    }

    // Variant 2: Floating Button (Pages without Header or as a quick bottom-right FAB)
    if (variant === "floating") {
      return (
        <motion.button
          type="button"
          onClick={handleClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          title="Hướng dẫn & Khám phá TVP Music"
          aria-label="Hướng dẫn & Khám phá TVP Music"
          className={cn(
            "fixed bottom-24 right-4 z-40 sm:bottom-28 sm:right-6 md:bottom-8 md:right-8",
            "group flex items-center justify-center gap-2 p-2.5 sm:px-3.5 sm:py-2 rounded-full",
            "bg-background/90 dark:bg-zinc-950/90 backdrop-blur-xl",
            "border border-primary/30 shadow-xl shadow-black/25 text-foreground",
            "hover:border-primary/60 hover:bg-muted/80 transition-all",
            className
          )}
        >
          <div className="relative flex items-center justify-center">
            <Compass className="size-4.5 text-primary group-hover:rotate-45 transition-transform duration-300" />
            {hasUnseen && (
              <span className="absolute -top-1 -right-1 flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
            )}
          </div>

          <span className="hidden sm:inline text-xs font-bold text-foreground/90 tracking-tight">
            Khám phá
          </span>
        </motion.button>
      );
    }

    // Variant 3: Header Button (Progressive tier: mobile icon -> lg pill -> xl pill + tip tag)
    return (
      <button
        type="button"
        data-tour="tour-help-trigger"
        onClick={handleClick}
        title="Hướng dẫn & Khám phá tính năng"
        aria-label="Hướng dẫn & Khám phá tính năng"
        className={cn(
          "group relative flex items-center justify-center gap-1.5 h-9 rounded-full transition-all duration-200 outline-none",
          "focus-visible:ring-2 focus-visible:ring-primary/50 active:scale-95",
          // Mobile & Tablet (< 1024px): compact rounded icon button
          "size-9 text-muted-foreground hover:text-foreground hover:bg-muted/70",
          // Laptop & Desktop (lg+): elegant badge pill button
          "lg:w-auto lg:px-3 lg:bg-muted/40 lg:border lg:border-border/40 lg:hover:bg-muted/80 lg:hover:border-primary/30",
          className
        )}
      >
        <div className="relative flex items-center justify-center">
          <Compass className="size-4 text-primary group-hover:rotate-45 transition-transform duration-300" />
          {hasUnseen && (
            <span className="absolute -top-0.5 -right-0.5 flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
          )}
        </div>

        {/* Laptop & Desktop lg+ label */}
        <span className="hidden lg:inline text-xs font-bold text-foreground/90 tracking-tight">
          Khám phá
        </span>

        {/* Small sparkling tip tag on desktop xl+ */}
        {hasUnseen && (
          <span className="hidden xl:inline-flex items-center gap-0.5 text-[10px] bg-primary/15 text-primary font-bold px-1.5 py-0.5 rounded-full">
            <Sparkles className="size-2.5" />
            Mẹo
          </span>
        )}
      </button>
    );
  }
);

CompassTourButton.displayName = "CompassTourButton";
