import { useState } from "react";
import { format } from "date-fns";
import {
  CheckCircle,
  Clock,
  Loader2,
  MessageSquareText,
  PlayCircle,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QueryErrorResult } from "@/components/ui/QueryState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useDebounce } from "@/hooks/useDebounce";
import Pagination from "@/utils/pagination";
import { cn } from "@/lib/utils";
import { useAdminRecordings } from "../../hooks/useKaraokeQueries";
import {
  useAdminReviewRecording,
  useDeleteRecording,
} from "../../hooks/useKaraokeMutations";
import type {
  IKaraokeRecording,
  KaraokeFilterParams,
  KaraokeRecordingStatus,
} from "../../types";
import { formatClock, readApiError } from "../../utils/mixSync";
import { KaraokePlaybackModal } from "../KaraokePlaybackModal";

type AdminStatusFilter = "all" | KaraokeRecordingStatus;
type AdminSort = NonNullable<KaraokeFilterParams["sort"]>;

const STATUS_FILTERS: Array<{ id: AdminStatusFilter; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "pending_review", label: "Chờ duyệt" },
  { id: "approved", label: "Đã duyệt" },
  { id: "rejected", label: "Bị từ chối" },
  { id: "uploaded", label: "Bản nháp" },
];

const STATUS_META: Record<
  KaraokeRecordingStatus,
  { label: string; badgeClass: string }
> = {
  uploaded: {
    label: "Bản nháp",
    badgeClass: "border-border/70 bg-surface-2 text-muted-foreground",
  },
  pending_review: {
    label: "Chờ duyệt",
    badgeClass: "border-warning/30 bg-warning/12 text-warning",
  },
  approved: {
    label: "Đã duyệt",
    badgeClass: "border-success/30 bg-success/12 text-success",
  },
  rejected: {
    label: "Từ chối",
    badgeClass: "border-destructive/30 bg-destructive/12 text-destructive",
  },
};

const REJECT_REASONS = [
  "Âm thanh bị rè hoặc quá nhỏ",
  "Giọng hát lệch nhịp quá nhiều so với beat",
  "Nội dung chưa phù hợp tiêu chuẩn cộng đồng",
  "Chọn nhầm video không phải beat karaoke",
] as const;

const KaraokeRecordingsTab = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<AdminStatusFilter>("all");
  const [sort, setSort] = useState<AdminSort>("newest");
  const [searchInput, setSearchInput] = useState("");
  const keyword = useDebounce(searchInput.trim(), 350);

  const [playingRec, setPlayingRec] = useState<IKaraokeRecording | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    recording: IKaraokeRecording;
    action: "approve" | "reject";
  } | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<IKaraokeRecording | null>(null);

  const { data, isLoading, isError, error, refetch } = useAdminRecordings({
    page,
    limit: 10,
    status: status === "all" ? undefined : status,
    keyword: keyword || undefined,
    sort,
  });

  const reviewMutation = useAdminReviewRecording();
  const deleteMutation = useDeleteRecording();

  const openReview = (
    recording: IKaraokeRecording,
    action: "approve" | "reject",
  ) => {
    setReviewTarget({ recording, action });
    setRejectionReason("");
    setReviewNote("");
  };

  const handleConfirmReview = async () => {
    if (!reviewTarget) return;
    if (reviewTarget.action === "reject" && !rejectionReason.trim()) {
      toast.error("Vui lòng nhập hoặc chọn lý do từ chối");
      return;
    }
    try {
      await reviewMutation.mutateAsync({
        id: reviewTarget.recording._id,
        payload: {
          action: reviewTarget.action,
          rejectionReason:
            reviewTarget.action === "reject" ? rejectionReason.trim() : undefined,
          reviewNote: reviewNote.trim() || undefined,
        },
      });
      toast.success(
        reviewTarget.action === "approve"
          ? "Đã duyệt bản thu và đăng lên cộng đồng"
          : "Đã từ chối bản thu",
      );
      if (playingRec?._id === reviewTarget.recording._id) {
        setPlayingRec(null);
      }
      setReviewTarget(null);
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không thể xử lý kiểm duyệt"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget._id);
      toast.success("Đã xóa bản thu");
      if (playingRec?._id === deleteTarget._id) setPlayingRec(null);
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không thể xóa bản thu"));
    }
  };

  const rows = data?.data?.data ?? [];
  const meta = data?.data?.meta;

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/65 bg-surface-1/75 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatus(opt.id);
                setPage(1);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                status === opt.id
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Tìm tiêu đề, email, username..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-full bg-background pl-9 pr-8 text-xs sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => {
                  setSearchInput("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Select
            value={sort}
            onValueChange={(val) => {
              setSort(val as AdminSort);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-full rounded-full bg-background text-xs sm:w-[150px]">
              <SelectValue placeholder="Sắp xếp" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Mới nhất</SelectItem>
              <SelectItem value="popular">Nghe nhiều</SelectItem>
              <SelectItem value="most_liked">Yêu thích</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-2xl border border-border/65">
        <Table>
          <TableHeader>
            <TableRow className="bg-surface-1/60">
              <TableHead>Người dùng</TableHead>
              <TableHead>Bản thu</TableHead>
              <TableHead>Thời lượng / Dung lượng</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Ngày gửi</TableHead>
              <TableHead className="text-right">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  <Loader2 className="mx-auto mb-2 size-5 animate-spin text-primary" />
                  Đang tải dữ liệu...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={6} className="p-6">
                  <QueryErrorResult error={error} onRetry={() => void refetch()} size="sm" />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  Không tìm thấy bản thu nào.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((record: IKaraokeRecording) => {
                const userName =
                  record.user?.fullName || record.user?.username || "Ẩn danh";
                const handle = record.user?.username || "unknown";
                const initials = (record.user?.username || record.user?.fullName || "?")
                  .slice(0, 2)
                  .toUpperCase();
                const statusInfo = STATUS_META[record.status] ?? STATUS_META.uploaded;

                return (
                  <TableRow key={record._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8 border border-border/70">
                          <AvatarImage src={record.user?.avatar} />
                          <AvatarFallback className="bg-primary/15 text-[10px] font-bold text-primary">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-foreground">
                            {userName}
                          </span>
                          <span className="text-xs text-muted-foreground">@{handle}</span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex max-w-[240px] flex-col">
                        <span
                          className="truncate font-semibold text-foreground"
                          title={record.title}
                        >
                          {record.title}
                        </span>
                        <span
                          className="truncate text-xs text-muted-foreground"
                          title={record.youtubeTitle}
                        >
                          Beat: {record.youtubeTitle}
                        </span>
                        {record.audioUrl && record.youtubeVideoId && (
                          <button
                            type="button"
                            onClick={() => setPlayingRec(record)}
                            className="mt-1 inline-flex w-fit items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            <PlayCircle className="size-3.5" /> Nghe thử &amp; kiểm tra nhịp
                          </button>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col font-mono tabular-nums text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          {formatClock(record.audioDuration)}
                        </span>
                        <span>{(record.audioSize / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          statusInfo.badgeClass,
                        )}
                      >
                        {statusInfo.label}
                      </span>
                    </TableCell>

                    <TableCell className="font-mono tabular-nums text-xs text-muted-foreground">
                      {format(new Date(record.createdAt), "dd/MM/yyyy HH:mm")}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {record.status === "pending_review" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 rounded-full border-success/35 bg-success/10 text-success hover:bg-success hover:text-primary-foreground"
                              disabled={reviewMutation.isPending}
                              onClick={() => openReview(record, "approve")}
                            >
                              <CheckCircle className="size-3.5" /> Duyệt
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1 rounded-full border-destructive/35 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                              disabled={reviewMutation.isPending}
                              onClick={() => openReview(record, "reject")}
                            >
                              <XCircle className="size-3.5" /> Từ chối
                            </Button>
                          </>
                        )}
                        {record.status === "rejected" && record.rejectionReason && (
                          <span
                            title={record.rejectionReason}
                            className="inline-flex items-center gap-1 rounded-full border border-destructive/25 bg-destructive/10 px-2 py-0.5 text-[11px] text-destructive"
                          >
                            <MessageSquareText className="size-3" /> Có lý do
                          </span>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Xóa bản thu"
                          onClick={() => setDeleteTarget(record)}
                          className="size-8 rounded-full text-muted-foreground hover:bg-destructive/12 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex justify-center">
          <Pagination
            currentPage={page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
            totalItems={meta.total || meta.totalItems || 0}
            pageSize={meta.limit || meta.pageSize || 10}
          />
        </div>
      )}

      {/* Playback Modal with inline Approve / Reject footer */}
      {playingRec && (
        <KaraokePlaybackModal
          recording={playingRec}
          onClose={() => setPlayingRec(null)}
          footerSlot={
            playingRec.status === "pending_review" ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Duyệt trực tiếp sau khi nghe kiểm tra nhịp:
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5 rounded-full border-destructive/35 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => openReview(playingRec, "reject")}
                  >
                    <XCircle className="size-3.5" /> Từ chối
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5 rounded-full shadow-brand"
                    onClick={() => openReview(playingRec, "approve")}
                  >
                    <CheckCircle className="size-3.5" /> Duyệt ngay
                  </Button>
                </div>
              </div>
            ) : undefined
          }
        />
      )}

      {/* Review Dialog */}
      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => !open && setReviewTarget(null)}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {reviewTarget?.action === "approve"
                ? "Duyệt bản thu Karaoke?"
                : "Từ chối bản thu Karaoke"}
            </DialogTitle>
            <DialogDescription>
              Bản thu: “{reviewTarget?.recording.title}”
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {reviewTarget?.action === "reject" && (
              <div className="space-y-2.5">
                <Label htmlFor="reject-reason" className="text-xs font-semibold">
                  Lý do từ chối <span className="text-destructive">*</span>
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {REJECT_REASONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectionReason(preset)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        rejectionReason === preset
                          ? "border-destructive bg-destructive/15 text-destructive"
                          : "border-border/70 bg-surface-1 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <Textarea
                  id="reject-reason"
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Nhập lý do gửi lại cho người dùng..."
                  className="resize-none rounded-xl bg-surface-1"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="review-note" className="text-xs font-semibold">
                Ghi chú nội bộ (tùy chọn)
              </Label>
              <Textarea
                id="review-note"
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Ghi chú thêm cho đội kiểm duyệt..."
                className="resize-none rounded-xl bg-surface-1"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReviewTarget(null)}
              className="rounded-full"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={reviewMutation.isPending}
              onClick={() => void handleConfirmReview()}
              className={cn(
                "gap-2 rounded-full",
                reviewTarget?.action === "reject"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : "shadow-brand",
              )}
            >
              {reviewMutation.isPending && (
                <Loader2 className="size-4 animate-spin" />
              )}
              {reviewTarget?.action === "approve" ? "Xác nhận duyệt" : "Xác nhận từ chối"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Xóa bản thu này?</AlertDialogTitle>
            <AlertDialogDescription>
              Bản thu “{deleteTarget?.title}” sẽ bị xóa khỏi hệ thống và không thể khôi phục.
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

export default KaraokeRecordingsTab;
