import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import {
  CheckCircle2,
  Clock,
  Edit2,
  ListMusic,
  Loader2,
  Mic2,
  Music2,
  Play,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import Pagination from "@/utils/pagination";
import { cn } from "@/lib/utils";
import { useMyRecordings } from "../hooks/useKaraokeQueries";
import {
  useDeleteRecording,
  useSubmitForReview,
  useUpdateRecording,
} from "../hooks/useKaraokeMutations";
import { formatClock, mixFromRecording, readApiError } from "../utils/mixSync";
import type { IKaraokeRecording, KaraokeRecordingStatus } from "../types";
import { KaraokeOffsetSlider, KaraokeVolumeSlider } from "./KaraokeMixControls";
import { KaraokePlaybackModal } from "./KaraokePlaybackModal";

type StatusFilter = "all" | KaraokeRecordingStatus;

const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "uploaded", label: "Bản nháp" },
  { id: "pending_review", label: "Chờ duyệt" },
  { id: "approved", label: "Đã duyệt" },
  { id: "rejected", label: "Từ chối" },
];

export const KaraokeMyRecordings = ({
  onGoToStudio,
}: {
  onGoToStudio?: () => void;
}) => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [playingRec, setPlayingRec] = useState<IKaraokeRecording | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IKaraokeRecording | null>(null);
  const [editTarget, setEditTarget] = useState<IKaraokeRecording | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editBacking, setEditBacking] = useState(100);
  const [editVoice, setEditVoice] = useState(100);
  const [editOffset, setEditOffset] = useState(0);

  const submitReview = useSubmitForReview();
  const deleteRecording = useDeleteRecording();
  const updateRecording = useUpdateRecording();

  const { data, isLoading, isError, error, refetch } = useMyRecordings({
    page,
    limit: 10,
    sort: "newest",
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const openEditDialog = (rec: IKaraokeRecording) => {
    const mix = mixFromRecording(rec);
    setEditTarget(rec);
    setEditTitle(rec.title);
    setEditDescription(rec.description || "");
    setEditBacking(mix.backingVolume);
    setEditVoice(mix.voiceVolume);
    setEditOffset(mix.syncOffsetMs);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editTitle.trim()) return;
    try {
      await updateRecording.mutateAsync({
        id: editTarget._id,
        payload: {
          title: editTitle.trim(),
          description: editDescription,
          backingVolume: Math.round(editBacking),
          voiceVolume: Math.round(editVoice),
          syncOffsetMs: editOffset,
        },
      });
      toast.success("Đã cập nhật bản nháp");
      setEditTarget(null);
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không thể cập nhật bản nháp"));
    }
  };

  const handleSubmit = async (id: string) => {
    setSubmittingId(id);
    try {
      await submitReview.mutateAsync(id);
      toast.success("Đã gửi duyệt cho Admin");
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không gửi duyệt được"));
    } finally {
      setSubmittingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRecording.mutateAsync(deleteTarget._id);
      toast.success("Đã xóa bản thu");
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(readApiError(err, "Lỗi khi xóa bản thu"));
    }
  };

  const recordings = data?.data?.data || [];
  const meta = data?.data?.meta;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground md:text-2xl">
            <ListMusic className="size-5 text-primary md:size-6" /> Bản thu của tôi
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Chỉnh trộn âm, gửi duyệt hoặc theo dõi trạng thái các bản thu đã lưu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatusFilter(opt.id);
                setPage(1);
              }}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                statusFilter === opt.id
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/70 bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="skeleton h-32 rounded-3xl border border-border/50" />
          ))}
        </div>
      ) : isError ? (
        <div className="py-12">
          <QueryErrorResult error={error} onRetry={() => void refetch()} size="md" />
        </div>
      ) : !recordings.length ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/70 bg-surface-1/50 px-6 py-16 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/12 text-primary">
            <Music2 className="size-7" />
          </div>
          <p className="font-display text-lg font-bold text-foreground">
            {statusFilter === "all"
              ? "Bạn chưa có bản thu nào"
              : "Không có bản thu ở trạng thái này"}
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm">
            {statusFilter === "all"
              ? "Hãy vào phòng thu và tạo bản thu karaoke đầu tiên của bạn!"
              : "Chọn bộ lọc khác để xem các bản thu còn lại."}
          </p>
          {statusFilter === "all" && onGoToStudio ? (
            <Button
              type="button"
              onClick={onGoToStudio}
              className="mt-5 gap-2 rounded-full px-6 shadow-brand"
            >
              <Mic2 className="size-4" /> Vào phòng thu
            </Button>
          ) : (
            statusFilter !== "all" && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setStatusFilter("all");
                  setPage(1);
                }}
                className="mt-5 rounded-full px-5"
              >
                Xem tất cả
              </Button>
            )
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recordings.map((rec: IKaraokeRecording) => (
            <article
              key={rec._id}
              className="group flex flex-col gap-4 rounded-3xl border border-border/70 bg-surface-1/80 p-4 shadow-raised transition-all duration-300 hover:border-primary/40 hover:shadow-floating sm:flex-row"
            >
              <button
                type="button"
                onClick={() => setPlayingRec(rec)}
                aria-label={`Nghe ${rec.title}`}
                className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-media-bg sm:w-40 md:w-44"
              >
                <ImageWithFallback
                  src={
                    rec.youtubeThumbnail ||
                    `https://img.youtube.com/vi/${rec.youtubeVideoId}/hqdefault.jpg`
                  }
                  alt={rec.youtubeTitle}
                  className="size-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
                />
                <span className="absolute inset-0 m-auto flex size-10 items-center justify-center rounded-full bg-primary/95 text-primary-foreground shadow-brand opacity-0 scale-75 transition-all group-hover:opacity-100 group-hover:scale-100">
                  <Play className="ml-0.5 size-4 fill-current" />
                </span>
                <span className="absolute bottom-1.5 right-1.5 rounded-full border border-media-border/15 bg-media-bg/80 px-2 py-0.5 font-mono tabular-nums text-[10px] font-semibold text-media-fg">
                  {formatClock(rec.audioDuration)}
                </span>
              </button>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3
                      onClick={() => setPlayingRec(rec)}
                      title={rec.title}
                      className="line-clamp-1 cursor-pointer font-display text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base"
                    >
                      {rec.title}
                    </h3>
                    <p
                      title={rec.youtubeTitle}
                      className="mt-0.5 line-clamp-1 text-xs text-muted-foreground"
                    >
                      Beat: {rec.youtubeTitle}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {rec.status === "uploaded" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Chỉnh sửa bản nháp"
                        onClick={() => openEditDialog(rec)}
                        className="size-8 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Edit2 className="size-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Xóa bản thu"
                      onClick={() => setDeleteTarget(rec)}
                      className="size-8 rounded-full text-muted-foreground hover:bg-destructive/12 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-muted-foreground">
                    <Clock className="size-3" />
                    {format(new Date(rec.createdAt), "dd/MM/yyyy", { locale: vi })}
                  </span>

                  <StatusBadge status={rec.status} />

                  {rec.status === "uploaded" && (
                    <Button
                      type="button"
                      size="sm"
                      className="ml-auto h-7 gap-1.5 rounded-full px-3 text-[11px] font-semibold shadow-sm"
                      disabled={submittingId === rec._id}
                      onClick={() => void handleSubmit(rec._id)}
                    >
                      {submittingId === rec._id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Send className="size-3" />
                      )}
                      Gửi duyệt
                    </Button>
                  )}

                  {rec.status === "rejected" && rec.rejectionReason && (
                    <p
                      title={rec.rejectionReason}
                      className="w-full rounded-xl border border-destructive/25 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive line-clamp-2"
                    >
                      Lý do: {rec.rejectionReason}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex justify-center pt-2">
          <Pagination
            currentPage={page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
            totalItems={meta.total || meta.totalItems || 0}
            pageSize={meta.limit || meta.pageSize || 10}
          />
        </div>
      )}

      {playingRec && (
        <KaraokePlaybackModal recording={playingRec} onClose={() => setPlayingRec(null)} />
      )}

      {/* Quick Edit Draft Dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display">Chỉnh sửa bản nháp</DialogTitle>
            <DialogDescription>
              Điều chỉnh thông tin và thông số trộn âm mà không cần thu lại.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-rec-title" className="text-xs font-semibold">
                Tên bản thu
              </Label>
              <Input
                id="edit-rec-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                className="rounded-xl bg-surface-1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-rec-desc" className="text-xs font-semibold">
                Mô tả
              </Label>
              <Textarea
                id="edit-rec-desc"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={2}
                className="resize-none rounded-xl bg-surface-1"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/65 bg-surface-1/75 p-3">
                <KaraokeVolumeSlider
                  label="Nhạc nền"
                  value={editBacking}
                  onChange={setEditBacking}
                />
              </div>
              <div className="rounded-2xl border border-border/65 bg-surface-1/75 p-3">
                <KaraokeVolumeSlider
                  label="Giọng bản thu"
                  value={editVoice}
                  onChange={setEditVoice}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-border/65 bg-surface-1/75 p-3">
              <KaraokeOffsetSlider value={editOffset} onChange={setEditOffset} />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                className="rounded-full"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={updateRecording.isPending}
                className="gap-2 rounded-full shadow-brand"
              >
                {updateRecording.isPending && <Loader2 className="size-4 animate-spin" />}
                Lưu thay đổi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Xóa bản thu?</AlertDialogTitle>
            <AlertDialogDescription>
              Bản thu “{deleteTarget?.title}” sẽ bị xóa vĩnh viễn và không thể khôi phục.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDelete()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  switch (status) {
    case "uploaded":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          <Clock className="size-3" /> Bản nháp
        </span>
      );
    case "pending_review":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning/12 px-2.5 py-0.5 text-[11px] font-semibold text-warning">
          <Clock className="size-3" /> Chờ duyệt
        </span>
      );
    case "approved":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/12 px-2.5 py-0.5 text-[11px] font-semibold text-success">
          <CheckCircle2 className="size-3" /> Đã duyệt
        </span>
      );
    case "rejected":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/12 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
          <XCircle className="size-3" /> Từ chối
        </span>
      );
    default:
      return null;
  }
};
