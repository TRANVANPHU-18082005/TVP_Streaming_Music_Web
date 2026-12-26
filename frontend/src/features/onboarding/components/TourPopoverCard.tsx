// src/features/onboarding/components/TourPopoverCard.tsx
import React, { useMemo, useRef, useState, useLayoutEffect } from "react";
import { motion } from "framer-motion";
import {
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  Check,
  Loader2,
  Navigation,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TargetRect, TourStep } from "../types/tour.types";
import { cn } from "@/lib/utils";

interface TourPopoverCardProps {
  step: TourStep;
  stepIndex: number;
  totalSteps: number;
  targetRect: TargetRect | null;
  isLocatingTarget?: boolean;
  onJumpToTarget?: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

type ResolvedSide = "top" | "bottom" | "left" | "right" | "center";

export const TourPopoverCard: React.FC<TourPopoverCardProps> = ({
  step,
  stepIndex,
  totalSteps,
  targetRect,
  isLocatingTarget = false,
  onJumpToTarget,
  onNext,
  onPrev,
  onSkip,
}) => {
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  const cardRef = useRef<HTMLDivElement>(null);
  const [measuredSize, setMeasuredSize] = useState({ width: 360, height: 220 });

  useLayoutEffect(() => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.height > 0) {
      setMeasuredSize((prev) =>
        Math.abs(prev.height - rect.height) > 4 || Math.abs(prev.width - rect.width) > 4
          ? { width: rect.width, height: rect.height }
          : prev,
      );
    }
  }, [step.id, step.description, step.mobileDescription]);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const displayDescription =
    isMobile && step.mobileDescription ? step.mobileDescription : step.description;

  const progressPct =
    totalSteps > 0 ? Math.round(((stepIndex + 1) / totalSteps) * 100) : 100;

  const { cardStyle, resolvedSide, arrowStyle } = useMemo((): {
    cardStyle: React.CSSProperties;
    resolvedSide: ResolvedSide;
    arrowStyle: React.CSSProperties | null;
  } => {
    if (typeof window === "undefined") {
      return {
        cardStyle: { position: "fixed", top: "50%", left: "50%" },
        resolvedSide: "center",
        arrowStyle: null,
      };
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 768;
    const gap = mobile ? 12 : 16;
    const safeTop = mobile ? 12 : 16;
    const safeBottom = vh - (mobile ? 14 : 16);
    const safeLeft = mobile ? 12 : 16;
    const safeRight = vw - (mobile ? 12 : 16);

    const cardWidth = mobile
      ? Math.min(356, vw - safeLeft * 2)
      : Math.min(380, vw - safeLeft * 2);
    const cardHeight = Math.min(measuredSize.height, vh * (mobile ? 0.56 : 0.65));
    const preferred = step.placement ?? "bottom";

    if (!targetRect || targetRect.width <= 0 || targetRect.height <= 0) {
      const top = Math.max(safeTop, (vh - cardHeight) / 2);
      const left = Math.max(safeLeft, (vw - cardWidth) / 2);
      return {
        cardStyle: {
          position: "fixed",
          top: `${Math.round(top)}px`,
          left: `${Math.round(left)}px`,
          width: `${cardWidth}px`,
        },
        resolvedSide: "center",
        arrowStyle: null,
      };
    }

    const targetMidX = targetRect.left + targetRect.width / 2;
    const targetMidY = targetRect.top + targetRect.height / 2;
    const spaceAbove = targetRect.top - safeTop;
    const spaceBelow = safeBottom - targetRect.bottom;
    const spaceLeft = targetRect.left - safeLeft;
    const spaceRight = safeRight - targetRect.right;

    let side: ResolvedSide = preferred;
    let top = safeTop;
    let left = Math.max(safeLeft, (vw - cardWidth) / 2);

    if (mobile) {
      left = Math.max(safeLeft, (vw - cardWidth) / 2);
      if (targetRect.height > vh * 0.5) {
        side = "center";
        top = safeBottom - cardHeight;
      } else if (preferred === "top" && spaceAbove >= cardHeight + gap) {
        side = "top";
        top = targetRect.top - gap - cardHeight;
      } else if (preferred === "bottom" && spaceBelow >= cardHeight + gap) {
        side = "bottom";
        top = targetRect.bottom + gap;
      } else if (spaceBelow >= cardHeight + gap) {
        side = "bottom";
        top = targetRect.bottom + gap;
      } else if (spaceAbove >= cardHeight + gap) {
        side = "top";
        top = targetRect.top - gap - cardHeight;
      } else {
        side = targetMidY < vh / 2 ? "bottom" : "top";
        top = side === "bottom" ? safeBottom - cardHeight : safeTop;
      }
    } else {
      const fitsLeft = spaceLeft >= cardWidth + gap;
      const fitsRight = spaceRight >= cardWidth + gap;
      const fitsTop = spaceAbove >= cardHeight + gap;
      const fitsBottom = spaceBelow >= cardHeight + gap;

      if (preferred === "left" && fitsLeft) {
        side = "left";
      } else if (preferred === "right" && fitsRight) {
        side = "right";
      } else if (preferred === "left" && fitsRight) {
        side = "right";
      } else if (preferred === "right" && fitsLeft) {
        side = "left";
      } else if (preferred === "top" && fitsTop) {
        side = "top";
      } else if (preferred === "bottom" && fitsBottom) {
        side = "bottom";
      } else if (preferred === "center") {
        side = "center";
      } else if (fitsBottom) {
        side = "bottom";
      } else if (fitsTop) {
        side = "top";
      } else if (fitsRight) {
        side = "right";
      } else if (fitsLeft) {
        side = "left";
      } else {
        side = spaceBelow >= spaceAbove ? "bottom" : "top";
      }

      if (side === "left") {
        left = targetRect.left - gap - cardWidth;
        top = targetMidY - cardHeight / 2;
      } else if (side === "right") {
        left = targetRect.right + gap;
        top = targetMidY - cardHeight / 2;
      } else if (side === "top") {
        left = targetMidX - cardWidth / 2;
        top = targetRect.top - gap - cardHeight;
      } else if (side === "bottom") {
        left = targetMidX - cardWidth / 2;
        top = targetRect.bottom + gap;
      } else {
        left = (vw - cardWidth) / 2;
        top = (vh - cardHeight) / 2;
      }
    }

    left = Math.max(safeLeft, Math.min(left, safeRight - cardWidth));
    top = Math.max(safeTop, Math.min(top, safeBottom - cardHeight));

    let arrow: React.CSSProperties | null = null;
    if (side === "top" || side === "bottom") {
      const relX = Math.max(20, Math.min(cardWidth - 20, targetMidX - left));
      arrow =
        side === "bottom"
          ? { top: -6, left: relX - 6 }
          : { bottom: -6, left: relX - 6 };
    } else if (side === "left" || side === "right") {
      const relY = Math.max(22, Math.min(cardHeight - 22, targetMidY - top));
      arrow =
        side === "right"
          ? { left: -6, top: relY - 6 }
          : { right: -6, top: relY - 6 };
    }

    return {
      cardStyle: {
        position: "fixed",
        top: `${Math.round(top)}px`,
        left: `${Math.round(left)}px`,
        width: `${cardWidth}px`,
      },
      resolvedSide: side,
      arrowStyle: arrow,
    };
  }, [targetRect, step.placement, measuredSize.height]);

  return (
    <motion.div
      ref={cardRef}
      key={step.id}
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      style={cardStyle}
      role="dialog"
      aria-live="polite"
      aria-label={step.title}
      className={cn(
        "z-[9995] relative rounded-3xl p-4 sm:p-5",
        "bg-card/96 dark:bg-card/92 backdrop-blur-xl",
        "border border-border/80 ring-1 ring-primary/20 shadow-floating",
        "text-card-foreground flex flex-col gap-3 max-h-[min(65vh,420px)]",
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Directional Caret */}
      {arrowStyle && (
        <span
          aria-hidden="true"
          style={arrowStyle}
          className={cn(
            "absolute size-3 rotate-45 bg-card border-border/80 pointer-events-none",
            resolvedSide === "bottom" && "border-l border-t",
            resolvedSide === "top" && "border-r border-b",
            resolvedSide === "right" && "border-l border-b",
            resolvedSide === "left" && "border-r border-t",
          )}
        />
      )}

      {/* Top accent hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-4 top-0 h-[2px] rounded-full bg-gradient-to-r from-primary via-wave-2 to-transparent pointer-events-none"
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/12 text-primary border border-primary/25 text-[11px] font-semibold tracking-wide truncate">
            <Sparkles className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {step.badge || `Bước ${stepIndex + 1}/${totalSteps}`}
            </span>
          </span>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
            {stepIndex + 1}/{totalSteps}
          </span>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors shrink-0"
          title="Đóng hướng dẫn (Esc)"
          aria-label="Đóng hướng dẫn"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-1.5 overflow-y-auto custom-scrollbar pr-0.5 min-h-0">
        <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-foreground leading-snug">
          {step.title}
        </h3>
        <p className="text-xs sm:text-[13.5px] text-muted-foreground leading-relaxed">
          {displayDescription}
        </p>

        {isLocatingTarget && !targetRect && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary/90 pt-0.5">
            <Loader2 className="size-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>Đang mở trang và định vị khu vực hướng dẫn...</span>
          </div>
        )}

        {onJumpToTarget && (step.actionTourId || step.actionRoute) && (
          <div className="pt-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onJumpToTarget}
              className="h-8 rounded-full px-3.5 text-xs font-semibold border border-primary/25 bg-primary/10 text-primary hover:bg-primary/15"
            >
              <Navigation className="size-3.5 mr-1.5 shrink-0" aria-hidden="true" />
              <span>{step.actionLabel || "Đi tới mục này"}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Sleek Progress Bar (never overflows even for 15+ steps) */}
      <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden shrink-0">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-1.5 py-1 rounded-lg"
          >
            Bỏ qua
          </button>
          <span className="hidden sm:inline text-[10px] font-mono text-muted-foreground/75">
            ← → · Esc
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isFirst && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrev}
              className="h-8 rounded-full px-3 text-xs font-semibold"
            >
              <ChevronLeft className="size-3.5 mr-0.5" />
              Trước
            </Button>
          )}

          <Button
            type="button"
            variant="brand"
            size="sm"
            onClick={onNext}
            className="h-8 rounded-full px-4 text-xs font-semibold"
          >
            {isLast ? (
              <>
                <Check className="size-3.5 mr-1" />
                Hoàn tất
              </>
            ) : (
              <>
                Tiếp tục
                <ChevronRight className="size-3.5 ml-0.5" />
              </>
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
