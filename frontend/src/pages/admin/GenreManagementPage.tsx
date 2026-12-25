import React, { useState, useMemo, useCallback, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  LayoutGrid,
  List,
  Shapes,
  TrendingUp,
  Eye,
  Music2,
  Edit,
  Power,
  PowerOff,
  Trash2,
  RotateCcw,
  ExternalLink,
  FolderTree,
} from "lucide-react";

import { APP_CONFIG } from "@/config/constants";
import { useGenreParams } from "@/features/genre/hooks/useGenreParams";
import { useGenreMutations } from "@/features/genre/hooks/useGenreMutations";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/utils/pagination";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import CardSkeleton from "@/components/ui/CardSkeleton";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { GenreFilters } from "@/features/genre/components/GenreFilters";
import AdminGenreCard from "@/features/genre/components/AdminGenreCard";
import { handleError } from "@/utils/handleError";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { cn } from "@/lib/utils";
import { IGenre, useGenresByAdminQuery } from "@/features/genre";

const GenreModalLazy = lazy(() => import("@/features/genre/components/GenreModal"));

type ViewMode = "grid" | "table";

const GenreManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const onBack = useSmartBack();
  const isOffline = !useOnlineStatus();

  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useGenreParams();

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGenresByAdminQuery(filterParams);

  const genreData = useMemo<IGenre[]>(
    () => data?.genres ?? [],
    [data?.genres],
  );
  const meta = useMemo(
    () => ({
      page: 1,
      pageSize: APP_CONFIG.GRID_LIMIT,
      totalItems: 0,
      totalPages: 1,
      ...(data?.meta || {}),
    }),
    [data?.meta],
  );

  const {
    deleteGenreAsync,
    toggleGenreStatus,
    createGenreAsync,
    updateGenreAsync,
    restoreGenreAsync,
    isMutating,
  } = useGenreMutations();

  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [genreToEdit, setGenreToEdit] = useState<IGenre | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{
    genre: IGenre;
    mode: "delete" | "restore";
  } | null>(null);

  const handleOpenCreate = useCallback(() => {
    setGenreToEdit(null);
    setIsModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((g: IGenre) => {
    setGenreToEdit(g);
    setIsModalOpen(true);
  }, []);

  const handleAskDelete = useCallback((g: IGenre) => {
    setConfirmTarget({ genre: g, mode: "delete" });
  }, []);

  const handleAskRestore = useCallback((g: IGenre) => {
    setConfirmTarget({ genre: g, mode: "restore" });
  }, []);

  const handleConfirmAction = useCallback(async () => {
    if (!confirmTarget) return;
    const { genre, mode } = confirmTarget;
    try {
      if (mode === "restore") {
        await restoreGenreAsync(genre._id);
      } else {
        await deleteGenreAsync(genre._id);
      }
      setConfirmTarget(null);
    } catch {
      setConfirmTarget(null);
    }
  }, [confirmTarget, deleteGenreAsync, restoreGenreAsync]);

  const handleToggleStatus = useCallback(
    async (g: IGenre) => {
      try {
        await toggleGenreStatus(g._id);
      } catch (err) {
        handleError(err, "Lỗi cập nhật trạng thái");
      }
    },
    [toggleGenreStatus],
  );

  const handleSubmitForm = useCallback(
    async (formData: FormData) => {
      if (genreToEdit) {
        await updateGenreAsync({
          id: genreToEdit._id,
          data: formData,
        } as any);
      } else {
        await createGenreAsync(formData as any);
      }
      setIsModalOpen(false);
    },
    [genreToEdit, createGenreAsync, updateGenreAsync],
  );

  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.parentId ||
      filterParams.isTrending !== undefined ||
      filterParams.isActive !== undefined ||
      filterParams.isDeleted !== undefined,
  );
  const hasResults = genreData.length > 0;
  const skeletonCount = meta.pageSize || APP_CONFIG.GRID_LIMIT;

  const kpis = useMemo(() => {
    const trendingCount = genreData.filter((g) => g.isTrending).length;
    const activeCount = genreData.filter(
      (g) => g.isActive && !g.isDeleted,
    ).length;
    const totalTracksOnPage = genreData.reduce(
      (sum, g) => sum + (g.trackCount || 0),
      0,
    );
    return [
      {
        label: "Tổng thể loại",
        value: meta.totalItems,
        hint: "Toàn hệ thống",
        icon: Shapes,
        tone: "text-primary bg-primary/10 border-primary/20",
      },
      {
        label: "Thịnh hành (trang)",
        value: trendingCount,
        hint: `${genreData.length} mục đang xem`,
        icon: TrendingUp,
        tone: "text-warning bg-warning/10 border-warning/20",
      },
      {
        label: "Đang hiển thị (trang)",
        value: activeCount,
        hint: "Hoạt động công khai",
        icon: Eye,
        tone: "text-success bg-success/10 border-success/20",
      },
      {
        label: "Tổng bài hát (trang)",
        value: totalTracksOnPage,
        hint: "Lượt gắn thể loại",
        icon: Music2,
        tone: "text-info bg-info/10 border-info/20",
      },
    ];
  }, [genreData, meta.totalItems]);

  // Offline check FIRST
  if (isOffline) {
    return (
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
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
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
        <QueryErrorResult error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-[1600px] mx-auto">
      {/* --- HEADER --- */}
      <PageHeader
        title="Quản lý thể loại"
        subtitle={`Đang tổ chức ${meta.totalItems.toLocaleString("vi-VN")} thể loại âm nhạc trong hệ thống.`}
        action={
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Chế độ hiển thị"
              className="inline-flex items-center rounded-xl border border-border/60 bg-surface-1 p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Hiển thị dạng lưới"
                aria-pressed={viewMode === "grid"}
                className={cn(
                  "flex items-center justify-center size-8 rounded-lg transition-colors",
                  viewMode === "grid"
                    ? "bg-card text-foreground shadow-raised"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-label="Hiển thị dạng bảng"
                aria-pressed={viewMode === "table"}
                className={cn(
                  "flex items-center justify-center size-8 rounded-lg transition-colors",
                  viewMode === "table"
                    ? "bg-card text-foreground shadow-raised"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-4" />
              </button>
            </div>

            <Button
              type="button"
              onClick={handleOpenCreate}
              className="shadow-brand bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-5 rounded-xl"
            >
              <Plus className="size-4 mr-1.5" /> Tạo thể loại
            </Button>
          </div>
        }
      />

      {/* --- LIVE KPI STRIP --- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-border/60 bg-card p-4 shadow-raised flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                  {item.label}
                </p>
                <p className="mt-1.5 text-2xl font-display font-extrabold font-mono tabular-nums text-foreground leading-none">
                  {item.value.toLocaleString("vi-VN")}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground truncate">
                  {item.hint}
                </p>
              </div>
              <div
                className={cn(
                  "size-10 rounded-xl border flex items-center justify-center shrink-0",
                  item.tone,
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {/* --- FILTERS --- */}
      <GenreFilters
        isAdmin
        params={filterParams}
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        onReset={clearFilters}
      />

      {/* --- CONTENT --- */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
          <CardSkeleton count={skeletonCount} />
        </div>
      ) : !hasResults ? (
        !isFiltering ? (
          <MusicResult
            variant="empty-genres"
            description="Chưa có thể loại nào trong hệ thống"
          />
        ) : (
          <MusicResult
            variant="empty-genres"
            description="Không tìm thấy thể loại phù hợp! Thử bộ lọc khác."
            onClearFilters={clearFilters}
            onBack={onBack}
          />
        )
      ) : viewMode === "grid" ? (
        <div
          className={cn(
            "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 transition-opacity duration-200",
            isFetching && "opacity-70",
          )}
        >
          {genreData.map((genre) => (
            <AdminGenreCard
              key={genre._id}
              genre={genre}
              onEdit={handleOpenEdit}
              onDelete={handleAskDelete}
              onRestore={handleAskRestore}
              onToggleStatus={handleToggleStatus}
              isMutating={isMutating}
            />
          ))}
        </div>
      ) : (
        <div
          className={cn(
            "rounded-2xl border border-border/60 bg-card shadow-raised overflow-hidden transition-opacity duration-200",
            isFetching && "opacity-70",
          )}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-border/60 bg-surface-1/70 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 px-4">Thể loại</th>
                  <th className="py-3 px-3">Phân cấp</th>
                  <th className="py-3 px-3">Trạng thái</th>
                  <th className="py-3 px-3 text-right">Ưu tiên</th>
                  <th className="py-3 px-3 text-right">Bài hát</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-sm">
                {genreData.map((genre) => {
                  const parentName =
                    typeof genre.parentId === "object" && genre.parentId?.name
                      ? genre.parentId.name
                      : null;
                  return (
                    <tr
                      key={genre._id}
                      onClick={() => navigate(`/genres/${genre.slug}`)}
                      className={cn(
                        "group cursor-pointer transition-colors hover:bg-surface-1/60",
                        genre.isDeleted && "opacity-70",
                      )}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0 max-w-[300px]">
                          <div
                            className="size-11 rounded-xl overflow-hidden bg-media-bg border border-border/50 shrink-0 flex items-center justify-center"
                            style={{
                              background:
                                genre.gradient || genre.color || undefined,
                            }}
                          >
                            {genre.image ? (
                              <ImageWithFallback
                                src={genre.image}
                                alt={genre.name}
                                className="size-full object-cover"
                              />
                            ) : (
                              <span className="font-display text-xs font-extrabold text-media-fg/80 uppercase">
                                {genre.name.substring(0, 2)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="size-2 rounded-full shrink-0 border border-border/60"
                                style={{
                                  backgroundColor: genre.color || undefined,
                                }}
                                aria-hidden="true"
                              />
                              <p className="font-display font-bold text-foreground truncate group-hover:text-primary transition-colors">
                                {genre.name}
                              </p>
                            </div>
                            <p className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                              /{genre.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-semibold bg-surface-2 text-muted-foreground gap-1"
                        >
                          <FolderTree className="size-3" />
                          {parentName ?? "Thể loại gốc"}
                        </Badge>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {genre.isDeleted ? (
                            <Badge
                              variant="destructive"
                              className="text-[10px] font-bold"
                            >
                              Đã xóa
                            </Badge>
                          ) : genre.isActive ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] font-semibold border-success/35 bg-success/10 text-success"
                            >
                              Đang hiện
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[10px] font-semibold border-warning/35 bg-warning/10 text-warning"
                            >
                              Đang ẩn
                            </Badge>
                          )}

                          {genre.isTrending && (
                            <Badge
                              variant="outline"
                              className="text-[10px] font-semibold border-warning/35 bg-warning/10 text-warning gap-1"
                            >
                              <TrendingUp className="size-2.5" />
                              Thịnh hành
                            </Badge>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-muted-foreground">
                        {genre.priority ?? 0}
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-foreground">
                        {(genre.trackCount || 0).toLocaleString("vi-VN")}
                      </td>

                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Chỉnh sửa"
                            aria-label="Chỉnh sửa"
                            onClick={() => handleOpenEdit(genre)}
                            className="size-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                          >
                            <Edit className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isMutating || genre.isDeleted}
                            title={
                              genre.isActive ? "Ẩn thể loại" : "Hiện thể loại"
                            }
                            aria-label={
                              genre.isActive ? "Ẩn thể loại" : "Hiện thể loại"
                            }
                            onClick={() => handleToggleStatus(genre)}
                            className={cn(
                              "size-8 rounded-lg",
                              genre.isActive
                                ? "text-muted-foreground hover:text-warning hover:bg-warning/10"
                                : "text-success hover:bg-success/10",
                            )}
                          >
                            {genre.isActive ? (
                              <PowerOff className="size-4" />
                            ) : (
                              <Power className="size-4" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Xem trang chi tiết"
                            aria-label="Xem trang chi tiết"
                            onClick={() => navigate(`/genres/${genre.slug}`)}
                            className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-2"
                          >
                            <ExternalLink className="size-4" />
                          </Button>
                          {genre.isDeleted ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Khôi phục"
                              aria-label="Khôi phục"
                              disabled={isMutating}
                              onClick={() => handleAskRestore(genre)}
                              className="size-8 rounded-lg text-success hover:bg-success/10"
                            >
                              <RotateCcw className="size-4" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Xóa"
                              aria-label="Xóa"
                              disabled={isMutating}
                              onClick={() => handleAskDelete(genre)}
                              className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- PAGINATION --- */}
      {!isLoading && genreData.length > 0 && (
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

      {/* --- STUDIO MODAL (lazy) --- */}
      <Suspense fallback={null}>
        {isModalOpen && (
          <GenreModalLazy
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            genreToEdit={genreToEdit}
            onSubmit={handleSubmitForm}
            isPending={isMutating}
          />
        )}
      </Suspense>

      {/* --- SINGLE DELETE / RESTORE CONFIRMATION MODAL --- */}
      <ConfirmationModal
        isOpen={Boolean(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmAction}
        title={
          confirmTarget?.mode === "restore"
            ? "Khôi phục thể loại?"
            : "Xóa thể loại?"
        }
        variant={confirmTarget?.mode === "restore" ? "info" : "destructive"}
        isLoading={isMutating}
        countdownSeconds={confirmTarget?.mode === "delete" ? 3 : 0}
        description={
          confirmTarget ? (
            <div className="space-y-3">
              <p className="text-sm text-foreground/80">
                Bạn có chắc chắn muốn{" "}
                {confirmTarget.mode === "restore" ? "khôi phục" : "xóa"} thể
                loại{" "}
                <strong className="text-foreground text-base">
                  {confirmTarget.genre.name}
                </strong>
                ?
              </p>
              {confirmTarget.mode === "delete" && (
                <div className="p-3 bg-destructive/10 border border-destructive/25 rounded-xl text-xs text-destructive leading-relaxed font-medium">
                  Các bài hát liên quan có thể tạm mất liên kết hiển thị với thể
                  loại này cho đến khi được khôi phục.
                </div>
              )}
            </div>
          ) : null
        }
        confirmLabel={confirmTarget?.mode === "restore" ? "Khôi phục" : "Xóa"}
        isDestructive={confirmTarget?.mode === "delete"}
      />
    </div>
  );
};

export default GenreManagementPage;
