// src/features/onboarding/components/TourBeacon.tsx
import React, { memo } from "react";
import { cn } from "@/lib/utils";

interface TourBeaconProps {
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  title?: string;
}

export const TourBeacon = memo(
  ({
    className,
    onClick,
    title = "Khám phá tính năng mới",
  }: TourBeaconProps) => {
    const sharedClass = cn(
      "relative flex size-3 items-center justify-center p-0",
      onClick && "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full",
      className,
    );

    const inner = (
      <>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 duration-1000 motion-reduce:hidden" />
        <span className="relative inline-flex size-2 rounded-full bg-primary ring-2 ring-background shadow-glow-xs" />
      </>
    );

    if (!onClick) {
      return (
        <span className={sharedClass} aria-hidden="true" title={title}>
          {inner}
        </span>
      );
    }

    return (
      <button
        type="button"
        title={title}
        aria-label={title}
        onClick={onClick}
        className={sharedClass}
      >
        {inner}
      </button>
    );
  },
);

TourBeacon.displayName = "TourBeacon";
