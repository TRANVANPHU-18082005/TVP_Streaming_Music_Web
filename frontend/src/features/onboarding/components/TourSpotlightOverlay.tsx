// src/features/onboarding/components/TourSpotlightOverlay.tsx
import React, { memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TargetRect } from "../types/tour.types";

interface TourSpotlightOverlayProps {
  targetRect: TargetRect | null;
  padding?: number;
  onOverlayClick?: () => void;
}

export const TourSpotlightOverlay = memo(
  ({ targetRect, padding = 8, onOverlayClick }: TourSpotlightOverlayProps) => {
    // If no target is available (centered modal mode), show uniform backdrop
    if (!targetRect) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[9990] bg-black/75 backdrop-blur-[2px]"
          onClick={onOverlayClick}
        />
      );
    }

    const screenWidth = typeof window !== "undefined" ? window.innerWidth : 390;
    const screenHeight = typeof window !== "undefined" ? window.innerHeight : 844;

    const x = Math.max(2, Math.min(targetRect.left - padding, screenWidth - 24));
    const y = Math.max(2, Math.min(targetRect.top - padding, screenHeight - 24));
    const width = Math.max(16, Math.min(targetRect.width + padding * 2, screenWidth - x - 2));
    const height = Math.max(16, Math.min(targetRect.height + padding * 2, screenHeight - y - 2));
    const radius = Math.min(16, width / 2, height / 2);

    return (
      <div className="fixed inset-0 z-[9990] overflow-hidden pointer-events-auto">
        {/* SVG Cutout Mask */}
        <svg
          className="absolute inset-0 size-full pointer-events-auto"
          onClick={onOverlayClick}
          aria-hidden="true"
        >
          <defs>
            <mask id="tvp-tour-cutout-mask">
              {/* White background: overlay opaque everywhere */}
              <rect width="100%" height="100%" fill="white" />
              {/* Black rounded rect: reveals the target element underneath */}
              <rect
                x={x}
                y={y}
                width={width}
                height={height}
                rx={radius}
                ry={radius}
                fill="black"
              />
            </mask>
          </defs>

          {/* Masked Dark Backdrop */}
          <rect
            width="100%"
            height="100%"
            fill="rgba(0, 0, 0, 0.76)"
            mask="url(#tvp-tour-cutout-mask)"
            className="transition-all duration-300"
          />
        </svg>

        {/* Animated Glowing Ring Border around highlighted target */}
        <AnimatePresence>
          <motion.div
            key={`${x}-${y}-${width}-${height}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed pointer-events-none z-[9991] rounded-2xl ring-2 ring-primary/90 shadow-[0_0_30px_hsl(var(--primary)/0.45)]"
            style={{
              left: x,
              top: y,
              width,
              height,
            }}
          >
            {/* Subtle corner sparkle effect */}
            <span className="absolute -top-1 -left-1 size-2 rounded-full bg-primary animate-ping" />
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }
);

TourSpotlightOverlay.displayName = "TourSpotlightOverlay";
