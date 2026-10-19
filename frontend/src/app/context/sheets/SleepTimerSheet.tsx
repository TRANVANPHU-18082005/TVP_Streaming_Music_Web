// src/app/context/sheets/SleepTimerSheet.tsx
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Moon,
  Sparkles,
  Clock,
  Plus,
  Volume2,
  CloudRain,
  CloudLightning,
  Waves,
  Droplets,
  Wind,
  Flame,
  Trees,
  Activity,
  Brain,
  VolumeX,
  Disc,
  ListMusic,
  Check,
  SunDim,
  SlidersHorizontal,
  Music,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  SheetBackdrop,
  SheetWrapper,
  HandleBar,
} from "../sheetPrimitives";
import {
  useSleepTimer,
  type SleepMode,
} from "@/features/player/sleepTimer/SleepTimerProvider";
import { type AmbientSoundType } from "@/features/player/sleepTimer/ambientSound.service";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { TrackTitleMarquee } from "@/features/player/components/TrackTitleMarquee";
import { selectCurrentTrack } from "@/features/player/slice/playerSlice";
import { useAppSelector } from "@/store/hooks";
import { cn } from "@/lib/utils";

function formatMs(ms: number) {
  if (ms <= 0) return "00:00";
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m.toString().padStart(2, "0")}:${ss.toString().padStart(2, "0")}`;
}

export interface SleepTimerSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SleepTimerSheet: React.FC<SleepTimerSheetProps> = ({
  isOpen,
  onClose,
}) => {
  const sleep = useSleepTimer();
  const currentTrack = useAppSelector(selectCurrentTrack);
  const [minutes, setMinutes] = useState<number>(30);
  const [mode, setMode] = useState<SleepMode>("fade");
  const [fadeSec, setFadeSec] = useState<number>(60);
  const [customSlider, setCustomSlider] = useState<number>(30);

  // Sync state on open
  useEffect(() => {
    if (isOpen) {
      if (sleep.active) {
        setMode(sleep.mode);
        setFadeSec(Math.round((sleep.fadeDurationMs || 60000) / 1000));
      } else {
        setMinutes(30);
        setCustomSlider(30);
        setMode("fade");
      }
    }
  }, [isOpen, sleep.active, sleep.mode, sleep.fadeDurationMs]);

  // Track remaining duration for "after-track" preview
  const trackRemainingMs = useMemo(() => {
    try {
      const audio = document.querySelector("audio") as HTMLMediaElement | null;
      if (audio && Number.isFinite(audio.duration)) {
        return Math.max(0, (audio.duration - (audio.currentTime || 0)) * 1000);
      }
    } catch (e) {
      // ignore
    }
    return null;
  }, [isOpen]);

  // Radial countdown progress calculation
  const progressPercent = useMemo(() => {
    if (!sleep.active || sleep.totalDurationMs <= 0) return 0;
    const elapsed = sleep.totalDurationMs - sleep.remainingMs;
    return Math.max(0, Math.min(1, elapsed / sleep.totalDurationMs));
  }, [sleep.active, sleep.remainingMs, sleep.totalDurationMs]);

  // SVG circular ring values
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (1 - progressPercent) * circumference;

  const handleStartPreset = (mins: number, selectedMode: SleepMode = "fade") => {
    setMinutes(mins);
    setMode(selectedMode);
    sleep.open(mins, { mode: selectedMode, fadeDurationMs: fadeSec * 1000 });
  };

  const handleStartCustom = () => {
    sleep.open(customSlider, { mode, fadeDurationMs: fadeSec * 1000 });
  };

  const handleOpenNightMode = () => {
    onClose();
    sleep.setIsNightMode(true);
  };

  const PRESETS: { label: string; mins: number; desc: string; icon: any; mode?: SleepMode }[] = [
    { label: "15 phút", mins: 15, desc: "Chợp mắt", icon: Sparkles },
    { label: "30 phút", mins: 30, desc: "Chuẩn giấc", icon: Moon },
    { label: "45 phút", mins: 45, desc: "Ngủ sâu", icon: Clock },
    { label: "60 phút", mins: 60, desc: "Thư giãn dài", icon: Clock },
    {
      label: "Hết bài này",
      mins: Math.ceil((trackRemainingMs || 180000) / 60000),
      desc: trackRemainingMs ? `${formatMs(trackRemainingMs)}` : "Hết bản nhạc",
      icon: Disc,
      mode: "after-track",
    },
    {
      label: "Hết danh sách",
      mins: 60,
      desc: "Hết hàng đợi",
      icon: ListMusic,
      mode: "end-of-queue",
    },
  ];

  const AMBIENT_OPTIONS: { type: AmbientSoundType; label: string; desc: string; icon: any }[] = [
    { type: "none", label: "Tắt", desc: "Không âm nền", icon: VolumeX },
    { type: "rain", label: "Mưa đêm", desc: "Mưa rào dịu", icon: CloudRain },
    { type: "thunder", label: "Sấm giông", desc: "Mưa kèm sấm", icon: CloudLightning },
    { type: "ocean", label: "Sóng biển", desc: "Sóng vỗ bờ", icon: Waves },
    { type: "stream", label: "Suối rừng", desc: "Nước róc rách", icon: Droplets },
    { type: "breeze", label: "Gió đêm", desc: "Gió luồn cây", icon: Wind },
    { type: "campfire", label: "Lửa trại", desc: "Lửa bập bùng", icon: Flame },
    { type: "birds", label: "Rừng khuya", desc: "Rừng & chim", icon: Trees },
    { type: "white_noise", label: "Ồn trắng", desc: "Tạp âm ru ngủ", icon: Activity },
    { type: "binaural", label: "Sóng Delta", desc: "2.5Hz ngủ sâu", icon: Brain },
  ];

  // Dual Audio Cross-Mixer UI Component
  const renderDualSoundMixer = () => (
    <div className="p-4 rounded-2xl bg-muted/30 border border-border/80 space-y-4 w-full">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <SlidersHorizontal className="size-3.5 text-primary" />
          Bộ hòa âm (Sound Cross-Mixer)
        </span>
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <span className="text-primary font-semibold">
            🎵 {Math.round(sleep.musicVolume * 100)}%
          </span>
          <span className="text-muted-foreground/60">/</span>
          <span className="text-emerald-500 font-semibold">
            🌧️ {Math.round(sleep.ambientVolume * 100)}%
          </span>
        </div>
      </div>

      {/* Dual Volume Sliders */}
      <div className="space-y-3">
        {/* Music Volume */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
              <Music className="size-3.5 text-primary" />
              Âm lượng bài hát
            </span>
            <span className="font-mono font-bold text-foreground text-[11px]">
              {Math.round(sleep.musicVolume * 100)}%
            </span>
          </div>
          <Slider
            value={[sleep.musicVolume]}
            min={0}
            max={1}
            step={0.05}
            onValueChange={(val) => sleep.setMusicVolume(val[0])}
            className="cursor-pointer"
          />
        </div>

        {/* Ambient Effect Volume */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
              <Waves className="size-3.5 text-emerald-500" />
              Âm thanh ru ngủ ({sleep.ambientType === "none" ? "Đang tắt" : AMBIENT_OPTIONS.find((o) => o.type === sleep.ambientType)?.label})
            </span>
            <span className="font-mono font-bold text-foreground text-[11px]">
              {Math.round(sleep.ambientVolume * 100)}%
            </span>
          </div>
          <Slider
            value={[sleep.ambientVolume]}
            min={0.05}
            max={1}
            step={0.05}
            disabled={sleep.ambientType === "none"}
            onValueChange={(val) => sleep.setAmbientVolume(val[0])}
            className={cn("cursor-pointer", sleep.ambientType === "none" && "opacity-40 pointer-events-none")}
          />
        </div>
      </div>

      {/* Visual Balance Bar */}
      <div>
        <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden flex ring-1 ring-border/50">
          <div
            className="bg-primary h-full transition-all duration-200"
            style={{ width: `${Math.round(sleep.balanceRatio * 100)}%` }}
          />
          <div
            className="bg-emerald-500 h-full transition-all duration-200"
            style={{ width: `${100 - Math.round(sleep.balanceRatio * 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1 font-medium">
          <span>100% Nhạc</span>
          <span className="font-mono text-foreground/70">Tỷ lệ hòa âm</span>
          <span>100% Âm nền</span>
        </div>
      </div>

      {/* 4 Quick Mix Preset Buttons */}
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground block mb-1.5">
          Preset hòa âm nhanh
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => sleep.applyMixPreset("music-heavy")}
            className="py-1.5 px-2 rounded-xl bg-card hover:bg-muted border border-border/70 hover:border-primary/40 text-[11px] font-semibold text-foreground transition-all active:scale-95 text-center"
          >
            🎵 Nhạc 85/20
          </button>
          <button
            type="button"
            onClick={() => sleep.applyMixPreset("balanced")}
            className="py-1.5 px-2 rounded-xl bg-card hover:bg-muted border border-border/70 hover:border-primary/40 text-[11px] font-semibold text-foreground transition-all active:scale-95 text-center"
          >
            ⚖️ Cân bằng 50/50
          </button>
          <button
            type="button"
            onClick={() => sleep.applyMixPreset("ambient-heavy")}
            className="py-1.5 px-2 rounded-xl bg-card hover:bg-muted border border-border/70 hover:border-primary/40 text-[11px] font-semibold text-foreground transition-all active:scale-95 text-center"
          >
            🌧️ Âm nền 20/80
          </button>
          <button
            type="button"
            onClick={() => sleep.applyMixPreset("ambient-only")}
            className="py-1.5 px-2 rounded-xl bg-card hover:bg-muted border border-border/70 hover:border-primary/40 text-[11px] font-semibold text-foreground transition-all active:scale-95 text-center"
          >
            🍃 Chỉ âm nền
          </button>
        </div>
      </div>

      {/* Smart Sync Toggle */}
      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
        <span className="text-muted-foreground">Tự tạm dừng âm nền khi tạm dừng nhạc</span>
        <button
          type="button"
          onClick={() => sleep.setSyncWithMusic(!sleep.syncWithMusic)}
          className={cn(
            "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border",
            sleep.syncWithMusic
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-muted border-border text-muted-foreground",
          )}
        >
          {sleep.syncWithMusic ? "Đang bật" : "Tắt"}
        </button>
      </div>
    </div>
  );

  // Sound Effects Catalog (9 Soundscapes)
  const renderSoundEffectsGrid = () => (
    <div className="p-4 rounded-2xl bg-muted/30 border border-border/80 w-full">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Waves className="size-3.5 text-primary" />
          Âm thanh ru ngủ tự nhiên (9 Hiệu ứng)
        </span>
        {sleep.ambientType !== "none" && (
          <span className="text-[11px] text-emerald-500 font-mono font-semibold">
            Đang phát: {AMBIENT_OPTIONS.find((o) => o.type === sleep.ambientType)?.label}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        {AMBIENT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = sleep.ambientType === opt.type;
          return (
            <button
              key={opt.type}
              type="button"
              onClick={() => sleep.setAmbientSound(opt.type)}
              className={cn(
                "flex flex-col items-center justify-center p-2 rounded-xl text-xs transition-all active:scale-95 text-center group",
                isSelected
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-bold border border-primary"
                  : "bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60",
              )}
            >
              <Icon className={cn("size-4 mb-1 transition-transform group-hover:scale-110", isSelected && "animate-pulse")} />
              <span className="font-semibold text-[11px] truncate w-full">{opt.label}</span>
              <span className={cn("text-[9px] truncate w-full mt-0.5", isSelected ? "text-primary-foreground/80" : "text-muted-foreground/70")}>
                {opt.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <SheetBackdrop key="sleep-timer-backdrop" onClick={onClose} zIndex={90} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <SheetWrapper
            key="sleep-timer-wrapper"
            ariaLabel="Hẹn giờ ngủ"
            zIndex={91}
            onClose={onClose}
          >
            <div className="bg-card text-card-foreground border-t sm:border border-border/80 backdrop-blur-2xl shadow-2xl overflow-hidden rounded-t-3xl sm:rounded-3xl">
              <HandleBar />

              <div className="px-5 pt-2 pb-6 max-h-[85vh] overflow-y-auto no-scrollbar">
                {/* Header with Glowing Bedtime Moon */}
                <div className="flex items-center justify-between pb-4 border-b border-border/60">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-lg shadow-primary/10">
                      <Moon className="size-5 text-primary animate-pulse" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-foreground flex items-center gap-1.5">
                        Hẹn giờ ngủ & Hòa âm
                        <Sparkles className="size-3.5 text-primary fill-current" />
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Tự động làm dịu âm thanh và hòa trộn hiệu ứng ru ngủ sâu
                      </p>
                    </div>
                  </div>

                  {/* Night Clock Button */}
                  <button
                    type="button"
                    onClick={handleOpenNightMode}
                    title="Mở màn hình đêm chống chói"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary text-xs font-semibold transition-all active:scale-95"
                  >
                    <SunDim className="size-3.5" />
                    <span>Màn hình đêm</span>
                  </button>
                </div>

                {/* Compact Track Preview Pill */}
                {currentTrack && (
                  <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-muted/40 border border-border/50 my-3">
                    <ImageWithFallback
                      src={currentTrack.coverImage}
                      alt={currentTrack.title}
                      className="size-10 rounded-xl object-cover shrink-0 ring-1 ring-border/50"
                    />
                    <div className="flex-1 min-w-0">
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
                        className="text-xs font-medium"
                        titleClassName="text-foreground font-semibold"
                        artistClassName="text-xs text-muted-foreground"
                      />
                    </div>
                  </div>
                )}

                {/* ─────────────────────────────────────────────────────────────
                    STATE A: TIMER ACTIVE (RADIAL COUNTDOWN & DUAL MIXER)
                    ───────────────────────────────────────────────────────────── */}
                {sleep.active ? (
                  <div className="py-4 flex flex-col items-center space-y-5">
                    {/* Radial Countdown Progress Ring */}
                    <div className="relative size-44 flex items-center justify-center my-1">
                      <svg className="size-full -rotate-90" viewBox="0 0 160 160">
                        {/* Background track circle */}
                        <circle
                          cx="80"
                          cy="80"
                          r={radius}
                          className="stroke-muted"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        {/* Animated progress circle */}
                        <circle
                          cx="80"
                          cy="80"
                          r={radius}
                          className="stroke-primary transition-all duration-500 ease-linear"
                          strokeWidth="8"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          fill="transparent"
                        />
                      </svg>

                      {/* Inside Radial: Countdown & Icon */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <Moon className="size-5 text-primary mb-1 animate-pulse" />
                        <span className="text-3xl font-extrabold text-foreground font-mono tracking-tight">
                          {formatMs(sleep.remainingMs)}
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground mt-0.5">
                          {sleep.mode === "fade"
                            ? "Làm dịu êm ái"
                            : sleep.mode === "after-track"
                            ? "Hết bài này"
                            : "Tự động tắt"}
                        </span>
                      </div>
                    </div>

                    {/* Quick Extend Buttons (+5m, +15m, +30m) */}
                    <div className="w-full">
                      <p className="text-xs font-semibold text-muted-foreground text-center mb-2">
                        Gia hạn nhanh giấc ngủ
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {[5, 15, 30].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => sleep.extendMinutes(mins)}
                            className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-muted/50 hover:bg-muted text-foreground border border-border/80 hover:border-primary/40 text-xs font-bold transition-all active:scale-95"
                          >
                            <Plus className="size-3.5 text-primary" />
                            <span>{mins} phút</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Dual Audio Cross-Mixer */}
                    {renderDualSoundMixer()}

                    {/* Ambient Sound Effects Catalog */}
                    {renderSoundEffectsGrid()}

                    {/* Action Footer: Cancel & Close */}
                    <div className="flex items-center gap-3 w-full pt-2 border-t border-border/60">
                      <Button
                        variant="outline"
                        onClick={() => {
                          sleep.cancel();
                          onClose();
                        }}
                        className="flex-1 rounded-xl border-destructive/30 hover:bg-destructive/10 text-destructive font-semibold"
                      >
                        Hủy hẹn giờ
                      </Button>
                      <Button
                        onClick={onClose}
                        className="flex-1 rounded-xl bg-secondary hover:bg-secondary/80 text-secondary-foreground font-semibold"
                      >
                        Xong
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* ─────────────────────────────────────────────────────────────
                     STATE B: TIMER SETUP (CHOOSE PRESET / CUSTOM / DUAL MIXER)
                     ───────────────────────────────────────────────────────────── */
                  <div className="py-3 space-y-5">
                    {/* Presets Grid */}
                    <div>
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2.5">
                        Chọn thời gian hẹn giờ
                      </label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {PRESETS.map((preset) => {
                          const Icon = preset.icon;
                          const isSelected =
                            minutes === preset.mins && (preset.mode ? mode === preset.mode : mode !== "after-track" && mode !== "end-of-queue");
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => handleStartPreset(preset.mins, preset.mode || "fade")}
                              className={cn(
                                "relative flex flex-col items-start p-3 rounded-2xl text-left transition-all active:scale-95 group",
                                isSelected
                                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 border border-primary font-medium"
                                  : "bg-muted/40 hover:bg-muted/80 border border-border text-foreground",
                              )}
                            >
                              <div className="flex items-center justify-between w-full mb-1">
                                <Icon className={cn("size-4", isSelected ? "text-primary-foreground" : "text-primary")} />
                                {isSelected && <Check className="size-3.5 text-primary-foreground" />}
                              </div>
                              <span className="font-bold text-sm block leading-tight">
                                {preset.label}
                              </span>
                              <span
                                className={cn(
                                  "text-[10px] mt-0.5",
                                  isSelected ? "text-primary-foreground/80" : "text-muted-foreground group-hover:text-foreground/80",
                                )}
                              >
                                {preset.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Minute Slider */}
                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/80">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-foreground">
                          Tùy chỉnh số phút
                        </span>
                        <span className="text-base font-bold text-primary font-mono">
                          {customSlider} phút
                        </span>
                      </div>
                      <Slider
                        value={[customSlider]}
                        min={5}
                        max={120}
                        step={5}
                        onValueChange={(val) => {
                          setCustomSlider(val[0]);
                          setMinutes(val[0]);
                          setMode("fade");
                        }}
                        className="cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground mt-1 font-mono">
                        <span>5m</span>
                        <span>30m</span>
                        <span>60m</span>
                        <span>90m</span>
                        <span>120m</span>
                      </div>
                    </div>

                    {/* Fade-out Mode Selection */}
                    <div>
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                        Hiệu ứng khi dừng nhạc
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMode("fade")}
                          className={cn(
                            "p-3 rounded-xl text-left border transition-all text-xs",
                            mode === "fade"
                              ? "bg-primary/10 border-primary text-primary font-semibold"
                              : "bg-muted/30 border-border text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <p className="font-bold text-foreground text-xs mb-0.5">Làm dịu êm ái (Fade)</p>
                          <p className="text-[10.5px] text-muted-foreground">Giảm âm lượng dần trong {fadeSec}s</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMode("pause")}
                          className={cn(
                            "p-3 rounded-xl text-left border transition-all text-xs",
                            mode === "pause"
                              ? "bg-primary/10 border-primary text-primary font-semibold"
                              : "bg-muted/30 border-border text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <p className="font-bold text-foreground text-xs mb-0.5">Dừng tức thì</p>
                          <p className="text-[10.5px] text-muted-foreground">Tắt nhạc ngay khi hết giờ</p>
                        </button>
                      </div>
                    </div>

                    {/* Dual Audio Cross-Mixer */}
                    {renderDualSoundMixer()}

                    {/* Ambient Sound Effects Catalog */}
                    {renderSoundEffectsGrid()}

                    {/* Start Button */}
                    <div className="pt-2">
                      <Button
                        onClick={handleStartCustom}
                        className="w-full h-12 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-xl shadow-primary/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                      >
                        <Moon className="size-4 fill-current" />
                        <span>Bắt đầu hẹn giờ ngủ ({customSlider} phút)</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </SheetWrapper>
        )}
      </AnimatePresence>
    </>
  );
};

export default SleepTimerSheet;
