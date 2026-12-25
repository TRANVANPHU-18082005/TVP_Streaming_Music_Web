import React, { useState, useEffect, useCallback, useMemo, memo } from "react";
import { createPortal } from "react-dom";
import { type FieldErrors } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Loader2,
  Music,
  Palette,
  Layers,
  TrendingUp,
  AlertCircle,
  Save,
  AlignLeft,
  FolderTree,
  Music2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import { getContrastInk } from "@/utils/color";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useGenreTreeQuery } from "../hooks/useGenresQuery";
import { useGenreForm } from "../hooks/useGenreForm";
import { GENRE_DEFAULT_COLOR } from "../utils/formMapper";
import { GenreSelector } from "./GenreSelector";
import GenreImageUpload from "./GenreImageUpload";
import GenreDesignFields from "./GenreDesignFields";
import { IGenre } from "../types";

type StudioTab = "info" | "design";

const LABEL_CLASS =
  "text-[11px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5 w-fit";

const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;
const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
];
const MAX_NAME_LEN = 50;
const MAX_DESC_LEN = 500;

const MODAL_SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;

const INFO_FIELDS = new Set(["name", "description", "image", "parentId"]);
const DESIGN_FIELDS = new Set(["color", "gradient", "priority", "isTrending"]);

interface GenreModalProps {
  isOpen: boolean;
  onClose: () => void;
  genreToEdit?: IGenre | null;
  onSubmit: (data: FormData) => Promise<void>;
  isPending: boolean;
}

const GenreModal = memo<GenreModalProps>(
  ({ isOpen, onClose, genreToEdit, onSubmit, isPending }) => {
    const isEditing = Boolean(genreToEdit);
    const [activeTab, setActiveTab] = useState<StudioTab>("info");
    const { data: treeGenres } = useGenreTreeQuery();

    const handleInvalid = useCallback((formErrors: FieldErrors) => {
      const keys = Object.keys(formErrors);
      if (keys.some((k) => INFO_FIELDS.has(k))) {
        setActiveTab("info");
      } else if (keys.some((k) => DESIGN_FIELDS.has(k))) {
        setActiveTab("design");
      }
    }, []);

    const {
      form,
      handleSubmit,
      isSubmitting: isFormSubmitting,
    } = useGenreForm(
      genreToEdit
        ? {
            mode: "edit",
            genreToEdit,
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
      setValue,
      watch,
      control,
      formState: { errors },
    } = form;

    const watchName = watch("name") ?? "";
    const watchDescription = watch("description") ?? "";
    const watchGradient = watch("gradient") ?? "";
    const watchColor = watch("color") ?? GENRE_DEFAULT_COLOR;
    const watchPriority = watch("priority") ?? 0;
    const currentParentId = watch("parentId");
    const isTrending = Boolean(watch("isTrending"));
    const imageValue = watch("image");

    const isWorking = useMemo(
      () => isPending || isFormSubmitting,
      [isPending, isFormSubmitting],
    );

    // Image preview lifecycle
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFileError, setImageFileError] = useState<string | null>(null);

    useEffect(() => {
      if (imageValue instanceof File) {
        const url = URL.createObjectURL(imageValue);
        setImagePreview(url);
        return () => URL.revokeObjectURL(url);
      }
      if (typeof imageValue === "string" && imageValue.length > 0) {
        setImagePreview(imageValue);
      } else {
        setImagePreview(null);
      }
    }, [imageValue]);

    const handleFileSelected = useCallback(
      (file: File) => {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          setImageFileError("Chỉ hỗ trợ JPEG, PNG, WebP, SVG.");
          return;
        }
        if (file.size > MAX_FILE_SIZE) {
          setImageFileError(`Kích thước tối đa ${MAX_FILE_SIZE_MB}MB.`);
          return;
        }
        setImageFileError(null);
        setValue("image", file, { shouldValidate: true, shouldDirty: true });
      },
      [setValue],
    );

    const handleImageChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFileSelected(file);
      },
      [handleFileSelected],
    );

    const handleRemoveImage = useCallback(() => {
      setImageFileError(null);
      setValue("image", (isEditing ? null : undefined) as any, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }, [isEditing, setValue]);

    const parentLabel = useMemo(() => {
      if (!currentParentId || currentParentId === "root") return "Thể loại gốc";
      const found = treeGenres?.find((g) => g._id === currentParentId);
      return found?.name ?? "Đã chọn cha";
    }, [currentParentId, treeGenres]);

    const tabErrors = useMemo(() => {
      const keys = Object.keys(errors);
      return {
        info: keys.filter((k) => INFO_FIELDS.has(k)).length,
        design: keys.filter((k) => DESIGN_FIELDS.has(k)).length,
      };
    }, [errors]);

    const tabs: {
      id: StudioTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      errorCount: number;
    }[] = [
      {
        id: "info",
        label: "Thông tin & Phân cấp",
        icon: Layers,
        errorCount: tabErrors.info,
      },
      {
        id: "design",
        label: "Giao diện & Hiển thị",
        icon: Palette,
        errorCount: tabErrors.design,
      },
    ];

    const previewBg = watchGradient || watchColor || GENRE_DEFAULT_COLOR;
    const isDarkMonogramInk = getContrastInk(watchColor || GENRE_DEFAULT_COLOR) === "dark";

    useEffect(() => {
      if (!isOpen) return;
      return acquireScrollLock("genre-modal", { compensateScrollbar: true });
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
              key="genre-modal-backdrop"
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
              key="genre-modal-content"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={MODAL_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="relative z-[101] w-full max-w-5xl bg-background border border-border/70 rounded-2xl shadow-floating flex flex-col max-h-[92vh] overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="genre-modal-title"
            >
              {/* ══════ HEADER ══════ */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/60 bg-card shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 bg-primary/10 rounded-xl text-primary border border-primary/20 shrink-0">
                    {isEditing ? (
                      <Palette className="size-5" aria-hidden="true" />
                    ) : (
                      <Music className="size-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="genre-modal-title"
                      className="font-display text-base sm:text-lg font-extrabold leading-none text-foreground tracking-tight truncate"
                    >
                      {isEditing ? "Cập Nhật Thể Loại" : "Tạo Thể Loại Studio"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {isEditing
                        ? "Chỉnh sửa thông tin, phân cấp, màu sắc và gradient."
                        : "Thiết kế thể loại âm nhạc với bản xem trước trực tiếp."}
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
                      className="text-[10px] font-semibold border-border/60 bg-card gap-1"
                    >
                      <FolderTree className="size-2.5" aria-hidden="true" />
                      {parentLabel}
                    </Badge>
                  </div>

                  {/* Card Preview */}
                  <div className="rounded-2xl border border-border/60 bg-card shadow-raised overflow-hidden">
                    <div
                      className="relative aspect-square bg-media-bg overflow-hidden flex items-center justify-center"
                      style={{ background: previewBg }}
                    >
                      {imagePreview ? (
                        <img
                          src={imagePreview}
                          alt="Xem trước thể loại"
                          className="size-full object-cover"
                        />
                      ) : (
                        <div
                          className={cn(
                            "flex flex-col items-center gap-2 select-none",
                            isDarkMonogramInk
                              ? "text-media-bg/65"
                              : "text-media-fg/65",
                          )}
                        >
                          <Music2 className="size-12 opacity-80" aria-hidden="true" />
                          <span className="font-display font-extrabold text-xl uppercase tracking-wider">
                            {watchName.trim().slice(0, 2) || "TV"}
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-media-bg/85 via-transparent to-media-bg/30" />

                      {isTrending && (
                        <div className="absolute top-3 left-3">
                          <Badge className="text-[10px] font-bold bg-overlay/75 text-warning border border-warning/35 gap-1">
                            <TrendingUp className="size-3" aria-hidden="true" />
                            HOT
                          </Badge>
                        </div>
                      )}

                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-media-fg">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border/50 px-2.5 py-0.5 text-[10px] font-mono uppercase">
                          <span
                            className="size-2.5 rounded-full border border-media-border"
                            style={{ backgroundColor: watchColor }}
                            aria-hidden="true"
                          />
                          {watchColor}
                        </span>
                        <span className="font-mono text-[10px] font-bold bg-overlay/75 px-2 py-0.5 rounded-full border border-media-border/50 tabular-nums">
                          #{watchPriority || 0}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h4 className="font-display font-bold text-[15px] text-foreground truncate">
                        {watchName.trim() || "Tên thể loại"}
                      </h4>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {watchDescription.trim() ||
                          "Mô tả ngắn sẽ xuất hiện trên thẻ và trang chi tiết thể loại."}
                      </p>
                    </div>
                  </div>

                  {/* Hero Mini Banner Preview */}
                  <div className="rounded-xl border border-border/60 overflow-hidden bg-card">
                    <div
                      className="p-3.5 text-media-fg flex flex-col gap-1"
                      style={{ background: previewBg }}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">
                        Banner trang chi tiết
                      </span>
                      <p className="font-display font-extrabold text-base truncate">
                        {watchName.trim() || "Tên thể loại"}
                      </p>
                    </div>
                    <div className="p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Độ ưu tiên</span>
                        <span className="font-mono tabular-nums font-bold text-foreground">
                          {watchPriority || 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Thịnh hành</span>
                        <span
                          className={cn(
                            "font-semibold",
                            isTrending ? "text-warning" : "text-muted-foreground",
                          )}
                        >
                          {isTrending ? "Đang bật" : "Không"}
                        </span>
                      </div>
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
                            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                            {tab.label}
                            {tab.errorCount > 0 && (
                              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-mono font-bold">
                                {tab.errorCount}
                              </span>
                            )}
                            {active && (
                              <motion.span
                                layoutId="genre-studio-tab-indicator"
                                className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-primary"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Form Body */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6">
                    <form
                      id="genre-form"
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-6"
                    >
                      {/* ══ TAB 1: THÔNG TIN & PHÂN CẤP ══ */}
                      <div
                        className={cn(
                          activeTab !== "info" && "hidden",
                          "space-y-6",
                        )}
                      >
                        <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
                          <GenreImageUpload
                            imagePreview={imagePreview}
                            onImageChange={handleImageChange}
                            onFileSelected={handleFileSelected}
                            onRemoveImage={handleRemoveImage}
                            imageFileError={imageFileError}
                            error={errors.image}
                            disabled={isWorking}
                          />

                          <div className="flex-1 w-full space-y-4">
                            {/* Name */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label htmlFor="genre-name" className={LABEL_CLASS}>
                                  <Music className="size-3.5" aria-hidden="true" />
                                  Tên thể loại{" "}
                                  <span className="text-destructive">*</span>
                                </Label>
                                <span
                                  className={cn(
                                    "text-[11px] font-mono tabular-nums",
                                    watchName.length > MAX_NAME_LEN
                                      ? "text-destructive font-bold"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {watchName.length}/{MAX_NAME_LEN}
                                </span>
                              </div>
                              <Input
                                id="genre-name"
                                {...register("name")}
                                maxLength={MAX_NAME_LEN}
                                placeholder="VD: Pop, Ballad, Lofi Chill..."
                                autoComplete="off"
                                className={cn(
                                  "h-11 bg-surface-1/60 border-border/70 rounded-xl text-[15px] font-semibold focus-visible:ring-1 focus-visible:ring-primary",
                                  errors.name &&
                                    "border-destructive focus-visible:ring-destructive",
                                )}
                              />
                              {errors.name && (
                                <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
                                  <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                                  {errors.name.message as string}
                                </p>
                              )}
                            </div>

                            {/* Description */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label htmlFor="genre-description" className={LABEL_CLASS}>
                                  <AlignLeft className="size-3.5" aria-hidden="true" />
                                  Mô tả ngắn
                                </Label>
                                <span
                                  className={cn(
                                    "text-[11px] font-mono tabular-nums",
                                    watchDescription.length > MAX_DESC_LEN
                                      ? "text-destructive font-bold"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {watchDescription.length}/{MAX_DESC_LEN}
                                </span>
                              </div>
                              <Textarea
                                id="genre-description"
                                {...register("description")}
                                rows={3}
                                maxLength={MAX_DESC_LEN}
                                placeholder="Giới thiệu phong cách âm nhạc, cảm xúc của thể loại này..."
                                className={cn(
                                  "resize-none custom-scrollbar bg-surface-1/60 border-border/70 rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-primary",
                                  errors.description &&
                                    "border-destructive focus-visible:ring-destructive",
                                )}
                              />
                              {errors.description && (
                                <p className="text-xs font-medium text-destructive flex items-center gap-1.5">
                                  <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                                  {errors.description.message as string}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Parent Genre Tree Selector */}
                        <div className="space-y-2">
                          <Label className={LABEL_CLASS}>
                            <Layers className="size-3.5" aria-hidden="true" />
                            Thể loại cha (Phân cấp)
                          </Label>
                          <GenreSelector
                            variant="form"
                            excludeIds={genreToEdit ? [genreToEdit._id] : []}
                            singleSelect
                            value={currentParentId}
                            onChange={(id) => {
                              setValue("parentId", id || "root", {
                                shouldDirty: true,
                                shouldValidate: true,
                              });
                            }}
                            maxListHeight={220}
                          />
                        </div>
                      </div>

                      {/* ══ TAB 2: GIAO DIỆN & HIỂN THỊ ══ */}
                      <div className={cn(activeTab !== "design" && "hidden")}>
                        <GenreDesignFields
                          register={register}
                          control={control}
                          setValue={setValue}
                          errors={errors}
                          watchColor={watchColor}
                          watchGradient={watchGradient}
                          watchPriority={watchPriority}
                          watchIsTrending={isTrending}
                        />
                      </div>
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
                    form="genre-form"
                    disabled={isWorking}
                    className="h-10 px-6 rounded-xl font-bold flex-1 sm:flex-none bg-primary text-primary-foreground shadow-brand hover:bg-primary/90"
                  >
                    {isWorking ? (
                      <>
                        <Loader2 className="mr-1.5 size-4 animate-spin" />
                        Đang lưu...
                      </>
                    ) : (
                      <>
                        <Save className="size-4 mr-1.5" />
                        {isEditing ? "Lưu thay đổi" : "Tạo thể loại"}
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

GenreModal.displayName = "GenreModal";
export default GenreModal;
