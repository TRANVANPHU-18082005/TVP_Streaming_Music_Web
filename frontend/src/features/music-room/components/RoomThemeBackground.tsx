import { memo } from "react";
import type { RoomTheme } from "../types/room.types";
import { ROOM_THEMES } from "../types/room.types";

interface Props {
  theme: RoomTheme;
}

/** Deterministic ambient particles so renders are pure and flicker-free. */
const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const s = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    size: 2 + s(1) * 4,
    left: s(2) * 100,
    top: s(3) * 100,
    duration: 3.5 + s(4) * 3.5,
    delay: s(5) * 4.5,
  };
});

const RoomThemeBackground = memo(({ theme }: Props) => {
  const config = ROOM_THEMES[theme] ?? ROOM_THEMES.bar;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Base theme gradient */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${config.gradient} opacity-90`}
      />

      {/* Ambient glow orbs */}
      <div
        className="absolute top-1/4 left-1/4 size-96 rounded-full blur-[120px] opacity-25 animate-pulse"
        style={{ backgroundColor: config.accent }}
      />
      <div
        className="absolute bottom-1/4 right-1/4 size-64 rounded-full blur-[90px] opacity-15 animate-pulse"
        style={{ backgroundColor: config.accent, animationDelay: "1.5s" }}
      />

      {/* Floating particles for festival / hype */}
      {(theme === "festival" || theme === "hype") &&
        PARTICLES.map((p, i) => (
          <div
            key={i}
            className="absolute rounded-full opacity-0"
            style={{
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: config.accent,
              left: `${p.left}%`,
              top: `${p.top}%`,
              animation: `float-particle ${p.duration}s ease-in-out infinite`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}

      {/* Subtle scanlines for bar theme */}
      {theme === "bar" && (
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(var(--media-fg) / 0.08) 2px, hsl(var(--media-fg) / 0.08) 4px)",
          }}
        />
      )}

      {/* Gentle wave for chill theme */}
      {theme === "chill" && (
        <div className="absolute bottom-0 left-0 right-0 h-32 opacity-20">
          <svg
            viewBox="0 0 1440 80"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <path
              fill={config.accent}
              className="animate-[room-wave_6s_ease-in-out_infinite]"
              d="M0,40 C360,80 720,0 1080,40 C1260,60 1350,40 1440,40 L1440,80 L0,80 Z"
            />
          </svg>
        </div>
      )}

      <style>{`
        @keyframes float-particle {
          0%, 100% { opacity: 0; transform: translateY(0px) scale(0); }
          50% { opacity: 0.75; transform: translateY(-28px) scale(1); }
        }
        @keyframes room-wave {
          0%, 100% { d: path("M0,40 C360,80 720,0 1080,40 C1260,60 1350,40 1440,40 L1440,80 L0,80 Z"); }
          50% { d: path("M0,20 C360,0 720,60 1080,20 C1260,10 1350,30 1440,20 L1440,80 L0,80 Z"); }
        }
      `}</style>
    </div>
  );
});

RoomThemeBackground.displayName = "RoomThemeBackground";
export default RoomThemeBackground;
