// src/features/onboarding/components/TourSpotlightOverlay.tsx
import { memo } from "react";
import { TargetRect } from "../types/tour.types";

interface TourSpotlightOverlayProps {
  targetRect: TargetRect | null;
  padding?: number;
  onOverlayClick?: () => void;
  onTargetClick?: () => void;
  targetClickTitle?: string;
}

export const TourSpotlightOverlay = memo(
  ({
    targetRect,
    padding = 8,
    onOverlayClick,
    onTargetClick,
    targetClickTitle,
  }: TourSpotlightOverlayProps) => {
    if (!targetRect) {
      return (
        <div
          className="fixed inset-0 z-[9990] bg-overlay/72 backdrop-blur-[2px] transition-opacity duration-200"
          onClick={onOverlayClick}
          aria-hidden="true"
        />
      );
    }

    const screenWidth = typeof window !== "undefined" ? window.innerWidth : 390;
    const screenHeight = typeof window !== "undefined" ? window.innerHeight : 844;

    const x = Math.max(2, Math.min(targetRect.left - padding, screenWidth - 24));
    const y = Math.max(2, Math.min(targetRect.top - padding, screenHeight - 24));
    const width = Math.max(16, Math.min(targetRect.width + padding * 2, screenWidth - x - 2));
    const height = Math.max(16, Math.min(targetRect.height + padding * 2, screenHeight - y - 2));
    const radius = Math.min(18, width / 2, height / 2);

    return (
      <div className="fixed inset-0 z-[9990] overflow-hidden pointer-events-auto">
        <svg
          className="absolute inset-0 size-full pointer-events-auto"
          onClick={onOverlayClick}
          aria-hidden="true"
        >
          <defs>
            <mask id="tvp-tour-cutout-mask">
              <rect width="100%" height="100%" fill="white" />
              <rect
                x={x}
                y={y}
                width={width}
                height={height}
                rx={radius}
                ry={radius}
                fill="black"
                className="transition-[x,y,width,height,rx,ry] duration-200 ease-out motion-reduce:transition-none"
              />
            </mask>
          </defs>

          <rect
            width="100%"
            height="100%"
            fill="hsl(var(--overlay) / 0.72)"
            mask="url(#tvp-tour-cutout-mask)"
          />
        </svg>

        {/* Persistent highlight ring — smoothly glides between targets without remounting */}
        <div
          aria-hidden="true"
          className="fixed pointer-events-none z-[9991] ring-2 ring-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.16),0_0_24px_hsl(var(--primary)/0.28)] transition-[left,top,width,height,border-radius] duration-200 ease-out motion-reduce:transition-none"
          style={{
            left: x,
            top: y,
            width,
            height,
            borderRadius: radius,
          }}
        />

        {/* Optional direct-jump hitbox on top of the spotlighted element */}
        {onTargetClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTargetClick();
            }}
            aria-label={targetClickTitle || "Mở mục đang hướng dẫn"}
            title={targetClickTitle || "Nhấn để đi tới mục này"}
            className="fixed z-[9992] bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/80 transition-[left,top,width,height,border-radius] duration-200 ease-out motion-reduce:transition-none"
            style={{
              left: x,
              top: y,
              width,
              height,
              borderRadius: radius,
            }}
          />
        )}
      </div>
    );
  },
);

TourSpotlightOverlay.displayName = "TourSpotlightOverlay";
