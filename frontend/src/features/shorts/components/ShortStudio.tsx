import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  EyeOff,
  Heart,
  Image as ImageIcon,
  Loader2,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Scissors,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Type,
  Video,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { useDebounce } from "@/hooks/useDebounce";
import { useAppSelector } from "@/store/hooks";
import {
  useAdminTrackDetail,
  usePublicTracks,
} from "@/features/track/hooks/useTracksQuery";
import { useMoodVideosQuery } from "@/features/mood-video/hooks/useMoodVideoQuery";
import { useLyrics } from "@/features/player/hooks/useLyrics";
import {
  hasPlayableUrl,
  selectCurrentTrack,
} from "@/features/player/slice/playerSlice";
import { VideoMoodEngine } from "@/features/player/components/VideoMoodEngine";
import { cn } from "@/lib/utils";
import type { ILyricLine, ITrack } from "@/features/track/types";
import type { IMoodVideo } from "@/features/mood-video/types";
import type { ITrackShort } from "../types";
import { useShortAudio } from "../hooks/useShortAudio";

export interface ShortStudioPayload {
  track: string;
  moodVideo?: string;
  startTime: number;
  endTime: number;
  title?: string;
  caption?: string;
  isPublished?: boolean;
  priority?: number;
}

export interface ShortStudioProps {
  mode: "client" | "admin";
  initialData?: Partial<ITrackShort>;
  onSubmit: (data: ShortStudioPayload) => void;
  onCancel?: () => void;
  isSubmitting: boolean;
}

const MIN_CLIP = 10;
const MAX_CLIP = 60;
const DURATION_PRESETS = [15, 30, 45, 60] as const;
const WAVEFORM_BARS = 60;

const formatTime = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

const getSmartRange = (duration: number): { start: number; end: number } => {
  const safeDur = Math.max(MIN_CLIP, Math.floor(duration || 30));
  const clipLen = Math.min(30, safeDur);
  const start =
    safeDur >= 45
      ? Math.min(Math.round(safeDur * 0.25), safeDur - clipLen)
      : 0;
  return { start, end: start + clipLen };
};

const getLineWindowSec = (line: ILyricLine): { s: number; e: number } => {
  if (typeof line.startTime === "number") {
    const s = line.startTime / 1000;
    const e =
      typeof line.endTime === "number" && line.endTime > line.startTime
        ? line.endTime / 1000
        : s + 4;
    return { s, e };
  }
  const s = typeof line.start === "number" ? line.start : 0;
  const e = typeof line.end === "number" && line.end > s ? line.end : s + 4;
  return { s, e };
};

/** Deterministic waveform heights seeded from track ID so it feels organic and stable. */
const buildWaveform = (seedStr: string, count: number): number[] => {
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const rand = (Math.abs(seed) % 1000) / 1000;
    // Slight chorus swell shape around 25-75% of the track
    const pos = i / Math.max(1, count - 1);
    const envelope = 0.45 + 0.55 * Math.sin(pos * Math.PI);
    const wave = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.42 + rand * 1.4));
    bars.push(Math.round(Math.max(18, Math.min(100, envelope * wave * 100))));
  }
  return bars;
};

export const ShortStudio = ({
  mode,
  initialData,
  onSubmit,
  onCancel,
  isSubmitting,
}: ShortStudioProps) => {
  const isEditing = Boolean(initialData?._id);
  const currentPlayingTrack = useAppSelector(selectCurrentTrack);

  // ── Selected Track ────────────────────────────────────────────────────────
  const [selectedTrack, setSelectedTrack] = useState<ITrack | null>(
    (initialData?.track as ITrack) || null,
  );
  const [isTrackPickerOpen, setIsTrackPickerOpen] = useState(
    !initialData?.track,
  );
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebounce(keyword, 250);

  // Hydrate full track details ONLY in admin mode when editing a short whose populated track lacks hlsUrl/lyricUrl
  const adminHydrateId =
    mode === "admin" &&
    initialData?.track?._id &&
    selectedTrack?._id === initialData.track._id &&
    !selectedTrack?.hlsUrl
      ? initialData.track._id
      : "";
  const { data: adminTrackRes } = useAdminTrackDetail(adminHydrateId);

  useEffect(() => {
    const hydrated = adminTrackRes?.data as ITrack | undefined;
    if (hydrated && hydrated._id === selectedTrack?._id) {
      setSelectedTrack((prev) => ({ ...(prev ?? hydrated), ...hydrated }));
    }
  }, [adminTrackRes, selectedTrack?._id]);

  // Public track search / quick-picks
  const { data: publicTracksData, isFetching: isFetchingTracks } =
    usePublicTracks({
      keyword: debouncedKeyword.trim() || undefined,
      limit: 8,
      page: 1,
      status: "ready",
    });

  const quickPickTracks = useMemo(
    () =>
      (publicTracksData?.tracks ?? []).filter(
        (item) => item.status === "ready" || !item.status,
      ),
    [publicTracksData?.tracks],
  );

  // ── Clip Range ────────────────────────────────────────────────────────────
  const [startTime, setStartTime] = useState<number>(
    initialData?.startTime ?? 0,
  );
  const [endTime, setEndTime] = useState<number>(initialData?.endTime ?? 30);
  const [previewOn, setPreviewOn] = useState(false);

  // ── Mood Video ────────────────────────────────────────────────────────────
  const [selectedMoodVideoId, setSelectedMoodVideoId] = useState<string | null>(
    initialData?.moodVideo?._id ?? null,
  );
  const [moodSearch, setMoodSearch] = useState("");
  const debouncedMoodSearch = useDebounce(moodSearch, 250);

  const { data: moodVideosData, isFetching: isFetchingMoods } =
    useMoodVideosQuery({
      limit: 30,
      isActive: true,
      keyword: debouncedMoodSearch.trim() || undefined,
    });

  // ── Metadata & Admin options ──────────────────────────────────────────────
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [caption, setCaption] = useState(initialData?.caption ?? "");
  const [priority, setPriority] = useState<number>(initialData?.priority ?? 0);
  const [isPublished, setIsPublished] = useState<boolean>(
    isEditing ? (initialData?.isPublished ?? false) : true,
  );

  // Mobile collapsible preview toggle
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(true);

  const waveformRef = useRef<HTMLDivElement>(null);

  // ── Derived Values ────────────────────────────────────────────────────────
  const trackDuration = Math.max(0, Number(selectedTrack?.duration) || 0);
  const maxTrackSlider = Math.max(trackDuration, endTime, MIN_CLIP);
  const clipDuration = Math.max(0, endTime - startTime);
  const isRangeValid =
    Boolean(selectedTrack) &&
    clipDuration >= MIN_CLIP &&
    clipDuration <= MAX_CLIP &&
    endTime <= (trackDuration > 0 ? trackDuration + 0.5 : endTime);

  const audioSrc = selectedTrack?.hlsUrl || selectedTrack?.trackUrl || "";
  const {
    isPlaying,
    isLoading: isAudioLoading,
    progress,
    togglePlay,
  } = useShortAudio(
    audioSrc,
    startTime,
    endTime,
    previewOn && Boolean(audioSrc),
  );

  const { lyrics } = useLyrics(
    selectedTrack?.lyricUrl,
    Boolean(selectedTrack?.lyricUrl),
  );

  const lyricLines = useMemo<ILyricLine[]>(
    () => (lyrics.length > 0 ? lyrics : (selectedTrack?.lyricPreview ?? [])),
    [lyrics, selectedTrack?.lyricPreview],
  );

  const currentSec = startTime + (progress / 100) * Math.max(0, clipDuration);

  const activeLyricText = useMemo(() => {
    if (!lyricLines.length) return "";
    if (isPlaying) {
      const hit = lyricLines.find((line) => {
        const { s, e } = getLineWindowSec(line);
        return currentSec >= s && currentSec <= e;
      });
      return hit?.text?.trim() || "";
    }
    // Helpful static preview hint inside the selected clip window
    const hint = lyricLines.find((line) => {
      const { s } = getLineWindowSec(line);
      return s >= startTime && s <= endTime && Boolean(line.text?.trim());
    });
    return hint?.text?.trim() || "";
  }, [lyricLines, isPlaying, currentSec, startTime, endTime]);

  const orderedMoodVideos = useMemo<IMoodVideo[]>(() => {
    const base = moodVideosData?.videos ?? [];
    const suggested = selectedTrack?.moodVideo as IMoodVideo | null | undefined;
    const seen = new Set<string>();
    const list: IMoodVideo[] = [];

    if (suggested?._id && !debouncedMoodSearch.trim()) {
      list.push(suggested);
      seen.add(suggested._id);
    }
    for (const v of base) {
      if (!seen.has(v._id)) {
        list.push(v);
        seen.add(v._id);
      }
    }
    return list;
  }, [moodVideosData?.videos, selectedTrack?.moodVideo, debouncedMoodSearch]);

  const selectedMoodVideo = useMemo<IMoodVideo | null>(() => {
    if (!selectedMoodVideoId) return null;
    return (
      orderedMoodVideos.find((v) => v._id === selectedMoodVideoId) ||
      (selectedTrack?.moodVideo?._id === selectedMoodVideoId
        ? (selectedTrack.moodVideo as IMoodVideo)
        : null) ||
      (initialData?.moodVideo?._id === selectedMoodVideoId
        ? (initialData.moodVideo as IMoodVideo)
        : null)
    );
  }, [
    selectedMoodVideoId,
    orderedMoodVideos,
    selectedTrack?.moodVideo,
    initialData?.moodVideo,
  ]);

  const waveformBars = useMemo(
    () => buildWaveform(selectedTrack?._id || "tvp-short", WAVEFORM_BARS),
    [selectedTrack?._id],
  );

  // ── Handlers ──────────────────────────────────────────────────────────────
  const stopPreview = useCallback(() => {
    setPreviewOn(false);
  }, []);

  const handleSelectTrack = useCallback((track: ITrack) => {
    setSelectedTrack(track);
    setPreviewOn(false);
    const { start, end } = getSmartRange(track.duration || 30);
    setStartTime(start);
    setEndTime(end);
    setSelectedMoodVideoId(track.moodVideo?._id ?? null);
    setIsTrackPickerOpen(false);
    setKeyword("");
  }, []);

  const handleRangeChange = useCallback(
    ([rawStart, rawEnd]: number[]) => {
      if (rawStart === undefined || rawEnd === undefined) return;
      stopPreview();
      const maxDur = trackDuration > 0 ? trackDuration : MAX_CLIP;
      const maxAllowedLen = Math.min(MAX_CLIP, Math.max(MIN_CLIP, maxDur));

      let nextStart = Math.max(0, Math.min(rawStart, maxDur));
      let nextEnd = Math.max(0, Math.min(rawEnd, maxDur));

      if (nextEnd < nextStart) {
        [nextStart, nextEnd] = [nextEnd, nextStart];
      }

      const startMoved = Math.abs(rawStart - startTime) > 0.01;
      const endMoved = Math.abs(rawEnd - endTime) > 0.01;

      if (nextEnd - nextStart > maxAllowedLen) {
        if (startMoved && !endMoved) {
          nextEnd = Math.min(maxDur, nextStart + maxAllowedLen);
        } else {
          nextStart = Math.max(0, nextEnd - maxAllowedLen);
        }
      }

      if (nextEnd - nextStart < MIN_CLIP) {
        if (startMoved && !endMoved) {
          nextEnd = Math.min(maxDur, nextStart + MIN_CLIP);
          if (nextEnd - nextStart < MIN_CLIP) {
            nextStart = Math.max(0, nextEnd - MIN_CLIP);
          }
        } else {
          nextStart = Math.max(0, nextEnd - MIN_CLIP);
          if (nextEnd - nextStart < MIN_CLIP) {
            nextEnd = Math.min(maxDur, nextStart + MIN_CLIP);
          }
        }
      }

      setStartTime(Math.round(nextStart * 10) / 10);
      setEndTime(Math.round(nextEnd * 10) / 10);
    },
    [startTime, endTime, trackDuration, stopPreview],
  );

  const applyDurationPreset = useCallback(
    (preset: number) => {
      if (!selectedTrack) return;
      stopPreview();
      const maxDur = trackDuration > 0 ? trackDuration : preset;
      const targetLen = Math.min(preset, Math.max(MIN_CLIP, maxDur));
      let nextStart = startTime;
      let nextEnd = nextStart + targetLen;
      if (nextEnd > maxDur) {
        nextEnd = maxDur;
        nextStart = Math.max(0, nextEnd - targetLen);
      }
      setStartTime(Math.round(nextStart * 10) / 10);
      setEndTime(Math.round(nextEnd * 10) / 10);
    },
    [selectedTrack, trackDuration, startTime, stopPreview],
  );

  const jumpToStart = useCallback(
    (targetStart: number) => {
      if (!selectedTrack) return;
      stopPreview();
      const maxDur = trackDuration > 0 ? trackDuration : MAX_CLIP;
      const len = Math.max(MIN_CLIP, Math.min(MAX_CLIP, clipDuration || 30));
      const clampedStart = Math.max(0, Math.min(targetStart, Math.max(0, maxDur - len)));
      const clampedEnd = Math.min(maxDur, clampedStart + len);
      setStartTime(Math.round(clampedStart * 10) / 10);
      setEndTime(Math.round(clampedEnd * 10) / 10);
    },
    [selectedTrack, trackDuration, clipDuration, stopPreview],
  );

  const handleWaveformClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!selectedTrack || trackDuration <= 0 || !waveformRef.current) return;
      const rect = waveformRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetSec = ratio * trackDuration;
      jumpToStart(targetSec - clipDuration / 2);
    },
    [selectedTrack, trackDuration, clipDuration, jumpToStart],
  );

  const handleTogglePreview = useCallback(() => {
    if (!audioSrc || !selectedTrack) return;
    if (!previewOn) {
      setPreviewOn(true);
      return;
    }
    togglePlay();
  }, [audioSrc, selectedTrack, previewOn, togglePlay]);

  const handleFormSubmit = () => {
    if (!selectedTrack || !isRangeValid) return;
    const payload: ShortStudioPayload = {
      track: selectedTrack._id,
      ...(selectedMoodVideoId ? { moodVideo: selectedMoodVideoId } : {}),
      startTime: Math.round(startTime * 10) / 10,
      endTime: Math.round(endTime * 10) / 10,
      ...(title.trim() ? { title: title.trim() } : {}),
      ...(caption.trim() ? { caption: caption.trim() } : {}),
      ...(mode === "admin"
        ? {
            isPublished,
            priority: Number.isFinite(priority)
              ? Math.max(0, Math.min(100, priority))
              : 0,
          }
        : {}),
    };
    onSubmit(payload);
  };

  // Waveform window percentages
  const startPct =
    maxTrackSlider > 0 ? Math.max(0, Math.min(100, (startTime / maxTrackSlider) * 100)) : 0;
  const endPct =
    maxTrackSlider > 0 ? Math.max(startPct, Math.min(100, (endTime / maxTrackSlider) * 100)) : 100;
  const playheadPct = startPct + (Math.max(0, Math.min(100, progress)) / 100) * (endPct - startPct);

  const canUseCurrentPlaying =
    Boolean(currentPlayingTrack?._id) &&
    Boolean(currentPlayingTrack?.title) &&
    hasPlayableUrl(currentPlayingTrack) &&
    (currentPlayingTrack?.status === "ready" || !currentPlayingTrack?.status) &&
    currentPlayingTrack?._id !== selectedTrack?._id;

  const canSubmit = Boolean(selectedTrack) && isRangeValid && !isSubmitting;

  // ── Shared Action Footer ──────────────────────────────────────────────────
  const actionSummary = selectedTrack ? (
    <div className="min-w-0 flex items-center gap-2.5">
      <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-surface-1 border border-border/70 px-3 py-1 text-xs font-mono tabular-nums text-foreground">
        <Scissors className="size-3.5 text-primary" />
        <span>
          {formatTime(startTime)} → {formatTime(endTime)}
        </span>
        <span className="text-muted-foreground">({clipDuration.toFixed(0)}s)</span>
      </div>
      <span className="text-xs text-muted-foreground truncate hidden md:inline">
        {selectedTrack.title}
      </span>
    </div>
  ) : (
    <span className="text-xs text-muted-foreground">
      Chọn một bài hát để bắt đầu tạo Short
    </span>
  );

  const actionButtons = (
    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
      {onCancel && (
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-full"
        >
          Hủy bỏ
        </Button>
      )}
      {selectedTrack && (
        <Button
          type="button"
          variant="secondary"
          onClick={handleTogglePreview}
          disabled={!audioSrc}
          className="gap-2 rounded-full"
        >
          {isAudioLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 fill-current" />
          )}
          <span className="hidden sm:inline">
            {isPlaying ? "Dừng nghe" : "Nghe thử"}
          </span>
        </Button>
      )}
      <Button
        type="button"
        onClick={handleFormSubmit}
        disabled={!canSubmit}
        className="gap-2 rounded-full px-6 shadow-brand flex-1 sm:flex-none"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            {mode === "admin" ? "Đang lưu..." : "Đang gửi..."}
          </>
        ) : mode === "admin" ? (
          <>
            <Check className="size-4" />
            {isEditing
              ? "Lưu thay đổi"
              : isPublished
                ? "Tạo & Xuất bản"
                : "Lưu bản nháp"}
          </>
        ) : (
          <>
            <Send className="size-4" />
            Gửi duyệt Short
          </>
        )}
      </Button>
    </div>
  );

  // ── Main Studio Body ──────────────────────────────────────────────────────
  const studioGrid = (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
      {/* ── LEFT COLUMN: 4 FLUID STUDIO CARDS ───────────────────────────── */}
      <div className="space-y-4 min-w-0">
        {/* CARD 1: TRACK PICKER */}
        <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 md:p-5 shadow-raised space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  "size-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-colors",
                  selectedTrack
                    ? "bg-success text-primary-foreground"
                    : "bg-primary text-primary-foreground shadow-brand",
                )}
              >
                {selectedTrack ? <Check className="size-4" /> : "1"}
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-display font-bold text-foreground">
                  Chọn bài hát
                </h2>
                <p className="text-xs text-muted-foreground truncate">
                  Chọn nhanh từ gợi ý hoặc tìm kiếm bài hát sẵn sàng
                </p>
              </div>
            </div>

            {selectedTrack && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsTrackPickerOpen((v) => !v)}
                className="rounded-full h-8 px-3 text-xs shrink-0"
              >
                {isTrackPickerOpen ? "Thu gọn" : "Đổi bài"}
              </Button>
            )}
          </div>

          {/* Selected Track Compact Bar */}
          {selectedTrack && !isTrackPickerOpen && (
            <div className="flex items-center gap-3.5 rounded-2xl bg-surface-1/85 border border-border/65 p-3">
              <ImageWithFallback
                src={selectedTrack.coverImage}
                className="size-12 rounded-xl object-cover ring-1 ring-border/60 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">
                  {selectedTrack.title}
                </p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {selectedTrack.artist?.name || "Nghệ sĩ ẩn danh"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {selectedTrack.lyricUrl && (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                    <Sparkles className="size-3" /> Lyrics
                  </span>
                )}
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-mono tabular-nums text-foreground">
                  {formatTime(trackDuration)}
                </span>
              </div>
            </div>
          )}

          {/* Expanded Picker */}
          {(!selectedTrack || isTrackPickerOpen) && (
            <div className="space-y-3">
              <div className="relative group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm tên bài hát hoặc nghệ sĩ..."
                  className="pl-10 pr-9 h-11 rounded-2xl bg-surface-1/90 border-border/70 focus-visible:ring-ring"
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => setKeyword("")}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Currently Playing 1-Tap Shortcut */}
              {canUseCurrentPlaying && currentPlayingTrack && !keyword.trim() && (
                <button
                  type="button"
                  onClick={() => handleSelectTrack(currentPlayingTrack)}
                  className="w-full flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/[0.07] hover:bg-primary/[0.12] px-3 py-2.5 text-left transition-colors group"
                >
                  <div className="relative size-10 rounded-xl overflow-hidden shrink-0 ring-1 ring-primary/30">
                    <ImageWithFallback
                      src={currentPlayingTrack.coverImage}
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-0 bg-media-bg/35 flex items-center justify-center">
                      <Music className="size-4 text-media-fg" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-primary flex items-center gap-1">
                      <Zap className="size-3" /> Đang phát trên trình phát · Chạm để cắt
                    </p>
                    <p className="text-sm font-semibold text-foreground truncate">
                      {currentPlayingTrack.title}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        — {currentPlayingTrack.artist?.name || "Nghệ sĩ ẩn danh"}
                      </span>
                    </p>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                    {formatTime(currentPlayingTrack.duration || 0)}
                  </span>
                </button>
              )}

              {/* Quick-pick / Search results grid */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-0.5">
                  {debouncedKeyword.trim() ? "Kết quả tìm kiếm" : "Gợi ý chọn nhanh"}
                </p>
                {isFetchingTracks && quickPickTracks.length === 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="skeleton h-14 rounded-2xl border border-border/50" />
                    ))}
                  </div>
                ) : quickPickTracks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border/70 bg-surface-1/60 py-6 text-center text-xs text-muted-foreground">
                    Không tìm thấy bài hát phù hợp.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-0.5">
                    {quickPickTracks.map((item) => {
                      const active = selectedTrack?._id === item._id;
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => handleSelectTrack(item)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-2xl border p-2 text-left transition-all",
                            active
                              ? "border-primary bg-primary/[0.08] ring-1 ring-primary/40"
                              : "border-border/60 bg-surface-1/75 hover:bg-accent/60 hover:border-primary/35",
                          )}
                        >
                          <ImageWithFallback
                            src={item.coverImage}
                            className="size-10 rounded-xl object-cover ring-1 ring-border/50 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {item.artist?.name || "Nghệ sĩ ẩn danh"}
                            </p>
                          </div>
                          <span className="text-[10px] font-mono tabular-nums text-muted-foreground shrink-0">
                            {formatTime(item.duration || 0)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* CARD 2: INTERACTIVE WAVEFORM RANGE TRIMMER */}
        <section
          className={cn(
            "rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 md:p-5 shadow-raised space-y-4 transition-opacity",
            !selectedTrack && "opacity-65",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "size-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0",
                  selectedTrack && isRangeValid
                    ? "bg-success text-primary-foreground"
                    : "bg-muted text-muted-foreground border border-border/70",
                )}
              >
                {selectedTrack && isRangeValid ? (
                  <Check className="size-4" />
                ) : (
                  "2"
                )}
              </span>
              <div>
                <h2 className="text-sm font-display font-bold text-foreground flex items-center gap-1.5">
                  Cắt đoạn Highlight
                </h2>
                <p className="text-xs text-muted-foreground">
                  Chạm sóng nhạc hoặc kéo 2 đầu thanh trượt (10–60 giây)
                </p>
              </div>
            </div>

            {selectedTrack && (
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold font-mono tabular-nums",
                  isRangeValid
                    ? "bg-success/10 border-success/30 text-success"
                    : "bg-destructive/10 border-destructive/30 text-destructive",
                )}
              >
                {isRangeValid ? (
                  <Clock className="size-3.5" />
                ) : (
                  <AlertTriangle className="size-3.5" />
                )}
                <span>{clipDuration.toFixed(0)}s</span>
                <span className="font-sans font-medium">
                  · {isRangeValid ? "Hợp lệ" : "Cần 10–60s"}
                </span>
              </div>
            )}
          </div>

          {!selectedTrack ? (
            <div className="rounded-2xl border border-dashed border-border/70 bg-surface-1/60 py-7 text-center text-xs text-muted-foreground">
              Chọn bài hát ở bước 1 để mở công cụ cắt sóng nhạc
            </div>
          ) : (
            <>
              {/* Quick Duration Presets + Time Window */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-medium text-muted-foreground mr-0.5">
                    Độ dài:
                  </span>
                  {DURATION_PRESETS.map((preset) => {
                    const disabled = trackDuration > 0 && preset > trackDuration;
                    const active = Math.abs(clipDuration - preset) < 0.6;
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={disabled}
                        onClick={() => applyDurationPreset(preset)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-mono tabular-nums font-semibold border transition-all disabled:opacity-35 disabled:cursor-not-allowed",
                          active
                            ? "bg-primary text-primary-foreground border-primary shadow-brand"
                            : "bg-surface-1 border-border/70 text-foreground hover:border-primary/45 hover:bg-primary/10",
                        )}
                      >
                        {preset}s
                      </button>
                    );
                  })}
                </div>

                <div className="text-xs font-mono tabular-nums text-foreground bg-surface-1 border border-border/70 rounded-full px-3 py-1">
                  {formatTime(startTime)} → {formatTime(endTime)}
                </div>
              </div>

              {/* Waveform Visual Canvas + Dual-Thumb Range Slider */}
              <div className="space-y-2">
                <div
                  ref={waveformRef}
                  onClick={handleWaveformClick}
                  role="presentation"
                  title="Chạm để nhảy tới đoạn nhạc này"
                  className="relative h-20 rounded-2xl border border-border/70 bg-surface-1/90 px-2.5 py-2.5 overflow-hidden cursor-pointer select-none"
                >
                  {/* Active selection highlight */}
                  <div
                    className="absolute inset-y-0 bg-primary/12 border-x-2 border-primary pointer-events-none transition-[left,width] duration-75"
                    style={{
                      left: `${startPct}%`,
                      width: `${Math.max(1, endPct - startPct)}%`,
                    }}
                  />

                  {/* Bars */}
                  <div className="relative z-10 h-full flex items-center justify-between gap-[2px]">
                    {waveformBars.map((height, idx) => {
                      const barPct = (idx / Math.max(1, waveformBars.length - 1)) * 100;
                      const inWindow = barPct >= startPct && barPct <= endPct;
                      const isPlayed = inWindow && previewOn && barPct <= playheadPct;
                      return (
                        <div
                          key={idx}
                          className={cn(
                            "flex-1 rounded-full transition-colors duration-100",
                            isPlayed
                              ? "bg-primary"
                              : inWindow
                                ? "bg-primary/55"
                                : "bg-muted-foreground/22",
                          )}
                          style={{ height: `${height}%` }}
                        />
                      );
                    })}
                  </div>

                  {/* Live Playhead */}
                  {previewOn && (
                    <div
                      className="absolute inset-y-0 w-0.5 bg-foreground z-20 pointer-events-none"
                      style={{ left: `${playheadPct}%` }}
                    />
                  )}
                </div>

                {/* Always-visible tactile dual-thumb Slider */}
                <SliderPrimitive.Root
                  value={[startTime, endTime]}
                  min={0}
                  max={maxTrackSlider}
                  step={0.5}
                  onValueChange={handleRangeChange}
                  className="relative flex w-full touch-none select-none items-center h-6 cursor-pointer"
                  aria-label="Chọn đoạn bắt đầu và kết thúc"
                >
                  <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
                    <SliderPrimitive.Range className="absolute h-full bg-primary" />
                  </SliderPrimitive.Track>
                  <SliderPrimitive.Thumb
                    aria-label="Điểm bắt đầu"
                    className="block h-5 w-3 rounded-full bg-primary border-2 border-background shadow-brand cursor-ew-resize transition-transform hover:scale-110 active:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <SliderPrimitive.Thumb
                    aria-label="Điểm kết thúc"
                    className="block h-5 w-3 rounded-full bg-primary border-2 border-background shadow-brand cursor-ew-resize transition-transform hover:scale-110 active:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </SliderPrimitive.Root>

                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-muted-foreground px-0.5">
                  <span>0:00</span>
                  <span>
                    Tổng bài: {formatTime(trackDuration)}
                  </span>
                  <span>{formatTime(trackDuration)}</span>
                </div>
              </div>

              {/* Quick Jump Chips & Play Button */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => jumpToStart(0)}
                    className="rounded-full border border-border/70 bg-surface-1 hover:bg-accent/70 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors"
                  >
                    Đầu bài
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStart(trackDuration * 0.28)}
                    className="rounded-full border border-border/70 bg-surface-1 hover:bg-accent/70 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors"
                  >
                    Điệp khúc
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStart(trackDuration * 0.5)}
                    className="rounded-full border border-border/70 bg-surface-1 hover:bg-accent/70 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors"
                  >
                    Giữa bài
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStart(startTime - 5)}
                    className="rounded-full border border-border/70 bg-surface-1 hover:bg-accent/70 px-2.5 py-1 text-[11px] font-mono tabular-nums font-medium text-foreground transition-colors"
                  >
                    -5s
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToStart(startTime + 5)}
                    className="rounded-full border border-border/70 bg-surface-1 hover:bg-accent/70 px-2.5 py-1 text-[11px] font-mono tabular-nums font-medium text-foreground transition-colors"
                  >
                    +5s
                  </button>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleTogglePreview}
                  disabled={!audioSrc}
                  className="rounded-full gap-2 px-4 shadow-brand"
                >
                  {isAudioLoading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="size-3.5 fill-current" />
                  ) : (
                    <Play className="size-3.5 fill-current" />
                  )}
                  <span>{isPlaying ? "Dừng phát" : "Nghe thử đoạn này"}</span>
                  {previewOn && (
                    <span
                      className={cn(
                        "eq-bars eq-bars--thin h-3.5 ml-0.5",
                        isPlaying ? "" : "paused",
                      )}
                      aria-hidden="true"
                    >
                      {[1, 2, 3].map((i) => (
                        <span key={i} className="eq-bar" />
                      ))}
                    </span>
                  )}
                </Button>
              </div>
            </>
          )}
        </section>

        {/* CARD 3: OPTIONAL MOOD VIDEO CANVAS STRIP */}
        <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 md:p-5 shadow-raised space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="size-7 rounded-xl bg-muted border border-border/70 flex items-center justify-center text-xs font-bold text-foreground shrink-0">
                3
              </span>
              <div>
                <h2 className="text-sm font-display font-bold text-foreground flex items-center gap-2">
                  <Video className="size-4 text-primary" />
                  Video nền
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Tùy chọn
                  </span>
                </h2>
                <p className="text-xs text-muted-foreground">
                  Để mặc định ảnh bìa mờ hoặc chọn Mood Video chuyển động
                </p>
              </div>
            </div>

            {((moodVideosData?.videos.length ?? 0) > 6 || moodSearch.trim()) && (
              <div className="relative w-44">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  value={moodSearch}
                  onChange={(e) => setMoodSearch(e.target.value)}
                  placeholder="Lọc video..."
                  className="pl-8 pr-7 h-8 rounded-full text-xs bg-surface-1/85 border-border/70"
                />
                {moodSearch && (
                  <button
                    type="button"
                    onClick={() => setMoodSearch("")}
                    aria-label="Xóa lọc video"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1.5 -mx-1 px-1">
            {/* Tile 0: Blurred Cover Art fallback */}
            <button
              type="button"
              onClick={() => setSelectedMoodVideoId(null)}
              className={cn(
                "relative w-[74px] shrink-0 aspect-[9/16] rounded-2xl overflow-hidden border transition-all group",
                selectedMoodVideoId === null
                  ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-card"
                  : "border-border/70 hover:border-primary/45",
              )}
            >
              {selectedTrack?.coverImage ? (
                <ImageWithFallback
                  src={selectedTrack.coverImage}
                  className="size-full object-cover blur-[2px] scale-110 opacity-75"
                />
              ) : (
                <div className="size-full bg-surface-1" />
              )}
              <div className="absolute inset-0 bg-media-bg/45 flex flex-col items-center justify-center p-1.5 text-center gap-1">
                <ImageIcon className="size-4 text-media-fg" />
                <span className="text-[10px] font-semibold leading-tight text-media-fg">
                  Ảnh bìa mờ
                </span>
              </div>
              {selectedMoodVideoId === null && (
                <span className="absolute top-1.5 right-1.5 size-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                  <Check className="size-2.5" />
                </span>
              )}
            </button>

            {/* Mood Video tiles */}
            {isFetchingMoods && orderedMoodVideos.length === 0
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="skeleton w-[74px] shrink-0 aspect-[9/16] rounded-2xl border border-border/50"
                  />
                ))
              : orderedMoodVideos.map((video) => {
                  const active = selectedMoodVideoId === video._id;
                  const isSuggested = selectedTrack?.moodVideo?._id === video._id;
                  return (
                    <button
                      key={video._id}
                      type="button"
                      onClick={() => setSelectedMoodVideoId(video._id)}
                      title={video.title}
                      className={cn(
                        "relative w-[74px] shrink-0 aspect-[9/16] rounded-2xl overflow-hidden border bg-media-surface transition-all group",
                        active
                          ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-card"
                          : "border-border/70 hover:border-primary/45",
                      )}
                    >
                      <ImageWithFallback
                        src={video.thumbnailUrl}
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-media-bg/90 via-media-bg/45 to-transparent p-1.5 pt-5">
                        <p className="text-[9px] font-medium text-media-fg line-clamp-2 text-left leading-tight">
                          {video.title}
                        </p>
                      </div>
                      {isSuggested && (
                        <span className="absolute top-1.5 left-1.5 rounded-full bg-primary text-primary-foreground px-1.5 py-0.5 text-[8px] font-bold shadow-sm">
                          Gợi ý
                        </span>
                      )}
                      {active && (
                        <span className="absolute top-1.5 right-1.5 size-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                          <Check className="size-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
          </div>
        </section>

        {/* CARD 4: TITLE, CAPTION & PUBLISH SETTINGS */}
        <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 md:p-5 shadow-raised space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="size-7 rounded-xl bg-muted border border-border/70 flex items-center justify-center text-xs font-bold text-foreground shrink-0">
              4
            </span>
            <div>
              <h2 className="text-sm font-display font-bold text-foreground flex items-center gap-1.5">
                <Type className="size-4 text-primary" />
                Nội dung & Xuất bản
              </h2>
              <p className="text-xs text-muted-foreground">
                Mọi thay đổi hiển thị ngay trên bản xem trước 9:16
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="short-studio-title" className="text-xs font-semibold text-foreground">
                Tiêu đề nổi bật{" "}
                <span className="text-muted-foreground font-normal">(Tùy chọn)</span>
              </Label>
              <Input
                id="short-studio-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="VD: Đoạn điệp khúc nghe nổi da gà..."
                className="rounded-2xl bg-surface-1/85 border-border/70 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="short-studio-caption" className="text-xs font-semibold text-foreground">
                  Caption / cảm nghĩ{" "}
                  <span className="text-muted-foreground font-normal">(Tùy chọn)</span>
                </Label>
                <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                  {caption.length}/500
                </span>
              </div>
              <Textarea
                id="short-studio-caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="Chia sẻ cảm xúc hoặc câu chuyện của đoạn nhạc này..."
                className="rounded-2xl bg-surface-1/85 border-border/70 resize-none focus-visible:ring-ring"
              />
            </div>

            {mode === "admin" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-surface-1/85 border border-border/70 p-3.5 space-y-2">
                  <Label
                    htmlFor="short-studio-priority"
                    className="text-xs font-semibold flex items-center gap-1.5 text-foreground"
                  >
                    <Sparkles className="size-3.5 text-warning" />
                    Độ ưu tiên (0–100)
                  </Label>
                  <Input
                    id="short-studio-priority"
                    type="number"
                    min={0}
                    max={100}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value) || 0)}
                    className="rounded-xl bg-card border-border/70 font-mono tabular-nums"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Số càng cao, Short càng ưu tiên trên feed
                  </p>
                </div>

                <div className="rounded-2xl bg-surface-1/85 border border-border/70 p-3.5 flex flex-col justify-between gap-2.5">
                  <Label className="text-xs font-semibold flex items-center gap-1.5 text-foreground">
                    <Zap className="size-3.5 text-primary" />
                    Trạng thái hiển thị
                  </Label>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={isPublished}
                      onCheckedChange={setIsPublished}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold flex items-center gap-1 text-foreground">
                        {isPublished ? (
                          <>
                            <CheckCircle2 className="size-3.5 text-success shrink-0" />
                            Xuất bản ngay
                          </>
                        ) : (
                          <>
                            <EyeOff className="size-3.5 text-muted-foreground shrink-0" />
                            Lưu nháp / Ẩn
                          </>
                        )}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {isPublished
                          ? "Hiển thị ngay trên Shorts Feed"
                          : "Chỉ Admin mới nhìn thấy"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/[0.05] px-3.5 py-2.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
                <span>
                  Short sau khi gửi sẽ được Admin duyệt nhanh trước khi hiển thị công khai trên Shorts Feed.
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ── RIGHT COLUMN: STICKY LIVE 9:16 PHONE PREVIEW ────────────────── */}
      <aside className="lg:sticky lg:top-4 flex flex-col items-center gap-3">
        {/* Mobile collapsible toggle */}
        <button
          type="button"
          onClick={() => setMobilePreviewOpen((v) => !v)}
          className="lg:hidden inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-4 py-1.5 text-xs font-semibold text-foreground shadow-sm"
        >
          <Smartphone className="size-3.5 text-primary" />
          {mobilePreviewOpen ? "Ẩn bản xem trước 9:16" : "Xem trước 9:16"}
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform",
              mobilePreviewOpen && "rotate-180",
            )}
          />
        </button>

        <div
          className={cn(
            "w-full flex-col items-center gap-2.5",
            mobilePreviewOpen ? "flex" : "hidden lg:flex",
          )}
        >
          <div className="flex items-center justify-between w-[240px] sm:w-[260px] lg:w-full px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <span
                className={cn(
                  "size-2 rounded-full",
                  isPlaying ? "bg-success animate-pulse" : "bg-muted-foreground/40",
                )}
              />
              Xem trước 9:16
            </span>
            {selectedTrack && (
              <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                {formatTime(startTime)}–{formatTime(endTime)}
              </span>
            )}
          </div>

          {/* Phone Frame */}
          <div
            role="button"
            tabIndex={selectedTrack ? 0 : -1}
            aria-label={isPlaying ? "Dừng xem trước" : "Phát xem trước"}
            onClick={handleTogglePreview}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleTogglePreview();
              }
            }}
            className={cn(
              "relative w-[240px] sm:w-[260px] lg:w-full aspect-[9/16] rounded-[2.1rem] border-[4px] border-border/85 media-stage overflow-hidden shadow-floating select-none group",
              selectedTrack ? "cursor-pointer" : "cursor-default",
            )}
          >
            {/* Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-4 bg-border/85 rounded-b-xl z-30 pointer-events-none" />

            {/* Media Background */}
            <div className="absolute inset-0 z-0 bg-media-surface">
              {selectedMoodVideo?.videoUrl ? (
                <>
                  <ImageWithFallback
                    src={selectedMoodVideo.thumbnailUrl}
                    className="absolute inset-0 size-full object-cover"
                  />
                  <VideoMoodEngine
                    src={selectedMoodVideo.videoUrl}
                    isPlaying={isPlaying}
                    blur={0}
                  />
                </>
              ) : selectedTrack?.coverImage ? (
                <>
                  <ImageWithFallback
                    src={selectedTrack.coverImage}
                    className="absolute inset-0 size-full object-cover scale-125 blur-2xl opacity-65"
                  />
                  <div className="absolute inset-0 flex items-center justify-center pb-24">
                    <div className="size-36 rounded-2xl overflow-hidden shadow-floating ring-1 ring-media-border/20 bg-media-surface">
                      <ImageWithFallback
                        src={selectedTrack.coverImage}
                        className={cn(
                          "size-full object-cover transition-transform duration-700",
                          isPlaying && "scale-105",
                        )}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="size-full flex flex-col items-center justify-center text-center p-6 gap-2.5">
                  <div className="size-14 rounded-2xl bg-media-surface border border-media-border/15 flex items-center justify-center">
                    <Music className="size-6 text-media-fg-muted" />
                  </div>
                  <p className="text-xs font-medium text-media-fg-muted">
                    Chọn bài hát để xem trước video Short 9:16 tại đây
                  </p>
                </div>
              )}
            </div>

            {/* Scrim */}
            <div className="absolute inset-0 z-10 bg-gradient-to-b from-media-bg/45 via-transparent to-media-bg/92 pointer-events-none" />

            {/* Center Tap-to-Play Indicator */}
            {selectedTrack && (
              <div
                className={cn(
                  "absolute inset-0 z-20 flex items-center justify-center transition-opacity pointer-events-none",
                  isPlaying && !isAudioLoading
                    ? "opacity-0 group-hover:opacity-100"
                    : "opacity-100",
                )}
              >
                <div className="size-12 rounded-full bg-media-surface/75 backdrop-blur-md border border-media-border/20 flex items-center justify-center shadow-lg">
                  {isAudioLoading ? (
                    <Loader2 className="size-5 text-media-fg animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="size-5 text-media-fg fill-current" />
                  ) : (
                    <Play className="size-5 text-media-fg fill-current ml-0.5" />
                  )}
                </div>
              </div>
            )}

            {/* Right Mock Action Rail */}
            <div className="absolute right-2.5 bottom-24 flex flex-col gap-2.5 z-20 pointer-events-none">
              {[
                { Icon: Heart, label: "1.2k" },
                { Icon: Share2, label: "Chia sẻ" },
                { Icon: MoreHorizontal, label: "" },
              ].map(({ Icon, label }, idx) => (
                <div key={idx} className="flex flex-col items-center gap-0.5">
                  <div className="size-8 rounded-full bg-media-surface/70 border border-media-border/15 backdrop-blur-md flex items-center justify-center text-media-fg">
                    <Icon className="size-3.5" />
                  </div>
                  {label && (
                    <span className="text-[9px] font-medium text-media-fg/85">
                      {label}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Bottom Content Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-3.5 z-20 space-y-2 pointer-events-none">
              {/* Live Synced Lyric */}
              <AnimatePresence mode="wait">
                {activeLyricText && (
                  <motion.p
                    key={activeLyricText}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "font-display font-bold text-sm text-center leading-snug line-clamp-2 px-1",
                      isPlaying ? "text-media-fg" : "text-media-fg/75",
                    )}
                    style={{ textShadow: "0 2px 10px hsl(var(--media-bg) / 0.92)" }}
                  >
                    {activeLyricText}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Title & Caption Preview */}
              {(title.trim() || caption.trim()) && (
                <div className="pr-10 space-y-0.5">
                  {title.trim() && (
                    <p className="text-xs font-display font-bold text-media-fg line-clamp-1">
                      {title.trim()}
                    </p>
                  )}
                  {caption.trim() && (
                    <p className="text-[11px] text-media-fg-muted line-clamp-2 leading-snug">
                      {caption.trim()}
                    </p>
                  )}
                </div>
              )}

              {/* Track Chip */}
              {selectedTrack && (
                <div className="flex items-center gap-2 pr-10">
                  <div className="flex items-center gap-2 bg-media-surface/75 border border-media-border/15 backdrop-blur-md px-2 py-1 rounded-full max-w-full">
                    <ImageWithFallback
                      src={selectedTrack.coverImage}
                      className={cn(
                        "size-5 rounded-full object-cover shrink-0 ring-1 ring-media-border/20",
                        isPlaying && "animate-spin",
                      )}
                      style={isPlaying ? { animationDuration: "8s" } : undefined}
                    />
                    <span className="text-[10px] font-semibold text-media-fg truncate">
                      {selectedTrack.title}
                    </span>
                    <span className="text-[10px] text-media-fg-muted truncate shrink-0 max-w-[70px]">
                      · {selectedTrack.artist?.name || "TVP"}
                    </span>
                  </div>
                </div>
              )}

              {/* Live Progress Bar */}
              <div className="h-1 bg-media-border/25 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-[width] duration-75"
                  style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground text-center">
            Chạm vào màn hình điện thoại để nghe thử trực tiếp
          </p>
        </div>
      </aside>
    </div>
  );

  // ── Mode Wrapper ──────────────────────────────────────────────────────────
  if (mode === "admin") {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto p-5 md:p-6">
          {studioGrid}
        </div>
        <div className="border-t border-border/70 bg-background/95 backdrop-blur-md px-5 md:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          {actionSummary}
          {actionButtons}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {studioGrid}
      <div className="sticky bottom-3 z-20 rounded-2xl border border-border/75 bg-background/90 backdrop-blur-2xl px-4 md:px-5 py-3 shadow-floating flex flex-wrap items-center justify-between gap-3">
        {actionSummary}
        {actionButtons}
      </div>
    </div>
  );
};
