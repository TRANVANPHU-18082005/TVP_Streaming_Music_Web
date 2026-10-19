// src/features/onboarding/components/TourBeacon.tsx
import React, { memo } from "react";
import { cn } from "@/lib/utils";

interface TourBeaconProps {
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  title?: string;
}

export const TourBeacon = memo(({ className, onClick, title = "Khám phá tính năng mới" }: TourBeaconProps) => {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={cn(
        "relative flex size-3 items-center justify-center p-0 cursor-pointer focus:outline-none",
        className
      )}
    >
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 duration-1000" />
      <span className="relative inline-flex size-2 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
    </button>
  );
});

TourBeacon.displayName = "TourBeacon";
