// src/app/context/sheets/SleepTimerSheet.tsx
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Moon,
  Sparkles,
  Clock,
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
  VolumeX,
  Disc,
  ListMusic,
  Check,
  SunDim,
  SlidersHorizontal,
  Music,
  X,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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

const AMBIENT_OPTIONS: {
  type: AmbientSoundType;
  label: string;
  desc: string;
  icon: LucideIcon;
  colorClass: string;
}[] = [
  { type: "none", label: "Tắt", desc: "Không âm nền", icon: VolumeX, colorClass: "text-muted-foreground" },
  { type: "rain", label: "Mưa đêm", desc: "Mưa rào dịu", icon: CloudRain, colorClass: "text-wave-6" },
  { type: "thunder", label: "Sấm giông", desc: "Mưa kèm sấm", icon: CloudLightning, colorClass: "text-wave-7" },
  { type: "ocean", label: "Sóng biển", desc: "Sóng vỗ bờ", icon: Waves, colorClass: "text-wave-3" },
  { type: "stream", label: "Suối rừng", desc: "Nước róc rách", icon: Droplets, colorClass: "text-wave-10" },
  { type: "breeze", label: "Gió đêm", desc: "Gió luồn cây", icon: Wind, colorClass: "text-wave-5" },
  { type: "campfire", label: "Lửa trại", desc: "Lửa bập bùng", icon: Flame, colorClass: "text-wave-4" },
  { type: "birds", label: "Rừng khuya", desc: "Rừng & chim", icon: Trees, colorClass: "text-wave-5" },
  { type: "white_noise", label: "Ồn trắng", desc: "Tạp âm ru ngủ", icon: Activity, colorClass: "text-wave-1" },
  { type: "binaural", label: "Sóng Delta", desc: "2.5Hz ngủ sâu", icon: Brain, colorClass: "text-wave-9" },
];

const MIX_PRESETS = [
  { id: "music-heavy" as const, label: "Nhạc 85/20", icon: Music },
  { id: "balanced" as const, label: "Cân bằng 50/50", icon: SlidersHorizontal },
  { id: "ambient-heavy" as const, label: "Âm nền 20/80", icon: CloudRain },
  { id: "ambient-only" as const, label: "Chỉ âm nền", icon: Wind },
];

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
  const [activeTab, setActiveTab] = useState<"timer" | "mixer">("timer");
  const [minutes, setMinutes] = useState<number>(30);
  const [mode, setMode] = useState<SleepMode>("fade");
  const [fadeSec, setFadeSec] = useState<number>(60);
  const [customSlider, setCustomSlider] = useState<number>(30);

  // Sync state on open
  useEffect(() => {
    if (isOpen) {
      setActiveTab("timer");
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
    } catch {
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

  const currentAmbient =
    AMBIENT_OPTIONS.find((o) => o.type === sleep.ambientType) ?? AMBIENT_OPTIONS[0];
  const CurrentAmbientIcon = currentAmbient.icon;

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

  const PRESETS: {
    label: string;
    mins: number;
    desc: string;
    icon: LucideIcon;
    mode?: SleepMode;
  }[] = [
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

  // Ambient Sound Catalog (10 options)
  const renderSoundEffectsGrid = () => (
    <div className="p-4 rounded-2xl bg-surface-1 border border-border/70 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Waves className="size-3.5 text-primary" />
          Âm thanh ru ngủ tự nhiên (9 Hiệu ứng)
        </span>
        {sleep.ambientType !== "none" && (
          <span className="text-[11px] text-wave-3 font-mono tabular-nums font-semibold truncate">
            {currentAmbient.label}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {AMBIENT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = sleep.ambientType === opt.type;
          return (
            <button
              key={opt.type}
              type="button"
              onClick={() => sleep.setAmbientSound(opt.type)}
              className={cn(
                "flex flex-col items-center justify-center p-2.5 rounded-xl text-xs transition-all active:scale-95 text-center border group",
                isSelected
                  ? "bg-primary/12 border-primary/50 ring-1 ring-primary/25 text-foreground shadow-sm"
                  : "bg-card hover:bg-surface-2/80 text-muted-foreground hover:text-foreground border-border/60",
              )}
            >
              <Icon
                className={cn(
                  "size-4 mb-1 transition-transform group-hover:scale-110",
                  isSelected ? opt.colorClass : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              <span className="font-semibold text-[11px] truncate w-full text-foreground">
                {opt.label}
              </span>
              <span className="text-[9.5px] truncate w-full mt-0.5 text-muted-foreground">
                {opt.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  // Dual Audio Cross-Mixer
  const renderDualSoundMixer = () => (
    <div className="p-4 rounded-2xl bg-surface-1 border border-border/70 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <SlidersHorizontal className="size-3.5 text-primary" />
          Bộ hòa âm (Sound Cross-Mixer)
        </span>
        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
          <span className="inline-flex items-center gap-1 text-primary font-semibold">
            <Music className="size-3" />
            {Math.round(sleep.musicVolume * 100)}%
          </span>
          <span className="text-muted-foreground/50">/</span>
          <span className="inline-flex items-center gap-1 text-wave-3 font-semibold">
            <Waves className="size-3" />
            {Math.round(sleep.ambientVolume * 100)}%
          </span>
        </div>
      </div>

      {/* Dual Volume Sliders */}
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
              <Music className="size-3.5 text-primary" />
              Âm lượng bài hát
            </span>
            <span className="font-mono tabular-nums font-semibold text-foreground text-[11px]">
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

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground flex items-center gap-1.5 font-medium truncate pr-2">
              <Waves className="size-3.5 text-wave-3 shrink-0" />
              <span className="truncate">
                Âm thanh ru ngủ ({sleep.ambientType === "none" ? "Đang tắt" : currentAmbient.label})
              </span>
            </span>
            <span className="font-mono tabular-nums font-semibold text-foreground text-[11px] shrink-0">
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
            className={cn(
              "cursor-pointer",
              sleep.ambientType === "none" && "opacity-40 pointer-events-none",
            )}
          />
        </div>
      </div>

      {/* Visual Balance Bar */}
      <div>
        <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden flex ring-1 ring-border/50">
          <div
            className="bg-primary h-full transition-all duration-200"
            style={{ width: `${Math.round(sleep.balanceRatio * 100)}%` }}
          />
          <div
            className="bg-wave-3 h-full transition-all duration-200"
            style={{ width: `${100 - Math.round(sleep.balanceRatio * 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5 font-medium">
          <span>100% Nhạc</span>
          <span className="font-mono text-foreground/75">Tỷ lệ hòa âm</span>
          <span>100% Âm nền</span>
        </div>
      </div>

      {/* Quick Mix Presets */}
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground block mb-1.5">
          Preset hòa âm nhanh
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MIX_PRESETS.map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => sleep.applyMixPreset(preset.id)}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-card hover:bg-surface-2 border border-border/70 hover:border-primary/40 text-[11px] font-semibold text-foreground transition-all active:scale-95"
              >
                <Icon className="size-3.5 text-primary shrink-0" />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Smart Sync Toggle */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/50 text-xs">
        <span className="text-muted-foreground">
          Tự tạm dừng âm nền khi tạm dừng nhạc
        </span>
        <Switch
          checked={sleep.syncWithMusic}
          onCheckedChange={sleep.setSyncWithMusic}
          aria-label="Tự tạm dừng âm nền khi tạm dừng nhạc"
        />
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
            className="inset-x-0 mx-auto sm:max-w-2xl sm:bottom-4 sm:rounded-3xl sm:border sm:border-border/80 overflow-hidden flex flex-col max-h-[88vh]"
          >
            <HandleBar />

            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 pt-1 pb-4 border-b border-border/60 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-primary/12 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Moon className="size-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold tracking-tight text-foreground truncate">
                    Hẹn giờ ngủ &amp; Hòa âm
                  </h2>
                  <p className="text-xs text-muted-foreground truncate">
                    Tự động làm dịu âm thanh và hòa trộn hiệu ứng ru ngủ sâu
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenNightMode}
                  title="Mở màn hình đêm chống chói"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-1 hover:bg-surface-2 border border-border/70 hover:border-primary/40 text-foreground text-xs font-semibold transition-all active:scale-95"
                >
                  <SunDim className="size-3.5 text-primary" />
                  <span>Màn hình đêm</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenNightMode}
                  title="Mở màn hình đêm chống chói"
                  aria-label="Màn hình đêm"
                  className="sm:hidden inline-flex items-center justify-center size-8 rounded-full bg-surface-1 hover:bg-surface-2 border border-border/70 text-primary transition-all active:scale-95"
                >
                  <SunDim className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Đóng"
                  aria-label="Đóng"
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <X className="size-4.5" />
                </button>
              </div>
            </div>

            {/* Compact Track Preview Strip */}
            {currentTrack && (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-1/80 border border-border/60 mx-5 mt-3.5 shrink-0">
                <ImageWithFallback
                  src={currentTrack.coverImage}
                  alt={currentTrack.title}
                  className="size-10 rounded-lg object-cover shrink-0 ring-1 ring-border/50"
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

            {/* Segmented Tab Switcher */}
            <div className="mx-5 mt-3.5 p-1 rounded-xl bg-surface-1 border border-border/60 grid grid-cols-2 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("timer")}
                className={cn(
                  "flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-all",
                  activeTab === "timer"
                    ? "bg-card text-foreground shadow-sm border border-border/70 font-semibold"
                    : "text-muted-foreground hover:text-foreground border border-transparent font-medium",
                )}
              >
                <Clock className="size-3.5 shrink-0" />
                <span>Hẹn giờ</span>
                {sleep.active && (
                  <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-full bg-primary/12 text-primary font-semibold">
                    {formatMs(sleep.remainingMs)}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("mixer")}
                className={cn(
                  "flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-all",
                  activeTab === "mixer"
                    ? "bg-card text-foreground shadow-sm border border-border/70 font-semibold"
                    : "text-muted-foreground hover:text-foreground border border-transparent font-medium",
                )}
              >
                <SlidersHorizontal className="size-3.5 shrink-0" />
                <span>Hòa âm &amp; Âm nền</span>
                {sleep.ambientType !== "none" && (
                  <span className="size-2 rounded-full bg-wave-3 shrink-0" />
                )}
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-5 py-4 space-y-4">
              {activeTab === "timer" ? (
                sleep.active ? (
                  /* STATE A: TIMER ACTIVE */
                  <div className="py-2 flex flex-col items-center space-y-5">
                    {/* Radial Countdown Progress Ring */}
                    <div className="relative size-44 flex items-center justify-center">
                      <svg className="size-full -rotate-90" viewBox="0 0 160 160">
                        <circle
                          cx="80"
                          cy="80"
                          r={radius}
                          className="stroke-surface-2"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="80"
                          cy="80"
                          r={radius}
                          className="stroke-primary transition-all duration-500 ease-linear drop-shadow-[0_0_8px_hsl(var(--primary)/0.35)]"
                          strokeWidth="8"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          fill="transparent"
                        />
                      </svg>

                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <Moon className="size-5 text-primary mb-1" />
                        <span className="text-3xl font-extrabold text-foreground font-mono tabular-nums tracking-tight">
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

                    {/* Quick Extend Buttons */}
                    <div className="w-full space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground text-center">
                        Gia hạn nhanh giấc ngủ
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {[5, 15, 30].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => sleep.extendMinutes(mins)}
                            className="flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-surface-1 hover:bg-surface-2 text-foreground border border-border/70 hover:border-primary/40 text-xs font-semibold transition-all active:scale-95"
                          >
                            <Plus className="size-3.5 text-primary" />
                            <span>{mins} phút</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ambient Shortcut Card */}
                    <button
                      type="button"
                      onClick={() => setActiveTab("mixer")}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-surface-1 hover:bg-surface-2 border border-border/70 hover:border-primary/40 transition-all text-left group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-9 rounded-xl bg-card border border-border/60 flex items-center justify-center shrink-0">
                          <CurrentAmbientIcon className={cn("size-4", currentAmbient.colorClass)} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {sleep.ambientType === "none"
                              ? "Âm thanh ru ngủ đang tắt"
                              : `Đang phát: ${currentAmbient.label}`}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            Chạm để mở bộ hòa âm &amp; 9 hiệu ứng ru ngủ
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  </div>
                ) : (
                  /* STATE B: TIMER SETUP */
                  <div className="space-y-4">
                    {/* Presets Grid */}
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                        Chọn thời gian hẹn giờ
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {PRESETS.map((preset) => {
                          const Icon = preset.icon;
                          const isSelected =
                            minutes === preset.mins &&
                            (preset.mode
                              ? mode === preset.mode
                              : mode !== "after-track" && mode !== "end-of-queue");
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => handleStartPreset(preset.mins, preset.mode || "fade")}
                              className={cn(
                                "relative flex flex-col items-start p-3 rounded-2xl text-left transition-all active:scale-95 border",
                                isSelected
                                  ? "bg-primary/12 border-primary/50 ring-1 ring-primary/30 text-foreground shadow-card"
                                  : "bg-surface-1 hover:bg-surface-2/80 border-border/70 hover:border-border-strong text-foreground",
                              )}
                            >
                              <div className="flex items-center justify-between w-full mb-1.5">
                                <Icon className={cn("size-4", isSelected ? "text-primary" : "text-muted-foreground")} />
                                {isSelected && <Check className="size-3.5 text-primary" />}
                              </div>
                              <span className="font-bold text-sm block leading-tight">
                                {preset.label}
                              </span>
                              <span className="text-[11px] mt-0.5 text-muted-foreground">
                                {preset.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Minute Slider */}
                    <div className="p-4 rounded-2xl bg-surface-1 border border-border/70">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-semibold text-foreground">
                          Tùy chỉnh số phút
                        </span>
                        <span className="text-sm font-bold text-primary font-mono tabular-nums">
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
                      <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5 font-mono tabular-nums">
                        <span>5m</span>
                        <span>30m</span>
                        <span>60m</span>
                        <span>90m</span>
                        <span>120m</span>
                      </div>
                    </div>

                    {/* Stop-effect Mode Selection */}
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                        Hiệu ứng khi dừng nhạc
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setMode("fade")}
                          className={cn(
                            "p-3 rounded-xl text-left border transition-all",
                            mode === "fade"
                              ? "bg-primary/10 border-primary/45 ring-1 ring-primary/20"
                              : "bg-surface-1 border-border/70 hover:bg-surface-2/80",
                          )}
                        >
                          <p className="font-semibold text-foreground text-xs mb-0.5">
                            Làm dịu êm ái (Fade)
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Giảm âm lượng dần trong {fadeSec}s
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMode("pause")}
                          className={cn(
                            "p-3 rounded-xl text-left border transition-all",
                            mode === "pause"
                              ? "bg-primary/10 border-primary/45 ring-1 ring-primary/20"
                              : "bg-surface-1 border-border/70 hover:bg-surface-2/80",
                          )}
                        >
                          <p className="font-semibold text-foreground text-xs mb-0.5">
                            Dừng tức thì
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Tắt nhạc ngay khi hết giờ
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                /* MIXER TAB */
                <div className="space-y-4">
                  {renderSoundEffectsGrid()}
                  {renderDualSoundMixer()}
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 border-t border-border/60 bg-surface-1/60 shrink-0">
              {sleep.active ? (
                <div className="flex items-center gap-3 w-full">
                  <Button
                    variant="outline"
                    onClick={() => {
                      sleep.cancel();
                      onClose();
                    }}
                    className="flex-1 h-11 rounded-xl border-destructive/30 hover:bg-destructive/10 text-destructive font-semibold"
                  >
                    Hủy hẹn giờ
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={onClose}
                    className="flex-1 h-11 rounded-xl font-semibold"
                  >
                    Xong
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleStartCustom}
                  className="w-full h-11 rounded-xl font-semibold text-sm shadow-sm flex items-center justify-center gap-2"
                >
                  <Moon className="size-4" />
                  <span>Bắt đầu hẹn giờ ngủ ({customSlider} phút)</span>
                </Button>
              )}
            </div>
          </SheetWrapper>
        )}
      </AnimatePresence>
    </>
  );
};

export default SleepTimerSheet;
