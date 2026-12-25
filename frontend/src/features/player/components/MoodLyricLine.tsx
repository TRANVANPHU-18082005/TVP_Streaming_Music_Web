"use client";

import {
  useRef,
  useEffect,
  useMemo,
  memo,
  useCallback,
  type CSSProperties,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { calibrateAccentForSurface } from "@/utils/color";

// ─────────────────────────────────────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────────────────────────────────────

const STYLE_ID = "__ml2-styles__";

const CSS = `
@keyframes ml-idle-pulse {
  0%,100% { opacity: 0.25; transform: scale(1); filter: blur(0.5px); }
  50%     { opacity: 0.85; transform: scale(1.18); filter: blur(0px); }
}
@keyframes ml-beat-glow {
  0%   { filter: drop-shadow(0 0 14px color-mix(in srgb, var(--ml-accent-color, hsl(var(--primary))) 70%, transparent)) brightness(1.15); }
  100% { filter: drop-shadow(0 2px 8px hsl(var(--media-bg) / 0.65)) brightness(1); }
}
.ml-idle-dot {
  animation: ml-idle-pulse 2.4s ease-in-out infinite;
}
.ml-line-beat .ml-word--active {
  animation: ml-beat-glow 0.4s ease-out;
}

/* Karaoke word fill — always high-contrast media-fg over video */
.ml-word {
  position: relative;
  display: inline-block;
  margin-right: 0.28em;
}
.ml-word__base {
  display: block;
  color: hsl(var(--media-fg) / 0.50);
  white-space: pre;
  transition: color 0.15s ease, text-shadow 0.15s ease;
  /* Multi-layered shadow để chống chìm vào khung hình video sáng */
  text-shadow: 0 2px 4px hsl(var(--media-bg) / 0.85), 0 4px 12px hsl(var(--media-bg) / 0.65), 0 0 20px hsl(var(--media-bg) / 0.45);
}
.ml-word__fill {
  position: absolute; top: 0; left: 0;
  display: block; white-space: pre;
  pointer-events: none;
  color: hsl(var(--media-fg));
  clip-path: inset(0 calc(100% - var(--ml-fill, 0%)) 0 0);
  will-change: clip-path;
  transition: clip-path 0.05s linear;
  text-shadow:
    0 2px 6px hsl(var(--media-bg) / 0.85),
    0 0 20px color-mix(in srgb, var(--ml-accent-color, hsl(var(--primary))) 55%, transparent);
}
.ml-word--active .ml-word__base {
  color: hsl(var(--media-fg) / 0.58);
}
.ml-word--done .ml-word__fill { clip-path: inset(0 0 0 0); }

/* Degraded: no fill */
.ml-degraded .ml-word__fill { display: none; }
.ml-degraded .ml-line-active .ml-word__base {
  color: hsl(var(--media-fg));
  text-shadow: 0 2px 8px hsl(var(--media-bg) / 0.9), 0 0 24px hsl(var(--media-bg) / 0.7);
}

/* Synced mode: whole-line highlight — crisp media-fg + accent halo */
.ml-synced-text {
  transition: color 0.3s ease, text-shadow 0.3s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  display: inline-block;
  text-shadow: 0 2px 6px hsl(var(--media-bg) / 0.85), 0 8px 16px hsl(var(--media-bg) / 0.65), 0 0 24px hsl(var(--media-bg) / 0.5);
}
.ml-synced-text--active {
  color: hsl(var(--media-fg));
  transform: scale(1.02);
  text-shadow:
    0 2px 6px hsl(var(--media-bg) / 0.88),
    0 8px 18px hsl(var(--media-bg) / 0.65),
    0 0 28px color-mix(in srgb, var(--ml-accent-color, hsl(var(--primary))) 55%, transparent);
}
.ml-synced-text--inactive {
  color: hsl(var(--media-fg) / 0.45);
  transform: scale(0.98);
}
`;

function injectStyles() {
  if (typeof document === "undefined") return;
  let s = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!s) {
    s = document.createElement("style");
    s.id = STYLE_ID;
    document.head.appendChild(s);
  }
  s.textContent = CSS;
}

// ─────────────────────────────────────────────────────────────────────────────
// TYPES — mirror IKaraokeLine word shape
// ─────────────────────────────────────────────────────────────────────────────

export interface MoodWord {
  word: string;
  startTime: number; // ms
  endTime: number; // ms
}

// ─────────────────────────────────────────────────────────────────────────────
// KARAOKE WORD — GPU clip-path fill
// ─────────────────────────────────────────────────────────────────────────────

const MoodKWord = memo(
  ({
    word,
    startTime,
    endTime,
    rafMs,
    active,
    fontSize,
  }: {
    word: string;
    startTime: number;
    endTime: number;
    rafMs: number;
    active: boolean;
    fontSize: string;
  }) => {
    const fillRef = useRef<HTMLSpanElement>(null);

    const progress = useMemo(() => {
      if (!active) return rafMs >= endTime ? 1 : 0;
      const dur = endTime - startTime;
      if (dur <= 0) return rafMs >= startTime ? 1 : 0;
      return Math.max(0, Math.min(1, (rafMs - startTime) / dur));
    }, [active, rafMs, startTime, endTime]);

    // Direct DOM mutation — no React re-render per rAF frame
    useEffect(() => {
      fillRef.current?.style.setProperty(
        "--ml-fill",
        `${Math.round(progress * 100)}%`,
      );
    }, [progress]);

    const isDone = progress >= 1;
    const isActive = active && progress > 0 && !isDone;

    return (
      <span
        className={`ml-word${isActive ? " ml-word--active" : ""}${isDone ? " ml-word--done" : ""}`}
      >
        <span className="ml-word__base" style={{ fontSize }}>
          {word}
        </span>
        <span
          ref={fillRef}
          className="ml-word__fill"
          style={{ fontSize }}
          aria-hidden="true"
        >
          {word}
        </span>
      </span>
    );
  },
);
MoodKWord.displayName = "MoodKWord";

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC PROPS
// ─────────────────────────────────────────────────────────────────────────────

export interface MoodLyricLineProps {
  /** Text of current line (always required) */
  currentText: string;
  /** Word-level timing for karaoke fill (optional) */
  currentWords?: MoodWord[];
  /** rAF-driven ms from useRafTime (required for karaoke/synced sync) */
  rafMs: number;
  /** Current line index — drives AnimatePresence key */
  currentIndex: number;
  /** startTime of current line in ms — for seek */
  currentStartTimeMs?: number;
  /** Index of word currently sung (drives beat pulse) */
  beatKey?: number;
  /** Accent color for fill gradient */
  accentColor?: string;
  /** If true: hide fill, only highlight line */
  degraded?: boolean;
  /** Mode: "karaoke" = word fill, "synced" = line-level highlight */
  mode?: "karaoke" | "synced";
  onSeek?: (timeS: number) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export const MoodLyricLine = memo(
  ({
    currentText,
    currentWords,
    rafMs,
    currentIndex,
    currentStartTimeMs,
    beatKey = -1,
    accentColor = "hsl(var(--primary))",
    degraded = false,
    mode = "synced",
    onSeek,
  }: MoodLyricLineProps) => {
    useEffect(() => {
      injectStyles();
    }, []);
    const lineRef = useRef<HTMLDivElement>(null);
    const prevBeat = useRef(-1);

    // Beat pulse on word boundary
    useEffect(() => {
      if (beatKey < 0 || beatKey === prevBeat.current) return;
      prevBeat.current = beatKey;
      const el = lineRef.current;
      if (!el) return;
      el.classList.remove("ml-line-beat");
      void el.offsetWidth;
      el.classList.add("ml-line-beat");
      const t = setTimeout(() => el.classList.remove("ml-line-beat"), 360);
      return () => clearTimeout(t);
    }, [beatKey]);

    const handleClick = useCallback(() => {
      if (onSeek && currentStartTimeMs !== undefined) {
        onSeek(currentStartTimeMs / 1000);
      }
    }, [onSeek, currentStartTimeMs]);

    // Adaptive font size
    const fontSize = useMemo(() => {
      const len = currentText.length;
      if (len <= 12) return "clamp(15px, 2.4vw, 19px)";
      if (len <= 22) return "clamp(13.5px, 2.1vw, 17px)";
      if (len <= 35) return "clamp(12px, 1.85vw, 15.5px)";
      return "clamp(11px, 1.65vw, 14px)";
    }, [currentText.length]);

    const resolvedAccent = useMemo(
      () => calibrateAccentForSurface(accentColor, "dark"),
      [accentColor],
    );

    const wrapperStyle: CSSProperties = {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      paddingBottom: 40,
      paddingTop: 80,
      background:
        "linear-gradient(to top, hsl(var(--media-bg) / 0.82) 0%, hsl(var(--media-bg) / 0.38) 55%, transparent 100%)",
      pointerEvents: "none",
      zIndex: 30,
      display: "flex",
      justifyContent: "center",
    };

    const innerStyle: CSSProperties = {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      width: "100%",
      maxWidth: 640,
      padding: "0 0.7rem",
      pointerEvents: onSeek ? "auto" : "none",
      cursor: onSeek ? "pointer" : "default",
      WebkitTapHighlightColor: "transparent",
    };

    const hasWords =
      mode === "karaoke" &&
      currentWords &&
      currentWords.length > 0 &&
      !degraded;

    return (
      <div style={wrapperStyle}>
        <div
          style={innerStyle}
          onClick={handleClick}
          role={onSeek ? "button" : undefined}
          tabIndex={onSeek ? 0 : undefined}
          aria-label={
            onSeek && currentText ? `Seek to: ${currentText}` : undefined
          }
          onKeyDown={(e) => {
            if (onSeek && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              handleClick();
            }
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {currentText ? (
              <motion.div
                key={`line-${currentIndex}`}
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  y: -10,
                  scale: 0.97,
                  transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
                }}
                style={{
                  display: "inline-block",
                  padding: "0.4em 0.2em",
                  lineHeight: 1.1,
                  userSelect: "none",
                  textAlign: "center",
                  // Set CSS variable cho accent glow (text luôn là --media-fg tương phản cao)
                  ...({
                    "--ml-accent-color": resolvedAccent,
                  } as React.CSSProperties),
                }}
              >
                <div
                  ref={lineRef}
                  className={`ml-line-active${degraded ? " ml-degraded" : ""}`}
                  style={{
                    lineHeight: 1.35,
                    fontWeight: 750,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {hasWords ? (
                    // KARAOKE MODE — word-level fill
                    <span>
                      {currentWords!.map((w, i) => (
                        <MoodKWord
                          key={i}
                          word={w.word}
                          startTime={w.startTime}
                          endTime={w.endTime}
                          rafMs={rafMs}
                          active={true}
                          fontSize={fontSize}
                        />
                      ))}
                    </span>
                  ) : (
                    // SYNCED MODE — whole-line color transition
                    <span
                      className="ml-synced-text ml-synced-text--active"
                      style={{
                        fontSize,
                        fontWeight: 750,
                        letterSpacing: "-0.01em",
                      }}
                    >
                      {currentText}
                    </span>
                  )}
                </div>
              </motion.div>
            ) : (
              // IDLE — 3 dots
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  height: 36,
                }}
              >
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="ml-idle-dot"
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "hsl(var(--media-fg))",
                      opacity: 0.75,
                      boxShadow: `0 0 12px ${resolvedAccent}`,
                      animationDelay: `${i * 0.4}s`,
                    }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  },
);

MoodLyricLine.displayName = "MoodLyricLine";
export default MoodLyricLine;
