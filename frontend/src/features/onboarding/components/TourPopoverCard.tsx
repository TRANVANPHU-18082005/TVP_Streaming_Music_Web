// src/features/onboarding/components/TourPopoverCard.tsx
import React, { useMemo, useRef, useState, useLayoutEffect } from "react";
import { motion } from "framer-motion";
import { ChevronRight, ChevronLeft, X, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TargetRect, TourStep } from "../types/tour.types";
import { cn } from "@/lib/utils";

interface TourPopoverCardProps {
  step: TourStep;
  stepIndex: number;
  totalSteps: number;
  targetRect: TargetRect | null;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

export const TourPopoverCard: React.FC<TourPopoverCardProps> = ({
  step,
  stepIndex,
  totalSteps,
  targetRect,
  onNext,
  onPrev,
  onSkip,
}) => {
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  const cardRef = useRef<HTMLDivElement>(null);
  // Default estimated height before DOM measurement
  const [measuredHeight, setMeasuredHeight] = useState<number>(240);

  // Measure actual rendered height whenever step changes
  useLayoutEffect(() => {
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      if (rect.height > 0 && Math.abs(rect.height - measuredHeight) > 5) {
        setMeasuredHeight(rect.height);
      }
    }
  }, [step, measuredHeight]);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const displayDescription =
    isMobile && step.mobileDescription ? step.mobileDescription : step.description;

  // Calculate coordinates to position the popover card safely inside viewport
  const style = useMemo((): React.CSSProperties => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const margin = isMobile ? 8 : 12;
    const safeTop = isMobile ? 12 : 16;
    const safeBottom = window.innerHeight - (isMobile ? 12 : 16);
    const safeLeft = isMobile ? 10 : 12;
    const safeRight = window.innerWidth - (isMobile ? 10 : 12);

    const cardWidth = isMobile
      ? Math.min(352, window.innerWidth - 20)
      : Math.min(380, window.innerWidth - 32);
    const cardHeight = Math.min(measuredHeight, window.innerHeight * (isMobile ? 0.60 : 0.65));
    const placement = step.placement || "bottom";

    // If targetRect is missing or invalid, perfectly center inside viewport using pixel values
    if (!targetRect || typeof window === "undefined" || targetRect.width <= 0) {
      const top = Math.max(safeTop, (window.innerHeight - cardHeight) / 2);
      const left = Math.max(safeLeft, (window.innerWidth - cardWidth) / 2);
      return {
        position: "fixed",
        top: `${Math.round(top)}px`,
        left: `${Math.round(left)}px`,
        width: `${cardWidth}px`,
      };
    }

    let left = 0;
    if (isMobile) {
      // Strictly center horizontally on mobile within safe bounds
      left = Math.max(safeLeft, (window.innerWidth - cardWidth) / 2);
    } else {
      left = targetRect.left + targetRect.width / 2 - cardWidth / 2;
      left = Math.max(safeLeft, Math.min(left, safeRight - cardWidth));
    }

    const spaceAbove = targetRect.top - safeTop;
    const spaceBelow = safeBottom - targetRect.bottom;

    let top = 0;

    if (isMobile) {
      // Mobile-First Dynamic Adaptive Placement
      // 1. If target is large (> 52% of viewport height), dock to bottom to keep target visible
      if (targetRect.height > window.innerHeight * 0.52) {
        top = safeBottom - cardHeight;
      } else if (placement === "top") {
        if (spaceAbove >= cardHeight + margin) {
          top = targetRect.top - margin - cardHeight;
        } else if (spaceBelow >= cardHeight + margin) {
          top = targetRect.bottom + margin;
        } else {
          top = safeTop;
        }
      } else if (placement === "bottom") {
        if (spaceBelow >= cardHeight + margin) {
          top = targetRect.bottom + margin;
        } else if (spaceAbove >= cardHeight + margin) {
          top = targetRect.top - margin - cardHeight;
        } else {
          top = safeBottom - cardHeight;
        }
      } else {
        // Placement "left", "right", "center": adapt vertically based on hemisphere
        const targetMidY = targetRect.top + targetRect.height / 2;
        if (targetMidY < window.innerHeight / 2) {
          // Target is in top half -> place below
          top = spaceBelow >= cardHeight + margin ? targetRect.bottom + margin : safeBottom - cardHeight;
        } else {
          // Target is in bottom half -> place above
          top = spaceAbove >= cardHeight + margin ? targetRect.top - margin - cardHeight : safeTop;
        }
      }
    } else {
      // Desktop Placement Logic
      if (placement === "top") {
        if (spaceAbove >= cardHeight + margin) {
          top = targetRect.top - margin - cardHeight;
        } else if (spaceBelow >= cardHeight + margin) {
          top = targetRect.bottom + margin;
        } else {
          top = spaceAbove >= spaceBelow
            ? Math.max(safeTop, targetRect.top - margin - cardHeight)
            : Math.min(safeBottom - cardHeight, targetRect.bottom + margin);
        }
      } else if (placement === "bottom") {
        if (spaceBelow >= cardHeight + margin) {
          top = targetRect.bottom + margin;
        } else if (spaceAbove >= cardHeight + margin) {
          top = targetRect.top - margin - cardHeight;
        } else {
          top = spaceBelow >= spaceAbove
            ? Math.min(safeBottom - cardHeight, targetRect.bottom + margin)
            : Math.max(safeTop, targetRect.top - margin - cardHeight);
        }
      } else {
        if (spaceBelow >= cardHeight + margin) {
          top = targetRect.bottom + margin;
        } else {
          top = targetRect.top - margin - cardHeight;
        }
      }
    }

    // ABSOLUTE CLAMP: Guarantee that popover is 100% inside viewport
    top = Math.max(safeTop, Math.min(top, safeBottom - cardHeight));

    return {
      position: "fixed",
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${cardWidth}px`,
    };
  }, [targetRect, step.placement, measuredHeight, isMobile]);

  return (
    <motion.div
      ref={cardRef}
      key={step.id}
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 480, damping: 32 }}
      style={style}
      className={cn(
        "z-[9995] relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 md:p-6",
        "bg-popover/95 backdrop-blur-2xl",
        "border border-border/80 ring-1 ring-primary/20 shadow-floating",
        "text-foreground flex flex-col gap-2.5 sm:gap-3.5 max-h-[min(65vh,400px)] overflow-hidden",
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top accent hairline */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary/80 via-wave-1/60 to-transparent pointer-events-none" />

      {/* Header with Step Tag & Close Button */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/12 text-primary border border-primary/20 text-[11px] font-semibold tracking-wide">
            <Sparkles className="size-3 shrink-0" />
            <span className="truncate">{step.badge || `Bước ${stepIndex + 1}/${totalSteps}`}</span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
            {stepIndex + 1}/{totalSteps}
          </span>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          title="Đóng hướng dẫn"
          aria-label="Đóng hướng dẫn"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Title & Description with internal scroll if text is long */}
      <div className="flex flex-col gap-1.5 overflow-y-auto no-scrollbar pr-0.5">
        <h3 className="font-display text-base md:text-lg font-bold tracking-tight text-foreground leading-snug">
          {step.title}
        </h3>
        <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
          {displayDescription}
        </p>
      </div>

      {/* Progress Dots Indicator */}
      <div className="flex items-center gap-1.5 py-0.5 shrink-0">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              i === stepIndex
                ? "w-6 bg-primary"
                : i < stepIndex
                  ? "w-2 bg-primary/40"
                  : "w-1.5 bg-muted-foreground/25",
            )}
          />
        ))}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-2.5 border-t border-border/50 shrink-0">
        <button
          type="button"
          onClick={onSkip}
          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5"
        >
          Bỏ qua
        </button>

        <div className="flex items-center gap-2">
          {!isFirst && (
            <Button
              variant="outline"
              size="sm"
              onClick={onPrev}
              className="h-8 rounded-full px-3 text-xs font-medium"
            >
              <ChevronLeft className="size-3.5 mr-1" />
              Trước
            </Button>
          )}

          <Button
            size="sm"
            onClick={onNext}
            className="h-8 rounded-full px-4 text-xs font-semibold shadow-sm"
          >
            {isLast ? (
              <>
                <Check className="size-3.5 mr-1" />
                Hoàn tất
              </>
            ) : (
              <>
                Tiếp tục
                <ChevronRight className="size-3.5 ml-1" />
              </>
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
