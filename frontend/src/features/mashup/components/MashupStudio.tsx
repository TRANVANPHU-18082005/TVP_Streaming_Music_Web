import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { AnimatePresence, motion } from "framer-motion";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Disc3,
  EyeOff,
  GripVertical,
  Info,
  Layers,
  Library,
  ListMusic,
  Loader2,
  Music,
  Pause,
  Play,
  Plus,
  Save,
  Scissors,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  Wand2,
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
import { usePublishedShorts } from "@/features/shorts/hooks/useShorts";
import type { ITrackShort } from "@/features/shorts/types";
import {
  attachHighlightSource,
  type HighlightAttachment,
} from "@/features/player/utils/highlightAudio";
import {
  acquirePlayback,
  bindPlaybackOwner,
  releasePlayback,
} from "@/features/player/utils/playbackSession";
import { CLIENT_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import { mashupApi } from "../api/mashupApi";
import { useMashupBuilder } from "../hooks/useMashupBuilder";
import { useMashupPreview } from "../hooks/useMashupPreview";
import {
  useCreateMashup,
  useMashupDetail,
  useSuggestShorts,
  useUpdateMashup,
} from "../hooks/useMashups";
import {
  MASHUP_MAX_DURATION,
  MASHUP_MIN_DURATION,
  TRANSITION_META,
  formatMashupDuration,
  getShortTrackArtistName,
  type IMashup,
  type IMashupShort,
  type TransitionType,
} from "../types";

export interface MashupStudioPayload {
  title: string;
  description?: string;
  isPublished: boolean;
  shorts: Array<{
    short: string;
    order: number;
    transitionType: TransitionType;
    transitionDuration: number;
    trimStart?: number;
    trimEnd?: number;
    volume?: number;
  }>;
}

export interface MashupStudioProps {
  mode: "client" | "admin";
  editMashupId?: string;
  initialMashup?: IMashup | null;
  aiGeneratedShorts?: ITrackShort[];
  seedShort?: ITrackShort;
  onSuccess?: (mashup: IMashup, isPublished: boolean) => void;
  onCancel?: () => void;
}

const AI_VIBE_PRESETS = [
  "EDM quẩy cuối tuần",
  "Ballad buồn chill",
  "V-Pop sôi động",
  "Lofi nhẹ nhàng",
] as const;

const TRANSITION_TYPES = Object.entries(TRANSITION_META).map(([key, v]) => ({
  value: key as TransitionType,
  ...v,
}));

const QUICK_FX_PRESETS: Array<{
  label: string;
  type: TransitionType;
  dur: number;
}> = [
  { label: "Quick Cut", type: "cut", dur: 100 },
  { label: "DJ Smooth", type: "crossfade", dur: 2500 },
  { label: "Drop", type: "build-drop", dur: 3000 },
  { label: "Scratch", type: "vinyl-scratch", dur: 1500 },
];

const getShortClipDuration = (item: IMashupShort): number => {
  const s = item.trimStart ?? item.short?.startTime ?? 0;
  const e = item.trimEnd ?? item.short?.endTime ?? s;
  return Math.max(0, e - s);
};

// ─── Energy Curve Mini Strip ──────────────────────────────────────────────────
const EnergyCurve = ({ shorts }: { shorts: IMashupShort[] }) => {
  if (shorts.length < 2) return null;
  const energies = shorts.map((item, i) => {
    const raw = item.short?.track?.aiMetadata?.energy;
    if (typeof raw === "number" && raw > 0) return Math.min(1, Math.max(0.15, raw));
    return Math.max(0.18, Math.abs(Math.sin(i * 1.5) * 0.48 + Math.cos(i * 2.3) * 0.22 + 0.4));
  });
  const pts = energies.map((e, i) => {
    const x = (i / Math.max(1, energies.length - 1)) * 100;
    const y = 28 - e * 24;
    return `${x},${y}`;
  });
  const pathD = `M ${pts.join(" L ")}`;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="flex items-center gap-1">
          <Zap className="size-3 text-wave-4" /> Năng lượng bản mix
        </span>
        <span className="font-mono tabular-nums">{shorts.length} đoạn</span>
      </div>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="w-full h-7">
        <defs>
          <linearGradient id="mashup-studio-energy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={`M 0,32 L ${pts.join(" L ")} L 100,32 Z`}
          fill="url(#mashup-studio-energy)"
        />
        <path
          d={pathD}
          stroke="hsl(var(--primary))"
          strokeWidth="1.75"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {energies.map((e, i) => (
          <circle
            key={i}
            cx={(i / Math.max(1, energies.length - 1)) * 100}
            cy={28 - e * 24}
            r="2.2"
            fill="hsl(var(--primary))"
          />
        ))}
      </svg>
    </div>
  );
};

// ─── Sortable Timeline Row with Inline Mixer ──────────────────────────────────
interface TimelineRowProps {
  item: IMashupShort;
  index: number;
  total: number;
  isExpanded: boolean;
  isPreviewing: boolean;
  isSinglePlaying: boolean;
  isSingleLoading: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onPlaySingle: () => void;
  onStopMixPreview: () => void;
  onUpdateVolume: (v: number) => void;
  onUpdateTrim: (start: number, end: number) => void;
  onUpdateTransition: (type: TransitionType, duration: number) => void;
}

const TimelineRow = ({
  item,
  index,
  total,
  isExpanded,
  isPreviewing,
  isSinglePlaying,
  isSingleLoading,
  onToggleExpand,
  onRemove,
  onMoveUp,
  onMoveDown,
  onPlaySingle,
  onStopMixPreview,
  onUpdateVolume,
  onUpdateTrim,
  onUpdateTransition,
}: TimelineRowProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `${item.short._id}-${index}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  const track = item.short?.track;
  const baseStart = item.short?.startTime ?? 0;
  const baseEnd = item.short?.endTime ?? Math.max(baseStart + 15, item.short?.duration ?? 30);
  const trackMax = Math.max(baseEnd, Number(track?.duration) || baseEnd, baseStart + 10);
  const trimStart = item.trimStart ?? baseStart;
  const trimEnd = item.trimEnd ?? baseEnd;
  const clipDur = getShortClipDuration(item);
  const volume = item.volume ?? 1;
  const transMeta = TRANSITION_META[item.transitionType] ?? TRANSITION_META.crossfade;
  const isLast = index === total - 1;

  const handleTrimSlider = ([rawS, rawE]: number[]) => {
    if (rawS === undefined || rawE === undefined) return;
    let nextS = Math.max(0, Math.min(rawS, trackMax));
    let nextE = Math.max(0, Math.min(rawE, trackMax));
    if (nextE - nextS < 5) {
      if (Math.abs(rawS - trimStart) > 0.01) {
        nextE = Math.min(trackMax, nextS + 5);
      } else {
        nextS = Math.max(0, nextE - 5);
      }
    }
    onUpdateTrim(Math.round(nextS * 10) / 10, Math.round(nextE * 10) / 10);
  };

  return (
    <div ref={setNodeRef} style={style} className="space-y-0">
      <div
        className={cn(
          "rounded-2xl border transition-all overflow-hidden",
          isPreviewing
            ? "border-primary bg-primary/[0.08] ring-1 ring-primary/35 shadow-brand"
            : isExpanded
              ? "border-primary/45 bg-surface-1/95 shadow-sm"
              : "border-border/65 bg-surface-1/75 hover:border-border",
          isDragging && "shadow-floating scale-[1.01]",
        )}
      >
        {/* Main Row */}
        <div className="flex items-center gap-2.5 p-2.5 sm:p-3">
          {/* Drag Handle + Index */}
          <div className="flex flex-col items-center gap-0.5 shrink-0">
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label="Kéo để sắp xếp lại"
              className="p-1 cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground rounded-md hover:bg-muted/70"
            >
              <GripVertical className="size-4" />
            </button>
          </div>

          <span
            className={cn(
              "size-6 rounded-full flex items-center justify-center text-[11px] font-bold font-mono tabular-nums shrink-0",
              isPreviewing
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {index + 1}
          </span>

          {/* Cover + Play */}
          <button
            type="button"
            onClick={() => (isPreviewing ? onStopMixPreview() : onPlaySingle())}
            aria-label={isSinglePlaying || isPreviewing ? "Dừng nghe thử" : "Nghe thử đoạn này"}
            className="relative size-11 sm:size-12 rounded-xl overflow-hidden bg-media-surface border border-border/60 shrink-0 group"
          >
            <ImageWithFallback
              src={track?.coverImage || item.short?.moodVideo?.thumbnailUrl}
              className="size-full object-cover"
            />
            <div
              className={cn(
                "absolute inset-0 bg-media-bg/50 flex items-center justify-center transition-opacity",
                isSinglePlaying || isSingleLoading || isPreviewing
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100",
              )}
            >
              {isSingleLoading ? (
                <Loader2 className="size-4 text-media-fg animate-spin" />
              ) : isPreviewing ? (
                <Disc3 className="size-4 text-primary animate-spin" style={{ animationDuration: "2s" }} />
              ) : isSinglePlaying ? (
                <Pause className="size-4 text-media-fg fill-current" />
              ) : (
                <Play className="size-4 text-media-fg fill-current ml-0.5" />
              )}
            </div>
          </button>

          {/* Info */}
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "text-sm font-semibold truncate",
                isPreviewing ? "text-primary" : "text-foreground",
              )}
            >
              {track?.title || "Bài hát không rõ"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {getShortTrackArtistName(track)}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-foreground">
                {formatMashupDuration(clipDur)}
              </span>
              <span className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-muted-foreground">
                {Math.round(volume * 100)}% vol
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <div className="hidden sm:flex flex-col gap-0.5 mr-0.5">
              <button
                type="button"
                disabled={index === 0}
                onClick={onMoveUp}
                aria-label="Di chuyển lên"
                className="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 disabled:pointer-events-none"
              >
                <ArrowUp className="size-3" />
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={onMoveDown}
                aria-label="Di chuyển xuống"
                className="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 disabled:pointer-events-none"
              >
                <ArrowDown className="size-3" />
              </button>
            </div>

            <Button
              type="button"
              variant={isExpanded ? "default" : "outline"}
              size="sm"
              onClick={onToggleExpand}
              className="h-8 rounded-full px-2.5 text-xs gap-1"
            >
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden md:inline">Chỉnh</span>
              <ChevronDown
                className={cn(
                  "size-3 transition-transform",
                  isExpanded && "rotate-180",
                )}
              />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRemove}
              aria-label="Xóa khỏi bản mix"
              className="size-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/12"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Inline Expandable Mixer */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-border/60 bg-card/80"
            >
              <div className="p-3.5 space-y-4">
                {/* Volume & Trim */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Volume */}
                  <div className="space-y-2 rounded-2xl bg-surface-1/80 border border-border/60 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground flex items-center gap-1.5">
                        <Volume2 className="size-3.5 text-primary" /> Âm lượng
                      </span>
                      <span className="font-mono tabular-nums font-bold text-primary">
                        {Math.round(volume * 100)}%
                      </span>
                    </div>
                    <SliderPrimitive.Root
                      value={[volume]}
                      min={0}
                      max={1}
                      step={0.05}
                      onValueChange={([v]) => onUpdateVolume(v ?? 1)}
                      className="relative flex w-full touch-none select-none items-center h-5 cursor-pointer"
                    >
                      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
                        <SliderPrimitive.Range className="absolute h-full bg-primary" />
                      </SliderPrimitive.Track>
                      <SliderPrimitive.Thumb className="block size-4 rounded-full bg-primary border-2 border-background shadow-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                    </SliderPrimitive.Root>
                  </div>

                  {/* Trim */}
                  <div className="space-y-2 rounded-2xl bg-surface-1/80 border border-border/60 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground flex items-center gap-1.5">
                        <Scissors className="size-3.5 text-primary" /> Trim đoạn
                      </span>
                      <span className="font-mono tabular-nums text-foreground">
                        {formatMashupDuration(trimStart)} → {formatMashupDuration(trimEnd)}
                      </span>
                    </div>
                    <SliderPrimitive.Root
                      value={[trimStart, trimEnd]}
                      min={0}
                      max={trackMax}
                      step={0.5}
                      onValueChange={handleTrimSlider}
                      className="relative flex w-full touch-none select-none items-center h-5 cursor-pointer"
                    >
                      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
                        <SliderPrimitive.Range className="absolute h-full bg-primary" />
                      </SliderPrimitive.Track>
                      <SliderPrimitive.Thumb className="block h-4 w-2.5 rounded-full bg-primary border-2 border-background shadow-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                      <SliderPrimitive.Thumb className="block h-4 w-2.5 rounded-full bg-primary border-2 border-background shadow-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                    </SliderPrimitive.Root>
                    <p className="text-[10px] text-muted-foreground text-right font-mono tabular-nums">
                      Phát {formatMashupDuration(clipDur)} / {formatMashupDuration(trackMax)}
                    </p>
                  </div>
                </div>

                {/* DJ Transition Selector (if not last track) */}
                {!isLast && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Hiệu ứng chuyển sang bài #{index + 2}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {QUICK_FX_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => onUpdateTransition(preset.type, preset.dur)}
                            className="rounded-full border border-border/70 bg-surface-1 hover:border-primary/45 hover:text-primary px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {TRANSITION_TYPES.map((t) => {
                        const active = item.transitionType === t.value;
                        return (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() =>
                              onUpdateTransition(t.value, item.transitionDuration)
                            }
                            className={cn(
                              "flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-all text-xs",
                              active
                                ? cn(t.badgeClass, "ring-1 ring-primary/30 font-semibold")
                                : "border-border/60 bg-surface-1/75 text-foreground hover:border-primary/35",
                            )}
                          >
                            <span className="text-sm leading-none shrink-0">{t.icon}</span>
                            <span className="truncate">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {item.transitionType !== "cut" && (
                      <div className="flex items-center gap-3 pt-1">
                        <span className="text-[11px] font-medium text-muted-foreground shrink-0">
                          Thời lượng chuyển
                        </span>
                        <SliderPrimitive.Root
                          value={[item.transitionDuration]}
                          min={500}
                          max={5000}
                          step={100}
                          onValueChange={([v]) =>
                            onUpdateTransition(item.transitionType, v ?? 2000)
                          }
                          className="relative flex flex-1 touch-none select-none items-center h-5 cursor-pointer"
                        >
                          <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
                            <SliderPrimitive.Range className="absolute h-full bg-primary" />
                          </SliderPrimitive.Track>
                          <SliderPrimitive.Thumb className="block size-4 rounded-full bg-primary border-2 border-background shadow-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                        </SliderPrimitive.Root>
                        <span className="text-xs font-mono tabular-nums font-bold text-primary w-10 text-right shrink-0">
                          {(item.transitionDuration / 1000).toFixed(1)}s
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Transition Connector Pill */}
      {!isLast && (
        <div className="flex items-center gap-2 pl-10 py-1.5">
          <div className="h-4 w-px bg-border/80" />
          <button
            type="button"
            onClick={onToggleExpand}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-transform hover:scale-105",
              transMeta.badgeClass,
            )}
          >
            <span>{transMeta.icon}</span>
            <span>{transMeta.label}</span>
            {item.transitionType !== "cut" && (
              <span className="font-mono tabular-nums opacity-80">
                · {(item.transitionDuration / 1000).toFixed(1)}s
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Main Studio Component ────────────────────────────────────────────────────
export const MashupStudio = ({
  mode,
  editMashupId,
  initialMashup,
  aiGeneratedShorts,
  seedShort,
  onSuccess,
  onCancel,
}: MashupStudioProps) => {
  const isEditing = Boolean(editMashupId || initialMashup?._id);

  const {
    shorts,
    setShorts,
    title,
    setTitle,
    description,
    setDescription,
    totalDuration,
    addShort,
    removeShort,
    clearShorts,
    reorderShorts,
    updateTransition,
    updateVolume,
    updateTrim,
  } = useMashupBuilder();

  const [isPublished, setIsPublished] = useState<boolean>(
    isEditing ? (initialMashup?.isPublished ?? false) : mode === "admin",
  );
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 250);
  const [mobileTab, setMobileTab] = useState<"timeline" | "library" | "ai">("timeline");

  // AI Auto-Mix
  const [aiPrompt, setAiPrompt] = useState("");
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState<ITrackShort[]>([]);

  // Mutations & Queries
  const createMashup = useCreateMashup();
  const updateMashup = useUpdateMashup();
  const suggestShorts = useSuggestShorts();
  const { data: shortsData, isLoading: isLoadingShorts } = usePublishedShorts(
    debouncedSearch,
    40,
  );
  const shouldFetchDetail = Boolean(editMashupId && !initialMashup?.shorts?.length);
  const { data: detailRes, isLoading: isLoadingDetail } = useMashupDetail(
    shouldFetchDetail ? editMashupId || "" : "",
  );

  // Full Mix Preview
  const {
    isPlaying: isMixPlaying,
    currentIndex: mixCurrentIndex,
    togglePlay: toggleMixPreview,
    stop: stopMixPreview,
  } = useMashupPreview(shorts);

  // ── HLS-safe Single-Short Preview ─────────────────────────────────────────
  const singleAudioRef = useRef<HTMLAudioElement | null>(null);
  const singleAttachmentRef = useRef<HighlightAttachment | null>(null);
  const [playingShortId, setPlayingShortId] = useState<string | null>(null);
  const [loadingShortId, setLoadingShortId] = useState<string | null>(null);
  const suspendSingleRef = useRef<() => void>(() => undefined);

  const stopSinglePreview = useCallback(() => {
    singleAttachmentRef.current?.destroy();
    singleAttachmentRef.current = null;
    if (singleAudioRef.current) {
      singleAudioRef.current.pause();
      singleAudioRef.current.src = "";
    }
    setPlayingShortId(null);
    setLoadingShortId(null);
  }, []);

  useEffect(() => {
    const suspend = () => stopSinglePreview();
    suspendSingleRef.current = suspend;
    const unbind = bindPlaybackOwner("mashup", suspend);
    return () => {
      unbind();
      stopSinglePreview();
      stopMixPreview();
    };
  }, [stopSinglePreview, stopMixPreview]);

  const handlePlaySingleShort = useCallback(
    async (short: ITrackShort) => {
      if (isMixPlaying) stopMixPreview();
      if (playingShortId === short._id || loadingShortId === short._id) {
        stopSinglePreview();
        releasePlayback("mashup", suspendSingleRef.current);
        return;
      }

      const src = short.track?.hlsUrl || short.track?.trackUrl || "";
      if (!src) {
        toast.error("Đoạn nhạc này chưa có file audio");
        return;
      }

      stopSinglePreview();
      if (!singleAudioRef.current) {
        const audio = new Audio();
        audio.crossOrigin = "anonymous";
        audio.preload = "auto";
        singleAudioRef.current = audio;
      }

      const audio = singleAudioRef.current;
      const start = short.startTime ?? 0;
      const end = short.endTime ?? Math.max(start + 15, short.duration || 30);

      setLoadingShortId(short._id);
      acquirePlayback("mashup", suspendSingleRef.current);

      const attachment = attachHighlightSource(audio, src);
      singleAttachmentRef.current = attachment;

      audio.ontimeupdate = () => {
        if (end > start && audio.currentTime >= end) {
          stopSinglePreview();
        }
      };
      audio.onended = () => stopSinglePreview();

      try {
        await attachment.prime(start);
        if (singleAttachmentRef.current !== attachment) return;
        await audio.play();
        setLoadingShortId(null);
        setPlayingShortId(short._id);
      } catch {
        if (singleAttachmentRef.current === attachment) {
          toast.error("Không thể phát thử đoạn nhạc này");
          stopSinglePreview();
        }
      }
    },
    [isMixPlaying, stopMixPreview, playingShortId, loadingShortId, stopSinglePreview],
  );

  // ── Hydrate initial state (once) ──────────────────────────────────────────
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (hydratedRef.current) return;

    if (aiGeneratedShorts && aiGeneratedShorts.length > 0) {
      setShorts(
        aiGeneratedShorts.map((short, idx) => ({
          short,
          order: idx,
          transitionType: "crossfade",
          transitionDuration: 2000,
          volume: 1,
        })),
      );
      hydratedRef.current = true;
      return;
    }

    if (seedShort) {
      setShorts([
        {
          short: seedShort,
          order: 0,
          transitionType: "crossfade",
          transitionDuration: 2000,
          volume: 1,
        },
      ]);
      hydratedRef.current = true;
      return;
    }

    const source = initialMashup || detailRes?.data;
    if (source) {
      setTitle(source.title || "");
      setDescription(source.description || "");
      setIsPublished(Boolean(source.isPublished));
      const validShorts = (source.shorts ?? []).filter((item) => Boolean(item?.short?._id));
      setShorts(
        validShorts.map((item, idx) => ({
          ...item,
          order: item.order ?? idx,
          transitionType: item.transitionType || "crossfade",
          transitionDuration: item.transitionDuration ?? 2000,
          volume: item.volume ?? 1,
        })),
      );
      hydratedRef.current = true;
    }
  }, [
    aiGeneratedShorts,
    seedShort,
    initialMashup,
    detailRes,
    setShorts,
    setTitle,
    setDescription,
  ]);

  // ── Smart Suggestions ─────────────────────────────────────────────────────
  const shortIdsKey = useMemo(
    () => shorts.map((s) => s.short._id).join(","),
    [shorts],
  );

  useEffect(() => {
    if (!shortIdsKey) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await suggestShorts.mutateAsync(shortIdsKey.split(","));
        if (res.success) {
          setSuggestions(res.data || []);
        }
      } catch {
        /* ignore suggestion error */
      }
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shortIdsKey]);

  // ── DnD Sensors ───────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = shorts.findIndex((s, i) => `${s.short._id}-${i}` === active.id);
    const newIdx = shorts.findIndex((s, i) => `${s.short._id}-${i}` === over.id);
    if (oldIdx !== -1 && newIdx !== -1) {
      reorderShorts(oldIdx, newIdx);
      if (expandedIndex === oldIdx) setExpandedIndex(newIdx);
    }
  };

  // ── Add Short Wrapper with feedback ───────────────────────────────────────
  const handleAddShort = useCallback(
    (short: ITrackShort) => {
      const status = addShort(short);
      if (status === "duplicate") {
        toast.info("Short này đã có trong bản mix");
      } else if (status === "max_exceeded") {
        toast.error("Bản mix đã đạt giới hạn 7:00");
      } else {
        toast.success(`Đã thêm "${short.track?.title || "Short"}"`);
      }
    },
    [addShort],
  );

  // ── AI Auto-Mix ───────────────────────────────────────────────────────────
  const handleAiMix = useCallback(
    async (promptText: string) => {
      const clean = promptText.trim();
      if (!clean) {
        toast.error("Hãy nhập mô tả vibe hoặc chọn gợi ý nhanh");
        return;
      }
      setAiPrompt(clean);
      setIsAiGenerating(true);
      try {
        const res = await mashupApi.aiGenerateMashup(clean);
        if (res.success && res.data && res.data.length > 0) {
          stopMixPreview();
          stopSinglePreview();
          setShorts(
            res.data.map((short, idx) => ({
              short,
              order: idx,
              transitionType: "crossfade",
              transitionDuration: 2000,
              volume: 1,
            })),
          );
          if (!title.trim()) {
            setTitle(`Mix: ${clean}`);
          }
          setExpandedIndex(null);
          setMobileTab("timeline");
          toast.success(`AI đã phối ${res.data.length} đoạn nhạc phù hợp!`);
        } else {
          toast.error("Không đủ đoạn nhạc phù hợp cho yêu cầu này");
        }
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || "Chưa thể tạo AI Auto-Mix lúc này";
        toast.error(msg);
      } finally {
        setIsAiGenerating(false);
      }
    },
    [stopMixPreview, stopSinglePreview, setShorts, title, setTitle],
  );

  // ── Save / Publish ────────────────────────────────────────────────────────
  const isSaving = createMashup.isPending || updateMashup.isPending;

  const handleSave = async (publishFlag: boolean) => {
    if (!title.trim()) {
      toast.error("Vui lòng nhập tên Mashup");
      return;
    }
    if (shorts.length === 0) {
      toast.error("Hãy thêm ít nhất 1 đoạn Short");
      return;
    }
    if (totalDuration < MASHUP_MIN_DURATION) {
      toast.error(`Mashup cần tối thiểu ${MASHUP_MIN_DURATION} giây`);
      return;
    }
    if (totalDuration > MASHUP_MAX_DURATION) {
      toast.error("Mashup không được vượt quá 7:00");
      return;
    }

    const payload: MashupStudioPayload = {
      title: title.trim(),
      ...(description.trim() ? { description: description.trim() } : {}),
      isPublished: publishFlag,
      shorts: shorts.map((s, idx) => ({
        short: s.short._id,
        order: idx,
        transitionType: s.transitionType,
        transitionDuration: s.transitionDuration,
        ...(s.trimStart !== undefined ? { trimStart: s.trimStart } : {}),
        ...(s.trimEnd !== undefined ? { trimEnd: s.trimEnd } : {}),
        volume: s.volume ?? 1,
      })),
    };

    try {
      const targetId = editMashupId || initialMashup?._id;
      const res = targetId
        ? await updateMashup.mutateAsync({ id: targetId, data: payload })
        : await createMashup.mutateAsync(payload);

      toast.success(
        targetId
          ? "Đã cập nhật Mashup"
          : publishFlag
            ? "Đã đăng Mashup lên Feed!"
            : "Đã lưu bản nháp Mashup",
      );
      if (res?.data && onSuccess) {
        onSuccess(res.data, publishFlag);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Lỗi khi lưu Mashup";
      toast.error(msg);
    }
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const availableShorts: ITrackShort[] = shortsData?.data?.data ?? [];
  const addedIds = useMemo(() => new Set(shorts.map((s) => s.short._id)), [shorts]);
  const filteredSuggestions = useMemo(
    () => suggestions.filter((s) => !addedIds.has(s._id)),
    [suggestions, addedIds],
  );

  const durationPct = Math.min(100, (totalDuration / MASHUP_MAX_DURATION) * 100);
  const minPct = (MASHUP_MIN_DURATION / MASHUP_MAX_DURATION) * 100;
  const isDurationValid =
    totalDuration >= MASHUP_MIN_DURATION && totalDuration <= MASHUP_MAX_DURATION;
  const isOver = totalDuration > MASHUP_MAX_DURATION;
  const isTooShort = totalDuration > 0 && totalDuration < MASHUP_MIN_DURATION;

  const canSubmit = Boolean(title.trim()) && shorts.length > 0 && isDurationValid && !isSaving;

  // ── Reusable Sub-Blocks ───────────────────────────────────────────────────
  const aiAutoMixBlock = (
    <section className="rounded-3xl border border-primary/25 bg-primary/[0.06] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center border border-primary/25 shrink-0">
            <Wand2 className="size-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-display font-bold text-foreground">
              AI Auto-Mix nhanh
            </h2>
            <p className="text-[11px] text-muted-foreground">
              1 chạm chọn vibe để AI tự ghép các đoạn nhạc ăn khớp nhất
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleAiMix(aiPrompt);
            }
          }}
          disabled={isAiGenerating}
          placeholder="VD: Mix ballad buồn nhẹ nhàng để nghe đêm..."
          className="rounded-full bg-background/85 border-border/70 h-10 text-sm"
        />
        <Button
          type="button"
          onClick={() => void handleAiMix(aiPrompt)}
          disabled={isAiGenerating || !aiPrompt.trim()}
          className="rounded-full h-10 px-5 gap-1.5 shadow-brand shrink-0"
        >
          {isAiGenerating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          AI Auto-Mix
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {AI_VIBE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={isAiGenerating}
            onClick={() => void handleAiMix(preset)}
            className="rounded-full border border-primary/25 bg-background/75 hover:bg-primary/12 hover:border-primary/45 px-3 py-1 text-[11px] font-medium text-foreground transition-colors disabled:opacity-45"
          >
            {preset}
          </button>
        ))}
      </div>
    </section>
  );

  const libraryBlock = (
    <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 shadow-raised flex flex-col gap-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-10rem)]">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h2 className="text-sm font-display font-bold text-foreground flex items-center gap-2">
          <Library className="size-4 text-primary" />
          Kho Shorts
        </h2>
        <Link
          to={`/${CLIENT_PATHS.SHORTS_CREATE}`}
          className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
        >
          <Plus className="size-3" /> Tạo Short
        </Link>
      </div>

      <div className="relative shrink-0">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm Short theo bài hát..."
          className="pl-9 pr-8 h-10 rounded-2xl bg-surface-1/85 border-border/70 text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Xóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 min-h-[220px] max-h-[420px] lg:max-h-none">
        {isLoadingShorts ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-14 rounded-2xl border border-border/50" />
          ))
        ) : availableShorts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 bg-surface-1/60 p-6 text-center space-y-2.5">
            <Music className="size-6 mx-auto text-muted-foreground/50" />
            <p className="text-xs text-muted-foreground">
              Không tìm thấy Short nào phù hợp.
            </p>
            <Link
              to={`/${CLIENT_PATHS.SHORTS_CREATE}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 text-primary border border-primary/25 px-3 py-1.5 text-xs font-semibold hover:bg-primary/20 transition-colors"
            >
              <Plus className="size-3.5" /> Tạo Short mới
            </Link>
          </div>
        ) : (
          availableShorts.map((short) => {
            const added = addedIds.has(short._id);
            const isPlayingThis = playingShortId === short._id;
            const isLoadingThis = loadingShortId === short._id;
            const dur = Math.max(0, (short.endTime ?? 0) - (short.startTime ?? 0));
            const wouldExceed = totalDuration + dur > MASHUP_MAX_DURATION;

            return (
              <div
                key={short._id}
                className={cn(
                  "flex items-center gap-2.5 rounded-2xl border p-2 transition-all",
                  added
                    ? "border-primary/35 bg-primary/[0.06]"
                    : "border-border/55 bg-surface-1/75 hover:border-primary/35 hover:bg-accent/40",
                )}
              >
                <button
                  type="button"
                  onClick={() => void handlePlaySingleShort(short)}
                  aria-label={isPlayingThis ? "Dừng nghe thử" : "Nghe thử Short"}
                  className="relative size-11 rounded-xl overflow-hidden bg-media-surface border border-border/60 shrink-0 group"
                >
                  <ImageWithFallback
                    src={short.track?.coverImage || short.moodVideo?.thumbnailUrl}
                    className="size-full object-cover"
                  />
                  <div
                    className={cn(
                      "absolute inset-0 bg-media-bg/45 flex items-center justify-center transition-opacity",
                      isPlayingThis || isLoadingThis
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    {isLoadingThis ? (
                      <Loader2 className="size-4 text-media-fg animate-spin" />
                    ) : isPlayingThis ? (
                      <Pause className="size-4 text-media-fg fill-current" />
                    ) : (
                      <Play className="size-4 text-media-fg fill-current ml-0.5" />
                    )}
                  </div>
                </button>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {short.track?.title || "Không rõ bài hát"}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {getShortTrackArtistName(short.track)}
                  </p>
                  <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
                    {formatMashupDuration(dur)}
                  </span>
                </div>

                <Button
                  type="button"
                  size="icon"
                  variant={added ? "secondary" : "default"}
                  disabled={added || wouldExceed}
                  onClick={() => handleAddShort(short)}
                  aria-label={added ? "Đã thêm" : "Thêm vào bản mix"}
                  className="size-8 rounded-full shrink-0"
                >
                  {added ? (
                    <Check className="size-3.5 text-primary" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                </Button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );

  const metaAndTimelineBlock = (
    <div className="space-y-4 min-w-0">
      {/* Meta & Transport */}
      <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 md:p-5 shadow-raised space-y-4">
        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="mashup-studio-title" className="text-xs font-semibold text-foreground">
              Tên Mashup <span className="text-destructive">*</span>
            </Label>
            <Input
              id="mashup-studio-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="VD: Đêm Nhạc Chill Mix #1..."
              className="rounded-2xl bg-surface-1/85 border-border/70 h-11 font-display font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mashup-studio-desc" className="text-xs font-semibold text-foreground">
              Mô tả <span className="text-muted-foreground font-normal">(Tùy chọn)</span>
            </Label>
            <Textarea
              id="mashup-studio-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Chia sẻ câu chuyện hoặc vibe của bản mix này..."
              className="rounded-2xl bg-surface-1/85 border-border/70 resize-none"
            />
          </div>
        </div>

        {/* Duration Bar + Transport */}
        <div className="rounded-2xl bg-surface-1/80 border border-border/65 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold font-mono tabular-nums",
                  isOver
                    ? "bg-destructive/12 border-destructive/30 text-destructive"
                    : isDurationValid
                      ? "bg-success/12 border-success/30 text-success"
                      : isTooShort
                        ? "bg-warning/12 border-warning/30 text-warning"
                        : "bg-muted border-border/70 text-muted-foreground",
                )}
              >
                {isOver ? (
                  <AlertCircle className="size-3.5" />
                ) : isDurationValid ? (
                  <Check className="size-3.5" />
                ) : isTooShort ? (
                  <Info className="size-3.5" />
                ) : (
                  <Clock className="size-3.5" />
                )}
                <span>{formatMashupDuration(totalDuration)}</span>
                <span className="font-sans font-medium">
                  ·{" "}
                  {isOver
                    ? "Vượt 7:00"
                    : isDurationValid
                      ? "Hợp lệ"
                      : isTooShort
                        ? `Cần thêm ${MASHUP_MIN_DURATION - Math.floor(totalDuration)}s`
                        : "Tối thiểu 0:20"}
                </span>
              </span>

              <span className="text-xs text-muted-foreground font-mono tabular-nums">
                {shorts.length} đoạn
              </span>
            </div>

            <div className="flex items-center gap-2">
              {shorts.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    stopMixPreview();
                    clearShorts();
                    setExpandedIndex(null);
                  }}
                  className="h-8 rounded-full text-xs text-muted-foreground hover:text-destructive"
                >
                  Xóa hết
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant={isMixPlaying ? "secondary" : "default"}
                disabled={shorts.length === 0}
                onClick={() => {
                  stopSinglePreview();
                  toggleMixPreview();
                }}
                className="h-8 rounded-full gap-1.5 px-4 shadow-brand"
              >
                {isMixPlaying ? (
                  <>
                    <Square className="size-3.5 fill-current" /> Dừng phát
                  </>
                ) : (
                  <>
                    <Play className="size-3.5 fill-current" /> Nghe thử Mix
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="relative h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="absolute inset-y-0 w-0.5 bg-foreground/35 z-10"
                style={{ left: `${minPct}%` }}
                title="Mức tối thiểu 0:20"
              />
              <motion.div
                className={cn(
                  "h-full rounded-full",
                  isOver
                    ? "bg-destructive"
                    : isDurationValid
                      ? "bg-success"
                      : isTooShort
                        ? "bg-warning"
                        : "bg-primary",
                )}
                animate={{ width: `${durationPct}%` }}
                transition={{ duration: 0.25 }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono tabular-nums text-muted-foreground">
              <span>0:00</span>
              <span>Min 0:20</span>
              <span>Max 7:00</span>
            </div>
          </div>

          <EnergyCurve shorts={shorts} />
        </div>
      </section>

      {/* Interactive Timeline */}
      <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 md:p-5 shadow-raised space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-display font-bold text-foreground flex items-center gap-2">
            <ListMusic className="size-4 text-primary" />
            Timeline bản mix
          </h2>
          <span className="text-[11px] text-muted-foreground">
            Kéo thả hoặc nhấn nút ↑ ↓ để đổi thứ tự
          </span>
        </div>

        {isLoadingDetail ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-16 rounded-2xl border border-border/50" />
            ))}
          </div>
        ) : shorts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 bg-surface-1/60 py-10 px-4 text-center space-y-3">
            <div className="size-12 rounded-2xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center mx-auto">
              <Layers className="size-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Timeline đang trống
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                Chọn nhanh một vibe AI Auto-Mix ở trên hoặc nhấn nút + từ Kho Shorts để thêm đoạn nhạc.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              className="lg:hidden rounded-full gap-1.5"
              onClick={() => setMobileTab("library")}
            >
              <Plus className="size-4" /> Mở Kho Shorts
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={shorts.map((s, i) => `${s.short._id}-${i}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-0">
                {shorts.map((item, index) => (
                  <TimelineRow
                    key={`${item.short._id}-${index}`}
                    item={item}
                    index={index}
                    total={shorts.length}
                    isExpanded={expandedIndex === index}
                    isPreviewing={isMixPlaying && mixCurrentIndex === index}
                    isSinglePlaying={playingShortId === item.short._id}
                    isSingleLoading={loadingShortId === item.short._id}
                    onToggleExpand={() =>
                      setExpandedIndex((prev) => (prev === index ? null : index))
                    }
                    onRemove={() => {
                      stopMixPreview();
                      removeShort(index);
                      setExpandedIndex((prev) =>
                        prev === index ? null : prev !== null && prev > index ? prev - 1 : prev,
                      );
                    }}
                    onMoveUp={() => {
                      reorderShorts(index, index - 1);
                      if (expandedIndex === index) setExpandedIndex(index - 1);
                    }}
                    onMoveDown={() => {
                      reorderShorts(index, index + 1);
                      if (expandedIndex === index) setExpandedIndex(index + 1);
                    }}
                    onPlaySingle={() => void handlePlaySingleShort(item.short)}
                    onStopMixPreview={stopMixPreview}
                    onUpdateVolume={(v) => updateVolume(index, v)}
                    onUpdateTrim={(s, e) => updateTrim(index, s, e)}
                    onUpdateTransition={(type, dur) => updateTransition(index, type, dur)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </section>

      {/* Smart Next-Short Suggestions */}
      {shorts.length > 0 && (
        <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 shadow-raised space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-display font-bold text-foreground flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              Gợi ý đoạn nối tiếp hợp nhất
            </h2>
            {suggestShorts.isPending && (
              <Loader2 className="size-4 animate-spin text-primary" />
            )}
          </div>

          {filteredSuggestions.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {suggestShorts.isPending
                ? "Đang phân tích độ tương thích BPM & mood..."
                : "Chưa có gợi ý mới — bạn có thể chọn thêm từ Kho Shorts."}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredSuggestions.slice(0, 6).map((short) => {
                const score = Math.round(
                  (short as { compatibilityScore?: number }).compatibilityScore ?? 0,
                );
                const isPlayingThis = playingShortId === short._id;
                return (
                  <div
                    key={short._id}
                    className="flex items-center gap-2.5 rounded-2xl border border-border/60 bg-surface-1/75 p-2 hover:border-primary/35 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void handlePlaySingleShort(short)}
                      className="relative size-10 rounded-xl overflow-hidden bg-media-surface shrink-0"
                    >
                      <ImageWithFallback
                        src={short.track?.coverImage || short.moodVideo?.thumbnailUrl}
                        className="size-full object-cover"
                      />
                      <div className="absolute inset-0 bg-media-bg/45 flex items-center justify-center">
                        {isPlayingThis ? (
                          <Pause className="size-3.5 text-media-fg fill-current" />
                        ) : (
                          <Play className="size-3.5 text-media-fg fill-current ml-0.5" />
                        )}
                      </div>
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {short.track?.title || "Không rõ"}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="rounded-full bg-success/12 border border-success/25 px-1.5 py-0.5 text-[9px] font-bold font-mono tabular-nums text-success">
                          {score}% khớp
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() => handleAddShort(short)}
                      aria-label="Thêm đoạn gợi ý"
                      className="size-8 rounded-full shrink-0 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );

  // ── Footer Action Bar ─────────────────────────────────────────────────────
  const footerBar = (
    <div className="flex flex-wrap items-center justify-between gap-3 w-full">
      <div className="flex items-center gap-3">
        {mode === "admin" && (
          <div className="flex items-center gap-2 rounded-full bg-surface-1 border border-border/70 px-3 py-1.5">
            <Switch checked={isPublished} onCheckedChange={setIsPublished} />
            <span className="text-xs font-semibold flex items-center gap-1 text-foreground">
              {isPublished ? (
                <>
                  <CheckCircle2 className="size-3.5 text-success" /> Xuất bản ngay
                </>
              ) : (
                <>
                  <EyeOff className="size-3.5 text-muted-foreground" /> Bản nháp
                </>
              )}
            </span>
          </div>
        )}
        <span className="text-xs text-muted-foreground font-mono tabular-nums hidden sm:inline">
          {shorts.length} đoạn · {formatMashupDuration(totalDuration)}
        </span>
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={isSaving}
            className="rounded-full"
          >
            Hủy bỏ
          </Button>
        )}

        {mode === "client" && (
          <Button
            type="button"
            variant="secondary"
            disabled={!canSubmit}
            onClick={() => void handleSave(false)}
            className="rounded-full gap-1.5"
          >
            <Save className="size-4" />
            Lưu nháp
          </Button>
        )}

        <Button
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSave(mode === "admin" ? isPublished : true)}
          className="rounded-full gap-1.5 px-6 shadow-brand flex-1 sm:flex-none"
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Đang lưu...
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
              <Upload className="size-4" />
              {isEditing ? "Cập nhật & Đăng" : "Đăng Mashup"}
            </>
          )}
        </Button>
      </div>
    </div>
  );

  // ── Content Layout (Mobile Tabs + Desktop 2-Column) ───────────────────────
  const studioContent = (
    <div className="space-y-4">
      {/* Mobile Segmented Tabs */}
      <div className="flex lg:hidden items-center gap-1 rounded-2xl border border-border/70 bg-surface-1/85 p-1">
        {(
          [
            { id: "timeline", label: `Timeline (${shorts.length})`, Icon: ListMusic },
            { id: "library", label: "Kho Shorts", Icon: Library },
            { id: "ai", label: "AI Mix", Icon: Wand2 },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setMobileTab(id)}
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all",
              mobileTab === id
                ? "bg-card text-primary shadow-sm border border-border/70"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Desktop 2-column / Mobile switched */}
      <div className="hidden lg:block">{aiAutoMixBlock}</div>

      <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] gap-5 items-start">
        <div className={cn("min-w-0", mobileTab === "library" ? "block" : "hidden lg:block")}>
          {libraryBlock}
        </div>

        <div className={cn("min-w-0 lg:block", mobileTab === "timeline" ? "block" : "hidden")}>
          {metaAndTimelineBlock}
        </div>

        <div className={cn("lg:hidden", mobileTab === "ai" ? "block" : "hidden")}>
          {aiAutoMixBlock}
        </div>
      </div>
    </div>
  );

  // ── Mode Shell ────────────────────────────────────────────────────────────
  if (mode === "admin") {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto p-5 md:p-6">
          {studioContent}
        </div>
        <div className="border-t border-border/70 bg-background/95 backdrop-blur-md px-5 md:px-6 py-3.5 flex-shrink-0">
          {footerBar}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {studioContent}
      <div className="sticky bottom-3 z-20 rounded-2xl border border-border/75 bg-background/90 backdrop-blur-2xl px-4 md:px-5 py-3 shadow-floating">
        {footerBar}
      </div>
    </div>
  );
};
