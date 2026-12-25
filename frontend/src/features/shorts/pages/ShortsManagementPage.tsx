import { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  TvMinimalPlay,
  Edit,
  Trash2,
  BarChart2,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Ban,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useShorts,
  useCreateShort,
  useUpdateShort,
  useDeleteShort,
  useTogglePublish,
  useRejectShort,
} from "../hooks/useShorts";
import { ShortEditor } from "../components/ShortEditor";
import { ShortCard } from "../components/ShortCard";
import { ShortDeleteDialog } from "../components/ShortDeleteDialog";
import { ShortStatsBar } from "../components/ShortStatsBar";
import { ITrackShort } from "../types";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { toast } from "sonner";
import TableSkeleton from "@/components/ui/TableSkeleton";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useDebounce } from "@/hooks/useDebounce";
import { motion, AnimatePresence } from "framer-motion";

type ViewMode = "grid" | "table";
type SortKey = "createdAt" | "viewCount" | "likeCount" | "priority";
type FilterStatus = "all" | "published" | "draft" | "pending";

const PAGE_LIMIT = 20;

export const ShortsManagementPage = () => {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingShort, setEditingShort] = useState<ITrackShort | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sortBy, setSortBy] = useState<SortKey>("createdAt");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title?: string;
  } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    id: string;
    title?: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterStatus]);

  const listParams = {
    limit: PAGE_LIMIT,
    page,
    search: debouncedSearch || undefined,
    ...(filterStatus === "published" ? { isPublished: true } : {}),
    ...(filterStatus === "draft" ? { isPublished: false } : {}),
    ...(filterStatus === "pending" ? { moderationStatus: "pending" } : {}),
  };
  const { data, isLoading, isError, error, refetch } = useShorts(listParams);
  const { data: pendingData } = useShorts({
    limit: 1,
    page: 1,
    moderationStatus: "pending",
  });
  const createShort = useCreateShort();
  const updateShort = useUpdateShort();
  const deleteShort = useDeleteShort();
  const togglePublish = useTogglePublish();
  const rejectShort = useRejectShort();

  const rawList: ITrackShort[] = useMemo(() => data?.data?.data || [], [data]);
  const total = data?.data?.total ?? rawList.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const pendingTotal = pendingData?.data?.total ?? 0;

  const shortsList = useMemo(() => {
    const list = [...rawList];
    list.sort((a, b) => {
      if (sortBy === "viewCount") return (b.viewCount || 0) - (a.viewCount || 0);
      if (sortBy === "likeCount") return (b.likeCount || 0) - (a.likeCount || 0);
      if (sortBy === "priority") return (b.priority || 0) - (a.priority || 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return list;
  }, [rawList, sortBy]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleAddNew = () => {
    setEditingShort(null);
    setIsEditorOpen(true);
  };

  const handleEdit = (short: ITrackShort) => {
    setEditingShort(short);
    setIsEditorOpen(true);
  };

  const handleDeleteConfirm = (id: string, title?: string) => {
    setDeleteTarget({ id, title });
  };

  const handleDeleteExecute = () => {
    if (!deleteTarget) return;
    deleteShort.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("Đã xóa Short thành công");
        setDeleteTarget(null);
        setSelectedIds((prev) => {
          const n = new Set(prev);
          n.delete(deleteTarget.id);
          return n;
        });
      },
      onError: () => toast.error("Xóa Short thất bại"),
    });
  };

  const openRejectDialog = (short: ITrackShort) => {
    setRejectTarget({
      id: short._id,
      title: short.title || short.track?.title,
    });
    setRejectReason("");
  };

  const handleRejectExecute = () => {
    if (!rejectTarget) return;
    rejectShort.mutate(
      { id: rejectTarget.id, reason: rejectReason.trim() || undefined },
      {
        onSuccess: () => {
          toast.success("Đã từ chối Short");
          setRejectTarget(null);
          setRejectReason("");
        },
        onError: () => toast.error("Từ chối thất bại"),
      },
    );
  };

  const handleTogglePublish = (id: string, isPublished: boolean) => {
    togglePublish.mutate(
      { id, isPublished },
      {
        onSuccess: () =>
          toast.success(isPublished ? "Đã xuất bản Short" : "Đã ẩn Short"),
        onError: () => toast.error("Cập nhật trạng thái thất bại"),
      },
    );
  };

  const handleSubmit = (formData: Record<string, unknown>) => {
    if (editingShort) {
      updateShort.mutate(
        { id: editingShort._id, data: formData },
        {
          onSuccess: () => {
            toast.success("Cập nhật Short thành công");
            setIsEditorOpen(false);
          },
          onError: () => toast.error("Cập nhật thất bại"),
        },
      );
    } else {
      const wantsPublish = Boolean(formData.isPublished);
      createShort.mutate(formData, {
        onSuccess: (res) => {
          const createdId = res?.data?._id;
          const alreadyPublished = Boolean(res?.data?.isPublished);
          if (wantsPublish && createdId && !alreadyPublished) {
            togglePublish.mutate(
              { id: createdId, isPublished: true },
              {
                onSuccess: () => {
                  toast.success("Đã tạo và xuất bản Short");
                  setIsEditorOpen(false);
                },
                onError: () => {
                  toast.warning(
                    "Đã tạo Short, nhưng chưa thể xuất bản tự động.",
                  );
                  setIsEditorOpen(false);
                },
              },
            );
            return;
          }
          toast.success("Tạo Short mới thành công");
          setIsEditorOpen(false);
        },
        onError: () => toast.error("Tạo Short thất bại"),
      });
    }
  };

  // ── Bulk select helpers ───────────────────────────────────────────────────
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleBulkPublish = (publish: boolean) => {
    selectedIds.forEach((id) => {
      togglePublish.mutate({ id, isPublished: publish });
    });
    toast.success(`Đã ${publish ? "xuất bản" : "ẩn"} ${selectedIds.size} Short`);
    clearSelection();
  };

  const hasSelection = selectedIds.size > 0;

  return (
    <div className="h-full flex flex-col gap-5">
      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight flex items-center gap-3 text-foreground">
            <div className="p-2 bg-primary/12 border border-primary/20 rounded-xl text-primary">
              <TvMinimalPlay className="size-5 md:size-6" />
            </div>
            Music Shorts
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Quản lý các đoạn cắt ngắn (highlight) để hiển thị trên Shorts Feed.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleAddNew}
          className="flex gap-2 shadow-brand w-full md:w-auto"
        >
          <Plus className="size-4" />
          Tạo Short mới
        </Button>
      </div>

      {/* ── STATS BAR ─────────────────────────────────────────────────────── */}
      <ShortStatsBar
        shorts={rawList}
        isLoading={isLoading}
        totalCount={total}
        pendingCount={pendingTotal}
      />

      {/* ── FILTERS & VIEW TOGGLE ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Tìm tiêu đề, bài hát..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-8 bg-surface-1/80 border-border/70 focus-visible:ring-ring transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 size-5 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* Status filter */}
        <Select
          value={filterStatus}
          onValueChange={(v) => setFilterStatus(v as FilterStatus)}
        >
          <SelectTrigger className="w-36 bg-surface-1/80 border-border/70 hover:bg-accent/60 transition-colors">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả</SelectItem>
            <SelectItem value="published">Đang hiển thị</SelectItem>
            <SelectItem value="pending">Chờ duyệt</SelectItem>
            <SelectItem value="draft">Đang ẩn</SelectItem>
          </SelectContent>
        </Select>

        {/* Sort */}
        <Select
          value={sortBy}
          onValueChange={(v) => setSortBy(v as SortKey)}
        >
          <SelectTrigger className="w-40 bg-surface-1/80 border-border/70 hover:bg-accent/60 transition-colors">
            <SlidersHorizontal className="size-3 mr-1.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt">Mới nhất</SelectItem>
            <SelectItem value="viewCount">Nhiều lượt xem</SelectItem>
            <SelectItem value="likeCount">Nhiều thích</SelectItem>
            <SelectItem value="priority">Độ ưu tiên cao</SelectItem>
          </SelectContent>
        </Select>

        {/* Spacer */}
        <div className="flex-1" />

        {/* View mode toggle */}
        <div className="flex items-center gap-1 p-1 bg-surface-1/85 rounded-xl border border-border/70">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Xem dạng lưới"
            className={`p-1.5 rounded-lg transition-all duration-200 ${
              viewMode === "grid"
                ? "bg-card shadow-sm text-primary border border-border/70"
                : "text-muted-foreground hover:text-foreground hover:bg-card/50"
            }`}
            title="Dạng lưới"
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Xem dạng bảng"
            className={`p-1.5 rounded-lg transition-all duration-200 ${
              viewMode === "table"
                ? "bg-card shadow-sm text-primary border border-border/70"
                : "text-muted-foreground hover:text-foreground hover:bg-card/50"
            }`}
            title="Dạng bảng"
          >
            <List className="size-4" />
          </button>
        </div>
      </div>

      {/* ── BULK ACTION BAR ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {hasSelection && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-primary/[0.06] border border-primary/25 rounded-2xl overflow-hidden shadow-xs"
          >
            <CheckSquare className="size-4 text-primary flex-shrink-0" />
            <span className="text-sm font-medium text-primary">
              Đã chọn {selectedIds.size} Short
            </span>
            <div className="flex-1" />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleBulkPublish(true)}
              className="h-7 text-xs border-success/30 text-success hover:bg-success/10"
            >
              Xuất bản tất cả
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleBulkPublish(false)}
              className="h-7 text-xs"
            >
              Ẩn tất cả
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={clearSelection}
              aria-label="Bỏ chọn"
              className="h-7 w-7 p-0 text-muted-foreground"
            >
              <X className="size-3.5" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CONTENT AREA ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden flex flex-col gap-3">
        {isLoading ? (
          viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="skeleton rounded-3xl border border-border/50"
                  style={{ aspectRatio: "9/16" }}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-border/70 overflow-hidden bg-card/85 shadow-sm">
              <TableSkeleton rows={8} cols={6} />
            </div>
          )
        ) : isError ? (
          <QueryErrorResult error={error} onRetry={() => void refetch()} />
        ) : shortsList.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="h-full min-h-[300px] flex flex-col items-center justify-center gap-4 text-muted-foreground rounded-3xl border border-dashed border-border/70 bg-card/50 p-8"
          >
            <div className="size-16 rounded-2xl bg-surface-1 border border-border/70 flex items-center justify-center">
              <TvMinimalPlay className="size-8 opacity-40" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-foreground">
                {debouncedSearch || filterStatus !== "all"
                  ? "Không tìm thấy Short nào"
                  : "Chưa có Short nào"}
              </p>
              <p className="text-sm mt-1">
                {debouncedSearch
                  ? `Không có kết quả cho "${debouncedSearch}"`
                  : "Hãy tạo Short đầu tiên!"}
              </p>
            </div>
            {!debouncedSearch && filterStatus === "all" && (
              <Button type="button" onClick={handleAddNew} className="gap-2 mt-2 shadow-brand">
                <Plus className="size-4" /> Tạo Short đầu tiên
              </Button>
            )}
          </motion.div>
        ) : viewMode === "grid" ? (
          <div className="overflow-y-auto flex-1 pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pb-4">
              {shortsList.map((short, i) => (
                <ShortCard
                  key={short._id}
                  short={short}
                  index={i}
                  onEdit={handleEdit}
                  onDelete={(id) =>
                    handleDeleteConfirm(id, short.title || short.track?.title)
                  }
                  onTogglePublish={handleTogglePublish}
                  onReject={
                    short.moderationStatus === "pending"
                      ? openRejectDialog
                      : undefined
                  }
                  isSelected={selectedIds.has(short._id)}
                  onSelect={toggleSelect}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-hidden bg-card/90 backdrop-blur-sm rounded-2xl border border-border/70 flex flex-col shadow-raised">
            <div className="flex-1 overflow-auto">
              <Table>
                <TableHeader className="bg-surface-1/90 sticky top-0 z-10 backdrop-blur-md">
                  <TableRow className="hover:bg-transparent border-b-border/70">
                    <TableHead className="w-[80px]">Ảnh bìa</TableHead>
                    <TableHead>Bài hát</TableHead>
                    <TableHead className="hidden md:table-cell">Caption</TableHead>
                    <TableHead className="text-center hidden sm:table-cell">
                      Tương tác
                    </TableHead>
                    <TableHead className="text-center">Hiển thị</TableHead>
                    <TableHead className="text-right pr-6">Hành động</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shortsList.map((short) => (
                    <TableRow
                      key={short._id}
                      className="group hover:bg-surface-1/80 transition-colors border-b-border/60"
                    >
                      <TableCell>
                        <div className="relative w-12 h-[72px] rounded-xl overflow-hidden bg-media-surface border border-border/60 shadow-sm">
                          <ImageWithFallback
                            src={
                              short.moodVideo?.thumbnailUrl ||
                              short.track?.coverImage
                            }
                            className="size-full object-cover transition-transform group-hover:scale-110 duration-500"
                          />
                          <div className="absolute bottom-0.5 right-0.5 bg-media-bg/75 backdrop-blur-sm px-1 rounded text-[9px] font-bold text-media-fg font-mono tabular-nums">
                            {short.duration?.toFixed(0)}s
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col max-w-[180px]">
                          <span className="font-semibold truncate text-sm text-foreground">
                            {short.track?.title || "Không rõ bài hát"}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {short.track?.artist?.name || "Nghệ sĩ ẩn danh"}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1.5 py-0 font-mono tabular-nums border-border/70"
                            >
                              {short.startTime?.toFixed(0)}s–
                              {short.endTime?.toFixed(0)}s
                            </Badge>
                            {short.suggestedByAi && (
                              <Badge className="text-[9px] px-1.5 py-0 bg-primary/12 text-primary border border-primary/25">
                                AI
                              </Badge>
                            )}
                            {short.moderationStatus === "pending" && (
                              <Badge className="text-[9px] px-1.5 py-0 bg-warning/12 text-warning border border-warning/25">
                                Chờ duyệt
                              </Badge>
                            )}
                            {short.moderationStatus === "rejected" && (
                              <Badge className="text-[9px] px-1.5 py-0 bg-destructive/12 text-destructive border border-destructive/25">
                                Từ chối
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="hidden md:table-cell max-w-[200px]">
                        <div className="flex flex-col gap-0.5">
                          {short.title && (
                            <span className="text-xs font-medium truncate italic text-foreground">
                              "{short.title}"
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground line-clamp-2">
                            {short.caption || "Không có caption"}
                          </span>
                          <Badge
                            variant="secondary"
                            className="text-[9px] font-mono tabular-nums font-normal w-fit mt-1"
                          >
                            P: {short.priority}
                          </Badge>
                        </div>
                      </TableCell>

                      <TableCell className="text-center hidden sm:table-cell">
                        <div className="flex flex-col items-center gap-0.5 text-xs text-muted-foreground font-mono tabular-nums">
                          <div className="flex items-center gap-1">
                            <BarChart2 className="size-3" />
                            <span>{short.viewCount || 0}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-destructive">
                              ❤ {short.likeCount || 0}
                            </span>
                            <span className="text-info">
                              ↗ {short.shareCount || 0}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-center">
                        <Switch
                          checked={short.isPublished}
                          onCheckedChange={(c) =>
                            handleTogglePublish(short._id, c)
                          }
                        />
                      </TableCell>

                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 hover:bg-primary/15 hover:text-primary"
                            onClick={() => handleEdit(short)}
                            aria-label="Chỉnh sửa Short"
                          >
                            <Edit className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 hover:bg-destructive/15 hover:text-destructive"
                            onClick={() =>
                              handleDeleteConfirm(
                                short._id,
                                short.title || short.track?.title,
                              )
                            }
                            aria-label="Xóa Short"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                          {short.moderationStatus !== "rejected" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              onClick={() => openRejectDialog(short)}
                            >
                              Từ chối
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Pagination footer */}
        {shortsList.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-surface-1/70 px-4 py-2.5 text-xs text-muted-foreground">
            <span>
              Hiển thị{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {shortsList.length}
              </strong>{" "}
              /{" "}
              <strong className="font-mono tabular-nums text-foreground">
                {total}
              </strong>{" "}
              shorts
              {pendingTotal > 0 ? ` · ${pendingTotal} chờ duyệt` : ""}
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                  Trước
                </Button>
                <span className="px-2 font-mono tabular-nums text-foreground">
                  {page}/{totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── EDITOR SHEET ──────────────────────────────────────────────────── */}
      <Sheet
        open={isEditorOpen}
        onOpenChange={(v) => !v && setIsEditorOpen(false)}
      >
        <SheetContent
          side="right"
          className="w-full sm:max-w-2xl lg:max-w-4xl xl:max-w-5xl p-0 overflow-hidden flex flex-col gap-0 border-l-border/70 shadow-floating"
        >
          <SheetHeader className="px-6 py-4 border-b border-border/70 bg-background/90 backdrop-blur-md flex-shrink-0">
            <SheetTitle className="font-display flex items-center gap-2">
              <TvMinimalPlay className="size-5 text-primary" />
              {editingShort ? "Chỉnh sửa Short" : "Tạo Short mới"}
            </SheetTitle>
            <SheetDescription>
              {editingShort
                ? `Đang chỉnh sửa: ${editingShort.track?.title || "Short"}`
                : "Tạo một đoạn highlight ngắn để xuất bản lên feed Shorts."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 min-h-0 overflow-hidden">
            <ShortEditor
              key={editingShort?._id ?? "new"}
              initialData={editingShort || {}}
              onSubmit={handleSubmit}
              onCancel={() => setIsEditorOpen(false)}
              isLoading={
                createShort.isPending ||
                updateShort.isPending ||
                togglePublish.isPending
              }
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* ── REJECT DIALOG ─────────────────────────────────────────────────── */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="size-10 rounded-xl bg-destructive/12 border border-destructive/25 flex items-center justify-center flex-shrink-0">
                <Ban className="size-5 text-destructive" />
              </div>
              <DialogTitle className="font-display">Từ chối Short</DialogTitle>
            </div>
            <DialogDescription className="text-sm leading-relaxed">
              Nhập lý do từ chối cho{" "}
              <strong className="text-foreground">
                "{rejectTarget?.title || "Short này"}"
              </strong>{" "}
              (không bắt buộc). Lý do này sẽ hiển thị cho người tạo trong trang
              hồ sơ.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="VD: Đoạn cắt chưa phù hợp, trùng lặp nội dung..."
            rows={3}
            maxLength={300}
            className="resize-none bg-surface-1/80 border-border/70 focus-visible:ring-ring"
          />

          <DialogFooter className="gap-2 sm:gap-0 pt-1">
            <Button
              type="button"
              variant="ghost"
              disabled={rejectShort.isPending}
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              Hủy bỏ
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={rejectShort.isPending}
              onClick={handleRejectExecute}
              className="gap-2"
            >
              {rejectShort.isPending ? "Đang từ chối..." : "Xác nhận từ chối"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── DELETE CONFIRMATION DIALOG ────────────────────────────────────── */}
      <ShortDeleteDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteExecute}
        shortTitle={deleteTarget?.title}
        isLoading={deleteShort.isPending}
      />
    </div>
  );
};
