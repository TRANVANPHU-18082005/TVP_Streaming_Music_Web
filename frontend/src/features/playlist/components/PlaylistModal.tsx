import React, { useState, useEffect, useCallback, useMemo, memo } from "react";
import { createPortal } from "react-dom";
import { Controller, type FieldErrors } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Save,
  Loader2,
  Camera,
  Globe,
  Lock,
  Link as LinkIcon,
  ImageIcon,
  CheckCircle2,
  Tags,
  Users,
  AlertCircle,
  Type,
  AlignLeft,
  Palette,
  Music2,
  Calendar,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Radio,
  Disc3,
  Shuffle,
  ListMusic,
  Check,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAppSelector } from "@/store/hooks";
import { acquireScrollLock } from "@/utils/scrollLock";
import { getContrastInk } from "@/utils/color";
import { cn } from "@/lib/utils";
import { TagInput } from "@/components/ui/tag-input";
import { UserSelector } from "@/features/user/components/UserSelector";
import { PLAYLIST_TYPES, PlaylistType } from "../schemas/playlist.schema";
import { usePlaylistForm } from "../hooks/usePlaylistForm";
import { PLAYLIST_DEFAULT_THEME_COLOR } from "../utils/formMapper";
import { IPlaylist } from "../types";

// ─────────────────────────────────────────────────────────────────────────────
// MODULE-SCOPE CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

type StudioTab = "basic" | "meta" | "admin";

const LABEL_CLASS =
  "text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5 flex items-center gap-1.5 w-fit";

const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_ATTR = ACCEPTED_IMAGE_TYPES.join(",");
const MAX_DESC_LEN = 200;

const MODAL_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 32,
} as const;

const THEME_SWATCHES = [
  { hex: "#7c3aed", label: "Tím Studio" },
  { hex: "#ec4899", label: "Hồng Neon" },
  { hex: "#e11d48", label: "Đỏ Velvet" },
  { hex: "#f97316", label: "Cam Hoàng Hôn" },
  { hex: "#eab308", label: "Vàng Năng Lượng" },
  { hex: "#10b981", label: "Xanh Mint" },
  { hex: "#0ea5e9", label: "Xanh Đại Dương" },
  { hex: "#4f46e5", label: "Indigo Đêm" },
] as const;

const SUGGESTED_TAGS = [
  "chill",
  "lofi",
  "vpop",
  "ballad",
  "workout",
  "focus",
  "party",
  "trending",
] as const;

const TYPE_OPTIONS: Record<
  PlaylistType,
  { label: string; desc: string; icon: React.ComponentType<{ className?: string }> }
> = {
  playlist: { label: "Playlist", desc: "Tuyển tập tự do", icon: ListMusic },
  album: { label: "Album", desc: "Phát hành trọn bộ", icon: Disc3 },
  radio: { label: "Radio", desc: "Phát liên tục", icon: Radio },
  mix: { label: "Mix", desc: "Phối ngẫu nhiên", icon: Shuffle },
};

const VISIBILITY_OPTIONS = [
  {
    id: "public",
    label: "Công khai",
    desc: "Ai cũng có thể tìm thấy",
    icon: Globe,
    activeColor: "text-success",
    activeBg: "bg-success/10",
    activeBorder: "border-success/40",
    activeIconBg: "bg-success/15",
    dotColor: "bg-success",
  },
  {
    id: "private",
    label: "Riêng tư",
    desc: "Chỉ mình bạn xem được",
    icon: Lock,
    activeColor: "text-destructive",
    activeBg: "bg-destructive/10",
    activeBorder: "border-destructive/40",
    activeIconBg: "bg-destructive/15",
    dotColor: "bg-destructive",
  },
  {
    id: "unlisted",
    label: "Bảo mật Link",
    desc: "Chỉ ai có link mới xem",
    icon: LinkIcon,
    activeColor: "text-info",
    activeBg: "bg-info/10",
    activeBorder: "border-info/40",
    activeIconBg: "bg-info/15",
    dotColor: "bg-info",
  },
] as const;

const BASIC_FIELDS = new Set([
  "title",
  "description",
  "coverImage",
  "themeColor",
  "type",
  "visibility",
  "publishAt",
]);
const META_FIELDS = new Set(["tags", "collaborators"]);
const ADMIN_FIELDS = new Set(["userId", "isSystem"]);

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlistToEdit?: IPlaylist | null;
  onSubmit: (data: FormData) => Promise<void>;
  isPending: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

const CoverUpload = memo(
  ({
    preview,
    hasError,
    fileError,
    isDragging,
    onDragState,
    onFileSelected,
  }: {
    preview: string | null;
    hasError: boolean;
    fileError: string | null;
    isDragging: boolean;
    onDragState: (v: boolean) => void;
    onFileSelected: (file: File) => void;
  }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFileSelected(file);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      onDragState(false);
      const file = e.dataTransfer.files?.[0];
      if (file) onFileSelected(file);
    };

    return (
      <div className="flex flex-col gap-2 shrink-0">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            onDragState(true);
          }}
          onDragLeave={() => onDragState(false)}
          onDrop={handleDrop}
          className={cn(
            "relative group size-36 sm:size-40 rounded-2xl border-2 border-dashed overflow-hidden",
            "flex items-center justify-center cursor-pointer transition-all duration-200",
            hasError || fileError
              ? "border-destructive/60 bg-destructive/5"
              : isDragging
                ? "border-primary bg-primary/10 scale-[1.02]"
                : "border-border bg-surface-1 hover:border-primary/50 hover:bg-primary/5",
          )}
        >
          {preview ? (
            <>
              <img
                src={preview}
                alt="Xem trước ảnh bìa"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-overlay/70 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center text-media-fg backdrop-blur-[2px]">
                <div className="p-2.5 rounded-full bg-surface-2/25 backdrop-blur-md border border-media-border mb-1.5">
                  <Camera className="size-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  Đổi ảnh bìa
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-muted-foreground transition-colors group-hover:text-primary px-3 text-center">
              <div className="p-3 rounded-full bg-card shadow-raised mb-2 border border-border/60 group-hover:border-primary/30 transition-all">
                <ImageIcon className="size-6" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide leading-tight">
                Kéo thả / Chọn ảnh
                <br />
                <span className="text-[9px] font-medium normal-case tracking-normal opacity-70">
                  JPG · PNG · WEBP ≤ {MAX_FILE_SIZE_MB}MB
                </span>
              </span>
            </div>
          )}

          <input
            type="file"
            accept={ACCEPTED_ATTR}
            aria-label="Tải ảnh bìa playlist"
            className="absolute inset-0 opacity-0 cursor-pointer z-10"
            onChange={handleChange}
          />

          {(hasError || fileError) && (
            <div className="absolute bottom-2 right-2 bg-destructive/95 backdrop-blur px-2 py-0.5 rounded-md text-[10px] text-destructive-foreground font-bold flex items-center gap-1 z-20">
              <AlertCircle className="size-3" />
              Lỗi ảnh
            </div>
          )}
        </div>
        {fileError && (
          <p className="text-[11px] text-destructive font-medium max-w-[160px] leading-snug">
            {fileError}
          </p>
        )}
      </div>
    );
  },
);
CoverUpload.displayName = "CoverUpload";

const VisibilityCard = memo(
  ({
    option,
    isSelected,
    onSelect,
  }: {
    option: (typeof VISIBILITY_OPTIONS)[number];
    isSelected: boolean;
    onSelect: (id: string) => void;
  }) => {
    const Icon = option.icon;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={isSelected}
        onClick={() => onSelect(option.id)}
        className={cn(
          "relative p-3.5 rounded-xl border transition-all duration-200 cursor-pointer",
          "flex flex-col gap-2.5 text-left w-full group select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isSelected
            ? cn("shadow-raised", option.activeBg, option.activeBorder)
            : "border-border/60 bg-surface-1/60 hover:border-primary/40 hover:bg-surface-2/60",
        )}
      >
        <div className="flex items-center justify-between w-full">
          <div
            className={cn(
              "p-2 rounded-lg transition-colors",
              isSelected
                ? option.activeIconBg
                : "bg-surface-2 text-muted-foreground group-hover:text-foreground",
            )}
          >
            <Icon
              className={cn(
                "size-4",
                isSelected ? option.activeColor : "text-muted-foreground",
              )}
            />
          </div>
          <div
            className={cn(
              "size-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0",
              isSelected
                ? cn("border-transparent text-background", option.dotColor)
                : "border-border group-hover:border-primary/50",
            )}
          >
            {isSelected && <CheckCircle2 className="size-3.5" />}
          </div>
        </div>
        <div>
          <span className="text-sm font-bold block leading-tight text-foreground">
            {option.label}
          </span>
          <span className="text-[11px] text-muted-foreground mt-0.5 block leading-snug">
            {option.desc}
          </span>
        </div>
      </button>
    );
  },
);
VisibilityCard.displayName = "VisibilityCard";

// ─────────────────────────────────────────────────────────────────────────────
// PLAYLIST STUDIO MODAL
// ─────────────────────────────────────────────────────────────────────────────

const PlaylistModal = memo<PlaylistModalProps>(
  ({ isOpen, onClose, playlistToEdit, onSubmit, isPending }) => {
    const isEditing = Boolean(playlistToEdit);
    const { user } = useAppSelector((s) => s.auth);
    const isAdmin = user?.role === "admin";

    const [activeTab, setActiveTab] = useState<StudioTab>("basic");
    const [isDragging, setIsDragging] = useState(false);

    const handleInvalid = useCallback(
      (formErrors: FieldErrors) => {
        const keys = Object.keys(formErrors);
        if (keys.some((k) => BASIC_FIELDS.has(k))) {
          setActiveTab("basic");
        } else if (keys.some((k) => META_FIELDS.has(k))) {
          setActiveTab("meta");
        } else if (isAdmin && keys.some((k) => ADMIN_FIELDS.has(k))) {
          setActiveTab("admin");
        }
      },
      [isAdmin],
    );

    const {
      form,
      handleSubmit,
      isSubmitting: isFormSubmitting,
    } = usePlaylistForm(
      playlistToEdit
        ? {
            mode: "edit",
            playlistToEdit,
            onSubmit,
            onInvalid: handleInvalid,
          }
        : {
            mode: "create",
            onSubmit,
            onInvalid: handleInvalid,
          },
    );

    const {
      register,
      control,
      formState: { errors },
      setValue,
      watch,
    } = form;

    const isWorking = useMemo(
      () => isPending || isFormSubmitting,
      [isPending, isFormSubmitting],
    );

    // Watch live values for preview & counters
    const watchedTitle = watch("title");
    const watchedDesc = watch("description") ?? "";
    const watchedType = watch("type") ?? "playlist";
    const watchedVisibility = watch("visibility") ?? "public";
    const watchedThemeColor = watch("themeColor") || PLAYLIST_DEFAULT_THEME_COLOR;
    const watchedTags = watch("tags") ?? [];
    const watchedIsSystem = Boolean(watch("isSystem"));
    const watchedCollaborators = watch("collaborators") ?? [];
    const coverValue = watch("coverImage");

    // Cover preview URL lifecycle
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [coverFileError, setCoverFileError] = useState<string | null>(null);

    useEffect(() => {
      if (coverValue instanceof File) {
        const url = URL.createObjectURL(coverValue);
        setCoverPreview(url);
        return () => URL.revokeObjectURL(url);
      }
      setCoverPreview(
        typeof coverValue === "string" && coverValue ? coverValue : null,
      );
    }, [coverValue]);

    const handleFileSelected = useCallback(
      (file: File) => {
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
          setCoverFileError("Chỉ hỗ trợ JPEG, PNG, WebP.");
          return;
        }
        if (file.size > MAX_FILE_SIZE) {
          setCoverFileError(`Kích thước tối đa ${MAX_FILE_SIZE_MB}MB.`);
          return;
        }
        setCoverFileError(null);
        setValue("coverImage", file, {
          shouldDirty: true,
          shouldValidate: true,
        });
      },
      [setValue],
    );

    const handleVisibilitySelect = useCallback(
      (id: string) =>
        setValue("visibility", id as "public" | "private" | "unlisted", {
          shouldDirty: true,
        }),
      [setValue],
    );

    const handleToggleSuggestedTag = useCallback(
      (tag: string) => {
        const current = watchedTags || [];
        const exists = current.includes(tag);
        const next = exists
          ? current.filter((t) => t !== tag)
          : [...current, tag];
        setValue("tags", next, { shouldDirty: true, shouldValidate: true });
      },
      [setValue, watchedTags],
    );

    // Tab error counts
    const tabErrors = useMemo(() => {
      const keys = Object.keys(errors);
      return {
        basic: keys.filter((k) => BASIC_FIELDS.has(k)).length,
        meta: keys.filter((k) => META_FIELDS.has(k)).length,
        admin: keys.filter((k) => ADMIN_FIELDS.has(k)).length,
      };
    }, [errors]);

    const tabs = useMemo(() => {
      const base: {
        id: StudioTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        errorCount: number;
      }[] = [
        {
          id: "basic",
          label: "Cơ bản",
          icon: ListMusic,
          errorCount: tabErrors.basic,
        },
        {
          id: "meta",
          label: "Thẻ & Cộng tác",
          icon: Tags,
          errorCount: tabErrors.meta,
        },
      ];
      if (isAdmin) {
        base.push({
          id: "admin",
          label: "Quản trị",
          icon: ShieldCheck,
          errorCount: tabErrors.admin,
        });
      }
      return base;
    }, [isAdmin, tabErrors]);

    // Fixed initialUsers array for owner selector
    const initialOwnerUsers = useMemo(() => {
      const owner = playlistToEdit?.user;
      if (owner && typeof owner === "object") return [owner];
      return [];
    }, [playlistToEdit?.user]);

    const visPreview =
      VISIBILITY_OPTIONS.find((v) => v.id === watchedVisibility) ??
      VISIBILITY_OPTIONS[0];
    const VisPreviewIcon = visPreview.icon;

    // Scroll lock & Escape key
    useEffect(() => {
      if (!isOpen) return;
      return acquireScrollLock("playlist-modal", {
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

    if (typeof document === "undefined") return null;

    return createPortal(
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
            {/* Backdrop */}
            <motion.div
              key="playlist-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                if (!isWorking) onClose();
              }}
              className="fixed inset-0 bg-overlay/80 backdrop-blur-md"
            />

            {/* Studio Modal Shell */}
            <motion.div
              key="playlist-modal-content"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={MODAL_SPRING}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="playlist-modal-title"
              className="relative z-[101] w-full max-w-5xl bg-background border border-border/70 rounded-2xl shadow-floating flex flex-col max-h-[92vh] overflow-hidden"
            >
              {/* ══════ HEADER ══════ */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/60 bg-card shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 bg-primary/10 rounded-xl text-primary border border-primary/20 shrink-0">
                    {isEditing ? (
                      <Palette className="size-5" />
                    ) : (
                      <Music2 className="size-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="playlist-modal-title"
                      className="text-base sm:text-lg font-display font-extrabold leading-none text-foreground tracking-tight truncate"
                    >
                      {isEditing ? "Cập Nhật Playlist" : "Tạo Playlist Studio"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {isEditing
                        ? "Chỉnh sửa thông tin, màu sắc, thẻ và quyền truy cập."
                        : "Thiết kế danh sách phát với bản xem trước trực tiếp."}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  disabled={isWorking}
                  aria-label="Đóng modal"
                  className="rounded-xl size-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
                >
                  <X className="size-5" aria-hidden="true" />
                </Button>
              </div>

              {/* ══════ 2-COLUMN BODY ══════ */}
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
                {/* ── LEFT: LIVE PREVIEW ── */}
                <aside className="hidden lg:flex w-[320px] shrink-0 flex-col gap-4 p-5 border-r border-border/60 bg-surface-1/60 overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                      Xem trước trực tiếp
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-semibold border-border/60 bg-card"
                    >
                      {TYPE_OPTIONS[watchedType]?.label ?? watchedType}
                    </Badge>
                  </div>

                  {/* Preview Card */}
                  <div className="rounded-2xl border border-border/60 bg-card shadow-raised overflow-hidden">
                    <div
                      className="relative aspect-square bg-media-bg overflow-hidden"
                      style={{
                        backgroundImage: coverPreview
                          ? undefined
                          : `radial-gradient(circle at 30% 20%, ${watchedThemeColor}55, transparent 70%)`,
                      }}
                    >
                      {coverPreview ? (
                        <img
                          src={coverPreview}
                          alt="Xem trước playlist"
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="size-full flex flex-col items-center justify-center gap-2 text-media-fg/60">
                          <Music2 className="size-12 opacity-60" />
                          <span className="text-xs font-medium">
                            Chưa có ảnh bìa
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-media-bg/85 via-transparent to-media-bg/35" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        {watchedIsSystem ? (
                          <Badge className="text-[10px] font-bold bg-primary/90 text-primary-foreground border-none gap-1">
                            <Sparkles className="size-3" /> Hệ thống
                          </Badge>
                        ) : (
                          <Badge className="text-[10px] font-bold bg-overlay/75 text-media-fg border border-media-border">
                            Người dùng
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-semibold backdrop-blur-md bg-overlay/75 border-media-border gap-1",
                            visPreview.activeColor,
                          )}
                        >
                          <VisPreviewIcon className="size-2.5" />
                          {visPreview.label}
                        </Badge>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border px-2.5 py-0.5 text-[10px] font-bold text-media-fg uppercase tracking-wider">
                          <span
                            className="size-2 rounded-full border border-media-border"
                            style={{ backgroundColor: watchedThemeColor }}
                          />
                          {TYPE_OPTIONS[watchedType]?.label ?? watchedType}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-media-fg/90 bg-overlay/75 px-2 py-0.5 rounded-full border border-media-border">
                          {playlistToEdit?.totalTracks ?? 0} bài
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div>
                        <h4 className="font-display font-bold text-[15px] text-foreground truncate">
                          {watchedTitle?.trim() || "Tên danh sách phát"}
                        </h4>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                          {watchedDesc.trim() ||
                            "Mô tả ngắn sẽ xuất hiện ở đây để người nghe hiểu phong cách playlist."}
                        </p>
                      </div>

                      {watchedTags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {watchedTags.slice(0, 4).map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-full bg-surface-2 text-muted-foreground text-[10px] font-semibold"
                            >
                              #{t}
                            </span>
                          ))}
                          {watchedTags.length > 4 && (
                            <span className="px-2 py-0.5 rounded-full bg-surface-2 text-muted-foreground text-[10px] font-mono">
                              +{watchedTags.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Summary Metrics */}
                  <div className="rounded-xl border border-border/60 bg-card p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Màu chủ đạo</span>
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-foreground uppercase">
                        <span
                          className="size-3 rounded-full border border-border"
                          style={{ backgroundColor: watchedThemeColor }}
                        />
                        {watchedThemeColor}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Thẻ gắn</span>
                      <span className="font-mono tabular-nums font-bold text-foreground">
                        {watchedTags.length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Cộng tác viên</span>
                      <span className="font-mono tabular-nums font-bold text-foreground">
                        {watchedCollaborators.length}
                      </span>
                    </div>
                  </div>
                </aside>

                {/* ── RIGHT: TABS + FORM ── */}
                <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-background">
                  {/* Tab Bar */}
                  <div className="px-5 sm:px-6 pt-3 border-b border-border/60 bg-card/50 shrink-0">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                      {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                              "relative flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-colors rounded-t-xl",
                              active
                                ? "text-primary"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <Icon className="size-3.5 shrink-0" />
                            {tab.label}
                            {tab.errorCount > 0 && (
                              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-mono font-bold">
                                {tab.errorCount}
                              </span>
                            )}
                            {active && (
                              <motion.span
                                layoutId="playlist-studio-tab-indicator"
                                className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-primary"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scrollable Form Content */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6">
                    <form
                      id="playlist-form"
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-6"
                    >
                      {/* ══ TAB 1: CƠ BẢN ══ */}
                      <div className={cn(activeTab !== "basic" && "hidden", "space-y-6")}>
                        <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
                          <CoverUpload
                            preview={coverPreview}
                            hasError={Boolean(errors.coverImage)}
                            fileError={coverFileError}
                            isDragging={isDragging}
                            onDragState={setIsDragging}
                            onFileSelected={handleFileSelected}
                          />

                          <div className="flex-1 w-full space-y-4">
                            {/* Title */}
                            <div className="space-y-1.5">
                              <Label htmlFor="pl-title" className={LABEL_CLASS}>
                                <Type className="size-3.5" />
                                Tên Playlist{" "}
                                <span className="text-destructive">*</span>
                              </Label>
                              <Input
                                id="pl-title"
                                {...register("title")}
                                placeholder="VD: Lofi Chill Đêm Muộn 2025..."
                                autoComplete="off"
                                className={cn(
                                  "h-11 bg-surface-1/60 border-border/70 rounded-xl text-[15px] font-semibold focus-visible:ring-1 focus-visible:ring-primary",
                                  errors.title &&
                                    "border-destructive focus-visible:ring-destructive",
                                )}
                              />
                              {errors.title && (
                                <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
                                  <AlertCircle className="size-3.5 shrink-0" />
                                  {errors.title.message as string}
                                </p>
                              )}
                            </div>

                            {/* Description + counter */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label
                                  htmlFor="pl-description"
                                  className={cn(LABEL_CLASS, "mb-0")}
                                >
                                  <AlignLeft className="size-3.5" />
                                  Mô tả ngắn
                                </Label>
                                <span
                                  className={cn(
                                    "text-[11px] font-mono tabular-nums",
                                    watchedDesc.length > MAX_DESC_LEN
                                      ? "text-destructive font-bold"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {watchedDesc.length}/{MAX_DESC_LEN}
                                </span>
                              </div>
                              <Textarea
                                id="pl-description"
                                {...register("description")}
                                rows={3}
                                maxLength={MAX_DESC_LEN}
                                placeholder="Giới thiệu đôi nét về cảm xúc hoặc chủ đề danh sách phát..."
                                className={cn(
                                  "resize-none custom-scrollbar bg-surface-1/60 border-border/70 rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-primary",
                                  errors.description &&
                                    "border-destructive focus-visible:ring-destructive",
                                )}
                              />
                              {errors.description && (
                                <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
                                  <AlertCircle className="size-3.5 shrink-0" />
                                  {errors.description.message as string}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Type Pills */}
                        <div className="space-y-2">
                          <Label className={LABEL_CLASS}>
                            <ListMusic className="size-3.5" /> Loại danh sách phát
                          </Label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {PLAYLIST_TYPES.map((t) => {
                              const opt = TYPE_OPTIONS[t];
                              const Icon = opt.icon;
                              const selected = watchedType === t;
                              return (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() =>
                                    setValue("type", t, { shouldDirty: true })
                                  }
                                  className={cn(
                                    "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all",
                                    selected
                                      ? "border-primary/50 bg-primary/10 text-primary shadow-raised"
                                      : "border-border/60 bg-surface-1/60 text-muted-foreground hover:text-foreground hover:border-primary/30",
                                  )}
                                >
                                  <Icon className="size-4 shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-foreground truncate">
                                      {opt.label}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground truncate">
                                      {opt.desc}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Theme Color Swatches + Hex Input */}
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Label className={cn(LABEL_CLASS, "mb-0")}>
                              <Palette className="size-3.5" /> Màu chủ đạo
                            </Label>
                            <button
                              type="button"
                              onClick={() =>
                                setValue(
                                  "themeColor",
                                  PLAYLIST_DEFAULT_THEME_COLOR,
                                  { shouldDirty: true, shouldValidate: true },
                                )
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
                            >
                              <RotateCcw className="size-3" /> Mặc định
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-surface-1/50">
                            {THEME_SWATCHES.map((swatch) => {
                              const active =
                                watchedThemeColor.toLowerCase() ===
                                swatch.hex.toLowerCase();
                              return (
                                <button
                                  key={swatch.hex}
                                  type="button"
                                  title={swatch.label}
                                  aria-label={`Chọn màu ${swatch.label}`}
                                  onClick={() =>
                                    setValue("themeColor", swatch.hex, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    })
                                  }
                                  className={cn(
                                    "size-8 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110",
                                    active
                                      ? "border-foreground scale-110 shadow-raised"
                                      : "border-transparent",
                                  )}
                                  style={{ backgroundColor: swatch.hex }}
                                >
                                  {active && (
                                    <Check
                                      className="size-4"
                                      style={{
                                        color: getContrastInk(swatch.hex),
                                      }}
                                    />
                                  )}
                                </button>
                              );
                            })}

                            <div className="ml-auto flex items-center gap-2">
                              <div className="relative size-8 rounded-lg overflow-hidden border border-border shrink-0 cursor-pointer">
                                <input
                                  type="color"
                                  value={
                                    /^#[0-9a-fA-F]{6}$/.test(watchedThemeColor)
                                      ? watchedThemeColor
                                      : PLAYLIST_DEFAULT_THEME_COLOR
                                  }
                                  onChange={(e) =>
                                    setValue("themeColor", e.target.value, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    })
                                  }
                                  aria-label="Chọn màu tùy chỉnh"
                                  className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] cursor-pointer"
                                />
                              </div>
                              <Input
                                {...register("themeColor")}
                                placeholder="#7c3aed"
                                className={cn(
                                  "h-8 w-24 font-mono text-xs uppercase bg-background border-border/70 rounded-lg",
                                  errors.themeColor && "border-destructive",
                                )}
                              />
                            </div>
                          </div>
                          {errors.themeColor && (
                            <p className="text-xs text-destructive flex items-center gap-1.5">
                              <AlertCircle className="size-3.5" />
                              {errors.themeColor.message as string}
                            </p>
                          )}
                        </div>

                        {/* Visibility */}
                        <div className="space-y-2">
                          <Label className={LABEL_CLASS}>
                            <Globe className="size-3.5" /> Trạng thái hiển thị
                          </Label>
                          <div
                            role="radiogroup"
                            aria-label="Chọn trạng thái hiển thị"
                            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                          >
                            {VISIBILITY_OPTIONS.map((opt) => (
                              <VisibilityCard
                                key={opt.id}
                                option={opt}
                                isSelected={watchedVisibility === opt.id}
                                onSelect={handleVisibilitySelect}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Publish At */}
                        <div className="space-y-1.5 max-w-xs">
                          <Label htmlFor="pl-publishAt" className={LABEL_CLASS}>
                            <Calendar className="size-3.5" /> Ngày công bố (tùy
                            chọn)
                          </Label>
                          <Input
                            id="pl-publishAt"
                            type="datetime-local"
                            {...register("publishAt")}
                            className={cn(
                              "h-10 bg-surface-1/60 border-border/70 rounded-xl text-sm font-mono",
                              errors.publishAt && "border-destructive",
                            )}
                          />
                          {errors.publishAt && (
                            <p className="text-xs text-destructive flex items-center gap-1.5">
                              <AlertCircle className="size-3.5" />
                              {errors.publishAt.message as string}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* ══ TAB 2: THẺ & CỘNG TÁC ══ */}
                      <div className={cn(activeTab !== "meta" && "hidden", "space-y-6")}>
                        {/* Tags */}
                        <div className="space-y-2.5">
                          <Label className={LABEL_CLASS}>
                            <Tags className="size-3.5" /> Thẻ phân loại (Keywords)
                          </Label>
                          <Controller
                            name="tags"
                            control={control}
                            render={({ field }) => (
                              <div
                                className={cn(
                                  "rounded-xl border bg-surface-1/60 overflow-hidden transition-all",
                                  "focus-within:ring-1 focus-within:ring-primary focus-within:border-primary",
                                  errors.tags
                                    ? "border-destructive"
                                    : "border-border/70",
                                )}
                              >
                                <TagInput
                                  value={field.value || []}
                                  onChange={(val) => {
                                    field.onChange(val);
                                    setValue("tags", val, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    });
                                  }}
                                  placeholder="Nhập tag rồi nhấn Enter..."
                                  className="border-none shadow-none min-h-[46px] bg-transparent"
                                />
                              </div>
                            )}
                          />
                          {/* Suggested Tag Chips */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-muted-foreground mr-1">
                              Gợi ý nhanh:
                            </span>
                            {SUGGESTED_TAGS.map((tag) => {
                              const active = watchedTags.includes(tag);
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => handleToggleSuggestedTag(tag)}
                                  className={cn(
                                    "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all",
                                    active
                                      ? "bg-primary/15 text-primary border-primary/40"
                                      : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-primary/30",
                                  )}
                                >
                                  #{tag}
                                </button>
                              );
                            })}
                          </div>
                          {errors.tags?.message &&
                            typeof errors.tags.message === "string" && (
                              <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
                                <AlertCircle className="size-3.5" />
                                {errors.tags.message}
                              </p>
                            )}
                        </div>

                        {/* Collaborators */}
                        <div className="space-y-2">
                          <Label className={LABEL_CLASS}>
                            <Users className="size-3.5" /> Người cộng tác
                          </Label>
                          <Controller
                            name="collaborators"
                            control={control}
                            render={({ field }) => (
                              <div
                                className={cn(
                                  "rounded-xl border border-border/70 bg-surface-1/60 overflow-hidden transition-all",
                                  "focus-within:ring-1 focus-within:ring-primary focus-within:border-primary",
                                  errors.collaborators && "border-destructive",
                                )}
                              >
                                <UserSelector
                                  singleSelect={false}
                                  value={field.value}
                                  onChange={(val) => {
                                    field.onChange(val);
                                    setValue("collaborators", val, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    });
                                  }}
                                  initialUsers={playlistToEdit?.collaborators}
                                  className="border-none shadow-none bg-transparent"
                                />
                              </div>
                            )}
                          />
                          <p className="text-[11px] text-muted-foreground">
                            Cộng tác viên có thể cùng thêm hoặc sắp xếp bài hát
                            trong playlist này.
                          </p>
                        </div>
                      </div>

                      {/* ══ TAB 3: QUẢN TRỊ (ADMIN ONLY) ══ */}
                      {isAdmin && (
                        <div
                          className={cn(
                            activeTab !== "admin" && "hidden",
                            "space-y-6",
                          )}
                        >
                          <div className="space-y-2">
                            <Label className={LABEL_CLASS}>
                              <Users className="size-3.5" /> Chủ sở hữu
                            </Label>
                            <Controller
                              name="userId"
                              control={control}
                              render={({ field }) => (
                                <div className="rounded-xl border border-border/70 bg-surface-1/60 p-1">
                                  <UserSelector
                                    singleSelect
                                    value={field.value as any}
                                    onChange={(val) => {
                                      field.onChange(val as any);
                                      setValue("userId", val as any, {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                      });
                                    }}
                                    initialUsers={initialOwnerUsers}
                                    className="border-none shadow-none bg-transparent"
                                  />
                                  {errors.userId && (
                                    <p className="text-xs text-destructive mt-1 px-2 pb-1">
                                      {errors.userId?.message as string}
                                    </p>
                                  )}
                                </div>
                              )}
                            />
                          </div>

                          <div className="rounded-2xl border border-border/60 bg-surface-1/60 p-4 flex items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                                <Sparkles className="size-4" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-foreground">
                                  Playlist hệ thống
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Gắn nhãn chính thức từ TVP Music và hiển thị
                                  ưu tiên ở trang khám phá.
                                </p>
                              </div>
                            </div>
                            <Controller
                              name="isSystem"
                              control={control}
                              render={({ field }) => (
                                <Switch
                                  checked={Boolean(field.value)}
                                  onCheckedChange={(v) => {
                                    const val = Boolean(v);
                                    field.onChange(val);
                                    setValue("isSystem", val, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    });
                                  }}
                                />
                              )}
                            />
                          </div>
                        </div>
                      )}
                    </form>
                  </div>
                </div>
              </div>

              {/* ══════ FOOTER ══════ */}
              <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-border/60 bg-card shrink-0">
                <p className="text-xs text-muted-foreground hidden sm:block">
                  Các trường có{" "}
                  <span className="text-destructive font-bold">*</span> là bắt
                  buộc.
                </p>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={isWorking}
                    className="h-10 px-5 rounded-xl font-bold flex-1 sm:flex-none"
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    form="playlist-form"
                    disabled={isWorking}
                    className="h-10 px-6 rounded-xl font-bold flex-1 sm:flex-none bg-primary text-primary-foreground shadow-brand hover:bg-primary/90"
                  >
                    {isWorking ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-1.5" />
                        Đang lưu...
                      </>
                    ) : (
                      <>
                        <Save className="size-4 mr-1.5" />
                        {isEditing ? "Lưu thay đổi" : "Tạo Playlist"}
                      </>
                    )}
                  </Button>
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

PlaylistModal.displayName = "PlaylistModal";
export default PlaylistModal;
