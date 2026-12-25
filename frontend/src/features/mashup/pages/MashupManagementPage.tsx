import { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  Layers,
  Edit2,
  Trash2,
  Eye,
  LayoutGrid,
  List,
  Sparkles,
  Clock,
  Play,
  Heart,
  BarChart2,
  CheckSquare,
  X,
  ExternalLink,
  Zap,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import {
  useMashupsAdmin,
  useDeleteMashup,
  useToggleMashupPublish,
} from "../hooks/useMashups";
import { IMashup, TRANSITION_META, formatMashupDuration, getMashupCreatorName } from "../types";
import { MashupStudio } from "../components/MashupStudio";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import TableSkeleton from "@/components/ui/TableSkeleton";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";

type ViewMode = "grid" | "table";
type SortKey = "createdAt" | "playCount" | "likeCount" | "totalDuration";
type FilterStatus = "all" | "published" | "draft";
type FilterType = "all" | "auto" | "manual" | "ai";

const PAGE_LIMIT = 20;

const STATUS_BADGE = {
  published: {
    label: "Đã đăng",
    cls: "bg-success/12 text-success border-success/25",
  },
  draft: {
    label: "Bản nháp",
    cls: "bg-warning/12 text-warning border-warning/25",
  },
};

const TYPE_BADGE: Record<
  string,
  { label: string; icon: React.ReactNode; cls: string }
> = {
  ai: {
    label: "AI",
    icon: <Sparkles className="size-3" />,
    cls: "bg-wave-1/12 text-wave-1 border-wave-1/25",
  },
  manual: {
    label: "Thủ công",
    icon: <Edit2 className="size-3" />,
    cls: "bg-info/12 text-info border-info/25",
  },
  auto: {
    label: "Tự động",
    icon: <Zap className="size-3" />,
    cls: "bg-wave-4/12 text-wave-4 border-wave-4/25",
  },
};

const MiniEnergyCurve = ({
  shorts,
  size = "sm",
}: {
  shorts?: IMashup["shorts"];
  size?: "sm" | "xs";
}) => {
  if (!shorts || shorts.length === 0) return null;
  const energies = shorts.map((_, i) =>
    Math.max(0.15, Math.abs(Math.sin(i * 1.5) * 0.5 + 0.4)),
  );
  const H = size === "xs" ? 16 : 24;
  const pts = energies.map((e, i) => {
    const x = (i / (energies.length - 1 || 1)) * 100;
    const y = H - e * H;
    return `${x},${y}`;
  });
  const pathD = `M ${pts.join(" L ")}`;
  return (
    <svg
      viewBox={`0 0 100 ${H}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height: H }}
    >
      <path
        d={`M 0,${H} L ${pts.join(" L ")} L 100,${H} Z`}
        fill="hsl(var(--primary) / 0.16)"
      />
      <path
        d={pathD}
        stroke="hsl(var(--primary))"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

const MashupGridCard = ({
  mashup,
  isSelected,
  onSelect,
  onTogglePublish,
  onDelete,
  onView,
  onEdit,
  isToggling,
}: {
  mashup: IMashup;
  isSelected: boolean;
  onSelect: () => void;
  onTogglePublish: () => void;
  onDelete: () => void;
  onView: () => void;
  onEdit: () => void;
  isToggling: boolean;
}) => {
  const coverUrl =
    mashup.coverImage || mashup.shorts?.[0]?.short?.track?.coverImage;
  const typeMeta = TYPE_BADGE[mashup.creationType] ?? TYPE_BADGE.manual;
  const transitionTypes = [
    ...new Set(mashup.shorts?.map((s) => s.transitionType).filter(Boolean)),
  ].slice(0, 2);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cn(
        "relative rounded-3xl border overflow-hidden transition-all duration-300 group hover:shadow-floating hover:-translate-y-1 bg-card/90 backdrop-blur-sm",
        isSelected
          ? "border-primary shadow-brand ring-1 ring-primary"
          : "border-border/70 hover:border-primary/45",
      )}
    >
      {/* Select checkbox */}
      <button
        type="button"
        onClick={onSelect}
        aria-label="Chọn Mashup"
        className={cn(
          "absolute top-3 left-3 z-20 size-6 rounded-lg border-2 transition-all duration-200 flex items-center justify-center shadow-sm",
          isSelected
            ? "bg-primary border-primary"
            : "bg-media-bg/55 border-media-border/50 opacity-0 group-hover:opacity-100 hover:bg-media-bg/75",
        )}
      >
        {isSelected && (
          <CheckSquare className="size-3.5 text-primary-foreground" />
        )}
      </button>

      {/* Cover */}
      <div className="relative h-44 bg-media-surface overflow-hidden">
        <ImageWithFallback
          src={coverUrl}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-media-bg/85 via-media-bg/20 to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end">
          <span
            className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md",
              mashup.isPublished
                ? STATUS_BADGE.published.cls
                : STATUS_BADGE.draft.cls,
            )}
          >
            {mashup.isPublished ? "Đã đăng" : "Bản nháp"}
          </span>
          <span
            className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md",
              typeMeta.cls,
            )}
          >
            {typeMeta.icon}
            {typeMeta.label}
          </span>
        </div>

        {/* Action buttons on hover */}
        <div className="absolute inset-0 flex items-center justify-center gap-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={onView}
            className="size-10 rounded-full media-control flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors"
            title="Xem"
            aria-label="Xem Mashup"
          >
            <Eye className="size-4" />
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="size-10 rounded-full media-control flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors"
            title="Chỉnh sửa"
            aria-label="Chỉnh sửa Mashup"
          >
            <Edit2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="size-10 rounded-full media-control flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors"
            title="Xóa"
            aria-label="Xóa Mashup"
          >
            <Trash2 className="size-4" />
          </button>
        </div>

        {/* Duration */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-media-bg/75 backdrop-blur px-2 py-0.5 rounded-md border border-media-border/15">
          <Clock className="size-3 text-media-fg-muted" />
          <span className="text-[10px] text-media-fg font-mono tabular-nums">
            {formatMashupDuration(mashup.totalDuration || 0)}
          </span>
        </div>

        {/* Tracks count */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-primary/90 backdrop-blur px-2 py-0.5 rounded-md shadow-sm">
          <Layers className="size-3 text-primary-foreground" />
          <span className="text-[10px] text-primary-foreground font-bold font-mono tabular-nums">
            {mashup.shorts?.length || 0}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3.5 space-y-3">
        <div>
          <h3 className="font-bold font-display text-sm line-clamp-1 text-foreground">
            {mashup.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {getMashupCreatorName(mashup.createdBy)} •{" "}
            {new Date(mashup.createdAt).toLocaleDateString("vi-VN")}
          </p>
        </div>

        <MiniEnergyCurve shorts={mashup.shorts} size="sm" />

        <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono tabular-nums">
          <span className="flex items-center gap-1">
            <Play className="size-3" />
            {(mashup.playCount || 0).toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <Heart className="size-3" />
            {(mashup.likeCount || 0).toLocaleString()}
          </span>
          <span className="flex items-center gap-1 ml-auto text-success font-semibold">
            <BarChart2 className="size-3" />
            {mashup.compatibilityScore || 0}%
          </span>
        </div>

        {transitionTypes.length > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            {transitionTypes.map((t) => {
              const m = TRANSITION_META[t as keyof typeof TRANSITION_META];
              return m ? (
                <span
                  key={t}
                  className={cn(
                    "text-[9px] font-bold px-1.5 py-0.5 rounded-md border",
                    m.badgeClass,
                  )}
                >
                  {m.icon} {m.label}
                </span>
              ) : null;
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-2.5 border-t border-border/60">
          <span className="text-xs text-muted-foreground">
            {mashup.isPublished ? "Đang hiển thị" : "Đang ẩn"}
          </span>
          <Switch
            checked={mashup.isPublished}
            onCheckedChange={onTogglePublish}
            disabled={isToggling}
          />
        </div>
      </div>
    </motion.div>
  );
};

export const MashupManagementPage = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [sortBy, setSortBy] = useState<SortKey>("createdAt");
  const [page, setPage] = useState(1);

  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [editingMashup, setEditingMashup] = useState<IMashup | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterStatus, filterType]);

  const { data, isLoading, isError, error, refetch } = useMashupsAdmin({
    search: debouncedSearch || undefined,
    status: filterStatus === "all" ? undefined : filterStatus,
    type: filterType === "all" ? undefined : filterType,
    page,
    limit: PAGE_LIMIT,
  });

  const deleteMashup = useDeleteMashup();
  const togglePublish = useToggleMashupPublish();

  const rawList: IMashup[] = useMemo(
    () => (data?.data?.mashups || []) as IMashup[],
    [data],
  );
  const total = data?.data?.total ?? rawList.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  const sortedList = useMemo(() => {
    const list = [...rawList];
    list.sort((a, b) => {
      if (sortBy === "playCount") return (b.playCount || 0) - (a.playCount || 0);
      if (sortBy === "likeCount") return (b.likeCount || 0) - (a.likeCount || 0);
      if (sortBy === "totalDuration") {
        return (b.totalDuration || 0) - (a.totalDuration || 0);
      }
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
    return list;
  }, [rawList, sortBy]);

  const stats = useMemo(
    () => ({
      total,
      published: rawList.filter((m) => m.isPublished).length,
      draft: rawList.filter((m) => !m.isPublished).length,
      ai: rawList.filter((m) => m.creationType === "ai").length,
    }),
    [rawList, total],
  );

  const openCreateStudio = () => {
    setEditingMashup(null);
    setIsStudioOpen(true);
  };

  const openEditStudio = (mashup: IMashup) => {
    setEditingMashup(mashup);
    setIsStudioOpen(true);
  };

  const handleTogglePublish = async (mashup: IMashup) => {
    setTogglingId(mashup._id);
    try {
      await togglePublish.mutateAsync({
        id: mashup._id,
        isPublished: !mashup.isPublished,
      });
      toast.success(mashup.isPublished ? "Đã ẩn Mashup" : "Đã đăng Mashup");
    } catch {
      toast.error("Không thể cập nhật trạng thái");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMashup.mutateAsync(deleteTarget.id);
      toast.success(`Đã xóa "${deleteTarget.title}"`);
      setDeleteTarget(null);
      setSelectedIds((prev) => {
        const n = new Set(prev);
        n.delete(deleteTarget.id);
        return n;
      });
    } catch {
      toast.error("Không thể xóa Mashup");
    }
  };

  const handleBulkDelete = async () => {
    try {
      await Promise.all(
        [...selectedIds].map((id) => deleteMashup.mutateAsync(id)),
      );
      toast.success(`Đã xóa ${selectedIds.size} mashup`);
      setSelectedIds(new Set());
    } catch {
      toast.error("Lỗi khi xóa hàng loạt");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === sortedList.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedList.map((m) => m._id)));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display tracking-tight flex items-center gap-3 text-foreground">
            <div className="p-2 bg-primary/12 border border-primary/20 rounded-xl text-primary">
              <Layers className="size-5 md:size-6" />
            </div>
            Quản Lý Mashup
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Tạo nhanh, chỉnh sửa và kiểm duyệt tất cả bản phối Mashup trên hệ thống.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateStudio}
          className="gap-2 shadow-brand rounded-full px-5 w-full sm:w-auto"
        >
          <Plus className="size-4" /> Tạo Mashup mới
        </Button>
      </div>

      {/* ── STATS PILLS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: "Tổng số",
            value: stats.total,
            icon: <Layers className="size-4" />,
            color: "text-primary",
            bg: "bg-primary/12 border-primary/20",
          },
          {
            label: "Đã đăng (trang này)",
            value: stats.published,
            icon: <Eye className="size-4" />,
            color: "text-success",
            bg: "bg-success/12 border-success/20",
          },
          {
            label: "Bản nháp (trang này)",
            value: stats.draft,
            icon: <Edit2 className="size-4" />,
            color: "text-warning",
            bg: "bg-warning/12 border-warning/20",
          },
          {
            label: "AI tạo (trang này)",
            value: stats.ai,
            icon: <Sparkles className="size-4" />,
            color: "text-wave-1",
            bg: "bg-wave-1/12 border-wave-1/20",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-3 p-4 rounded-2xl border border-border/70 bg-card/90 shadow-raised"
          >
            <div className={cn("p-2.5 rounded-xl border", stat.bg)}>
              <span className={stat.color}>{stat.icon}</span>
            </div>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-xl font-bold font-mono tabular-nums",
                  stat.color,
                )}
              >
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {stat.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ── FILTER BAR ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Tìm kiếm mashup..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-8 bg-surface-1/85 border-border/70 focus-visible:ring-ring"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <Select
          value={filterStatus}
          onValueChange={(v) => setFilterStatus(v as FilterStatus)}
        >
          <SelectTrigger className="w-36 bg-surface-1/85 border-border/70">
            <SelectValue placeholder="Trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả</SelectItem>
            <SelectItem value="published">Đã đăng</SelectItem>
            <SelectItem value="draft">Bản nháp</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filterType}
          onValueChange={(v) => setFilterType(v as FilterType)}
        >
          <SelectTrigger className="w-32 bg-surface-1/85 border-border/70">
            <SelectValue placeholder="Loại" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả loại</SelectItem>
            <SelectItem value="ai">AI</SelectItem>
            <SelectItem value="manual">Thủ công</SelectItem>
            <SelectItem value="auto">Tự động</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
          <SelectTrigger className="w-40 bg-surface-1/85 border-border/70">
            <SlidersHorizontal className="size-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Sắp xếp" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt">Mới nhất</SelectItem>
            <SelectItem value="playCount">Lượt nghe</SelectItem>
            <SelectItem value="likeCount">Lượt thích</SelectItem>
            <SelectItem value="totalDuration">Thời lượng</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1 p-1 bg-surface-1/85 rounded-xl border border-border/70 ml-auto">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Dạng lưới"
            className={cn(
              "p-1.5 rounded-lg transition-all",
              viewMode === "grid"
                ? "bg-card shadow-sm text-primary border border-border/70"
                : "text-muted-foreground hover:text-foreground",
            )}
            title="Dạng lưới"
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Dạng bảng"
            className={cn(
              "p-1.5 rounded-lg transition-all",
              viewMode === "table"
                ? "bg-card shadow-sm text-primary border border-border/70"
                : "text-muted-foreground hover:text-foreground",
            )}
            title="Dạng bảng"
          >
            <List className="size-4" />
          </button>
        </div>
      </div>

      {/* ── BULK ACTION BAR ── */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-primary/[0.07] border border-primary/25 shadow-sm"
          >
            <span className="text-sm font-semibold text-primary">
              Đã chọn {selectedIds.size}
            </span>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              className="gap-2 rounded-full h-8"
              disabled={deleteMashup.isPending}
            >
              <Trash2 className="size-3.5" /> Xóa đã chọn
            </Button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              aria-label="Bỏ chọn"
              className="ml-auto text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CONTENT ── */}
      {isLoading ? (
        <div className="rounded-2xl border border-border/70 overflow-hidden bg-card/85">
          <TableSkeleton cols={6} rows={8} />
        </div>
      ) : isError ? (
        <QueryErrorResult error={error} onRetry={() => void refetch()} />
      ) : sortedList.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground bg-card/50 border border-dashed border-border/70 rounded-3xl">
          <div className="size-16 rounded-2xl bg-surface-1 border border-border/70 flex items-center justify-center mb-4">
            <Layers className="size-8 opacity-40" />
          </div>
          <p className="text-base font-semibold text-foreground">
            {debouncedSearch || filterStatus !== "all" || filterType !== "all"
              ? "Không tìm thấy Mashup nào"
              : "Chưa có Mashup nào"}
          </p>
          <Button
            type="button"
            onClick={openCreateStudio}
            className="mt-4 gap-2 rounded-full shadow-brand"
          >
            <Plus className="size-4" /> Tạo Mashup đầu tiên
          </Button>
        </div>
      ) : viewMode === "grid" ? (
        <div>
          <div className="flex items-center gap-2 mb-4 bg-surface-1/75 border border-border/70 p-2.5 rounded-2xl">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-primary flex items-center gap-2 transition-colors pl-1"
            >
              <CheckSquare className="size-4" />
              {selectedIds.size === sortedList.length
                ? "Bỏ chọn tất cả"
                : "Chọn tất cả"}
            </button>
            <span className="text-xs text-muted-foreground font-mono tabular-nums ml-auto pr-2">
              {sortedList.length} / {total}
            </span>
          </div>
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            <AnimatePresence>
              {sortedList.map((mashup) => (
                <MashupGridCard
                  key={mashup._id}
                  mashup={mashup}
                  isSelected={selectedIds.has(mashup._id)}
                  onSelect={() => toggleSelect(mashup._id)}
                  onTogglePublish={() => void handleTogglePublish(mashup)}
                  onDelete={() =>
                    setDeleteTarget({ id: mashup._id, title: mashup.title })
                  }
                  onView={() => navigate(`/mashups/${mashup._id}`)}
                  onEdit={() => openEditStudio(mashup)}
                  isToggling={togglingId === mashup._id}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/70 overflow-hidden bg-card/90 backdrop-blur-sm shadow-raised">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-surface-1/90">
                <TableRow className="hover:bg-transparent border-border/70">
                  <TableHead className="w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      aria-label="Chọn tất cả"
                    >
                      <CheckSquare
                        className={cn(
                          "size-4",
                          selectedIds.size === sortedList.length
                            ? "text-primary"
                            : "text-muted-foreground",
                        )}
                      />
                    </button>
                  </TableHead>
                  <TableHead>Mashup</TableHead>
                  <TableHead>Người tạo</TableHead>
                  <TableHead>Đoạn</TableHead>
                  <TableHead>Thời lượng</TableHead>
                  <TableHead>Lượt nghe</TableHead>
                  <TableHead>Thích</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Hiển thị</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedList.map((mashup, idx) => {
                  const coverUrl =
                    mashup.coverImage ||
                    mashup.shorts?.[0]?.short?.track?.coverImage;
                  const typeMeta =
                    TYPE_BADGE[mashup.creationType] ?? TYPE_BADGE.manual;
                  return (
                    <motion.tr
                      key={mashup._id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.02 }}
                      className={cn(
                        "border-b border-border/60 hover:bg-surface-1/80 transition-colors",
                        selectedIds.has(mashup._id) && "bg-primary/[0.06]",
                      )}
                    >
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => toggleSelect(mashup._id)}
                          aria-label="Chọn Mashup"
                        >
                          <CheckSquare
                            className={cn(
                              "size-4",
                              selectedIds.has(mashup._id)
                                ? "text-primary"
                                : "text-muted-foreground",
                            )}
                          />
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative size-10 rounded-lg overflow-hidden shrink-0 bg-media-surface border border-border/60">
                            <ImageWithFallback
                              src={coverUrl}
                              className="size-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate max-w-[180px] text-foreground">
                              {mashup.title}
                            </p>
                            <div className="w-24 mt-1">
                              <MiniEnergyCurve shorts={mashup.shorts} size="xs" />
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {getMashupCreatorName(mashup.createdBy)}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-sm font-mono tabular-nums">
                          <Layers className="size-3.5 text-primary" />
                          {mashup.shorts?.length || 0}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono tabular-nums text-sm">
                        {formatMashupDuration(mashup.totalDuration || 0)}
                      </TableCell>
                      <TableCell className="text-sm font-mono tabular-nums">
                        {(mashup.playCount || 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm font-mono tabular-nums">
                        {(mashup.likeCount || 0).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border w-fit",
                            typeMeta.cls,
                          )}
                        >
                          {typeMeta.icon}
                          {typeMeta.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={mashup.isPublished}
                          onCheckedChange={() => void handleTogglePublish(mashup)}
                          disabled={togglingId === mashup._id}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 hover:bg-primary/15 hover:text-primary"
                            onClick={() => openEditStudio(mashup)}
                            aria-label="Chỉnh sửa Mashup"
                            title="Chỉnh sửa"
                          >
                            <Edit2 className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 hover:bg-primary/15 hover:text-primary"
                            onClick={() => navigate(`/mashups/${mashup._id}`)}
                            aria-label="Xem Mashup"
                            title="Xem"
                          >
                            <ExternalLink className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 hover:bg-destructive/15 hover:text-destructive"
                            onClick={() =>
                              setDeleteTarget({
                                id: mashup._id,
                                title: mashup.title,
                              })
                            }
                            aria-label="Xóa Mashup"
                            title="Xóa"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* ── PAGINATION FOOTER ── */}
      {sortedList.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-surface-1/75 px-4 py-2.5 text-xs text-muted-foreground">
          <span>
            Hiển thị{" "}
            <strong className="font-mono tabular-nums text-foreground">
              {sortedList.length}
            </strong>{" "}
            /{" "}
            <strong className="font-mono tabular-nums text-foreground">
              {total}
            </strong>{" "}
            mashup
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
                <ChevronLeft className="size-3.5" /> Trước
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
                Sau <ChevronRight className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── ADMIN MASHUP STUDIO SHEET ── */}
      <Sheet
        open={isStudioOpen}
        onOpenChange={(open) => !open && setIsStudioOpen(false)}
      >
        <SheetContent
          side="right"
          className="w-full sm:max-w-2xl lg:max-w-5xl xl:max-w-6xl p-0 overflow-hidden flex flex-col gap-0 border-l-border/70 shadow-floating"
        >
          <SheetHeader className="px-6 py-4 border-b border-border/70 bg-background/95 backdrop-blur-md flex-shrink-0">
            <SheetTitle className="font-display flex items-center gap-2">
              <Layers className="size-5 text-primary" />
              {editingMashup ? "Chỉnh sửa Mashup" : "Tạo Mashup mới"}
            </SheetTitle>
            <SheetDescription>
              {editingMashup
                ? `Đang chỉnh sửa: ${editingMashup.title}`
                : "Ghép nhanh các đoạn Short bằng AI Auto-Mix hoặc kéo thả tùy chỉnh."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 min-h-0 overflow-hidden">
            <MashupStudio
              key={editingMashup?._id ?? "new"}
              mode="admin"
              editMashupId={editingMashup?._id}
              initialMashup={editingMashup}
              onSuccess={() => setIsStudioOpen(false)}
              onCancel={() => setIsStudioOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* ── DELETE DIALOG ── */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              Xóa Mashup?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn chắc chắn muốn xóa{" "}
              <span className="font-semibold text-foreground">
                "{deleteTarget?.title}"
              </span>
              ? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDelete()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMashup.isPending ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
