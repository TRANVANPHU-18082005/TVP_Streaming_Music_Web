import { memo } from "react";
import { motion } from "framer-motion";

interface PlayerBackgroundProps {
  coverImage?: string;
  dominantColor?: string; // e.g. "hsl(260 70% 60%)"
  focusMode: boolean;
  isPlaying: boolean;
}

const PLAYER_BG_STYLE_ID = "__fp-bg-styles__";
const PLAYER_BG_CSS = `
  @keyframes fp-bg-orb-a {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    33%     { transform: translate3d(42px,-28px,0) scale(1.08); }
    66%     { transform: translate3d(-18px,36px,0) scale(0.95); }
  }
  @keyframes fp-bg-orb-b {
    0%,100% { transform: translate3d(0,0,0) scale(1); }
    40%     { transform: translate3d(-38px,22px,0) scale(1.06); }
    75%     { transform: translate3d(26px,-18px,0) scale(0.97); }
  }
  @keyframes fp-bg-grain {
    0%,100% { transform: translate(0,0); }
    25%     { transform: translate(-1px,1px); }
    50%     { transform: translate(1px,-1px); }
    75%     { transform: translate(-1px,-1px); }
  }
  .fp-bg-orb-a { animation: fp-bg-orb-a 22s ease-in-out infinite; }
  .fp-bg-orb-b { animation: fp-bg-orb-b 30s ease-in-out infinite; }
  .fp-bg-grain { animation: fp-bg-grain 0.22s steps(1) infinite; }
  @media (prefers-reduced-motion: reduce) {
    .fp-bg-orb-a, .fp-bg-orb-b, .fp-bg-grain {
      animation: none !important;
    }
  }
`;

if (typeof document !== "undefined") {
  let s = document.getElementById(PLAYER_BG_STYLE_ID) as HTMLStyleElement | null;
  if (!s) {
    s = document.createElement("style");
    s.id = PLAYER_BG_STYLE_ID;
    document.head.appendChild(s);
  }
  s.textContent = PLAYER_BG_CSS;
}

export const PlayerBackground = memo(
  ({
    coverImage,
    dominantColor = "hsl(var(--primary))",
    focusMode,
  }: PlayerBackgroundProps) => {
    return (
      <div
        className="bg-media-bg absolute inset-0 -z-10 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        {/* ── L1: HERO BLURRED ARTWORK ── */}
        {coverImage && (
          <motion.div
            key={coverImage}
            className="absolute inset-[-14%] bg-cover bg-center"
            style={{
              backgroundImage: `url(${coverImage})`,
              filter: focusMode
                ? "blur(84px) saturate(1.0) brightness(0.42)"
                : "blur(56px) saturate(1.45) brightness(0.68)",
              transform: "scale(1.18)",
              willChange: "transform, filter",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: focusMode ? 0.3 : 0.64 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
        )}

        {/* ── L2: TRACK-ACCENT ATMOSPHERIC ORBS ── */}
        <motion.div
          animate={{ opacity: focusMode ? 0.08 : 0.22 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="absolute inset-0"
          style={{ mixBlendMode: "screen" }}
        >
          <div
            className="fp-bg-orb-a absolute rounded-full"
            style={{
              width: "56%",
              height: "62%",
              top: "-16%",
              left: "-12%",
              background: dominantColor,
              filter: "blur(110px)",
            }}
          />
          <div
            className="fp-bg-orb-b absolute rounded-full"
            style={{
              width: "52%",
              height: "58%",
              bottom: "-18%",
              right: "-12%",
              background: dominantColor,
              filter: "blur(110px)",
              opacity: 0.85,
            }}
          />
        </motion.div>

        {/* Subtle top-center ambient glow */}
        <motion.div
          className="absolute"
          style={{
            top: "6%",
            left: "50%",
            transform: "translateX(-50%)",
            width: "68%",
            height: "52%",
            borderRadius: "50%",
            background: dominantColor,
            filter: "blur(100px)",
          }}
          animate={{ opacity: focusMode ? 0.05 : 0.14 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />

        {/* ── L3: OPTICAL READABILITY SCRIM (pure --media-bg tokens) ── */}
        <div
          className="absolute inset-0"
          style={{
            background: `
              linear-gradient(
                to bottom,
                hsl(var(--media-bg) / 0.52) 0%,
                hsl(var(--media-bg) / 0.24) 28%,
                hsl(var(--media-bg) / 0.42) 60%,
                hsl(var(--media-bg) / 0.86) 100%
              ),
              radial-gradient(
                ellipse 85% 75% at 50% 42%,
                transparent 28%,
                hsl(var(--media-bg) / 0.56) 100%
              )
            `,
          }}
        />

        {/* ── L4: FILM GRAIN TEXTURE ── */}
        <svg
          className="fp-bg-grain absolute pointer-events-none"
          style={{
            inset: "-100px",
            opacity: 0.025,
            width: "calc(100% + 200px)",
            height: "calc(100% + 200px)",
          }}
          xmlns="http://www.w3.org/2000/svg"
        >
          <filter id="fp-grain-filter">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="4"
              stitchTiles="stitch"
            />
          </filter>
          <rect
            width="100%"
            height="100%"
            filter="url(#fp-grain-filter)"
            fill="hsl(var(--media-fg))"
          />
        </svg>

        {/* ── L5: FOCUS VIGNETTE ── */}
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 52% 56% at 50% 46%, transparent 28%, hsl(var(--media-bg) / 0.78) 100%)",
          }}
          animate={{ opacity: focusMode ? 1 : 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        />
      </div>
    );
  },
);
PlayerBackground.displayName = "PlayerBackground";
