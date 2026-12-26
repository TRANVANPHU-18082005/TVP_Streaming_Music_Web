import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Disc,
  Tags,
  Globe,
  AlertTriangle,
  Layers,
  Video,
  Sparkles,
  CheckCircle2,
  FileText,
  Info,
  ShieldAlert,
  RotateCcw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { MoodVideoPicker } from "@/features/mood-video/components/MoodVideoPicker";
import {
  BulkTrackUpdateFormValues,
  bulkTrackUpdateFormSchema,
} from "../schemas/track.schema";
import { WaveformBars } from "@/components/MusicVisualizer";

const AlbumSelector = lazy(() =>
  import("@/features/album/components/AlbumSelector").then((m) => ({
    default: m.AlbumSelector,
  })),
);
const GenreSelector = lazy(() =>
  import("@/features/genre/components/GenreSelector").then((m) => ({
    default: m.GenreSelector,
  })),
);

const BULK_TAG_SUGGESTIONS = [
  "pop",
  "ballad",
  "chill",
  "lofi",
  "sad",
  "remix",
  "acoustic",
  "vpop",
] as const;

type BulkTab = "metadata" | "album" | "mood" | "legal";

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onSubmit: (data: BulkTrackUpdateFormValues) => void;
  isPending: boolean;
  initialTab?: BulkTab;
}

interface TriStateOption<T extends boolean | undefined> {
  label: string;
  value: T;
  activeClass: string;
}

function TriStatePills({
  value,
  onChange,
  options,
}: {
  value: boolean | undefined;
  onChange: (next: boolean | undefined) => void;
  options: TriStateOption<boolean | undefined>[];
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-1 border border-border/60">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-9 px-2.5 sm:px-3 rounded-lg text-xs font-bold transition-all",
              active
                ? opt.activeClass
                : "text-muted-foreground hover:text-foreground hover:bg-surface-2",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

const DEFAULT_VALUES: BulkTrackUpdateFormValues = {
  tags: undefined,
  genreIds: undefined,
  isPublic: undefined,
  isExplicit: undefined,
  albumId: undefined,
  moodVideoId: undefined,
  copyright: undefined,
  isrc: undefined,
};

interface PendingChangeChip {
  field: keyof BulkTrackUpdateFormValues;
  label: string;
  tab: BulkTab;
}

export const BulkEditModal: React.FC<BulkEditModalProps> = ({
  isOpen,
  onClose,
  selectedCount,
  onSubmit,
  isPending,
  initialTab = "metadata",
}) => {
  const [activeTab, setActiveTab] = useState<BulkTab>(initialTab);

  const { control, handleSubmit, setValue, watch, reset } =
    useForm<BulkTrackUpdateFormValues>({
      defaultValues: DEFAULT_VALUES,
    });

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      reset(DEFAULT_VALUES);
    }
  }, [isOpen, initialTab, reset]);

  const genreIds = watch("genreIds");
  const tags = watch("tags");
  const isPublic = watch("isPublic");
  const isExplicit = watch("isExplicit");
  const moodVideoId = watch("moodVideoId");
  const albumId = watch("albumId");
  const copyright = watch("copyright");
  const isrc = watch("isrc");

  const pendingChanges = useMemo<PendingChangeChip[]>(() => {
    const chips: PendingChangeChip[] = [];
    if (Array.isArray(genreIds) && genreIds.length > 0) {
      chips.push({
        field: "genreIds",
        label: `Thể loại (${genreIds.length})`,
        tab: "metadata",
      });
    }
    if (Array.isArray(tags) && tags.length > 0) {
      chips.push({
        field: "tags",
        label: `Tags (${tags.length})`,
        tab: "metadata",
      });
    }
    if (isPublic !== undefined) {
      chips.push({
        field: "isPublic",
        label: isPublic ? "Công khai" : "Riêng tư",
        tab: "metadata",
      });
    }
    if (isExplicit !== undefined) {
      chips.push({
        field: "isExplicit",
        label: isExplicit ? "Gắn 18+" : "Phổ thông",
        tab: "metadata",
      });
    }
    if (moodVideoId !== undefined) {
      chips.push({
        field: "moodVideoId",
        label: moodVideoId === null ? "Gỡ video nền" : "Video nền mới",
        tab: "mood",
      });
    }
    if (albumId !== undefined) {
      chips.push({
        field: "albumId",
        label: albumId === null ? "Gỡ khỏi album" : "Album mới",
        tab: "album",
      });
    }
    if (typeof copyright === "string" && copyright.trim() !== "") {
      chips.push({
        field: "copyright",
        label: "Bản quyền",
        tab: "legal",
      });
    }
    if (typeof isrc === "string" && isrc.trim() !== "") {
      chips.push({
        field: "isrc",
        label: `ISRC: ${isrc.trim()}`,
        tab: "legal",
      });
    }
    return chips;
  }, [genreIds, tags, isPublic, isExplicit, moodVideoId, albumId, copyright, isrc]);

  const tabCounts = useMemo(() => {
    const counts: Record<BulkTab, number> = {
      metadata: 0,
      mood: 0,
      album: 0,
      legal: 0,
    };
    for (const c of pendingChanges) counts[c.tab] += 1;
    return counts;
  }, [pendingChanges]);

  const handleCleanSubmit = handleSubmit((rawValues) => {
    const cleaned: Record<string, unknown> = {};

    Object.entries(rawValues).forEach(([key, val]) => {
      if (val === undefined) return;
      if (Array.isArray(val) && val.length === 0) return;
      if (typeof val === "string") {
        const trimmed = key === "isrc" ? val.trim().toUpperCase() : val.trim();
        if (trimmed === "") return;
        cleaned[key] = trimmed;
        return;
      }
      cleaned[key] = val;
    });

    const parsed = bulkTrackUpdateFormSchema.safeParse(cleaned);
    if (!parsed.success) {
      const msg =
        parsed.error.issues[0]?.message ||
        "Vui lòng chọn ít nhất một thông tin để cập nhật";
      toast.info(msg);
      return;
    }

    onSubmit(parsed.data);
  });

  const moodStatusLabel =
    moodVideoId === undefined
      ? "Giữ nguyên video nền hiện tại"
      : moodVideoId === null
        ? "Gỡ video nền (chuyển về AI tự động)"
        : "Đã chọn video nền cụ thể để áp dụng";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !isPending && !open && onClose()}
    >
      <DialogContent className="w-[95vw] sm:max-w-[780px] max-h-[90dvh] flex flex-col gap-0 p-0 overflow-hidden bg-background border-border/70 shadow-floating rounded-2xl z-[100]">
        {/* HEADER */}
        <DialogHeader className="px-6 py-4 border-b border-border/60 bg-card shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-xl text-primary border border-primary/20 shrink-0">
              <Layers className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5 text-left">
              <DialogTitle className="font-display text-lg sm:text-xl font-extrabold text-foreground">
                Chỉnh sửa hàng loạt
              </DialogTitle>
              <DialogDescription className="text-muted-foreground font-medium flex items-center gap-1.5 text-xs sm:text-sm">
                Áp dụng thay đổi cho
                <span className="text-primary font-bold px-2 py-0.5 bg-primary/10 rounded-full border border-primary/25 text-xs font-mono tabular-nums">
                  {selectedCount} bài hát
                </span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleCleanSubmit}
          className="flex flex-col flex-1 min-h-0"
        >
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as BulkTab)}
            className="flex flex-col flex-1 min-h-0"
          >
            {/* TABS LIST */}
            <div className="px-5 pt-4 pb-2 shrink-0">
              <TabsList className="grid w-full grid-cols-4 bg-surface-1 border border-border/60 h-11 p-1 rounded-xl">
                {(
                  [
                    { id: "metadata", label: "Metadata", Icon: Tags },
                    { id: "mood", label: "Video nền", Icon: Video },
                    { id: "album", label: "Album", Icon: Disc },
                    { id: "legal", label: "Bản quyền", Icon: FileText },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const count = tabCounts[id];
                  return (
                    <TabsTrigger
                      key={id}
                      value={id}
                      className="gap-1.5 text-xs font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm rounded-lg transition-all"
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                      {count > 0 && (
                        <span
                          className={cn(
                            "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono font-bold leading-none shrink-0",
                            activeTab === id
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-primary/15 text-primary",
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            {/* SCROLLABLE CONTENT */}
            <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-3">
              {/* --- TAB: METADATA --- */}
              <TabsContent
                value="metadata"
                className="space-y-5 mt-0 animate-fade-up animation-fill-both outline-none"
              >
                {/* Genre */}
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Cập nhật thể loại
                  </Label>
                  <div className="bg-surface-1/60 p-2 border border-border/70 rounded-xl focus-within:border-primary/60 transition-colors">
                    <Controller
                      control={control}
                      name="genreIds"
                      render={({ field }) => (
                        <Suspense fallback={<WaveformBars active />}>
                          <GenreSelector
                            value={field.value || []}
                            onChange={(ids) =>
                              field.onChange(ids.length > 0 ? ids : undefined)
                            }
                            className="border-none"
                          />
                        </Suspense>
                      )}
                    />
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-warning/10 border border-warning/25 text-warning">
                    <AlertTriangle className="size-4 shrink-0" />
                    <p className="text-xs font-medium leading-tight">
                      Sẽ <strong>thay thế</strong> toàn bộ thể loại cũ của các
                      bài hát đã chọn.
                    </p>
                  </div>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Cập nhật thẻ cảm xúc (Tags)
                  </Label>
                  <Controller
                    control={control}
                    name="tags"
                    render={({ field }) => (
                      <TagInput
                        value={field.value || []}
                        onChange={(nextTags) =>
                          field.onChange(
                            nextTags.length > 0 ? nextTags : undefined,
                          )
                        }
                        suggestions={BULK_TAG_SUGGESTIONS}
                        lowercase
                        placeholder="Nhập thẻ mới rồi nhấn Enter..."
                      />
                    )}
                  />
                </div>

                {/* Visibility 3-state */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-2 p-4 rounded-2xl border border-border/60 bg-card">
                    <div className="flex items-center gap-2">
                      <Globe className="size-4 text-primary" />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Hiển thị
                      </span>
                    </div>
                    <TriStatePills
                      value={isPublic}
                      onChange={(val) =>
                        setValue("isPublic", val, { shouldDirty: true })
                      }
                      options={[
                        {
                          label: "Giữ nguyên",
                          value: undefined,
                          activeClass:
                            "bg-background text-foreground shadow-sm border border-border/70",
                        },
                        {
                          label: "Công khai",
                          value: true,
                          activeClass:
                            "bg-success/15 text-success border border-success/35",
                        },
                        {
                          label: "Riêng tư",
                          value: false,
                          activeClass:
                            "bg-warning/15 text-warning border border-warning/35",
                        },
                      ]}
                    />
                  </div>

                  <div className="space-y-2 p-4 rounded-2xl border border-border/60 bg-card">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="size-4 text-warning" />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Nội dung 18+
                      </span>
                    </div>
                    <TriStatePills
                      value={isExplicit}
                      onChange={(val) =>
                        setValue("isExplicit", val, { shouldDirty: true })
                      }
                      options={[
                        {
                          label: "Giữ nguyên",
                          value: undefined,
                          activeClass:
                            "bg-background text-foreground shadow-sm border border-border/70",
                        },
                        {
                          label: "Phổ thông",
                          value: false,
                          activeClass:
                            "bg-success/15 text-success border border-success/35",
                        },
                        {
                          label: "Gắn 18+",
                          value: true,
                          activeClass:
                            "bg-destructive/15 text-destructive border border-destructive/35",
                        },
                      ]}
                    />
                  </div>
                </div>
              </TabsContent>

              {/* --- TAB: MOOD VIDEO --- */}
              <TabsContent
                value="mood"
                className="space-y-4 mt-0 animate-fade-up animation-fill-both outline-none"
              >
                <div className="rounded-2xl border border-border/60 bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Trạng thái thay đổi
                      </p>
                      <p
                        className={cn(
                          "text-xs font-medium mt-0.5",
                          moodVideoId === undefined
                            ? "text-muted-foreground"
                            : moodVideoId === null
                              ? "text-warning"
                              : "text-success",
                        )}
                      >
                        {moodStatusLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        moodVideoId === undefined ? "secondary" : "outline"
                      }
                      onClick={() =>
                        setValue("moodVideoId", undefined, {
                          shouldDirty: true,
                        })
                      }
                      className="h-8 rounded-lg text-xs font-semibold"
                    >
                      <RotateCcw className="size-3.5 mr-1" />
                      Giữ nguyên
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={moodVideoId === null ? "destructive" : "outline"}
                      onClick={() =>
                        setValue("moodVideoId", null, { shouldDirty: true })
                      }
                      className="h-8 rounded-lg text-xs font-semibold"
                    >
                      Gỡ về Tự động
                    </Button>
                  </div>
                </div>

                <Controller
                  name="moodVideoId"
                  control={control}
                  render={({ field }) => (
                    <MoodVideoPicker
                      value={field.value ?? null}
                      onChange={(id) =>
                        field.onChange(id === null ? undefined : id)
                      }
                    />
                  )}
                />
              </TabsContent>

              {/* --- TAB: ALBUM --- */}
              <TabsContent
                value="album"
                className="space-y-4 mt-0 animate-fade-up animation-fill-both outline-none"
              >
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Gán vào Album
                  </Label>
                  <div className="p-2 bg-surface-1/60 border border-border/70 rounded-xl focus-within:border-primary/60 transition-colors">
                    <Controller
                      control={control}
                      name="albumId"
                      render={({ field }) => (
                        <Suspense fallback={<WaveformBars active />}>
                          <AlbumSelector
                            value={field.value || ""}
                            onChange={(val) =>
                              field.onChange(val ? val : undefined)
                            }
                          />
                        </Suspense>
                      )}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">
                      {albumId === undefined
                        ? "Giữ nguyên album hiện tại"
                        : albumId === null
                          ? "Sẽ gỡ các bài hát khỏi album hiện tại"
                          : "Sẽ chuyển các bài hát sang album đã chọn"}
                    </span>
                    <div className="flex items-center gap-2">
                      {albumId !== undefined && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() =>
                            setValue("albumId", undefined, {
                              shouldDirty: true,
                            })
                          }
                        >
                          Giữ nguyên
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive font-bold h-7 text-xs"
                        onClick={() =>
                          setValue("albumId", null, { shouldDirty: true })
                        }
                      >
                        Gỡ khỏi album
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-info/10 border border-info/25 text-info text-xs font-medium leading-relaxed flex gap-3 items-start">
                  <Disc className="size-4 shrink-0 mt-0.5" />
                  <p>
                    Các bài hát sẽ được di chuyển vào Album mới. Lưu ý: số thứ
                    tự bài (Track Number) có thể cần sắp xếp lại thủ công.
                  </p>
                </div>
              </TabsContent>

              {/* --- TAB: LEGAL --- */}
              <TabsContent
                value="legal"
                className="space-y-5 mt-0 animate-fade-up animation-fill-both outline-none"
              >
                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Thông tin bản quyền
                  </Label>
                  <Controller
                    control={control}
                    name="copyright"
                    render={({ field }) => (
                      <Textarea
                        {...field}
                        value={field.value || ""}
                        onChange={(e) =>
                          field.onChange(e.target.value || undefined)
                        }
                        placeholder="© 2026 Tên nghệ sĩ. Bảo lưu mọi quyền."
                        className="min-h-[96px] bg-surface-1/60 border-border/70 rounded-xl resize-none"
                      />
                    )}
                  />
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-warning/10 border border-warning/25 text-warning">
                    <AlertTriangle className="size-4 shrink-0" />
                    <p className="text-xs font-medium leading-tight">
                      Sẽ <strong>thay thế</strong> thông tin bản quyền cũ nếu
                      được nhập.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Mã ISRC
                  </Label>
                  <Controller
                    control={control}
                    name="isrc"
                    render={({ field }) => (
                      <Input
                        {...field}
                        value={field.value || ""}
                        onChange={(e) =>
                          field.onChange(
                            e.target.value.toUpperCase().trim() || undefined,
                          )
                        }
                        placeholder="USRC17607839"
                        className="h-11 bg-surface-1/60 border-border/70 rounded-xl font-mono uppercase"
                      />
                    )}
                  />
                  <div className="flex items-start gap-1.5 text-muted-foreground px-0.5">
                    <Info
                      className="size-3.5 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="text-[11px] leading-relaxed">
                      Mã định danh bản ghi quốc tế (tự động chuyển chữ hoa, ví
                      dụ: USRC17607839).
                    </p>
                  </div>
                </div>
              </TabsContent>
            </div>

            {/* PENDING CHANGES SUMMARY STRIP */}
            {pendingChanges.length > 0 && (
              <div className="px-5 py-2.5 border-t border-border/50 bg-surface-1/60 shrink-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Sắp cập nhật ({pendingChanges.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => reset(DEFAULT_VALUES)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <RotateCcw className="size-3" />
                    Đặt lại
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pendingChanges.map((chip) => (
                    <span
                      key={chip.field}
                      className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary border border-primary/25 px-2.5 py-0.5 text-[11px] font-semibold"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveTab(chip.tab)}
                        className="hover:underline"
                      >
                        {chip.label}
                      </button>
                      <button
                        type="button"
                        aria-label={`Bỏ thay đổi ${chip.label}`}
                        onClick={() =>
                          setValue(chip.field, undefined, { shouldDirty: true })
                        }
                        className="rounded-full hover:bg-primary/20 p-0.5 transition-colors"
                      >
                        <X className="size-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* FOOTER */}
            <DialogFooter className="px-6 py-4 border-t border-border/60 bg-card gap-2.5 shrink-0 flex-col-reverse sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isPending}
                className="font-bold rounded-xl w-full sm:w-auto h-10"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                disabled={isPending || pendingChanges.length === 0}
                className="font-bold rounded-xl shadow-brand px-6 w-full sm:w-auto h-10 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isPending ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 size-4" />
                )}
                {pendingChanges.length > 0
                  ? `Lưu ${pendingChanges.length} thay đổi`
                  : "Lưu thay đổi"}
              </Button>
            </DialogFooter>
          </Tabs>
        </form>
      </DialogContent>
    </Dialog>
  );
};
export default BulkEditModal;
