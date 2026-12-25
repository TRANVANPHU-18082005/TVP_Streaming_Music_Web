import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { FieldErrors } from "react-hook-form";
import {
  X,
  Save,
  Loader2,
  Disc3,
  Globe,
  Lock,
  Tag,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import { buildPalette } from "@/utils/color";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAlbumForm } from "@/features/album/hooks/useAlbumForm";
import { ALBUM_DEFAULT_THEME_COLOR } from "@/features/album/utils/formMapper";
import CoverUpload from "./CoverUpload";
import GeneralInfoSection from "./GeneralInfoSection";
import RelationSection from "./RelationSection";
import LegalInfoSection from "./LegalInfoSection";
import { IAlbum } from "../../types";

type AlbumTab = "info" | "tags";

const TAB_ORDER: AlbumTab[] = ["info", "tags"];

const TAB_META: Record<
  AlbumTab,
  { label: string; description: string; icon: React.ElementType }
> = {
  info: {
    label: "Thông tin & Ảnh bìa",
    description: "Tạo nhanh trong 1 bước",
    icon: Disc3,
  },
  tags: {
    label: "Thẻ & Khám phá",
    description: "Gắn từ khóa tìm kiếm",
    icon: Tag,
  },
};

const FIELD_TAB_MAP: Record<string, AlbumTab> = {
  title: "info",
  type: "info",
  releaseDate: "info",
  isPublic: "info",
  themeColor: "info",
  description: "info",
  coverImage: "info",
  artist: "info",
  tags: "tags",
};

const TYPE_LABELS: Record<string, string> = {
  album: "Album",
  single: "Single",
  ep: "EP",
  compilation: "Tuyển tập",
};

function countErrorsByTab(errors: FieldErrors): Record<AlbumTab, number> {
  const counts: Record<AlbumTab, number> = { info: 0, tags: 0 };
  for (const key of Object.keys(errors)) {
    const tab = FIELD_TAB_MAP[key];
    if (tab) counts[tab] += 1;
  }
  return counts;
}

interface AlbumLivePreviewProps {
  title: string;
  type: string;
  releaseDate: string;
  isPublic: boolean;
  themeColor: string;
  coverValue: unknown;
  tagsCount: number;
}

const AlbumLivePreview: React.FC<AlbumLivePreviewProps> = ({
  title,
  type,
  releaseDate,
  isPublic,
  themeColor,
  coverValue,
  tagsCount,
}) => {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (coverValue instanceof File) {
      const url = URL.createObjectURL(coverValue);
      setCoverUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setCoverUrl(typeof coverValue === "string" && coverValue ? coverValue : null);
  }, [coverValue]);

  const palette = useMemo(
    () => buildPalette(themeColor || ALBUM_DEFAULT_THEME_COLOR),
    [themeColor],
  );
  const year = releaseDate ? releaseDate.slice(0, 4) : new Date().getFullYear();

  return (
    <div className="rounded-2xl overflow-hidden border border-border/60 bg-card shadow-raised p-3 space-y-3">
      <div
        className="relative aspect-square rounded-xl overflow-hidden bg-surface-2 flex items-center justify-center"
        style={{ boxShadow: `0 8px 24px -8px ${palette.r(0.45)}` }}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={title || "Đĩa nhạc mới"}
            className="size-full object-cover"
          />
        ) : (
          <div
            className="size-full flex items-center justify-center"
            style={{ background: palette.heroGradient }}
          >
            <Disc3 className="size-12 text-foreground/45" aria-hidden="true" />
          </div>
        )}
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-media-bg/70 border border-media-border/20 text-media-fg backdrop-blur-sm">
          <Sparkles className="size-2.5" aria-hidden="true" />
          Xem trước
        </span>
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-media-bg/70 border border-media-border/20 text-media-fg backdrop-blur-sm">
          {TYPE_LABELS[type] || "Album"}
        </span>
      </div>

      <div className="space-y-1 px-0.5">
        <p className="font-display font-bold text-sm text-foreground truncate">
          {title.trim() || "Tên đĩa nhạc"}
        </p>
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="font-mono tabular-nums">{year}</span>
          <span
            className={cn(
              "inline-flex items-center gap-1 font-semibold",
              isPublic ? "text-success" : "text-warning",
            )}
          >
            {isPublic ? (
              <Globe className="size-3" aria-hidden="true" />
            ) : (
              <Lock className="size-3" aria-hidden="true" />
            )}
            {isPublic ? "Công khai" : "Riêng tư"}
          </span>
        </div>
        <div className="pt-2 border-t border-border/50 text-[10px] font-mono tabular-nums text-muted-foreground">
          {tagsCount} / 10 thẻ tìm kiếm
        </div>
      </div>
    </div>
  );
};

interface AlbumModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumToEdit?: IAlbum | null;
  onSubmit: (data: FormData) => Promise<void>;
  isPending: boolean;
}

const AlbumModal: React.FC<AlbumModalProps> = ({
  isOpen,
  onClose,
  albumToEdit,
  onSubmit,
  isPending,
}) => {
  const [activeTab, setActiveTab] = useState<AlbumTab>("info");

  const handleInvalid = (errors: FieldErrors) => {
    const firstKey = Object.keys(errors)[0];
    const target = firstKey ? FIELD_TAB_MAP[firstKey] : undefined;
    if (target) setActiveTab(target);
  };

  const { form, handleSubmit, isSubmitting, isDirty } = useAlbumForm(
    albumToEdit
      ? {
          mode: "edit",
          albumToEdit,
          onSubmit,
          onInvalid: handleInvalid,
        }
      : {
          mode: "create",
          onSubmit,
          onInvalid: handleInvalid,
        },
  );

  const isPublic = Boolean(form.watch("isPublic"));
  const isBusy = isPending || isSubmitting;

  useEffect(() => {
    if (isOpen) setActiveTab("info");
  }, [isOpen, albumToEdit?._id]);

  useEffect(() => {
    if (!isOpen) return;
    const releaseLock = acquireScrollLock("album-modal", {
      compensateScrollbar: true,
    });

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) onClose();
    };
    document.addEventListener("keydown", handler);

    return () => {
      releaseLock();
      document.removeEventListener("keydown", handler);
    };
  }, [isOpen, isBusy, onClose]);

  const errorCounts = countErrorsByTab(form.formState.errors);
  const currentTabIndex = TAB_ORDER.indexOf(activeTab);

  const watchedTitle = form.watch("title") || "";
  const watchedType = form.watch("type") || "album";
  const watchedReleaseDate = form.watch("releaseDate") || "";
  const watchedThemeColor = form.watch("themeColor") || ALBUM_DEFAULT_THEME_COLOR;
  const watchedCover = form.watch("coverImage");
  const watchedTags = form.watch("tags") || [];

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-2 sm:p-5">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-overlay/75 backdrop-blur-sm"
            onClick={!isBusy ? onClose : undefined}
          />

          <motion.div
            key="album-modal-content"
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.99, y: 6 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl bg-card border border-border/70 shadow-floating flex flex-col max-h-[94dvh] rounded-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label={
              albumToEdit ? "Chỉnh sửa thông tin đĩa nhạc" : "Phát hành đĩa nhạc mới"
            }
          >
            {/* Header */}
            <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-border/60 bg-card flex justify-between items-center gap-3 z-20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary shrink-0">
                  <Disc3 className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base sm:text-lg font-bold leading-tight text-foreground truncate">
                      {albumToEdit
                        ? "Chỉnh sửa đĩa nhạc"
                        : "Phát hành đĩa nhạc mới"}
                    </h3>
                    {isDirty && (
                      <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-warning/15 text-warning border border-warning/30 shrink-0">
                        Chưa lưu
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {albumToEdit
                      ? `Đang sửa: ${albumToEdit.title}`
                      : "Hoàn tất ảnh bìa và thông tin cơ bản để phát hành ngay."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    form.setValue("isPublic", !isPublic, { shouldDirty: true })
                  }
                  className={cn(
                    "hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all cursor-pointer select-none font-bold text-[11px] uppercase tracking-wider",
                    isPublic
                      ? "bg-success/12 border-success/30 text-success"
                      : "bg-warning/12 border-warning/30 text-warning",
                  )}
                >
                  {isPublic ? (
                    <Globe className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="size-3.5" aria-hidden="true" />
                  )}
                  {isPublic ? "Công khai" : "Riêng tư"}
                </button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  disabled={isBusy}
                  aria-label="Đóng cửa sổ"
                  className="size-9 rounded-full hover:bg-surface-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Mobile horizontal tabs */}
            <div className="lg:hidden shrink-0 flex gap-1.5 px-4 py-2.5 border-b border-border/60 bg-surface-1/60 overflow-x-auto no-scrollbar">
              {TAB_ORDER.map((tabId) => {
                const meta = TAB_META[tabId];
                const Icon = meta.icon;
                const active = activeTab === tabId;
                const errCount = errorCounts[tabId];
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setActiveTab(tabId)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all shrink-0",
                      active
                        ? "bg-primary text-primary-foreground border-primary shadow-raised"
                        : "bg-card text-muted-foreground border-border/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    {meta.label}
                    {errCount > 0 && (
                      <span
                        className={cn(
                          "inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-mono tabular-nums font-bold",
                          active
                            ? "bg-primary-foreground text-primary"
                            : "bg-destructive text-destructive-foreground",
                        )}
                      >
                        {errCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 2-Column Studio Body */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[260px_1fr] overflow-hidden">
              <aside className="hidden lg:flex flex-col gap-5 p-5 border-r border-border/60 bg-surface-1/50 overflow-y-auto custom-scrollbar">
                <AlbumLivePreview
                  title={watchedTitle}
                  type={watchedType}
                  releaseDate={watchedReleaseDate}
                  isPublic={isPublic}
                  themeColor={watchedThemeColor}
                  coverValue={watchedCover}
                  tagsCount={watchedTags.length}
                />

                <nav aria-label="Các mục đĩa nhạc" className="space-y-1.5">
                  {TAB_ORDER.map((tabId) => {
                    const meta = TAB_META[tabId];
                    const Icon = meta.icon;
                    const active = activeTab === tabId;
                    const errCount = errorCounts[tabId];
                    return (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => setActiveTab(tabId)}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left border transition-all",
                          active
                            ? "bg-primary/10 border-primary/30 text-primary shadow-raised"
                            : "bg-transparent border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                        )}
                      >
                        <div
                          className={cn(
                            "size-8 rounded-lg flex items-center justify-center shrink-0",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-surface-2 text-muted-foreground",
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p
                            className={cn(
                              "text-xs font-bold truncate",
                              active ? "text-primary" : "text-foreground",
                            )}
                          >
                            {meta.label}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {meta.description}
                          </p>
                        </div>
                        {errCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full text-[10px] font-mono tabular-nums font-bold bg-destructive text-destructive-foreground shrink-0">
                            {errCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Form Area */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background/60 custom-scrollbar">
                <Form {...form}>
                  <form
                    id="album-form"
                    onSubmit={handleSubmit}
                    className="max-w-3xl mx-auto space-y-6 pb-4"
                  >
                    <div
                      className={cn(
                        activeTab !== "info" && "hidden",
                        "grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6",
                      )}
                    >
                      <div className="space-y-5">
                        <CoverUpload
                          form={form}
                          isEditMode={Boolean(albumToEdit)}
                        />
                        <RelationSection form={form} />
                      </div>
                      <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                        <GeneralInfoSection form={form} />
                      </div>
                    </div>

                    <div className={cn(activeTab !== "tags" && "hidden")}>
                      <div className="bg-card border border-border/60 rounded-2xl p-4 sm:p-5 shadow-raised">
                        <LegalInfoSection form={form} />
                      </div>
                    </div>
                  </form>
                </Form>
              </div>
            </div>

            {/* Footer */}
            <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-border/60 bg-card flex items-center justify-between gap-3 z-20">
              <div className="flex items-center gap-2">
                {currentTabIndex > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveTab(TAB_ORDER[currentTabIndex - 1])}
                    disabled={isBusy}
                    className="h-9 px-3 rounded-lg text-xs font-semibold border-border/60"
                  >
                    <ChevronLeft className="size-4 mr-1" aria-hidden="true" />
                    Quay lại
                  </Button>
                )}
                {currentTabIndex < TAB_ORDER.length - 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveTab(TAB_ORDER[currentTabIndex + 1])}
                    disabled={isBusy}
                    className="h-9 px-3 rounded-lg text-xs font-semibold border-border/60"
                  >
                    Thẻ tìm kiếm
                    <ChevronRight className="size-4 ml-1" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={onClose}
                  disabled={isBusy}
                  className="font-semibold text-muted-foreground hover:text-foreground h-10 px-4 sm:px-5 rounded-xl"
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  form="album-form"
                  disabled={isBusy}
                  className="h-10 px-5 sm:px-7 rounded-xl font-bold text-sm shadow-brand transition-all"
                >
                  {isBusy ? (
                    <Loader2 className="size-4 animate-spin mr-2" aria-hidden="true" />
                  ) : (
                    <Save className="size-4 mr-2" aria-hidden="true" />
                  )}
                  {albumToEdit ? "Lưu thay đổi" : "Phát hành"}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default AlbumModal;
