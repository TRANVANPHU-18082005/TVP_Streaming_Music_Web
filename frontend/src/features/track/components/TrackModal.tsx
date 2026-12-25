import React, {
  useEffect,
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import { createPortal } from "react-dom";
import { acquireScrollLock } from "@/utils/scrollLock";
import { Controller, useWatch, type FieldErrors } from "react-hook-form";
import {
  X,
  Save,
  Camera,
  Globe,
  FileAudio,
  Music,
  Disc,
  ShieldAlert,
  AudioLines,
  AlertCircle,
  Loader2,
  Calendar,
  ListOrdered,
  Type,
  Tags,
  AlignLeft,
  Video,
  Sparkles,
  Languages,
  Info,
  Upload,
  FileText,
  Hash,
  Copyright,
  Play,
  Pause,
  RotateCcw,
  FileUp,
  Palette,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Lazy selectors
const ArtistSelector = lazy(() =>
  import("@/features/artist/components/ArtistSelector").then((m) => ({
    default: m.ArtistSelector,
  })),
);
const GenreSelector = lazy(() =>
  import("@/features/genre/components/GenreSelector").then((m) => ({
    default: m.GenreSelector,
  })),
);
const AlbumSelector = lazy(() =>
  import("@/features/album/components/AlbumSelector").then((m) => ({
    default: m.AlbumSelector,
  })),
);

import { MoodVideoPicker } from "@/features/mood-video/components/MoodVideoPicker";
import { TagInput } from "@/components/ui/tag-input";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useTrackForm, type AudioFileMeta } from "../hooks/useTrackForm";
import type {
  TrackCreateFormValues,
  TrackEditFormValues,
} from "../schemas/track.schema";
import { ITrack } from "@/features/track/types";
import { WaveformBars } from "@/components/MusicVisualizer";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS & TYPES
// ─────────────────────────────────────────────────────────────────────────────
type TrackModalTab = "metadata" | "canvas" | "ai" | "lyrics" | "legal";

const TAB_ORDER: readonly TrackModalTab[] = [
  "metadata",
  "canvas",
  "ai",
  "lyrics",
  "legal",
];

const TRACK_TAG_SUGGESTIONS = [
  "pop",
  "ballad",
  "chill",
  "lofi",
  "sad",
  "remix",
  "acoustic",
  "rap",
  "vpop",
  "indie",
] as const;

const AI_MOOD_SUGGESTIONS = [
  "happy",
  "sad",
  "romantic",
  "energetic",
  "chill",
  "melancholic",
  "aggressive",
  "peaceful",
  "dreamy",
  "dark",
  "uplifting",
  "nostalgic",
] as const;

const AI_CONTEXT_SUGGESTIONS = [
  "study",
  "gym",
  "driving",
  "sleep",
  "party",
  "morning",
  "cooking",
  "rain",
  "commute",
  "meditation",
  "date",
  "gaming",
] as const;

const AUDIO_ACCEPT =
  "audio/mpeg,audio/wav,audio/flac,audio/mp4,audio/x-m4a,audio/aac,.mp3,.wav,.flac,.m4a,.aac";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/svg+xml";

const METADATA_FIELDS = [
  "title",
  "description",
  "artistId",
  "featuringArtistIds",
  "albumId",
  "genreIds",
  "releaseDate",
  "tags",
  "trackNumber",
  "diskNumber",
  "isPublic",
  "isExplicit",
] as const;

const LEGAL_FIELDS = ["copyright", "isrc"] as const;
const LYRIC_FIELDS = ["lyricType", "plainLyrics"] as const;

interface TrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  trackToEdit?: ITrack | null;
  onSubmit: (data: FormData) => Promise<void>;
  isPending: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function countErrorsForTab(
  errors: FieldErrors<TrackCreateFormValues | TrackEditFormValues>,
): Record<TrackModalTab, number> {
  const errMap = errors as Record<string, unknown>;
  const metadataCount = METADATA_FIELDS.filter((f) => Boolean(errMap[f])).length;
  const canvasCount = errMap.moodVideoId ? 1 : 0;
  const aiErrors = errMap.aiMetadata as Record<string, unknown> | undefined;
  const aiCount = aiErrors
    ? Object.keys(aiErrors).filter((k) => Boolean(aiErrors[k])).length
    : 0;
  const lyricsCount = LYRIC_FIELDS.filter((f) => Boolean(errMap[f])).length;
  const legalCount = LEGAL_FIELDS.filter((f) => Boolean(errMap[f])).length;

  return {
    metadata: metadataCount,
    canvas: canvasCount,
    ai: aiCount,
    lyrics: lyricsCount,
    legal: legalCount,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────
const ErrorMessage = memo(({ message }: { message?: string }) => {
  if (!message) return null;
  return (
    <div
      className="flex items-center gap-1.5 mt-1.5 px-1 text-destructive animate-fade-up animation-fill-both"
      role="alert"
      aria-live="polite"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      <p className="text-xs font-medium">{message}</p>
    </div>
  );
});
ErrorMessage.displayName = "ErrorMessage";

const FieldLabel = memo(
  ({
    children,
    required,
    icon: Icon,
    htmlFor,
    trailing,
  }: {
    children: React.ReactNode;
    required?: boolean;
    icon?: React.ElementType;
    htmlFor?: string;
    trailing?: React.ReactNode;
  }) => (
    <div className="flex items-center justify-between gap-2 mb-1.5">
      <Label
        htmlFor={htmlFor}
        className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground flex items-center gap-1.5 w-fit"
      >
        {Icon && <Icon className="size-3.5 text-primary/75" aria-hidden="true" />}
        {children}
        {required && (
          <span className="text-destructive text-xs ml-0.5" aria-label="bắt buộc">
            *
          </span>
        )}
      </Label>
      {trailing}
    </div>
  ),
);
FieldLabel.displayName = "FieldLabel";

const CharCounter = memo(({ current, max }: { current: number; max: number }) => (
  <span
    className={cn(
      "text-[11px] font-mono tabular-nums",
      current > max ? "text-destructive font-bold" : "text-muted-foreground",
    )}
  >
    {current.toLocaleString("vi-VN")}/{max.toLocaleString("vi-VN")}
  </span>
));
CharCounter.displayName = "CharCounter";

const SectionHeader = memo(
  ({
    title,
    description,
    icon: Icon,
  }: {
    title: string;
    description?: string;
    icon: React.ElementType;
  }) => (
    <div className="flex items-center gap-3 pb-3 border-b border-border/50">
      <div className="flex items-center justify-center size-9 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
        <Icon className="size-4" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h4 className="font-display text-sm font-bold text-foreground leading-tight">
          {title}
        </h4>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
    </div>
  ),
);
SectionHeader.displayName = "SectionHeader";

const SectionDivider = memo(() => (
  <div className="h-px bg-border/50" aria-hidden="true" />
));
SectionDivider.displayName = "SectionDivider";

// ─────────────────────────────────────────────────────────────────────────────
// ARTWORK DROPZONE
// ─────────────────────────────────────────────────────────────────────────────
const ArtworkDropzone = memo(
  ({
    imagePreview,
    hasNewFile,
    onFileChange,
    onClearNewFile,
    error,
  }: {
    imagePreview: string | null;
    hasNewFile: boolean;
    onFileChange: (file: File | null) => void;
    onClearNewFile: () => void;
    error?: string;
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback(() => setIsDragging(false), []);

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file?.type.startsWith("image/")) onFileChange(file);
      },
      [onFileChange],
    );

    return (
      <div className="space-y-1.5">
        <FieldLabel icon={Camera}>Ảnh bìa (1:1)</FieldLabel>
        <div
          role="button"
          tabIndex={0}
          aria-label="Tải lên ảnh bìa"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "relative group aspect-square rounded-2xl border-2 border-dashed overflow-hidden",
            "flex items-center justify-center cursor-pointer transition-all duration-200",
            isDragging
              ? "border-primary bg-primary/10 scale-[1.01] shadow-brand"
              : imagePreview
                ? "border-primary/35 shadow-raised"
                : "border-border/70 bg-card/50 hover:border-primary/45 hover:bg-card",
            error && "border-destructive/60",
          )}
        >
          {imagePreview ? (
            <>
              <img
                src={imagePreview}
                alt="Xem trước ảnh bìa"
                className="size-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div
                className="absolute inset-0 bg-overlay/65 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]"
                aria-hidden="true"
              >
                <div className="size-10 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
                  <Upload className="size-5 text-media-fg" />
                </div>
                <span className="text-xs font-bold text-media-fg uppercase tracking-wider">
                  Đổi ảnh bìa
                </span>
              </div>
              {hasNewFile && (
                <button
                  type="button"
                  aria-label="Bỏ ảnh bìa vừa chọn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearNewFile();
                  }}
                  className="absolute top-2.5 right-2.5 z-10 size-7 rounded-full bg-overlay/75 text-media-fg border border-media-border/40 flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          ) : (
            <div className="text-center p-5 space-y-2.5 pointer-events-none">
              <div className="size-12 mx-auto bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-center">
                <Disc
                  className={cn(
                    "size-6 transition-colors",
                    isDragging ? "text-primary" : "text-primary/70",
                  )}
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-foreground">
                  {isDragging ? "Thả ảnh vào đây" : "Kéo thả hoặc chọn ảnh"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  PNG, JPG, WebP · Tối đa 2MB
                </p>
              </div>
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className="sr-only"
            aria-hidden="true"
            onChange={(e) => {
              onFileChange(e.target.files?.[0] || null);
              e.target.value = "";
            }}
          />
        </div>
        <ErrorMessage message={error} />
      </div>
    );
  },
);
ArtworkDropzone.displayName = "ArtworkDropzone";

// ─────────────────────────────────────────────────────────────────────────────
// AUDIO FILE PICKER (Drag-drop + Inline Preview)
// ─────────────────────────────────────────────────────────────────────────────
const AudioFilePicker = memo(
  ({
    audioName,
    audioPreviewUrl,
    audioMeta,
    onFileChange,
    onFileDrop,
    error,
    required,
  }: {
    audioName: string | null;
    audioPreviewUrl: string | null;
    audioMeta: AudioFileMeta | null;
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onFileDrop: (file: File) => void;
    error?: string;
    required: boolean;
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
      setIsPlaying(false);
      return () => {
        if (audioRef.current) {
          audioRef.current.pause();
        }
      };
    }, [audioPreviewUrl]);

    const togglePreview = useCallback(
      (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const el = audioRef.current;
        if (!el) return;
        if (el.paused) {
          el.play().then(() => setIsPlaying(true)).catch(() => {});
        } else {
          el.pause();
          setIsPlaying(false);
        }
      },
      [],
    );

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onFileDrop(file);
      },
      [onFileDrop],
    );

    return (
      <div className="space-y-1.5">
        <FieldLabel required={required} icon={AudioLines}>
          Nguồn âm thanh
        </FieldLabel>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "relative rounded-2xl border-2 border-dashed transition-all duration-200",
            isDragging
              ? "border-primary bg-primary/10"
              : audioName
                ? "bg-primary/5 border-primary/30 hover:border-primary/50"
                : "bg-card/50 border-border/70 hover:border-primary/40 hover:bg-card",
            error && "border-destructive/60",
          )}
        >
          <label
            htmlFor="audio-upload"
            className="flex items-center gap-3 p-3.5 cursor-pointer"
          >
            <div
              className={cn(
                "size-11 rounded-xl flex items-center justify-center border shrink-0 transition-all",
                audioName
                  ? "bg-primary/15 border-primary/25 text-primary"
                  : "bg-muted border-border text-muted-foreground",
              )}
              aria-hidden="true"
            >
              <FileAudio className="size-5" />
            </div>

            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  "text-xs font-bold truncate leading-snug",
                  audioName ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {audioName || "Kéo thả hoặc chọn tệp nhạc"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                {audioMeta
                  ? `${formatBytes(audioMeta.size)}${
                      audioMeta.duration != null
                        ? ` · ${formatSeconds(audioMeta.duration)}`
                        : ""
                    }`
                  : "MP3, WAV, FLAC, M4A, AAC · ≤ 100MB"}
              </p>
            </div>

            <input
              id="audio-upload"
              type="file"
              accept={AUDIO_ACCEPT}
              className="sr-only"
              onChange={onFileChange}
              aria-label="Tải lên tệp âm thanh"
            />
          </label>

          {audioPreviewUrl && (
            <div className="px-3.5 pb-3 pt-0.5 flex items-center gap-2 border-t border-border/40 mt-0.5">
              <button
                type="button"
                onClick={togglePreview}
                aria-label={isPlaying ? "Tạm dừng nghe thử" : "Nghe thử"}
                className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-primary text-primary-foreground text-[11px] font-bold hover:bg-primary/90 transition-colors shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="size-3 fill-current" aria-hidden="true" />
                    Tạm dừng
                  </>
                ) : (
                  <>
                    <Play className="size-3 fill-current" aria-hidden="true" />
                    Nghe thử
                  </>
                )}
              </button>
              <span className="text-[11px] text-muted-foreground truncate">
                {isPlaying ? "Đang phát bản gốc…" : "Xem trước âm thanh"}
              </span>
              <audio
                ref={audioRef}
                src={audioPreviewUrl}
                onEnded={() => setIsPlaying(false)}
                className="sr-only"
              />
            </div>
          )}
        </div>
        <ErrorMessage message={error} />
      </div>
    );
  },
);
AudioFilePicker.displayName = "AudioFilePicker";

// ─────────────────────────────────────────────────────────────────────────────
// PUBLISH TOGGLE ROW
// ─────────────────────────────────────────────────────────────────────────────
const PublishToggle = memo(
  ({
    checked,
    onChange,
    icon: Icon,
    label,
    description,
    activeClass,
    activeIconClass,
    id,
  }: {
    checked: boolean;
    onChange: () => void;
    icon: React.ElementType;
    label: string;
    description: string;
    activeClass: string;
    activeIconClass: string;
    id: string;
  }) => (
    <div
      className={cn(
        "flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all duration-200",
        checked
          ? activeClass
          : "bg-card/50 border-border/60 hover:border-border",
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon
          className={cn(
            "size-4 shrink-0 transition-colors",
            checked ? activeIconClass : "text-muted-foreground",
          )}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <label
            htmlFor={id}
            className="text-xs font-bold text-foreground cursor-pointer select-none block"
          >
            {label}
          </label>
          <p className="text-[11px] text-muted-foreground truncate">
            {description}
          </p>
        </div>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  ),
);
PublishToggle.displayName = "PublishToggle";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK MODAL
// ─────────────────────────────────────────────────────────────────────────────
const TrackModal = ({
  isOpen,
  onClose,
  trackToEdit,
  onSubmit,
  isPending,
}: TrackModalProps) => {
  const [activeTab, setActiveTab] = useState<TrackModalTab>("metadata");
  const lyricFileInputRef = useRef<HTMLInputElement>(null);

  const handleValidationError = useCallback(
    (errs: FieldErrors<TrackCreateFormValues | TrackEditFormValues>) => {
      const counts = countErrorsForTab(errs);
      const firstTabWithError = TAB_ORDER.find((tab) => counts[tab] > 0);
      if (firstTabWithError) setActiveTab(firstTabWithError);
    },
    [],
  );

  const {
    form,
    handleSubmit,
    handleAudioChange,
    handleAudioFile,
    imagePreview,
    audioName,
    audioPreviewUrl,
    audioMeta,
    isSubmitting,
  } = useTrackForm(
    trackToEdit
      ? {
          mode: "edit",
          trackToEdit,
          onSubmit,
          onValidationError: handleValidationError,
        }
      : {
          mode: "create",
          onSubmit,
          onValidationError: handleValidationError,
        },
  );

  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = form;

  const isEditing = Boolean(trackToEdit);
  const isLoading = isPending || isSubmitting;

  // All useWatch calls hoisted strictly to top level (Rules of Hooks)
  const isPublic = useWatch({ control, name: "isPublic" });
  const isExplicit = useWatch({ control, name: "isExplicit" });
  const lyricType = useWatch({ control, name: "lyricType" });
  const trackTags = useWatch({ control, name: "tags" }) ?? [];
  const selectedMainArtist = useWatch({ control, name: "artistId" });
  const coverValue = useWatch({ control, name: "coverImage" });
  const descriptionValue = useWatch({ control, name: "description" }) ?? "";
  const lyricsValue = useWatch({ control, name: "plainLyrics" }) ?? "";
  const copyrightValue = useWatch({ control, name: "copyright" }) ?? "";
  const aiColorHex = useWatch({ control, name: "aiMetadata.colorHex" }) ?? "";
  const aiEnergy = useWatch({ control, name: "aiMetadata.energy" });
  const aiMeaning = useWatch({ control, name: "aiMetadata.meaning" }) ?? "";

  const mainArtistValue = selectedMainArtist ? [selectedMainArtist] : [];
  const hasNewCoverFile = coverValue instanceof File;

  const errorCounts = useMemo(() => countErrorsForTab(errors), [errors]);

  const togglePublic = useCallback(
    () =>
      setValue("isPublic", !form.getValues("isPublic"), { shouldDirty: true }),
    [setValue, form],
  );

  const toggleExplicit = useCallback(
    () =>
      setValue("isExplicit", !form.getValues("isExplicit"), {
        shouldDirty: true,
      }),
    [setValue, form],
  );

  const handleCoverChange = useCallback(
    (file: File | null) => {
      setValue("coverImage", file ?? null, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [setValue],
  );

  const handleClearNewCover = useCallback(() => {
    const restore = trackToEdit?.coverImage ?? null;
    setValue("coverImage", restore, { shouldDirty: false });
  }, [setValue, trackToEdit?.coverImage]);

  const handleImportLyricsFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const text = await file.text();
      if (!text.trim()) return;
      const isSynced = /\[\d{1,2}:\d{2}/.test(text);
      setValue("lyricType", isSynced ? "synced" : "plain", {
        shouldDirty: true,
      });
      setValue("plainLyrics", text, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [setValue],
  );

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab("metadata");
  }, [isOpen, trackToEdit?._id]);

  // Body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    return acquireScrollLock("track-modal", { compensateScrollbar: true });
  }, [isOpen]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isLoading, onClose]);

  const tagSummary = useMemo(
    () =>
      trackTags.length
        ? trackTags.slice(0, 4).join(", ") + (trackTags.length > 4 ? "…" : "")
        : "chưa có thẻ",
    [trackTags],
  );

  const lyricLineCount = useMemo(
    () => (lyricsValue ? lyricsValue.split(/\r?\n/).length : 0),
    [lyricsValue],
  );

  const normalizedColorHex = /^#([0-9a-fA-F]{6})$/.test(aiColorHex.trim())
    ? aiColorHex.trim()
    : "#ec4899";

  if (!isOpen || typeof document === "undefined") return null;

  const tabsConfig: {
    value: TrackModalTab;
    label: string;
    icon: React.ElementType;
  }[] = [
    { value: "metadata", label: "Thông tin", icon: Type },
    { value: "canvas", label: "Video nền", icon: Video },
    { value: "ai", label: "AI & Cảm xúc", icon: Sparkles },
    { value: "lyrics", label: "Lời bài hát", icon: Languages },
    { value: "legal", label: "Bản quyền", icon: FileText },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Biên tập bài hát" : "Tải lên bài hát mới"}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay/80 backdrop-blur-md animate-fade-in"
        onClick={!isLoading ? onClose : undefined}
        aria-hidden="true"
      />

      {/* Modal shell (intentionally no overflow-hidden so Select/Popover portals never clip) */}
      <div
        className={cn(
          "relative z-[101] w-full max-w-6xl",
          "bg-background border border-border/70 rounded-3xl",
          "shadow-floating flex flex-col max-h-[94vh] sm:max-h-[90vh]",
          "animate-scale-in",
        )}
      >
        {/* ════ HEADER ════════════════════════════════════════════════════════ */}
        <header className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-border/60 bg-card shrink-0 rounded-t-3xl">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-11 rounded-2xl flex items-center justify-center bg-primary/10 text-primary border border-primary/20 shrink-0">
              {isEditing ? (
                <Sparkles className="size-5" aria-hidden="true" />
              ) : (
                <Music className="size-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-foreground leading-none truncate">
                  {isEditing ? "Biên tập bài hát" : "Tải lên bài hát mới"}
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/12 text-primary border border-primary/25">
                  Studio
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {isEditing
                  ? `Đang chỉnh sửa: ${trackToEdit?.title}`
                  : "Tải tệp âm thanh, gán nghệ sĩ, lời bài hát và video nền Canvas"}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isLoading}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="size-9 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
          >
            <X className="size-5" aria-hidden="true" />
          </Button>
        </header>

        {/* ════ BODY ══════════════════════════════════════════════════════════ */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          <form
            id="track-form"
            onSubmit={handleSubmit}
            className="flex flex-col lg:flex-row"
            noValidate
          >
            {/* ── LEFT SIDEBAR ──────────────────────────────────────────── */}
            <aside
              className="w-full lg:w-[296px] shrink-0 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-border/50 space-y-5 bg-surface-1/45"
              aria-label="Tệp phương tiện và phát hành"
            >
              <ArtworkDropzone
                imagePreview={imagePreview}
                hasNewFile={hasNewCoverFile}
                onFileChange={handleCoverChange}
                onClearNewFile={handleClearNewCover}
                error={errors.coverImage?.message as string}
              />

              <SectionDivider />

              <AudioFilePicker
                audioName={audioName}
                audioPreviewUrl={audioPreviewUrl}
                audioMeta={audioMeta}
                onFileChange={handleAudioChange}
                onFileDrop={handleAudioFile}
                error={errors.audio?.message as string}
                required={!isEditing}
              />

              <SectionDivider />

              <div className="space-y-2.5">
                <FieldLabel icon={Globe}>Phát hành</FieldLabel>
                <PublishToggle
                  id="publish-public"
                  checked={Boolean(isPublic)}
                  onChange={togglePublic}
                  icon={Globe}
                  label="Công khai"
                  description="Hiển thị với mọi người nghe"
                  activeClass="bg-success/10 border-success/30"
                  activeIconClass="text-success"
                />
                <PublishToggle
                  id="publish-explicit"
                  checked={Boolean(isExplicit)}
                  onChange={toggleExplicit}
                  icon={ShieldAlert}
                  label="Nội dung 18+"
                  description="Gắn nhãn ca từ nhạy cảm"
                  activeClass="bg-warning/10 border-warning/30"
                  activeIconClass="text-warning"
                />
              </div>
            </aside>

            {/* ── MAIN CONTENT ──────────────────────────────────────────── */}
            <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-7">
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as TrackModalTab)}
                className="w-full"
              >
                {/* Tab strip */}
                <div className="rounded-2xl border border-border/60 bg-surface-1/70 p-1 mb-6 overflow-x-auto scrollbar-none">
                  <TabsList className="bg-transparent h-auto p-0 gap-1 flex w-max min-w-full">
                    {tabsConfig.map(({ value, label, icon: Icon }) => {
                      const errCount = errorCounts[value];
                      return (
                        <TabsTrigger
                          key={value}
                          value={value}
                          className={cn(
                            "flex-1 px-3.5 sm:px-4 gap-2 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all",
                            "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-raised",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          )}
                        >
                          <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                          {errCount > 0 && (
                            <span
                              className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold font-mono leading-none"
                              aria-label={`${errCount} lỗi`}
                            >
                              {errCount}
                            </span>
                          )}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </div>

                {/* ── TAB 1: Thông tin ───────────────────────────────────── */}
                <TabsContent
                  value="metadata"
                  className="space-y-5 mt-0 animate-fade-up animation-fill-both focus:outline-none"
                >
                  <SectionHeader
                    icon={Music}
                    title="Thông tin bài hát"
                    description="Các trường cơ bản bắt buộc khi phát hành lên hệ thống"
                  />

                  {/* Title */}
                  <div>
                    <FieldLabel required icon={Music} htmlFor="track-title">
                      Tên bài hát
                    </FieldLabel>
                    <Input
                      id="track-title"
                      {...register("title")}
                      placeholder="Nhập tên bài hát…"
                      autoComplete="off"
                      className={cn(
                        "h-11 text-base font-bold bg-surface-1/60 border-border/70 rounded-xl px-4",
                        "focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/20",
                        errors.title && "border-destructive/60",
                      )}
                      aria-invalid={Boolean(errors.title)}
                    />
                    <ErrorMessage message={errors.title?.message} />
                  </div>

                  {/* Description */}
                  <div>
                    <FieldLabel
                      icon={AlignLeft}
                      htmlFor="track-description"
                      trailing={
                        <CharCounter current={descriptionValue.length} max={200} />
                      }
                    >
                      Mô tả ngắn
                    </FieldLabel>
                    <Textarea
                      id="track-description"
                      {...register("description")}
                      placeholder="Câu chuyện hoặc ghi chú ngắn về bài hát…"
                      className={cn(
                        "min-h-[82px] bg-surface-1/60 border-border/70 rounded-xl px-4 py-3 resize-none",
                        "focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/20",
                        errors.description && "border-destructive/60",
                      )}
                      aria-invalid={Boolean(errors.description)}
                    />
                    <ErrorMessage message={errors.description?.message} />
                  </div>

                  {/* Main Artist + Feat Artists */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Controller
                      control={control}
                      name="artistId"
                      render={({ field, fieldState }) => (
                        <div>
                          <Suspense fallback={<WaveformBars active />}>
                            <ArtistSelector
                              label="Nghệ sĩ chính"
                              singleSelect
                              value={mainArtistValue}
                              required
                              onChange={(ids) => field.onChange(ids[0] || "")}
                              className="bg-surface-1/60 border-border/70 rounded-xl"
                            />
                          </Suspense>
                          <ErrorMessage message={fieldState.error?.message} />
                        </div>
                      )}
                    />

                    <Controller
                      control={control}
                      name="featuringArtistIds"
                      render={({ field }) => (
                        <div>
                          <Suspense fallback={<WaveformBars active />}>
                            <ArtistSelector
                              label="Nghệ sĩ hợp tác (Feat)"
                              singleSelect={false}
                              value={field.value || []}
                              onChange={field.onChange}
                              disabledIds={mainArtistValue}
                              className="bg-surface-1/60 border-border/70 rounded-xl"
                            />
                          </Suspense>
                        </div>
                      )}
                    />
                  </div>

                  {/* Album + Release Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Controller
                      name="albumId"
                      control={control}
                      render={({ field }) => (
                        <Suspense fallback={<WaveformBars active />}>
                          <AlbumSelector
                            label="Album"
                            value={field.value || ""}
                            onChange={field.onChange}
                          />
                        </Suspense>
                      )}
                    />

                    <div>
                      <FieldLabel icon={Calendar} htmlFor="release-date">
                        Ngày phát hành
                      </FieldLabel>
                      <Input
                        id="release-date"
                        type="date"
                        {...register("releaseDate")}
                        className="h-11 bg-surface-1/60 border-border/70 focus-visible:border-primary/60 rounded-xl"
                      />
                      <ErrorMessage message={errors.releaseDate?.message} />
                    </div>
                  </div>

                  {/* Genres full width */}
                  <Controller
                    name="genreIds"
                    control={control}
                    render={({ field }) => (
                      <div>
                        <Suspense fallback={<WaveformBars active />}>
                          <GenreSelector
                            label="Thể loại âm nhạc"
                            variant="form"
                            required
                            value={field.value}
                            onChange={field.onChange}
                            className="bg-surface-1/60 border-border/70 rounded-xl"
                          />
                        </Suspense>
                        <ErrorMessage
                          message={errors.genreIds?.message as string}
                        />
                      </div>
                    )}
                  />

                  {/* Tags */}
                  <div>
                    <FieldLabel
                      required
                      icon={Tags}
                      trailing={
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Tối thiểu 1 thẻ
                        </span>
                      }
                    >
                      Thẻ cảm xúc (Tags)
                    </FieldLabel>
                    <Controller
                      name="tags"
                      control={control}
                      render={({ field }) => (
                        <TagInput
                          value={field.value || []}
                          onChange={field.onChange}
                          suggestions={TRACK_TAG_SUGGESTIONS}
                          lowercase
                          placeholder="Nhập thẻ rồi nhấn Enter (vd: chill, ballad)…"
                        />
                      )}
                    />
                    <div className="flex items-start gap-1.5 text-muted-foreground mt-2 px-0.5">
                      <Info className="size-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <p className="text-[11px] leading-relaxed">
                        Thẻ giúp hệ thống AI tự động khớp video nền Canvas và cải
                        thiện kết quả tìm kiếm.
                      </p>
                    </div>
                    <ErrorMessage message={errors.tags?.message as string} />
                  </div>

                  {/* Track / Disk numbers */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <FieldLabel icon={ListOrdered} htmlFor="track-number">
                        Số thứ tự bài
                      </FieldLabel>
                      <Input
                        id="track-number"
                        type="number"
                        min={1}
                        {...register("trackNumber", { valueAsNumber: true })}
                        className="h-10 bg-surface-1/60 border-border/70 rounded-xl font-mono tabular-nums"
                      />
                      <ErrorMessage message={errors.trackNumber?.message} />
                    </div>
                    <div>
                      <FieldLabel icon={Disc} htmlFor="disk-number">
                        Số đĩa
                      </FieldLabel>
                      <Input
                        id="disk-number"
                        type="number"
                        min={1}
                        {...register("diskNumber", { valueAsNumber: true })}
                        className="h-10 bg-surface-1/60 border-border/70 rounded-xl font-mono tabular-nums"
                      />
                      <ErrorMessage message={errors.diskNumber?.message} />
                    </div>
                  </div>
                </TabsContent>

                {/* ── TAB 2: Video nền ───────────────────────────────────── */}
                <TabsContent
                  value="canvas"
                  className="space-y-5 mt-0 animate-fade-up animation-fill-both focus:outline-none"
                >
                  <SectionHeader
                    icon={Video}
                    title="Video nền Canvas"
                    description="Trải nghiệm video lặp 9:16 hiển thị khi phát bài hát"
                  />

                  <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 flex items-start gap-3">
                    <Sparkles
                      className="size-4 text-primary shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-primary uppercase tracking-wider">
                        Khớp thông minh (Smart Match)
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Để trống nếu muốn AI tự động chọn video nền phù hợp theo
                        thẻ bài hát (
                        <span className="font-semibold text-foreground">
                          {tagSummary}
                        </span>
                        ). Chọn thủ công sẽ ghi đè tự động.
                      </p>
                    </div>
                  </div>

                  <Controller
                    name="moodVideoId"
                    control={control}
                    render={({ field }) => (
                      <MoodVideoPicker
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </TabsContent>

                {/* ── TAB 3: AI & Cảm xúc ────────────────────────────────── */}
                <TabsContent
                  value="ai"
                  className="space-y-5 mt-0 animate-fade-up animation-fill-both focus:outline-none"
                >
                  <SectionHeader
                    icon={Sparkles}
                    title="AI & Cảm xúc"
                    description="Dữ liệu phân tích phục vụ gợi ý nhạc thông minh và playlist theo tâm trạng"
                  />

                  {!isEditing && (
                    <div className="rounded-2xl border border-info/25 bg-info/10 p-4 flex items-start gap-3 text-info">
                      <Info className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-xs leading-relaxed">
                        Các trường để trống sẽ được hệ thống AI tự động phân tích
                        và điền sau khi tải lên hoàn tất.
                      </p>
                    </div>
                  )}

                  {/* Emotion + Energy Slider */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel icon={Type} htmlFor="ai-emotion">
                        Cảm xúc chính
                      </FieldLabel>
                      <Input
                        id="ai-emotion"
                        {...register("aiMetadata.emotion")}
                        placeholder="VD: Lắng đọng, sôi động…"
                        className={cn(
                          "h-10 bg-surface-1/60 border-border/70 rounded-xl",
                          errors.aiMetadata?.emotion && "border-destructive/60",
                        )}
                      />
                      <ErrorMessage
                        message={errors.aiMetadata?.emotion?.message}
                      />
                    </div>

                    <div className="space-y-2">
                      <FieldLabel
                        icon={AudioLines}
                        htmlFor="ai-energy-range"
                        trailing={
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold font-mono tabular-nums bg-primary/12 text-primary border border-primary/25">
                              {typeof aiEnergy === "number" && !Number.isNaN(aiEnergy)
                                ? aiEnergy.toFixed(2)
                                : "Tự động"}
                            </span>
                            {typeof aiEnergy === "number" &&
                              !Number.isNaN(aiEnergy) && (
                                <button
                                  type="button"
                                  aria-label="Đặt lại năng lượng về tự động"
                                  onClick={() =>
                                    setValue("aiMetadata.energy", undefined, {
                                      shouldDirty: true,
                                    })
                                  }
                                  className="size-6 rounded-full flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                >
                                  <RotateCcw className="size-3" />
                                </button>
                              )}
                          </div>
                        }
                      >
                        Năng lượng (0.0 – 1.0)
                      </FieldLabel>
                      <div className="h-10 px-3 rounded-xl border border-border/70 bg-surface-1/60 flex items-center gap-3">
                        <span className="text-[11px] font-mono text-muted-foreground">
                          0
                        </span>
                        <input
                          id="ai-energy-range"
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={
                            typeof aiEnergy === "number" && !Number.isNaN(aiEnergy)
                              ? aiEnergy
                              : 0.5
                          }
                          onChange={(e) =>
                            setValue(
                              "aiMetadata.energy",
                              Number(e.target.value),
                              { shouldDirty: true, shouldValidate: true },
                            )
                          }
                          className="w-full accent-primary cursor-pointer"
                        />
                        <span className="text-[11px] font-mono text-muted-foreground">
                          1
                        </span>
                      </div>
                      <ErrorMessage
                        message={errors.aiMetadata?.energy?.message}
                      />
                    </div>
                  </div>

                  {/* Moods */}
                  <div>
                    <FieldLabel icon={Tags}>Tâm trạng (Moods)</FieldLabel>
                    <Controller
                      name="aiMetadata.moods"
                      control={control}
                      render={({ field }) => (
                        <TagInput
                          value={field.value || []}
                          onChange={field.onChange}
                          suggestions={AI_MOOD_SUGGESTIONS}
                          lowercase
                          placeholder="Thêm tâm trạng (vd: sad, chill)…"
                        />
                      )}
                    />
                    <ErrorMessage
                      message={errors.aiMetadata?.moods?.message as string}
                    />
                  </div>

                  {/* Contexts */}
                  <div>
                    <FieldLabel icon={Globe}>Ngữ cảnh nghe (Contexts)</FieldLabel>
                    <Controller
                      name="aiMetadata.contexts"
                      control={control}
                      render={({ field }) => (
                        <TagInput
                          value={field.value || []}
                          onChange={field.onChange}
                          suggestions={AI_CONTEXT_SUGGESTIONS}
                          lowercase
                          placeholder="Thêm hoàn cảnh nghe (vd: study, gym)…"
                        />
                      )}
                    />
                    <ErrorMessage
                      message={errors.aiMetadata?.contexts?.message as string}
                    />
                  </div>

                  {/* Tempo + ColorHex */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel icon={ListOrdered} htmlFor="ai-tempo">
                        Nhịp độ / Tempo (BPM)
                      </FieldLabel>
                      <Input
                        id="ai-tempo"
                        type="number"
                        min={1}
                        {...register("aiMetadata.tempo")}
                        className="h-10 bg-surface-1/60 border-border/70 rounded-xl font-mono tabular-nums"
                        placeholder="VD: 120"
                      />
                      <ErrorMessage
                        message={errors.aiMetadata?.tempo?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel icon={Palette} htmlFor="ai-color">
                        Màu sắc chủ đạo (Hex)
                      </FieldLabel>
                      <div className="flex items-center gap-2">
                        <label
                          className="relative size-10 rounded-xl border border-border/70 overflow-hidden shrink-0 cursor-pointer"
                          style={{
                            backgroundColor: aiColorHex || "transparent",
                          }}
                          title="Chọn màu vibe"
                        >
                          <input
                            type="color"
                            value={normalizedColorHex}
                            onChange={(e) =>
                              setValue("aiMetadata.colorHex", e.target.value, {
                                shouldDirty: true,
                                shouldValidate: true,
                              })
                            }
                            className="absolute inset-0 opacity-0 cursor-pointer size-full"
                            aria-label="Bảng chọn màu vibe"
                          />
                        </label>
                        <Input
                          id="ai-color"
                          {...register("aiMetadata.colorHex")}
                          className="h-10 bg-surface-1/60 border-border/70 rounded-xl font-mono uppercase"
                          placeholder="#EC4899"
                        />
                        {aiColorHex && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Xóa màu vibe"
                            onClick={() =>
                              setValue("aiMetadata.colorHex", "", {
                                shouldDirty: true,
                              })
                            }
                            className="size-10 rounded-xl shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          >
                            <X className="size-4" />
                          </Button>
                        )}
                      </div>
                      <ErrorMessage
                        message={errors.aiMetadata?.colorHex?.message}
                      />
                    </div>
                  </div>

                  {/* Musical Style & Meaning */}
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <FieldLabel icon={AlignLeft} htmlFor="ai-musicalStyle">
                        Phong cách âm nhạc
                      </FieldLabel>
                      <Textarea
                        id="ai-musicalStyle"
                        {...register("aiMetadata.musicalStyle")}
                        placeholder="VD: Pop Ballad kết hợp nhạc cụ mộc nhẹ nhàng…"
                        className="min-h-[76px] bg-surface-1/60 border-border/70 rounded-xl px-4 py-3 resize-none"
                      />
                      <ErrorMessage
                        message={errors.aiMetadata?.musicalStyle?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        icon={AlignLeft}
                        htmlFor="ai-meaning"
                        trailing={
                          <CharCounter current={aiMeaning.length} max={1000} />
                        }
                      >
                        Ý nghĩa lời bài hát
                      </FieldLabel>
                      <Textarea
                        id="ai-meaning"
                        {...register("aiMetadata.meaning")}
                        placeholder="Tóm tắt thông điệp hoặc cảm xúc chính của ca từ…"
                        className="min-h-[84px] bg-surface-1/60 border-border/70 rounded-xl px-4 py-3 resize-none"
                      />
                      <ErrorMessage
                        message={errors.aiMetadata?.meaning?.message}
                      />
                    </div>
                  </div>

                  {/* Similar Keywords */}
                  <div>
                    <FieldLabel icon={Tags}>Từ khóa tương tự</FieldLabel>
                    <Controller
                      name="aiMetadata.similarKeywords"
                      control={control}
                      render={({ field }) => (
                        <TagInput
                          value={field.value || []}
                          onChange={field.onChange}
                          lowercase
                          placeholder="VD: lofi chill, nhạc mưa buồn…"
                        />
                      )}
                    />
                    <ErrorMessage
                      message={errors.aiMetadata?.similarKeywords?.message as string}
                    />
                  </div>

                  {/* Language & Era */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel icon={Languages} htmlFor="ai-language">
                        Ngôn ngữ
                      </FieldLabel>
                      <Input
                        id="ai-language"
                        {...register("aiMetadata.language")}
                        className="h-10 bg-surface-1/60 border-border/70 rounded-xl"
                        placeholder="VD: vi, en, ko, zh…"
                      />
                      <ErrorMessage
                        message={errors.aiMetadata?.language?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel icon={Type} htmlFor="ai-era">
                        Thập niên
                      </FieldLabel>
                      <Input
                        id="ai-era"
                        {...register("aiMetadata.era")}
                        className="h-10 bg-surface-1/60 border-border/70 rounded-xl"
                        placeholder="VD: 2020s, 2010s…"
                      />
                      <ErrorMessage message={errors.aiMetadata?.era?.message} />
                    </div>
                  </div>
                </TabsContent>

                {/* ── TAB 4: Lời bài hát ─────────────────────────────────── */}
                <TabsContent
                  value="lyrics"
                  className="space-y-5 mt-0 animate-fade-up animation-fill-both focus:outline-none"
                >
                  <SectionHeader
                    icon={Languages}
                    title="Trình biên tập lời bài hát"
                    description="Chọn chế độ hiển thị và nhập trực tiếp hoặc tải tệp .lrc / .txt"
                  />

                  <div className="rounded-2xl border border-border/60 bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Định dạng lời bài hát
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Hỗ trợ đồng bộ Karaoke theo mốc thời gian LRC
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Controller
                        name="lyricType"
                        control={control}
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger
                              className="w-full sm:w-[210px] h-10 rounded-xl font-semibold bg-surface-1/60 border-border/70"
                              aria-label="Chọn định dạng lời bài hát"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent
                              position="popper"
                              sideOffset={6}
                              className="bg-popover border-border shadow-floating rounded-xl z-[200]"
                            >
                              <SelectItem value="none">
                                Tắt — Không nhập thủ công
                              </SelectItem>
                              <SelectItem value="plain">
                                Văn bản thường (Plain)
                              </SelectItem>
                              <SelectItem value="synced">
                                Đồng bộ Karaoke (LRC)
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />

                      <input
                        ref={lyricFileInputRef}
                        type="file"
                        accept=".lrc,.txt,text/plain"
                        className="sr-only"
                        onChange={handleImportLyricsFile}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => lyricFileInputRef.current?.click()}
                        className="h-10 rounded-xl gap-1.5 font-semibold"
                      >
                        <FileUp className="size-4" aria-hidden="true" />
                        Nhập tệp .lrc / .txt
                      </Button>
                    </div>
                  </div>

                  {lyricType !== "none" ? (
                    <div className="space-y-2 animate-fade-up animation-fill-both">
                      <FieldLabel
                        icon={AlignLeft}
                        htmlFor="lyrics-content"
                        trailing={
                          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-muted-foreground">
                            <span>{lyricLineCount} dòng</span>
                            <CharCounter
                              current={lyricsValue.length}
                              max={10000}
                            />
                          </div>
                        }
                      >
                        Nội dung lời bài hát
                      </FieldLabel>
                      <Textarea
                        id="lyrics-content"
                        {...register("plainLyrics")}
                        className={cn(
                          "min-h-[320px] sm:min-h-[380px] bg-surface-1/60 border-border/70",
                          "font-mono text-sm leading-[1.9] scrollbar-thin rounded-2xl p-4",
                          "focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/20 resize-y",
                        )}
                        placeholder={
                          lyricType === "synced"
                            ? "[00:12.30] Dòng lời đầu tiên…\n[00:15.50] Dòng tiếp theo…"
                            : "Dán nội dung lời bài hát tại đây…"
                        }
                        aria-label="Nội dung lời bài hát"
                        spellCheck={lyricType === "plain"}
                      />
                      <p className="text-xs text-muted-foreground">
                        {lyricType === "synced"
                          ? "Định dạng LRC cho phép chạy chữ Karaoke và đồng bộ trực tiếp trong trình phát."
                          : "Chế độ văn bản thường hiển thị lời bài hát cuộn tĩnh."}
                      </p>
                      <ErrorMessage message={errors.plainLyrics?.message} />
                    </div>
                  ) : (
                    <div
                      className="rounded-2xl border-2 border-dashed border-border/60 bg-surface-1/35 flex flex-col items-center justify-center min-h-[280px] gap-4 p-6 text-center"
                      role="status"
                    >
                      <div className="flex items-center justify-center size-14 rounded-2xl bg-muted text-muted-foreground">
                        <Languages className="size-7" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5 max-w-sm">
                        <p className="text-sm font-bold text-foreground">
                          Chưa nhập lời thủ công
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Chọn <strong>Văn bản thường</strong>,{" "}
                          <strong>Đồng bộ Karaoke (LRC)</strong> hoặc nhấn{" "}
                          <strong>Nhập tệp .lrc / .txt</strong>. Nếu để trống,
                          hệ thống sẽ tự tìm lời qua LRCLIB.
                        </p>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* ── TAB 5: Bản quyền ───────────────────────────────────── */}
                <TabsContent
                  value="legal"
                  className="space-y-5 mt-0 animate-fade-up animation-fill-both focus:outline-none"
                >
                  <SectionHeader
                    icon={FileText}
                    title="Thông tin bản quyền"
                    description="Thông tin pháp lý và mã định danh phân phối âm nhạc"
                  />

                  <div>
                    <FieldLabel
                      icon={Copyright}
                      htmlFor="track-copyright"
                      trailing={
                        <CharCounter current={copyrightValue.length} max={500} />
                      }
                    >
                      Thông báo bản quyền
                    </FieldLabel>
                    <Textarea
                      id="track-copyright"
                      {...register("copyright")}
                      placeholder="© 2026 Tên nghệ sĩ / Đơn vị phát hành. Bảo lưu mọi quyền."
                      className={cn(
                        "min-h-[96px] bg-surface-1/60 border-border/70 rounded-xl px-4 py-3 resize-none",
                        errors.copyright && "border-destructive/60",
                      )}
                      aria-invalid={Boolean(errors.copyright)}
                    />
                    <ErrorMessage message={errors.copyright?.message} />
                  </div>

                  <div>
                    <FieldLabel icon={Hash} htmlFor="track-isrc">
                      Mã ISRC
                    </FieldLabel>
                    <Input
                      id="track-isrc"
                      {...register("isrc")}
                      placeholder="USRC17607839"
                      className={cn(
                        "h-11 bg-surface-1/60 border-border/70 rounded-xl px-4 font-mono uppercase",
                        errors.isrc && "border-destructive/60",
                      )}
                      aria-invalid={Boolean(errors.isrc)}
                    />
                    <div className="flex items-start gap-1.5 text-muted-foreground mt-1.5 px-0.5">
                      <Info className="size-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <p className="text-[11px] leading-relaxed">
                        Mã định danh bản ghi quốc tế (không bắt buộc). Định dạng:
                        2 chữ cái quốc gia + 3 ký tự mã đơn vị + 7 chữ số.
                      </p>
                    </div>
                    <ErrorMessage message={errors.isrc?.message} />
                  </div>
                </TabsContent>
              </Tabs>
            </main>
          </form>
        </div>

        {/* ════ FOOTER ════════════════════════════════════════════════════════ */}
        <footer className="px-5 sm:px-7 py-4 border-t border-border/60 bg-card shrink-0 flex items-center justify-between gap-4 rounded-b-3xl">
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface-1 border border-border/60 text-[11px] font-mono text-muted-foreground">
              {trackToEdit?._id
                ? `ID: ${trackToEdit._id.slice(-8)}`
                : "BẢN MỚI"}
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="h-10 px-5 rounded-xl font-bold flex-1 sm:flex-none"
            >
              Hủy
            </Button>

            <Button
              form="track-form"
              type="submit"
              disabled={isLoading}
              className="h-10 px-6 rounded-xl font-bold bg-primary text-primary-foreground shadow-brand hover:bg-primary/90 min-w-[165px] gap-2 flex-1 sm:flex-none"
              aria-label={isEditing ? "Lưu thay đổi bài hát" : "Phát hành bài hát"}
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Đang xử lý…
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  {isEditing ? "Lưu thay đổi" : "Phát hành bài hát"}
                </>
              )}
            </Button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
};

export default memo(TrackModal);
