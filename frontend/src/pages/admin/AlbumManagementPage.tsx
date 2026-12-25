import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Disc3,
  Eye,
  EyeOff,
  Music2,
  LayoutGrid,
  List,
  Edit,
  ExternalLink,
  Trash2,
  RotateCcw,
  AlertCircle,
} from "lucide-react";

import { APP_CONFIG } from "@/config/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/ui/PageHeader";
import AlbumFilter from "@/features/album/components/AlbumFilter";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import AlbumCard from "@/features/album/components/AlbumCard";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import Pagination from "@/utils/pagination";
import CardSkeleton from "@/components/ui/CardSkeleton";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { useAlbumParams } from "@/features/album/hooks/useAlbumParams";
import { useAlbumMutations } from "@/features/album/hooks/useAlbumMutations";
import AlbumModal from "@/features/album/components/album-modal";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import {
  IAlbum,
  useAlbumsByAdminQuery,
} from "@/features/album";

const TYPE_LABELS: Record<string, string> = {
  album: "Album",
  single: "Single",
  ep: "EP",
  compilation: "Tuyển tập",
};

const AlbumManagementPage = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useAlbumParams();
  const { data, isLoading, isFetching, isError, error, refetch } =
    useAlbumsByAdminQuery(filterParams);
  const {
    createAlbumAsync,
    updateAlbumAsync,
    deleteAlbum,
    restoreAlbum,
    toggleVisibility,
    isMutating,
  } = useAlbumMutations();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<IAlbum | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    album: IAlbum;
    action: "delete" | "restore";
  } | null>(null);

  const handleOpenCreate = () => {
    setEditingAlbum(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (album: IAlbum) => {
    setEditingAlbum(album);
    setIsModalOpen(true);
  };

  const handleConfirmAction = () => {
    if (!confirmTarget) return;
    if (confirmTarget.action === "restore") {
      restoreAlbum(confirmTarget.album._id, {
        onSuccess: () => setConfirmTarget(null),
      });
    } else {
      deleteAlbum(confirmTarget.album._id, {
        onSuccess: () => setConfirmTarget(null),
      });
    }
  };

  const handleFormSubmit = async (formData: FormData) => {
    if (editingAlbum) {
      await updateAlbumAsync({ id: editingAlbum._id, data: formData });
    } else {
      await createAlbumAsync(formData);
    }
    setIsModalOpen(false);
    setEditingAlbum(null);
  };

  const albums = useMemo(() => data?.albums || [], [data?.albums]);
  const meta = useMemo(
    () =>
      data?.meta || {
        totalPages: 1,
        totalItems: 0,
        page: 1,
        pageSize: 12,
      },
    [data?.meta],
  );

  const kpis = useMemo(() => {
    const publicCount = albums.filter((a) => a.isPublic && !a.isDeleted).length;
    const privateCount = albums.filter((a) => !a.isPublic && !a.isDeleted).length;
    const tracksCount = albums.reduce((sum, a) => sum + (a.totalTracks || 0), 0);
    return { publicCount, privateCount, tracksCount };
  }, [albums]);

  const skeletonCount = meta.pageSize || APP_CONFIG.PAGINATION_LIMIT;
  const hasResults = albums.length > 0;
  const onBack = useSmartBack();
  const isOnline = useOnlineStatus();
  const isFiltering = Boolean(
    filterParams.keyword ||
      (filterParams.type && filterParams.type !== "all") ||
      filterParams.artistId ||
      filterParams.year ||
      filterParams.isPublic !== undefined ||
      filterParams.isDeleted !== undefined,
  );

  if (!isOnline) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={onBack}
        />
      </div>
    );
  }

  if (isError && !hasResults) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <QueryErrorResult error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-[1600px] mx-auto px-2 sm:px-0 relative">
      {isFetching && !isLoading && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-0.5 bg-primary/70 animate-pulse z-50"
        />
      )}

      {/* Header */}
      <PageHeader
        title="Quản lý Đĩa nhạc"
        subtitle={`Quản lý ${meta.totalItems.toLocaleString()} album, đĩa đơn và EP trong thư viện.`}
        action={
          <Button
            type="button"
            onClick={handleOpenCreate}
            disabled={isMutating}
            className="rounded-xl shadow-brand font-bold px-5 transition-all active:scale-95"
          >
            <Plus className="size-4 mr-2" aria-hidden="true" />
            Phát hành đĩa nhạc
          </Button>
        }
      />

      {/* 4-Card Live KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Disc3 className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Tổng đĩa nhạc
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {meta.totalItems.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-success/10 border border-success/20 text-success flex items-center justify-center shrink-0">
            <Eye className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Công khai (trang)
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {kpis.publicCount}
              <span className="text-xs font-medium text-muted-foreground ml-1">
                / {albums.length}
              </span>
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-warning/10 border border-warning/20 text-warning flex items-center justify-center shrink-0">
            <EyeOff className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Riêng tư (trang)
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {kpis.privateCount}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-info/10 border border-info/20 text-info flex items-center justify-center shrink-0">
            <Music2 className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Bài hát (trang)
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {kpis.tracksCount.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Filters + View Mode Switcher */}
      <div className="flex flex-col gap-3">
        <AlbumFilter
          isAdmin
          params={filterParams}
          onSearch={handleSearch}
          onFilterChange={handleFilterChange}
          onReset={clearFilters}
        />

        <div className="flex items-center justify-between gap-2 px-1">
          <p className="text-xs text-muted-foreground font-medium">
            Hiển thị{" "}
            <span className="font-mono tabular-nums font-bold text-foreground">
              {albums.length}
            </span>{" "}
            /{" "}
            <span className="font-mono tabular-nums font-bold text-foreground">
              {meta.totalItems}
            </span>{" "}
            đĩa nhạc
          </p>

          <div
            role="group"
            aria-label="Chế độ hiển thị"
            className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-surface-2 border border-border/60"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all",
                viewMode === "grid"
                  ? "bg-card text-foreground shadow-raised border border-border/60"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
              Lưới
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all",
                viewMode === "table"
                  ? "bg-card text-foreground shadow-raised border border-border/60"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-3.5" aria-hidden="true" />
              Bảng
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="min-h-[380px]">
        {isLoading && !hasResults ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
            <CardSkeleton count={skeletonCount} />
          </div>
        ) : !hasResults ? (
          !isFiltering ? (
            <MusicResult
              variant="empty-albums"
              description="Chưa có đĩa nhạc nào trong hệ thống"
            />
          ) : (
            <MusicResult
              variant="empty-albums"
              description="Không có kết quả phù hợp! Hãy thử bộ lọc khác"
              onClearFilters={clearFilters}
              onBack={onBack}
            />
          )
        ) : viewMode === "grid" ? (
          <div
            className={cn(
              "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5 animate-in fade-in duration-300",
              isFetching && "opacity-75 transition-opacity",
            )}
          >
            {albums.map((album) => (
              <AlbumCard
                isMutating={isMutating}
                key={album._id}
                album={album}
                onEdit={handleEditClick}
                onDelete={() =>
                  setConfirmTarget({ album, action: "delete" })
                }
                onRestore={() =>
                  setConfirmTarget({ album, action: "restore" })
                }
                onToggleVisibility={() =>
                  toggleVisibility(album._id, !album.isPublic)
                }
              />
            ))}
          </div>
        ) : (
          <div
            className={cn(
              "rounded-2xl border border-border/60 bg-card shadow-raised overflow-hidden",
              isFetching && "opacity-75 transition-opacity",
            )}
          >
            <Table>
              <TableHeader className="bg-surface-1/80">
                <TableRow className="border-b border-border/60">
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Đĩa nhạc
                  </TableHead>
                  <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Loại
                  </TableHead>
                  <TableHead className="hidden sm:table-cell font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Năm
                  </TableHead>
                  <TableHead className="hidden lg:table-cell font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Bài hát
                  </TableHead>
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Trạng thái
                  </TableHead>
                  <TableHead className="text-right font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {albums.map((album) => {
                  const artistName =
                    typeof album.artist === "object" && album.artist?.name
                      ? album.artist.name
                      : "Nghệ sĩ ẩn danh";
                  return (
                    <TableRow
                      key={album._id}
                      className="hover:bg-surface-1/60 transition-colors border-b border-border/50"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-11 rounded-lg overflow-hidden bg-surface-2 border border-border/60 shrink-0">
                            <ImageWithFallback
                              src={album.coverImage}
                              alt={album.title}
                              className="size-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="font-display font-bold text-sm text-foreground truncate block">
                              {album.title}
                            </span>
                            <span className="text-xs text-muted-foreground truncate block">
                              {artistName}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-bold uppercase tracking-wider bg-surface-2 border border-border/60"
                        >
                          {TYPE_LABELS[album.type ?? "album"] || "Album"}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell font-mono tabular-nums text-xs font-semibold text-foreground">
                        {album.releaseYear || "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell font-mono tabular-nums text-xs font-semibold text-foreground">
                        {album.totalTracks || 0}
                      </TableCell>
                      <TableCell>
                        {album.isDeleted ? (
                          <Badge
                            variant="outline"
                            className="bg-destructive/12 text-destructive border-destructive/30 font-bold text-[10px]"
                          >
                            Đã xóa
                          </Badge>
                        ) : album.isPublic ? (
                          <Badge
                            variant="outline"
                            className="bg-success/12 text-success border-success/30 font-bold text-[10px]"
                          >
                            Công khai
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-warning/12 text-warning border-warning/30 font-bold text-[10px]"
                          >
                            Riêng tư
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Chỉnh sửa ${album.title}`}
                            onClick={() => handleEditClick(album)}
                            className="size-8 rounded-lg hover:bg-primary/10 hover:text-primary"
                          >
                            <Edit className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Xem trang ${album.title}`}
                            onClick={() => navigate(`/albums/${album.slug || album._id}`)}
                            className="size-8 rounded-lg hover:bg-surface-2"
                          >
                            <ExternalLink className="size-4" aria-hidden="true" />
                          </Button>
                          {!album.isDeleted && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={
                                album.isPublic
                                  ? `Chuyển riêng tư ${album.title}`
                                  : `Công khai ${album.title}`
                              }
                              onClick={() =>
                                toggleVisibility(album._id, !album.isPublic)
                              }
                              className="size-8 rounded-lg hover:bg-surface-2"
                            >
                              {album.isPublic ? (
                                <EyeOff className="size-4 text-warning" aria-hidden="true" />
                              ) : (
                                <Eye className="size-4 text-success" aria-hidden="true" />
                              )}
                            </Button>
                          )}
                          {album.isDeleted ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Khôi phục ${album.title}`}
                              onClick={() =>
                                setConfirmTarget({ album, action: "restore" })
                              }
                              className="size-8 rounded-lg text-success hover:bg-success/10"
                            >
                              <RotateCcw className="size-4" aria-hidden="true" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Xóa ${album.title}`}
                              onClick={() =>
                                setConfirmTarget({ album, action: "delete" })
                              }
                              className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && albums.length > 0 && (
        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised">
          <Pagination
            currentPage={meta.page}
            totalPages={meta.totalPages}
            onPageChange={handlePageChange}
            totalItems={meta.totalItems}
            pageSize={meta.pageSize || APP_CONFIG.PAGINATION_LIMIT}
          />
        </div>
      )}

      {/* Create/Edit Studio Modal */}
      {isModalOpen && (
        <AlbumModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingAlbum(null);
          }}
          albumToEdit={editingAlbum}
          onSubmit={handleFormSubmit}
          isPending={isMutating}
        />
      )}

      {/* Single Confirmation Modal for Delete / Restore */}
      <ConfirmationModal
        isOpen={!!confirmTarget}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmAction}
        isLoading={isMutating}
        variant={confirmTarget?.action === "restore" ? "info" : "destructive"}
        isDestructive={confirmTarget?.action === "delete"}
        title={
          confirmTarget?.action === "restore"
            ? "Khôi phục đĩa nhạc"
            : "Xóa đĩa nhạc?"
        }
        confirmLabel={
          confirmTarget?.action === "restore"
            ? isMutating
              ? "Đang khôi phục…"
              : "Khôi phục"
            : isMutating
              ? "Đang xóa…"
              : "Xác nhận xóa"
        }
        description={
          <div className="space-y-3 pt-1">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Bạn có chắc chắn muốn{" "}
              {confirmTarget?.action === "restore" ? "khôi phục" : "xóa"} đĩa
              nhạc{" "}
              <strong className="text-foreground">
                "{confirmTarget?.album.title}"
              </strong>
              ?
            </p>
            {confirmTarget?.action === "delete" && (
              <div className="flex gap-2.5 p-3.5 bg-destructive/10 rounded-xl border border-destructive/25 text-xs text-destructive font-medium">
                <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Hành động này sẽ ẩn đĩa nhạc khỏi người nghe. Bạn có thể khôi
                  phục trong bộ lọc <strong>Đã xóa</strong>.
                </span>
              </div>
            )}
          </div>
        }
      />
    </div>
  );
};

export default AlbumManagementPage;
