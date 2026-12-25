"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  memo,
} from "react";
import { createPortal } from "react-dom";
import { Controller } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Loader2,
  Video,
  Film,
  Tag,
  AlertCircle,
  Hash,
  Activity,
  UploadCloud,
  Save,
  Palette,
  CheckCircle2,
  EyeOff,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import { useMoodVideoForm } from "../hooks/useMoodVideoForm";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { TagInput } from "@/components/ui/tag-input";
import { IMoodVideo } from "../types";

const LABEL_CLASS =
  "text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5 flex items-center gap-1.5 w-fit";

const MAX_VIDEO_SIZE_MB = 20;
const MAX_VIDEO_SIZE = MAX_VIDEO_SIZE_MB * 1024 * 1024;
const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;
const ACCEPTED_ATTR = ACCEPTED_VIDEO_TYPES.join(",");

const SUGGESTED_MOOD_TAGS = [
  "lofi",
  "chill",
  "rain",
  "night",
  "sad",
  "focus",
  "sunset",
  "neon",
] as const;

const MODAL_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 32,
} as const;

const EQ_HEIGHTS = [30, 55, 80, 45, 95, 65, 38, 72, 50, 85] as const;

interface VideoMeta {
  size: number;
  duration: number | null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatTitleFromFilename(fileName: string): string {
  return fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface MoodVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoToEdit?: IMoodVideo | null;
  onSubmit: (data: FormData) => Promise<void>;
  isPending: boolean;
}

interface VideoUploadZoneProps {
  preview: string | null;
  videoMeta: VideoMeta | null;
  errorMessage: string | null;
  isWorking: boolean;
  onFileSelected: (file: File) => void;
  inputDescId: string;
}

const VideoUploadZone = memo<VideoUploadZoneProps>(
  ({
    preview,
    videoMeta,
    errorMessage,
    isWorking,
    onFileSelected,
    inputDescId,
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
      setIsPaused(false);
      setIsMuted(true);
    }, [preview]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFileSelected(file);
      e.target.value = "";
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (isWorking) return;
      const file = e.dataTransfer.files?.[0];
      if (file) onFileSelected(file);
    };

    const togglePause = (e: React.MouseEvent) => {
      e.stopPropagation();
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) {
        v.play().catch(() => {});
        setIsPaused(false);
      } else {
        v.pause();
        setIsPaused(true);
      }
    };

    const toggleMute = (e: React.MouseEvent) => {
      e.stopPropagation();
      const v = videoRef.current;
      if (!v) return;
      v.muted = !v.muted;
      setIsMuted(v.muted);
    };

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isWorking) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "group relative overflow-hidden shrink-0 select-none transition-all",
          "w-full h-[260px] md:w-[276px] md:h-auto md:min-h-[460px] md:self-stretch",
          "bg-media-bg border-b border-border/50 md:border-b-0 md:border-r",
          isDragging && "ring-2 ring-inset ring-primary",
          errorMessage && "ring-2 ring-inset ring-destructive/70",
        )}
      >
        {preview ? (
          <video
            ref={videoRef}
            src={preview}
            autoPlay
            muted={isMuted}
            loop
            playsInline
            className="absolute inset-0 size-full object-cover z-0"
            aria-hidden="true"
          />
        ) : (
          <div
            onClick={() => !isWorking && inputRef.current?.click()}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-5 text-center cursor-pointer"
          >
            <div className="p-4 rounded-2xl border border-media-border/40 bg-media-surface/50">
              <Film className="size-8 text-media-fg/50" strokeWidth={1.5} />
            </div>

            <div className="flex gap-[3px] h-8 items-end" aria-hidden="true">
              {EQ_HEIGHTS.map((h, i) => (
                <div
                  key={i}
                  className="w-[3px] rounded-full bg-primary/40"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>

            <div className="space-y-1">
              <span className="block text-xs font-bold text-media-fg">
                Kéo thả hoặc chọn video 9:16
              </span>
              <span className="block text-[11px] text-media-fg/60">
                MP4 · MOV · WebM · ≤ {MAX_VIDEO_SIZE_MB}MB
              </span>
            </div>
          </div>
        )}

        {preview && (
          <div
            className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-media-bg/80 via-transparent to-media-bg/35"
            aria-hidden="true"
          />
        )}

        {/* Dragging indicator overlay */}
        <div
          className={cn(
            "absolute inset-0 z-[15] pointer-events-none flex flex-col items-center justify-center gap-3",
            "bg-overlay/75 backdrop-blur-[2px] transition-opacity duration-200",
            isDragging ? "opacity-100" : "opacity-0",
          )}
          aria-hidden="true"
        >
          <div className="flex items-center justify-center size-14 rounded-2xl border border-primary/40 bg-primary/20 text-media-fg">
            <UploadCloud className="size-6" />
          </div>
          <span className="text-xs font-bold text-media-fg uppercase tracking-wider">
            Thả video vào đây
          </span>
        </div>

        {/* Hidden file input */}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_ATTR}
          aria-label="Chọn tệp Mood Video"
          aria-describedby={inputDescId}
          className="sr-only"
          disabled={isWorking}
          onChange={handleChange}
        />

        {/* Top bar: metadata + change button when preview exists */}
        {preview && (
          <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
            {videoMeta ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-overlay/75 border border-media-border/40 text-[10px] font-mono text-media-fg backdrop-blur-md">
                {formatBytes(videoMeta.size)}
                {videoMeta.duration != null
                  ? ` · ${formatSeconds(videoMeta.duration)}`
                  : ""}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-overlay/75 border border-media-border/40 text-[10px] font-bold text-media-fg backdrop-blur-md">
                <span className="size-1.5 rounded-full bg-success" />
                Video hiện tại
              </span>
            )}

            <button
              type="button"
              disabled={isWorking}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-overlay/80 hover:bg-primary border border-media-border/40 hover:border-primary text-[11px] font-bold text-media-fg hover:text-primary-foreground backdrop-blur-md transition-colors"
            >
              <UploadCloud className="size-3.5" aria-hidden="true" />
              Đổi video
            </button>
          </div>
        )}

        {/* Bottom bar: playback controls when preview exists */}
        {preview && !errorMessage && (
          <div className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-media-border/40 bg-overlay/75 backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-success animate-pulse" />
              <span className="text-[10px] font-bold text-media-fg uppercase tracking-wider">
                Xem trước
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePause}
                aria-label={isPaused ? "Phát video" : "Tạm dừng video"}
                className="size-8 rounded-full bg-overlay/80 border border-media-border/40 text-media-fg hover:bg-primary hover:border-primary hover:text-primary-foreground flex items-center justify-center backdrop-blur-md transition-colors"
              >
                {isPaused ? (
                  <Play className="size-3.5 fill-current ml-0.5" />
                ) : (
                  <Pause className="size-3.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                className="size-8 rounded-full bg-overlay/80 border border-media-border/40 text-media-fg hover:bg-primary hover:border-primary hover:text-primary-foreground flex items-center justify-center backdrop-blur-md transition-colors"
              >
                {isMuted ? (
                  <VolumeX className="size-3.5" />
                ) : (
                  <Volume2 className="size-3.5" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Validation / file error alert */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              className="absolute bottom-3 inset-x-3 z-30 flex items-start gap-2 rounded-xl bg-destructive text-destructive-foreground px-3 py-2 shadow-floating"
              role="alert"
              aria-live="assertive"
            >
              <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
              <span className="text-[11px] font-semibold leading-snug">
                {errorMessage}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  },
);
VideoUploadZone.displayName = "VideoUploadZone";

const FieldError = memo(({ message }: { message?: string }) =>
  message ? (
    <p
      role="alert"
      className="text-xs font-medium text-destructive mt-1.5 flex items-center gap-1.5"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  ) : null,
);
FieldError.displayName = "FieldError";

const MoodVideoModal = memo<MoodVideoModalProps>(
  ({ isOpen, onClose, videoToEdit, onSubmit, isPending }) => {
    const {
      form,
      handleSubmit,
      isSubmitting: isFormSubmitting,
    } = useMoodVideoForm({ videoToEdit, onSubmit });

    const {
      register,
      setValue,
      getValues,
      watch,
      control,
      formState: { errors },
    } = form;

    const isEditing = Boolean(videoToEdit);
    const videoValue = watch("video");
    const isActive = Boolean(watch("isActive"));
    const isWorking = useMemo(
      () => isPending || isFormSubmitting,
      [isPending, isFormSubmitting],
    );

    const titleId = "mood-video-modal-title";
    const fileInputDescId = "mood-video-file-desc";
    const firstFocusRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
      if (!isOpen) return;
      const t = setTimeout(() => firstFocusRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }, [isOpen]);

    const [videoPreview, setVideoPreview] = useState<string | null>(null);
    const [videoMeta, setVideoMeta] = useState<VideoMeta | null>(null);
    const [videoFileError, setVideoFileError] = useState<string | null>(null);

    useEffect(() => {
      if (videoValue instanceof File) {
        const url = URL.createObjectURL(videoValue);
        setVideoPreview(url);
        setVideoMeta({ size: videoValue.size, duration: null });

        const probe = document.createElement("video");
        probe.preload = "metadata";
        probe.src = url;
        const onMeta = () => {
          if (Number.isFinite(probe.duration) && probe.duration > 0) {
            setVideoMeta({
              size: videoValue.size,
              duration: Math.round(probe.duration),
            });
          }
        };
        probe.addEventListener("loadedmetadata", onMeta);

        return () => {
          probe.removeEventListener("loadedmetadata", onMeta);
          probe.src = "";
          URL.revokeObjectURL(url);
        };
      }
      setVideoMeta(null);
      setVideoPreview(
        typeof videoValue === "string" && videoValue ? videoValue : null,
      );
    }, [videoValue]);

    const handleFileSelected = useCallback(
      (file: File) => {
        if (!(ACCEPTED_VIDEO_TYPES as readonly string[]).includes(file.type)) {
          setVideoFileError("Chỉ hỗ trợ định dạng MP4, MOV, WebM.");
          return;
        }
        if (file.size > MAX_VIDEO_SIZE) {
          setVideoFileError(`Dung lượng tối đa ${MAX_VIDEO_SIZE_MB}MB.`);
          return;
        }
        setVideoFileError(null);
        setValue("video", file, { shouldValidate: true, shouldDirty: true });

        const currentTitle = getValues("title");
        if (!currentTitle || !currentTitle.trim()) {
          const suggested = formatTitleFromFilename(file.name);
          if (suggested) {
            setValue("title", suggested, {
              shouldDirty: true,
              shouldValidate: true,
            });
          }
        }
      },
      [setValue, getValues],
    );

    useEffect(() => {
      if (!isOpen) return;
      return acquireScrollLock("mood-video-modal", {
        compensateScrollbar: true,
      });
    }, [isOpen]);

    useEffect(() => {
      if (!isOpen) return;
      const handler = (e: KeyboardEvent) => {
        if (e.key === "Escape" && !isWorking) onClose();
      };
      document.addEventListener("keydown", handler);
      return () => document.removeEventListener("keydown", handler);
    }, [isOpen, isWorking, onClose]);

    const stageError =
      videoFileError || (errors.video?.message as string | undefined) || null;

    if (typeof document === "undefined") return null;

    return createPortal(
      <AnimatePresence>
        {isOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5"
            role="presentation"
          >
            <motion.div
              key="mood-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-overlay/80 backdrop-blur-md"
              onClick={!isWorking ? onClose : undefined}
              aria-hidden="true"
            />

            <motion.div
              key="mood-content"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={MODAL_SPRING}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className="relative z-[101] w-full max-w-[880px] bg-background border border-border/70 rounded-2xl shadow-floating flex flex-col md:flex-row max-h-[92vh] overflow-y-auto md:overflow-hidden scrollbar-thin"
            >
              {/* LEFT: VIDEO UPLOAD STAGE */}
              <VideoUploadZone
                preview={videoPreview}
                videoMeta={videoMeta}
                errorMessage={stageError}
                isWorking={isWorking}
                onFileSelected={handleFileSelected}
                inputDescId={fileInputDescId}
              />

              {/* RIGHT: FORM PANEL */}
              <div className="flex-1 flex flex-col md:overflow-hidden bg-background min-w-0">
                {/* Header */}
                <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/60 bg-card shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl shrink-0 bg-primary/10 text-primary border border-primary/20">
                      {isEditing ? (
                        <Palette className="size-5" aria-hidden="true" />
                      ) : (
                        <Video className="size-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3
                        id={titleId}
                        className="font-display text-base sm:text-lg font-extrabold tracking-tight text-foreground leading-none truncate"
                      >
                        {isEditing ? "Chỉnh sửa Canvas" : "Thêm Canvas mới"}
                      </h3>
                      <p
                        id={fileInputDescId}
                        className="text-xs text-muted-foreground mt-1 truncate"
                      >
                        Video nền dọc 9:16 · Tối đa {MAX_VIDEO_SIZE_MB}MB
                      </p>
                    </div>
                  </div>

                  <Button
                    ref={firstFocusRef}
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    disabled={isWorking}
                    aria-label="Đóng"
                    className="size-9 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </Button>
                </div>

                {/* Form body */}
                <div className="flex-1 md:overflow-y-auto scrollbar-thin px-5 sm:px-6 py-6">
                  <form
                    id="mood-video-form"
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-6"
                  >
                    {/* Title */}
                    <div className="space-y-1.5">
                      <Label htmlFor="mv-title" className={LABEL_CLASS}>
                        <Hash className="size-3.5" aria-hidden="true" />
                        Tiêu đề Mood Video
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="mv-title"
                        {...register("title")}
                        placeholder="VD: Mưa đêm phố cũ, Lofi Chill 01…"
                        autoComplete="off"
                        className={cn(
                          "h-11 bg-surface-1/60 border-border/70 rounded-xl text-sm font-semibold focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/60",
                          errors.title && "border-destructive",
                        )}
                      />
                      <FieldError message={errors.title?.message as string} />
                    </div>

                    {/* Unified TagInput with suggestions */}
                    <div className="space-y-1.5">
                      <Label className={LABEL_CLASS}>
                        <Tag className="size-3.5" aria-hidden="true" />
                        Thẻ cảm xúc
                        <span className="text-destructive">*</span>
                      </Label>
                      <Controller
                        control={control}
                        name="tags"
                        render={({ field }) => (
                          <TagInput
                            value={field.value ?? []}
                            onChange={field.onChange}
                            suggestions={SUGGESTED_MOOD_TAGS}
                            lowercase
                            placeholder="Nhập thẻ cảm xúc rồi nhấn Enter..."
                          />
                        )}
                      />
                      <FieldError message={errors.tags?.message as string} />
                    </div>

                    {/* Status Toggle */}
                    <div className="space-y-2">
                      <p className={LABEL_CLASS}>
                        <Activity className="size-3.5" aria-hidden="true" />
                        Trạng thái hoạt động
                      </p>
                      <div
                        className={cn(
                          "w-full flex items-center justify-between gap-4 p-4 rounded-2xl border transition-all",
                          isActive
                            ? "border-success/35 bg-success/10"
                            : "border-border/60 bg-surface-1/60",
                        )}
                      >
                        <div className="flex gap-3 items-center min-w-0">
                          <div
                            className={cn(
                              "p-2.5 rounded-xl border shrink-0",
                              isActive
                                ? "bg-success/15 text-success border-success/30"
                                : "bg-surface-2 text-muted-foreground border-border/60",
                            )}
                          >
                            {isActive ? (
                              <CheckCircle2
                                className="size-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <EyeOff className="size-4" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground">
                              {isActive ? "Đang hoạt động" : "Đang ẩn"}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {isActive
                                ? "Khả dụng để gán cho bài hát và phòng nghe nhạc"
                                : "Tạm ẩn, không xuất hiện trong bộ chọn"}
                            </p>
                          </div>
                        </div>

                        <Controller
                          control={control}
                          name="isActive"
                          render={({ field }) => (
                            <Switch
                              checked={Boolean(field.value)}
                              onCheckedChange={(val) =>
                                setValue("isActive", Boolean(val), {
                                  shouldDirty: true,
                                })
                              }
                              aria-label="Bật hoặc ẩn Mood Video"
                              className="shrink-0"
                            />
                          )}
                        />
                      </div>
                    </div>
                  </form>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-border/60 bg-card shrink-0">
                  <p className="text-[11px] text-muted-foreground hidden sm:block">
                    9:16 · MP4 / MOV / WebM · ≤ {MAX_VIDEO_SIZE_MB}MB
                  </p>
                  <div className="flex gap-2.5 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onClose}
                      disabled={isWorking}
                      className="rounded-xl font-bold flex-1 sm:flex-none"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      form="mood-video-form"
                      disabled={isWorking}
                      aria-busy={isWorking}
                      className="rounded-xl font-bold flex-1 sm:flex-none bg-primary text-primary-foreground shadow-brand hover:bg-primary/90 min-w-[150px]"
                    >
                      {isWorking ? (
                        <>
                          <Loader2 className="size-4 mr-1.5 animate-spin" />
                          Đang lưu…
                        </>
                      ) : (
                        <>
                          <Save className="size-4 mr-1.5" />
                          {isEditing ? "Lưu thay đổi" : "Tải lên Canvas"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body,
    );
  },
);

MoodVideoModal.displayName = "MoodVideoModal";
export default MoodVideoModal;
