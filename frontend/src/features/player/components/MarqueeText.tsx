import React, { memo, useRef, useEffect, useState, useId } from "react";
import { cn } from "@/lib/utils";

export interface MarqueeContentProps {
  children: React.ReactNode;
  /** Optional non-interactive duplicate rendered when scrolling loops seamlessly. */
  duplicate?: React.ReactNode;
  className?: string;
  /** Scroll speed in px/s (default 34). */
  speed?: number;
  /** Pause duration in ms at the start before scrolling begins (default 1800). */
  pauseMs?: number;
  /** Space in px between copy 1 and copy 2 during seamless loop (default 40). */
  gap?: number;
  /** Force static rendering with no animation. */
  disabled?: boolean;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

export const MarqueeContent = memo(
  ({
    children,
    duplicate,
    className,
    speed = 34,
    pauseMs = 1800,
    gap = 40,
    disabled = false,
  }: MarqueeContentProps) => {
    const outerRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLSpanElement>(null);
    const [distance, setDistance] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isOverflowing, setIsOverflowing] = useState(false);
    const prefersReducedMotion = usePrefersReducedMotion();

    const uid = useId().replace(/:/g, "_");
    const effectiveDisabled = disabled || prefersReducedMotion;

    useEffect(() => {
      const outer = outerRef.current;
      const measureEl = measureRef.current;
      if (!outer || !measureEl) return;

      const measure = () => {
        const contentWidth = measureEl.scrollWidth;
        const containerWidth = outer.clientWidth;
        const overflow = contentWidth - containerWidth;

        if (!effectiveDisabled && containerWidth > 0 && overflow > 4) {
          const travel = Math.ceil(contentWidth + gap);
          const scrollSec = travel / Math.max(12, speed);
          const pauseSec = Math.max(0.4, pauseMs / 1000);
          setDistance(travel);
          setDuration(pauseSec + scrollSec);
          setIsOverflowing(true);
        } else {
          setDistance(0);
          setDuration(0);
          setIsOverflowing(false);
        }
      };

      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(outer);
      ro.observe(measureEl);
      return () => ro.disconnect();
    }, [children, speed, pauseMs, gap, effectiveDisabled]);

    const shouldAnimate = isOverflowing && !effectiveDisabled && distance > 0 && duration > 0;
    const pauseFrac = shouldAnimate
      ? Math.min(45, (pauseMs / 1000 / duration) * 100)
      : 0;
    const animName = `_mq_${uid}_${distance}`;

    const keyframes = shouldAnimate
      ? `@keyframes ${animName} {
          0% { transform: translate3d(0, 0, 0); }
          ${pauseFrac.toFixed(2)}% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-${distance}px, 0, 0); }
        }`
      : "";

    return (
      <div
        ref={outerRef}
        className={cn(
          "group relative overflow-hidden whitespace-nowrap max-w-full",
          shouldAnimate && "px-2 -mx-2",
          !shouldAnimate && effectiveDisabled && "truncate",
          className,
        )}
        style={
          shouldAnimate
            ? {
                maskImage:
                  "linear-gradient(to right, transparent 0px, black 10px, black calc(100% - 20px), transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0px, black 10px, black calc(100% - 20px), transparent 100%)",
              }
            : undefined
        }
      >
        {shouldAnimate && <style>{keyframes}</style>}

        <div
          className={cn(
            "inline-flex items-baseline whitespace-nowrap",
            shouldAnimate &&
              "will-change-transform group-hover:[animation-play-state:paused]",
          )}
          style={
            shouldAnimate
              ? {
                  animationName: animName,
                  animationDuration: `${duration.toFixed(2)}s`,
                  animationTimingFunction: "linear",
                  animationIterationCount: "infinite",
                  animationPlayState: "var(--marquee-play-state, running)",
                }
              : undefined
          }
        >
          <span
            ref={measureRef}
            className="inline-flex items-baseline whitespace-nowrap shrink-0"
          >
            {children}
          </span>

          {shouldAnimate && (
            <span
              aria-hidden="true"
              className="inline-flex items-baseline whitespace-nowrap shrink-0 select-none pointer-events-none"
              style={{ marginLeft: `${gap}px` }}
            >
              {duplicate ?? children}
            </span>
          )}
        </div>
      </div>
    );
  },
);
MarqueeContent.displayName = "MarqueeContent";

export interface MarqueeTextProps {
  text: string;
  className?: string;
  speed?: number;
  pauseMs?: number;
  gap?: number;
  disabled?: boolean;
}

export const MarqueeText = memo(
  ({
    text,
    className,
    speed = 34,
    pauseMs = 1800,
    gap = 40,
    disabled = false,
  }: MarqueeTextProps) => (
    <MarqueeContent
      className={className}
      speed={speed}
      pauseMs={pauseMs}
      gap={gap}
      disabled={disabled}
      duplicate={text}
    >
      {text}
    </MarqueeContent>
  ),
);
MarqueeText.displayName = "MarqueeText";
