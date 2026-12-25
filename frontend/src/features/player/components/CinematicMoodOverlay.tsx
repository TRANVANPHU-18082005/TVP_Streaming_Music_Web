import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  memo,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Film,
  Search,
  Check,
  Video,
  Loader2,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store/store";
import {
  setIsPlaying,
  nextTrack,
  prevTrack,
} from "@/features/player/slice/playerSlice";
import { VideoMoodEngine } from "./VideoMoodEngine";
import type { ITrack } from "@/features/track";
import { useMoodVideosQuery } from "@/features/mood-video/hooks/useMoodVideoQuery";
import { DEAFULT_APP } from "@/config/constants";
import { cn } from "@/lib/utils";
import { calibrateAccentForSurface } from "@/utils/color";
import { acquireScrollLock } from "@/utils/scrollLock";
import { TrackLikeButton } from "@/features/interaction/components/LikeButton";

// ─────────────────────────────────────────────────────────────────────────────
// CSS — inject synchronously, no FOUC
// ─────────────────────────────────────────────────────────────────────────────

const CMO_STYLE_ID = "__cmo-styles__";
const CMO_CSS = `
.cmo-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  overflow: hidden;
  background: hsl(var(--media-bg));
  contain: layout style paint;
}

.cmo-scrim-top {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 240px;
  background: linear-gradient(to bottom, hsl(var(--media-bg) / 0.88) 0%, hsl(var(--media-bg) / 0.42) 50%, transparent 100%);
  z-index: 10;
  pointer-events: none;
}
.cmo-scrim-bottom {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  height: 340px;
  background: linear-gradient(to top, hsl(var(--media-bg) / 0.96) 0%, hsl(var(--media-bg) / 0.62) 45%, transparent 100%);
  z-index: 10;
  pointer-events: none;
}

.cmo-controls {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: opacity 0.45s cubic-bezier(0.4, 0, 0.2, 1);
}
.cmo-controls--hidden { opacity: 0; pointer-events: none; }
.cmo-controls--visible { opacity: 1; pointer-events: auto; }

.cmo-lyric-center {
  position: absolute;
  inset: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8%;
  pointer-events: none;
}
.cmo-lyric-text {
  text-align: center;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 3.8vw, 3rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.25;
  color: hsl(var(--media-fg));
  text-shadow:
    0 4px 24px hsl(var(--media-bg) / 0.85),
    0 0 56px color-mix(in srgb, var(--cmo-accent, hsl(var(--primary))) 42%, transparent);
}

.cmo-seek {
  width: 100%;
  height: 4px;
  background: hsl(var(--media-border) / 0.22);
  border-radius: 99px;
  cursor: pointer;
  position: relative;
  transition: height 0.18s ease;
  touch-action: none;
}
.cmo-seek:hover { height: 6px; }
.cmo-seek-fill {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(
    90deg,
    hsl(var(--primary)),
    color-mix(in srgb, hsl(var(--primary)) 45%, hsl(var(--media-fg)))
  );
  position: relative;
}
.cmo-seek-fill::after {
  content: '';
  position: absolute;
  right: -7px; top: 50%;
  width: 14px; height: 14px;
  border-radius: 50%;
  background: hsl(var(--media-fg));
  transform: translateY(-50%) scale(0);
  transition: transform 0.18s ease;
  box-shadow:
    0 0 12px color-mix(in srgb, hsl(var(--primary)) 60%, transparent),
    0 2px 8px hsl(var(--media-bg) / 0.6);
}
.cmo-seek:hover .cmo-seek-fill::after { transform: translateY(-50%) scale(1); }

.cmo-picker-sheet {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  margin: 0 auto;
  width: 100%;
  z-index: 50;
  background: hsl(var(--media-surface) / 0.94);
  backdrop-filter: blur(28px) saturate(160%);
  border-radius: 24px 24px 0 0;
  border-top: 1px solid hsl(var(--media-border) / 0.14);
  box-shadow: 0 24px 64px hsl(var(--media-bg) / 0.65);
  max-height: 74vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
@media (min-width: 640px) {
  .cmo-picker-sheet {
    bottom: 16px;
    max-width: 42rem;
    border-radius: 24px;
    border: 1px solid hsl(var(--media-border) / 0.14);
  }
}
.cmo-picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 12px;
  padding: 4px 20px 24px;
  overflow-y: auto;
  scrollbar-width: none;
}
.cmo-picker-grid::-webkit-scrollbar { display: none; }

.cmo-vcard {
  aspect-ratio: 9/16;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  position: relative;
  border: 2px solid hsl(var(--media-border) / 0.08);
  transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
  background: hsl(var(--media-border) / 0.04);
}
.cmo-vcard:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 2px;
}
.cmo-vcard:hover { transform: scale(0.97); border-color: hsl(var(--media-border) / 0.28); }
.cmo-vcard--selected {
  border-color: hsl(var(--primary));
  transform: scale(0.96);
  box-shadow:
    0 0 0 1px hsl(var(--primary) / 0.4),
    0 8px 24px hsl(var(--media-bg) / 0.5);
}
.cmo-vcard img { width: 100%; height: 100%; object-fit: cover; opacity: 0.72; transition: opacity 0.2s; }
.cmo-vcard:hover img, .cmo-vcard--selected img { opacity: 0.94; }
.cmo-vcard-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(to top, hsl(var(--media-bg) / 0.9) 0%, transparent 58%);
}
.cmo-vcard-label {
  position: absolute; bottom: 0; left: 0; right: 0;
  padding: 8px 7px;
  font-size: 11px; font-weight: 600; color: hsl(var(--media-fg));
  line-height: 1.25;
  text-align: left;
}
.cmo-vcard-check {
  position: absolute; top: 6px; right: 6px;
  width: 20px; height: 20px;
  border-radius: 50%;
  background: hsl(var(--primary));
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 2px 8px hsl(var(--media-bg) / 0.5);
}

.cmo-btn {
  display: flex; align-items: center; justify-content: center;
  background: hsl(var(--media-surface) / 0.65);
  backdrop-filter: blur(12px);
  border: 1px solid hsl(var(--media-border) / 0.14);
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.18s, transform 0.12s, border-color 0.18s, filter 0.18s;
  color: hsl(var(--media-fg));
}
.cmo-btn:focus-visible {
  outline: 2px solid hsl(var(--primary) / 0.7);
  outline-offset: 2px;
}
.cmo-btn:hover {
  background: hsl(var(--media-surface) / 0.88);
  border-color: hsl(var(--media-border) / 0.24);
}
.cmo-btn:active { transform: scale(0.9); }
.cmo-btn:disabled { opacity: 0.35; pointer-events: none; }
.cmo-btn--play {
  width: 54px; height: 54px;
  background: hsl(var(--primary));
  color: hsl(var(--primary-foreground));
  border: 1px solid hsl(var(--media-border) / 0.2);
  box-shadow: 0 6px 24px hsl(var(--primary) / 0.42);
}
@media (min-width: 640px) {
  .cmo-btn--play {
    width: 64px; height: 64px;
  }
}
.cmo-btn--play:hover {
  background: hsl(var(--primary));
  filter: brightness(1.06);
  transform: scale(1.04);
}
.cmo-btn--md { width: 44px; height: 44px; }
.cmo-btn--sm { width: 38px; height: 38px; }
.cmo-btn--xs { width: 32px; height: 32px; background: hsl(var(--media-border) / 0.08); border-color: transparent; }
`;

if (typeof document !== "undefined") {
  let s = document.getElementById(CMO_STYLE_ID) as HTMLStyleElement | null;
  if (!s) {
    s = document.createElement("style");
    s.id = CMO_STYLE_ID;
    document.head.appendChild(s);
  }
  s.textContent = CMO_CSS;
}

// ─────────────────────────────────────────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────────────────────────────────────────

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// useIdleTimer — controls vanish after N ms of inactivity
// ─────────────────────────────────────────────────────────────────────────────

function useIdleTimer(delayMs = 3000) {
  const [idle, setIdle] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reset = useCallback(() => {
    setIdle(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setIdle(true), delayMs);
  }, [delayMs]);

  useEffect(() => {
    reset();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [reset]);

  return { idle, reset };
}

// ─────────────────────────────────────────────────────────────────────────────
// SEEK BAR
// ─────────────────────────────────────────────────────────────────────────────

const CmoSeekBar = memo(({
  getCurrentTime,
  duration,
  onSeek,
  isPlaying,
}: {
  getCurrentTime: () => number;
  duration: number;
  onSeek: (t: number) => void;
  isPlaying: boolean;
}) => {
  const [pct, setPct] = useState(0);
  const [displayTime, setDisplayTime] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    if (!isPlaying) {
      const t = getCurrentTime();
      setPct(duration > 0 ? (t / duration) * 100 : 0);
      setDisplayTime(t);
      return;
    }
    const id = setInterval(() => {
      if (dragging.current) return;
      const t = getCurrentTime();
      setPct(duration > 0 ? (t / duration) * 100 : 0);
      setDisplayTime(t);
    }, 250);
    return () => clearInterval(id);
  }, [isPlaying, duration, getCurrentTime]);

  const seekAt = useCallback((clientX: number) => {
    const bar = barRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
    setPct(ratio * 100);
    setDisplayTime(ratio * duration);
  }, [duration, onSeek]);

  return (
    <div className="w-full space-y-2">
      <div
        ref={barRef}
        className="cmo-seek"
        onClick={(e) => { e.stopPropagation(); seekAt(e.clientX); }}
        onPointerDown={(e) => {
          e.stopPropagation();
          dragging.current = true;
          seekAt(e.clientX);
          const onMove = (pe: PointerEvent) => seekAt(pe.clientX);
          const onUp = () => {
            dragging.current = false;
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        }}
        role="slider"
        aria-label="Tua thời gian phát"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={displayTime}
      >
        <div className="cmo-seek-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-[11px] text-media-fg-muted font-mono tabular-nums select-none">
        <span>{formatTime(displayTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
});
CmoSeekBar.displayName = "CmoSeekBar";

// ─────────────────────────────────────────────────────────────────────────────
// COMPACT VOLUME CONTROL
// ─────────────────────────────────────────────────────────────────────────────

const CmoVolume = memo(() => {
  const [muted, setMuted] = useState(false);
  const [vol, setVol] = useState(1);
  const [showSlider, setShowSlider] = useState(false);

  const audio = () =>
    document.getElementById("global-audio-player") as HTMLAudioElement | null;

  useEffect(() => {
    const a = audio();
    if (!a) return;
    const sync = () => {
      setMuted(a.muted);
      setVol(a.volume);
    };
    sync();
    a.addEventListener("volumechange", sync);
    return () => a.removeEventListener("volumechange", sync);
  }, []);

  const toggleMute = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const a = audio();
    if (!a) return;
    a.muted = !a.muted;
    setMuted(a.muted);
  }, []);

  const handleVol = useCallback((v: number) => {
    const a = audio();
    if (!a) return;
    a.volume = v;
    setVol(v);
    if (v === 0) { a.muted = true; setMuted(true); }
    else if (muted) { a.muted = false; setMuted(false); }
  }, [muted]);

  return (
    <div
      className="relative flex items-center"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setShowSlider(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setShowSlider(false);
      }}
    >
      <button
        type="button"
        className="cmo-btn cmo-btn--sm"
        onClick={toggleMute}
        aria-label={muted ? "Bỏ tắt tiếng" : "Tắt tiếng"}
      >
        {muted || vol === 0 ? (
          <VolumeX className="size-4" />
        ) : (
          <Volume2 className="size-4" />
        )}
      </button>
      <AnimatePresence>
        {showSlider && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="hidden sm:block absolute bottom-full left-0 pb-2.5 z-30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 rounded-full bg-media-surface/90 backdrop-blur-xl border border-media-border/16 px-3 py-2 shadow-floating">
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : vol}
                onChange={(e) => handleVol(Number(e.target.value))}
                style={{ width: 92 }}
                className="h-1 accent-primary cursor-pointer"
                aria-label="Âm lượng"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
CmoVolume.displayName = "CmoVolume";

// ─────────────────────────────────────────────────────────────────────────────
// MOOD VIDEO PICKER SHEET
// ─────────────────────────────────────────────────────────────────────────────

const MoodPickerSheet = memo(({
  open,
  onClose,
  currentVideoUrl,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  currentVideoUrl?: string;
  onSelect: (url: string) => void;
}) => {
  const [keyword, setKeyword] = useState("");

  const { data, isLoading } = useMoodVideosQuery({
    page: 1,
    limit: 40,
    keyword: keyword || undefined,
    isActive: true,
    sort: "popular",
  });

  const videos = data?.videos ?? [];

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="picker-bd"
            className="absolute inset-0 z-40 bg-overlay/65 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />
          {/* Sheet */}
          <motion.div
            key="picker-sheet"
            className="cmo-picker-sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top accent hairline */}
            <div
              aria-hidden="true"
              className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/55 to-transparent shrink-0"
            />

            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-media-border/25" />
            </div>

            {/* Header */}
            <div className="px-5 pt-1 pb-3 flex items-center gap-3 shrink-0">
              <div className="size-9 rounded-xl flex items-center justify-center shrink-0 bg-primary/18 border border-primary/30">
                <Film className="size-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm sm:text-base font-bold text-media-fg">
                  Chọn Mood Video
                </p>
                <p className="text-xs text-media-fg-muted">
                  Video sẽ lặp lại trong khi phát nhạc
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="size-8 rounded-full bg-media-border/10 flex items-center justify-center hover:bg-media-border/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <X className="size-4 text-media-fg-muted" />
              </button>
            </div>

            {/* Search */}
            <div className="px-5 pb-3 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-media-fg-muted" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm kiếm tâm trạng..."
                  aria-label="Tìm kiếm mood video"
                  className="w-full rounded-xl pl-9 pr-4 py-2 text-sm text-media-fg placeholder:text-media-fg-muted/70 outline-none transition-all bg-media-border/10 border border-media-border/15 focus:bg-media-border/15 focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Grid */}
            <div className="cmo-picker-grid flex-1">
              {isLoading
                ? Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-[9/16] rounded-[14px] skeleton opacity-35"
                    />
                  ))
                : videos.map((video) => {
                    const isSelected = video.videoUrl === currentVideoUrl;
                    return (
                      <button
                        key={video._id}
                        type="button"
                        onClick={() => { onSelect(video.videoUrl); onClose(); }}
                        className={cn("cmo-vcard", isSelected && "cmo-vcard--selected")}
                        aria-label={`${isSelected ? "Đang dùng" : "Chọn"}: ${video.title}`}
                      >
                        {video.thumbnailUrl ? (
                          <img src={video.thumbnailUrl} alt={video.title} loading="lazy" />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-media-border/5">
                            <Video className="size-5 text-media-fg-muted/40" />
                          </div>
                        )}
                        <div className="cmo-vcard-overlay" />
                        <div className="cmo-vcard-label">
                          <p className="line-clamp-2">{video.title}</p>
                          {video.tags?.length > 0 && (
                            <p className="text-media-fg-muted text-[10px] mt-0.5">
                              #{video.tags[0]}
                            </p>
                          )}
                        </div>
                        {isSelected && (
                          <div className="cmo-vcard-check">
                            <Check className="size-3 text-primary-foreground stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
              {!isLoading && videos.length === 0 && (
                <div className="col-span-full py-10 text-center text-media-fg-muted/70 text-sm">
                  Không tìm thấy video
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
});
MoodPickerSheet.displayName = "MoodPickerSheet";

// ─────────────────────────────────────────────────────────────────────────────
// CINEMATIC LYRIC OVERLAY
// ─────────────────────────────────────────────────────────────────────────────

type AnyLyricLine = {
  startTime?: number;
  endTime?: number;
  start?: number;
  end?: number;
  text: string;
};

const CinematicLyricOverlay = memo(({
  lyrics,
  getCurrentTime,
}: {
  lyrics: AnyLyricLine[] | null;
  getCurrentTime: () => number;
}) => {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (!lyrics?.length) {
      setText(null);
      return;
    }
    const tick = () => {
      const ms = getCurrentTime() * 1000;
      const active = lyrics.find((l) => {
        const start = l.startTime ?? l.start ?? 0;
        const end = l.endTime ?? l.end ?? 0;
        return ms >= start && ms <= end;
      });
      setText(active?.text ?? null);
    };
    tick(); // show the current line immediately instead of waiting for the first interval
    const id = setInterval(tick, 150);
    return () => clearInterval(id);
  }, [lyrics, getCurrentTime]);

  return (
    <div className="cmo-lyric-center" aria-live="polite" aria-atomic="true">
      <AnimatePresence mode="wait">
        {text && (
          <motion.p
            key={text}
            className="cmo-lyric-text"
            initial={{ opacity: 0, y: 22, scale: 0.94, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -14, scale: 0.97, filter: "blur(6px)" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
});
CinematicLyricOverlay.displayName = "CinematicLyricOverlay";

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC PROPS
// ─────────────────────────────────────────────────────────────────────────────

export interface CinematicMoodOverlayProps {
  track: ITrack;
  isPlaying: boolean;
  duration: number;
  getCurrentTime: () => number;
  onSeek: (t: number) => void;
  onClose: () => void;
  lyrics: AnyLyricLine[] | null;
  accentColor?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export const CinematicMoodOverlay = memo(({
  track,
  isPlaying,
  duration,
  getCurrentTime,
  onSeek,
  onClose,
  lyrics,
  accentColor = "hsl(var(--primary))",
}: CinematicMoodOverlayProps) => {
  const dispatch = useDispatch();

  // Resolved mood video — user can override with picker
  const [customVideoUrl, setCustomVideoUrl] = useState<string | undefined>(
    track.moodVideo?.videoUrl
  );

  useEffect(() => {
    setCustomVideoUrl(track.moodVideo?.videoUrl);
  }, [track._id, track.moodVideo?.videoUrl]);

  const videoSrc = customVideoUrl ?? DEAFULT_APP.MOOD_VIDEO_DEFAULT_VALUES;

  // Idle timer: controls fade out after 3s
  const { idle, reset: resetIdle } = useIdleTimer(3000);

  // Picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [videoSwitching, setVideoSwitching] = useState(false);

  // Redux state
  const isLoading = useSelector((s: RootState) => {
    const ls = s.player.loadingState;
    return ls === "loading" || ls === "buffering";
  });
  const canPrev = useSelector((s: RootState) =>
    s.player.currentIndex > 0 ||
    s.player.repeatMode !== "off" ||
    s.player.isShuffling,
  );
  const canNext = useSelector((s: RootState) => {
    const { currentIndex, activeQueueIds, repeatMode, isShuffling } = s.player;
    return (
      currentIndex < activeQueueIds.length - 1 ||
      repeatMode !== "off" ||
      isShuffling
    );
  });

  const handleToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(setIsPlaying(!isPlaying));
  }, [dispatch, isPlaying]);

  const handlePrev = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (canPrev) dispatch(prevTrack(getCurrentTime()));
  }, [canPrev, getCurrentTime, dispatch]);

  const handleNext = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (canNext) dispatch(nextTrack());
  }, [canNext, dispatch]);

  // Option A: auto-close when music pauses
  useEffect(() => {
    if (!isPlaying) {
      const t = setTimeout(onClose, 500);
      return () => clearTimeout(t);
    }
  }, [isPlaying, onClose]);

  // Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pickerOpen) { setPickerOpen(false); return; }
      onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose, pickerOpen]);

  // Prevent body scroll
  useEffect(() => {
    return acquireScrollLock("cinematic-mood-overlay");
  }, []);

  const controlsVisible = !idle && !pickerOpen;
  const calibratedAccent = useMemo(
    () => calibrateAccentForSurface(accentColor, "dark"),
    [accentColor],
  );

  return (
    <motion.div
      className="cmo-overlay"
      style={{ ["--cmo-accent" as string]: calibratedAccent }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.38, ease: "easeOut" }}
      onMouseMove={resetIdle}
      onTouchStart={resetIdle}
      role="dialog"
      aria-modal="true"
      aria-label={`Cinematic: ${track.title}`}
    >
      {/* ── VIDEO ── */}
      <div style={{ position: "absolute", inset: 0 }}>
        <VideoMoodEngine
          src={videoSrc}
          isPlaying={isPlaying}
          accentColor={calibratedAccent}
          blur={0}
          onSwitchChange={setVideoSwitching}
        />
      </div>

      <AnimatePresence>
        {videoSwitching && (
          <motion.div
            key="video-switching"
            className="absolute left-1/2 top-24 z-30 -translate-x-1/2 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-media-fg bg-media-bg/65 backdrop-blur-md border border-media-border/15 pointer-events-none"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            role="status"
          >
            <Loader2 className="size-3.5 animate-spin" />
            Đang tải video...
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── GRADIENT SCRIMS ── */}
      <div className="cmo-scrim-top" />
      <div className="cmo-scrim-bottom" />

      {/* ── LYRICS ── */}
      <CinematicLyricOverlay lyrics={lyrics} getCurrentTime={getCurrentTime} />

      {/* ── CONTROLS ── */}
      <div
        className={cn(
          "cmo-controls",
          controlsVisible ? "cmo-controls--visible" : "cmo-controls--hidden",
        )}
        onClick={resetIdle}
      >
        {/* TOP BAR */}
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[1fr_minmax(0,2.4fr)_1fr] items-start gap-2 px-3.5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 sm:pt-6 lg:px-10 lg:pt-8">
          {/* Close */}
          <button
            type="button"
            className="cmo-btn cmo-btn--sm justify-self-start"
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            aria-label="Thoát Cinematic"
          >
            <ChevronDown className="size-5" />
          </button>

          {/* Track info */}
          <div className="flex w-full min-w-0 flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-media-fg mb-1.5">
              <Film className="size-3 text-primary" />
              Cinematic
            </span>
            <p
              className="font-display text-base sm:text-lg font-bold text-media-fg truncate w-full leading-tight"
              title={track.title}
            >
              {track.title}
            </p>
            <p className="text-xs sm:text-sm truncate w-full text-media-fg-muted mt-0.5">
              {track.artist?.name ?? ""}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 justify-self-end">
            <div className="flex items-center justify-center size-[38px] rounded-full bg-media-surface/65 backdrop-blur-md border border-media-border/14 hover:bg-media-surface/88 hover:border-media-border/24 transition-colors">
              <TrackLikeButton
                id={track._id}
                className="size-full justify-center text-media-fg hover:text-[hsl(var(--error))]"
              />
            </div>
            <button
              type="button"
              className={cn(
                "cmo-btn cmo-btn--sm",
                pickerOpen && "bg-primary/25 border-primary/45 text-primary",
              )}
              onClick={(e) => { e.stopPropagation(); setPickerOpen((v) => !v); resetIdle(); }}
              aria-label="Đổi mood video"
              title="Đổi mood video"
            >
              <Film className="size-4" />
            </button>
          </div>
        </div>

        {/* BOTTOM BAR */}
        <div className="px-3 pb-4 sm:px-8 sm:pb-8 lg:pb-10 mb-[env(safe-area-inset-bottom,0px)]">
          <div className="mx-auto w-full max-w-3xl rounded-2xl sm:rounded-3xl bg-media-surface/55 backdrop-blur-2xl border border-media-border/14 shadow-floating px-3.5 py-3.5 sm:px-6 sm:py-5 space-y-3 sm:space-y-4">
            {/* Seek */}
            <CmoSeekBar
              getCurrentTime={getCurrentTime}
              duration={duration}
              onSeek={onSeek}
              isPlaying={isPlaying}
            />

            {/* Controls row */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
              {/* Volume */}
              <div className="justify-self-start flex items-center">
                <CmoVolume />
              </div>

              {/* Playback */}
              <div className="justify-self-center flex items-center gap-2.5 sm:gap-5">
                <button
                  type="button"
                  className="cmo-btn cmo-btn--sm"
                  onClick={handlePrev}
                  disabled={!canPrev}
                  aria-label="Bài trước"
                >
                  <SkipBack className="size-4.5 fill-current" />
                </button>

                <button
                  type="button"
                  className="cmo-btn cmo-btn--play"
                  onClick={handleToggle}
                  disabled={isLoading}
                  aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={isLoading ? "load" : isPlaying ? "pause" : "play"}
                      initial={{ scale: 0.5, opacity: 0, rotate: isPlaying ? 10 : -10 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="flex items-center justify-center"
                    >
                      {isLoading ? (
                        <Loader2 className="size-6 sm:size-7 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="size-6 sm:size-7 fill-current" />
                      ) : (
                        <Play className="size-6 sm:size-7 fill-current ml-0.5" />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </button>

                <button
                  type="button"
                  className="cmo-btn cmo-btn--sm"
                  onClick={handleNext}
                  disabled={!canNext}
                  aria-label="Bài tiếp"
                >
                  <SkipForward className="size-4.5 fill-current" />
                </button>
              </div>

              {/* Right action: open video picker */}
              <div className="justify-self-end flex items-center">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setPickerOpen(true); resetIdle(); }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full h-[38px] px-2.5 sm:px-3.5 text-xs font-semibold bg-media-surface/65 hover:bg-media-surface/88 border border-media-border/14 text-media-fg whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  aria-label="Chọn nền video"
                >
                  <Film className="size-3.5 text-primary shrink-0" />
                  <span className="hidden min-[380px]:inline">Nền</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MOOD PICKER SHEET ── */}
      <MoodPickerSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        currentVideoUrl={customVideoUrl}
        onSelect={(url) => setCustomVideoUrl(url)}
      />
    </motion.div>
  );
});

CinematicMoodOverlay.displayName = "CinematicMoodOverlay";
export default CinematicMoodOverlay;
