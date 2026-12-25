// src/features/player/sleepTimer/NightClockOverlay.tsx
import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Moon,
  X,
  Play,
  Pause,
  SkipForward,
  Plus,
  CloudRain,
  CloudLightning,
  Waves,
  Droplets,
  Wind,
  Flame,
  Trees,
  Activity,
  Brain,
  SunDim,
  SlidersHorizontal,
  Music,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { useSleepTimer } from "./SleepTimerProvider";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setIsPlaying,
  nextTrack,
  seekTo,
  selectCurrentTrack,
} from "@/features/player/slice/playerSlice";
import { Slider } from "@/components/ui/slider";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { TrackTitleMarquee } from "../components/TrackTitleMarquee";
import { useContextSheet } from "@/app/provider/SheetProvider";
import { type AmbientSoundType } from "./ambientSound.service";
import { subscribeAudioClock, publishAudioClock } from "../utils/audioClock";
import { formatTime } from "@/utils/format";
import { cn } from "@/lib/utils";

function formatMs(ms: number) {
  if (ms <= 0) return "00:00";
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m.toString().padStart(2, "0")}:${ss.toString().padStart(2, "0")}`;
}

const AMBIENT_META: Record<
  AmbientSoundType,
  { label: string; icon: any; colorClass: string }
> = {
  none: { label: "Không âm nền", icon: Moon, colorClass: "text-media-fg-muted" },
  rain: { label: "Mưa đêm", icon: CloudRain, colorClass: "text-wave-6" },
  thunder: { label: "Sấm giông", icon: CloudLightning, colorClass: "text-wave-7" },
  ocean: { label: "Sóng biển", icon: Waves, colorClass: "text-wave-3" },
  stream: { label: "Suối rừng", icon: Droplets, colorClass: "text-wave-10" },
  breeze: { label: "Gió đêm", icon: Wind, colorClass: "text-wave-5" },
  campfire: { label: "Lửa trại", icon: Flame, colorClass: "text-wave-4" },
  birds: { label: "Rừng khuya", icon: Trees, colorClass: "text-wave-5" },
  white_noise: { label: "Ồn trắng", icon: Activity, colorClass: "text-wave-1" },
  binaural: { label: "Sóng Delta", icon: Brain, colorClass: "text-wave-9" },
};

const SOUND_CYCLE: AmbientSoundType[] = [
  "none",
  "rain",
  "thunder",
  "ocean",
  "stream",
  "breeze",
  "campfire",
  "birds",
  "white_noise",
  "binaural",
];

export const NightClockOverlay: React.FC = () => {
  const sleep = useSleepTimer();
  const { openSleepTimerSheet } = useContextSheet();
  const dispatch = useAppDispatch();
  const isPlaying = useAppSelector((s) => s.player.isPlaying);
  const duration = useAppSelector((s) => s.player.duration);
  const currentTrack = useAppSelector(selectCurrentTrack);

  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");
  const [brightness, setBrightness] = useState(1); // 0.15 to 1.0
  const [bottomControlMode, setBottomControlMode] = useState<"brightness" | "mixer">("brightness");
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);

  // Real-time bedside clock
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }),
      );
      setCurrentDate(
        now.toLocaleDateString("vi-VN", {
          weekday: "long",
          day: "numeric",
          month: "long",
        }),
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  // Real-time audio position subscription for seamless seek scrubber
  useEffect(() => {
    const audio = document.querySelector("audio");
    if (audio) {
      setAudioCurrentTime(audio.currentTime || 0);
    }
    return subscribeAudioClock((time) => {
      setAudioCurrentTime(time);
    });
  }, []);

  // Seek handler
  const handleSeek = useCallback(
    (newTime: number) => {
      const audio = document.querySelector("audio");
      if (audio) {
        const valid = Math.max(0, Math.min(duration || 1000, newTime));
        audio.currentTime = valid;
        setAudioCurrentTime(valid);
        publishAudioClock(valid);
        dispatch(seekTo(valid));
      }
    },
    [dispatch, duration],
  );

  // Jump delta handler (-10s / +10s)
  const handleJump = useCallback(
    (deltaSec: number) => {
      const audio = document.querySelector("audio");
      if (audio) {
        const cur = audio.currentTime || 0;
        const valid = Math.max(0, Math.min(duration || 1000, cur + deltaSec));
        audio.currentTime = valid;
        setAudioCurrentTime(valid);
        publishAudioClock(valid);
        dispatch(seekTo(valid));
      }
    },
    [dispatch, duration],
  );

  // Listen to Escape key to exit Night Mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sleep.setIsNightMode(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sleep]);

  if (!sleep.isNightMode) return null;

  const currentAmbientInfo = AMBIENT_META[sleep.ambientType] || AMBIENT_META.none;
  const AmbientIcon = currentAmbientInfo.icon;

  const handleCycleAmbientSound = () => {
    const currentIndex = SOUND_CYCLE.indexOf(sleep.ambientType);
    const nextIndex = (currentIndex + 1) % SOUND_CYCLE.length;
    sleep.setAmbientSound(SOUND_CYCLE[nextIndex]);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        className="fixed inset-0 z-[140] media-stage select-none overflow-y-auto no-scrollbar"
        style={{ filter: `brightness(${brightness})` }}
      >
        <div className="min-h-full flex flex-col justify-between p-4 sm:p-7 md:p-9 max-w-7xl mx-auto w-full gap-4">
          {/* Top Header */}
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2 text-primary text-xs sm:text-sm font-medium">
              <Moon className="size-4 animate-pulse text-primary" />
              <span className="hidden lg:flex">Chế độ Đêm thư giãn</span>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Ambient Sound Switcher Pill */}
              <button
                type="button"
                onClick={handleCycleAmbientSound}
                title="Nhấn để đổi hiệu ứng âm thanh ru ngủ"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full media-control text-xs transition-all active:scale-95"
              >
                <AmbientIcon className={cn("size-3.5", currentAmbientInfo.colorClass)} />
                <span className="truncate max-w-[90px] sm:max-w-none">{currentAmbientInfo.label}</span>
                {sleep.ambientType !== "none" && (
                  <span className="text-[10px] text-media-fg-muted font-mono">
                    {Math.round(sleep.ambientVolume * 100)}%
                  </span>
                )}
              </button>

              {/* Exit Night Clock Button */}
              <button
                type="button"
                onClick={() => sleep.setIsNightMode(false)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full media-control text-xs font-semibold transition-all active:scale-95"
              >
                <X className="size-3.5" />
                <span>Thoát</span>
              </button>
            </div>
          </div>

          {/* Center Clock & Sleep Countdown */}
          <div className="flex flex-col items-center justify-center text-center my-auto py-4 sm:py-8">
            <p className="text-media-fg-muted text-xs sm:text-sm md:text-base font-medium mb-2 sm:mb-3 capitalize tracking-wider">
              {currentDate}
            </p>

            {/* Glowing Minimalist Bedside Clock */}
            <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black tracking-tight text-media-fg font-mono tabular-nums drop-shadow-[0_0_40px_hsl(var(--primary)/0.4)]">
              {currentTime || "--:--"}
            </h1>

            {/* Sleep Timer Countdown Capsule */}
            {sleep.active ? (
              <div className="mt-5 sm:mt-7 flex flex-col items-center gap-3">
                <div className="inline-flex items-center gap-2.5 px-4 sm:px-5 py-2 rounded-full bg-media-surface/90 border border-primary/30 shadow-[0_0_24px_hsl(var(--primary)/0.25)]">
                  <Moon className="size-4 text-primary animate-pulse" />
                  <span className="text-xs sm:text-sm font-semibold text-primary">
                    Tự tắt sau:{" "}
                    <span className="font-bold text-media-fg font-mono text-sm sm:text-base ml-1">
                      {formatMs(sleep.remainingMs)}
                    </span>
                  </span>
                </div>

                {/* Quick Extend Buttons */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => sleep.extendMinutes(5)}
                    className="px-2.5 sm:px-3 py-1 rounded-full bg-media-surface/80 hover:bg-media-surface border border-media-border/15 text-[11px] sm:text-xs text-media-fg/85 transition-colors flex items-center gap-1 active:scale-95"
                  >
                    <Plus className="size-3 text-primary" /> 5 phút
                  </button>
                  <button
                    type="button"
                    onClick={() => sleep.extendMinutes(15)}
                    className="px-2.5 sm:px-3 py-1 rounded-full bg-media-surface/80 hover:bg-media-surface border border-media-border/15 text-[11px] sm:text-xs text-media-fg/85 transition-colors flex items-center gap-1 active:scale-95"
                  >
                    <Plus className="size-3 text-primary" /> 15 phút
                  </button>
                  <button
                    type="button"
                    onClick={() => sleep.cancel()}
                    className="px-2.5 sm:px-3 py-1 rounded-full bg-destructive/15 hover:bg-destructive/25 border border-destructive/30 text-[11px] sm:text-xs text-destructive transition-colors active:scale-95"
                  >
                    Hủy hẹn giờ
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 sm:mt-7">
                <button
                  type="button"
                  onClick={() => {
                    sleep.setIsNightMode(false);
                    openSleepTimerSheet();
                  }}
                  className="px-5 py-2 rounded-full bg-primary/20 border border-primary/30 text-primary text-xs sm:text-sm font-semibold hover:bg-primary/30 transition-all flex items-center gap-2 active:scale-95 shadow-[0_0_20px_hsl(var(--primary)/0.2)]"
                >
                  <Moon className="size-4 text-primary" />
                  <span>Bật hẹn giờ ngủ</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom Dock: Interactive Timeline & Controls */}
          <div className="w-full rounded-2xl sm:rounded-3xl bg-media-surface/70 border border-media-border/15 backdrop-blur-xl p-3 sm:p-4 shadow-2xl space-y-3">
            {/* Interactive Timeline Scrubber */}
            {currentTrack && duration > 0 && (
              <div className="flex items-center gap-2.5 w-full text-xs font-mono text-media-fg-muted px-1">
                <span className="w-10 text-right text-[11px] font-medium text-media-fg/80">
                  {formatTime(audioCurrentTime)}
                </span>
                <Slider
                  value={[Math.min(audioCurrentTime, duration)]}
                  min={0}
                  max={duration}
                  step={0.5}
                  onValueChange={(val) => handleSeek(val[0])}
                  className="cursor-pointer flex-1"
                />
                <span className="w-10 text-left text-[11px] font-medium text-media-fg-muted">
                  {formatTime(duration)}
                </span>
              </div>
            )}

            {/* Main Controls Row: Track Pill & Settings */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3 w-full">
              {/* Left: Track Info & Playback Buttons */}
              {currentTrack ? (
                <div className="flex items-center justify-between w-full md:w-auto gap-3">
                  {/* Track Info Capsule */}
                  <div className="flex items-center gap-2.5 min-w-0 max-w-[200px] sm:max-w-xs">
                    <ImageWithFallback
                      src={currentTrack.coverImage}
                      alt={currentTrack.title}
                      className="size-10 sm:size-11 rounded-xl object-cover ring-1 ring-media-border/15 shrink-0"
                    />
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <TrackTitleMarquee
                        id={currentTrack._id}
                        title={currentTrack.title}
                        mainArtist={
                          currentTrack.artist || {
                            _id: "",
                            name: "Unknown",
                            slug: "",
                          }
                        }
                        featuringArtists={currentTrack.featuringArtists}
                        className="text-xs sm:text-sm font-medium"
                        titleClassName="text-media-fg font-semibold"
                        artistClassName="text-[11px] text-media-fg-muted"
                      />
                    </div>
                  </div>

                  {/* Playback Controls with -10s / +10s seek */}
                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    {/* -10s Quick Seek */}
                    <button
                      type="button"
                      onClick={() => handleJump(-10)}
                      title="Tua lùi 10 giây"
                      aria-label="Tua lùi 10 giây"
                      className="p-2 rounded-full text-media-fg-muted hover:text-media-fg hover:bg-media-border/10 active:scale-95 transition-all flex items-center justify-center"
                    >
                      <RotateCcw className="size-4" />
                    </button>

                    {/* Play/Pause */}
                    <button
                      type="button"
                      onClick={() => dispatch(setIsPlaying(!isPlaying))}
                      aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                      className="size-10 rounded-full bg-media-fg text-media-bg hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shadow-lg shadow-media-bg/40"
                    >
                      {isPlaying ? (
                        <Pause className="size-4 fill-current" />
                      ) : (
                        <Play className="size-4 fill-current ml-0.5" />
                      )}
                    </button>

                    {/* +10s Quick Seek */}
                    <button
                      type="button"
                      onClick={() => handleJump(10)}
                      title="Tua tới 10 giây"
                      aria-label="Tua tới 10 giây"
                      className="p-2 rounded-full text-media-fg-muted hover:text-media-fg hover:bg-media-border/10 active:scale-95 transition-all flex items-center justify-center"
                    >
                      <RotateCw className="size-4" />
                    </button>

                    {/* Next Track */}
                    <button
                      type="button"
                      onClick={() => dispatch(nextTrack())}
                      title="Bài kế tiếp"
                      aria-label="Bài kế tiếp"
                      className="p-2 rounded-full text-media-fg-muted hover:text-media-fg hover:bg-media-border/10 active:scale-95 transition-all"
                    >
                      <SkipForward className="size-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-media-fg-muted/70">Chưa phát bài hát nào</div>
              )}

              {/* Right: Độ sáng & Hòa âm Controls */}
              <div className="w-full md:w-auto flex flex-col sm:flex-row items-center gap-2.5">
                {/* Segmented Control Pill */}
                <div className="flex items-center rounded-full bg-media-border/10 border border-media-border/15 p-0.5 text-xs w-full sm:w-auto justify-center">
                  <button
                    type="button"
                    onClick={() => setBottomControlMode("brightness")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-full transition-all font-medium text-xs flex-1 sm:flex-initial justify-center",
                      bottomControlMode === "brightness"
                        ? "bg-media-border/25 text-media-fg shadow-sm"
                        : "text-media-fg-muted hover:text-media-fg",
                    )}
                  >
                    <SunDim className="size-3.5" />
                    <span>Độ sáng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottomControlMode("mixer")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-full transition-all font-medium text-xs flex-1 sm:flex-initial justify-center",
                      bottomControlMode === "mixer"
                        ? "bg-media-border/25 text-media-fg shadow-sm"
                        : "text-media-fg-muted hover:text-media-fg",
                    )}
                  >
                    <SlidersHorizontal className="size-3.5" />
                    <span>Hòa âm</span>
                  </button>
                </div>

                {/* Sliders Container */}
                {bottomControlMode === "brightness" ? (
                  <div className="flex items-center gap-2.5 w-full sm:w-64 bg-media-surface/60 border border-media-border/15 rounded-2xl px-3 py-2">
                    <SunDim className="size-4 text-media-fg-muted shrink-0" />
                    <Slider
                      value={[brightness]}
                      min={0.15}
                      max={1.0}
                      step={0.05}
                      onValueChange={(val) => setBrightness(val[0])}
                      className="cursor-pointer flex-1"
                    />
                    <span className="text-[11px] font-mono text-media-fg-muted shrink-0 w-8 text-right">
                      {Math.round(brightness * 100)}%
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 w-full sm:w-80 bg-media-surface/60 border border-media-border/15 rounded-2xl p-2.5">
                    {/* Music Volume */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-media-fg-muted flex items-center gap-1 w-14 shrink-0">
                        <Music className="size-3 text-primary" />
                        Nhạc
                      </span>
                      <Slider
                        value={[sleep.musicVolume]}
                        min={0}
                        max={1}
                        step={0.05}
                        onValueChange={(val) => sleep.setMusicVolume(val[0])}
                        className="cursor-pointer flex-1"
                      />
                      <span className="text-[10px] font-mono text-media-fg/80 w-7 text-right">
                        {Math.round(sleep.musicVolume * 100)}%
                      </span>
                    </div>

                    {/* Ambient Volume (if on) */}
                    {sleep.ambientType !== "none" ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-media-fg-muted flex items-center gap-1 w-14 shrink-0 truncate">
                          <AmbientIcon className={cn("size-3 shrink-0", currentAmbientInfo.colorClass)} />
                          {currentAmbientInfo.label.slice(0, 4)}..
                        </span>
                        <Slider
                          value={[sleep.ambientVolume]}
                          min={0.05}
                          max={1}
                          step={0.05}
                          onValueChange={(val) => sleep.setAmbientVolume(val[0])}
                          className="cursor-pointer flex-1"
                        />
                        <span className="text-[10px] font-mono text-media-fg/80 w-7 text-right">
                          {Math.round(sleep.ambientVolume * 100)}%
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] text-media-fg-muted pt-0.5">
                        <span>Âm ru ngủ: Tắt</span>
                        <button
                          type="button"
                          onClick={() => sleep.setAmbientSound("rain")}
                          className="inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full bg-primary/20 text-primary hover:bg-primary/30 font-medium transition-colors"
                        >
                          <CloudRain className="size-3" />
                          <span>Bật tiếng mưa</span>
                        </button>
                      </div>
                    )}

                    {/* 4 Quick Mix Preset Buttons */}
                    <div className="grid grid-cols-4 gap-1 pt-1 border-t border-media-border/15">
                      <button
                        type="button"
                        onClick={() => sleep.applyMixPreset("music-heavy")}
                        className="text-[10px] py-0.5 rounded-lg bg-media-border/10 hover:bg-media-border/20 text-media-fg/85 active:scale-95 transition-all text-center"
                      >
                        85/20
                      </button>
                      <button
                        type="button"
                        onClick={() => sleep.applyMixPreset("balanced")}
                        className="text-[10px] py-0.5 rounded-lg bg-media-border/10 hover:bg-media-border/20 text-media-fg/85 active:scale-95 transition-all text-center"
                      >
                        50/50
                      </button>
                      <button
                        type="button"
                        onClick={() => sleep.applyMixPreset("ambient-heavy")}
                        className="text-[10px] py-0.5 rounded-lg bg-media-border/10 hover:bg-media-border/20 text-media-fg/85 active:scale-95 transition-all text-center"
                      >
                        20/80
                      </button>
                      <button
                        type="button"
                        onClick={() => sleep.applyMixPreset("ambient-only")}
                        className="text-[10px] py-0.5 rounded-lg bg-media-border/10 hover:bg-media-border/20 text-media-fg/85 active:scale-95 transition-all text-center"
                      >
                        Chỉ âm
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default NightClockOverlay;
