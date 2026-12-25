import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserPlus,
  AlertCircle,
  LayoutGrid,
  List,
  ShieldCheck,
  Users,
  Mic2,
  Eye,
  EyeOff,
  Edit,
  Trash2,
  RotateCcw,
  ExternalLink,
} from "lucide-react";

import { APP_CONFIG } from "@/config/constants";
import { ADMIN_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/utils/pagination";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { ArtistFilters } from "@/features/artist/components/ArtistFilters";
import ArtistCard from "@/features/artist/components/ArtistCard";
import ArtistModal from "@/features/artist/components/artist-model";
import ArtistGridSkeleton from "@/features/artist/components/ArtistGridSkeleton";
import { useArtistParams } from "@/features/artist/hooks/useArtistParams";
import { useArtistMutations } from "@/features/artist/hooks/useArtistMutations";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { getInitialsTextAvartar } from "@/utils/genTextAvartar";
import {
  IArtist,
  useArtistsByAdminQuery,
} from "@/features/artist";

const ArtistManagementPage = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useArtistParams();

  const { data, isLoading, isFetching, isError, error, refetch } =
    useArtistsByAdminQuery(filterParams);

  const {
    createArtistAsync,
    updateArtistAsync,
    deleteArtist,
    toggleArtistStatusAsync,
    restoreArtist,
    isCreating,
    isMutating,
  } = useArtistMutations();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [artistToEdit, setArtistToEdit] = useState<IArtist | null>(null);
  const [artistToDelete, setArtistToDelete] = useState<IArtist | null>(null);

  const handleOpenCreate = useCallback(() => {
    setArtistToEdit(null);
    setIsModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((artist: IArtist) => {
    setArtistToEdit(artist);
    setIsModalOpen(true);
  }, []);

  const handleConfirmDelete = () => {
    if (!artistToDelete) return;
    deleteArtist(artistToDelete._id, {
      onSuccess: () => {
        setArtistToDelete(null);
      },
    });
  };

  const handleSubmitForm = async (formData: FormData) => {
    if (artistToEdit) {
      await updateArtistAsync(artistToEdit._id, formData);
    } else {
      await createArtistAsync(formData);
    }
    setIsModalOpen(false);
    setArtistToEdit(null);
  };

  const artists = useMemo(() => data?.artists || [], [data]);
  const meta = useMemo(
    () =>
      data?.meta || {
        totalPages: 0,
        totalItems: 0,
        page: 1,
        pageSize: 12,
      },
    [data],
  );

  // Page-scoped KPIs
  const kpis = useMemo(() => {
    const verifiedCount = artists.filter((a) => a.isVerified).length;
    const activeCount = artists.filter((a) => a.isActive && !a.isDeleted).length;
    const totalTracksOnPage = artists.reduce(
      (sum, a) => sum + (a.totalTracks || 0),
      0,
    );
    return { verifiedCount, activeCount, totalTracksOnPage };
  }, [artists]);

  const onBack = useSmartBack();
  const isOnline = useOnlineStatus();
  const hasResults = artists.length > 0;
  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.nationality ||
      filterParams.isVerified !== undefined ||
      filterParams.isActive !== undefined ||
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
      {/* Background fetching indicator */}
      {isFetching && !isLoading && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-0.5 bg-primary/70 animate-pulse z-50"
        />
      )}

      {/* Header */}
      <PageHeader
        title="Quản lý Nghệ sĩ"
        subtitle={`Quản lý ${meta.totalItems.toLocaleString()} hồ sơ nghệ sĩ trên toàn hệ thống.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.VERIFY_ARTIST}`)}
              className="rounded-xl border-border/60 bg-card hover:bg-info/10 hover:text-info hover:border-info/35 font-semibold"
            >
              <ShieldCheck className="size-4 mr-2" aria-hidden="true" />
              Duyệt xác minh
            </Button>
            <Button
              type="button"
              onClick={handleOpenCreate}
              disabled={isCreating || isMutating}
              className="rounded-xl shadow-brand font-bold px-5 transition-all active:scale-95"
            >
              <UserPlus className="size-4 mr-2" aria-hidden="true" />
              Thêm nghệ sĩ
            </Button>
          </div>
        }
      />

      {/* 4-Card Live KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Users className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Tổng nghệ sĩ
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {meta.totalItems.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-info/10 border border-info/20 text-info flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Đã xác minh (trang)
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {kpis.verifiedCount}
              <span className="text-xs font-medium text-muted-foreground ml-1">
                / {artists.length}
              </span>
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-success/10 border border-success/20 text-success flex items-center justify-center shrink-0">
            <Eye className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Đang hoạt động
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {kpis.activeCount}
              <span className="text-xs font-medium text-muted-foreground ml-1">
                / {artists.length}
              </span>
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-raised flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-warning/10 border border-warning/20 text-warning flex items-center justify-center shrink-0">
            <Mic2 className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Bài hát (trang)
            </p>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-black text-foreground">
              {kpis.totalTracksOnPage.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Filters + View Mode Switcher */}
      <div className="flex flex-col gap-3">
        <ArtistFilters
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
              {artists.length}
            </span>{" "}
            /{" "}
            <span className="font-mono tabular-nums font-bold text-foreground">
              {meta.totalItems}
            </span>{" "}
            nghệ sĩ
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

      {/* Content Area */}
      <div className="min-h-[380px]">
        {isLoading && !hasResults ? (
          <ArtistGridSkeleton count={meta.pageSize || 10} />
        ) : !hasResults ? (
          !isFiltering ? (
            <MusicResult
              variant="empty-artists"
              description="Chưa có nghệ sĩ nào trong hệ thống"
            />
          ) : (
            <MusicResult
              variant="empty-artists"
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
            {artists.map((artist: IArtist) => (
              <ArtistCard
                key={artist._id}
                artist={artist}
                onEdit={() => handleOpenEdit(artist)}
                onDelete={() => setArtistToDelete(artist)}
                onToggle={() => toggleArtistStatusAsync(artist._id)}
                onRestore={() => restoreArtist(artist._id)}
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
                    Nghệ sĩ
                  </TableHead>
                  <TableHead className="hidden md:table-cell font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Quốc tịch
                  </TableHead>
                  <TableHead className="hidden sm:table-cell font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Theo dõi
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
                {artists.map((artist: IArtist) => (
                  <TableRow
                    key={artist._id}
                    className="hover:bg-surface-1/60 transition-colors border-b border-border/50"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="size-10 border border-border/60 shrink-0">
                          <AvatarImage
                            src={artist.avatar}
                            alt={artist.name}
                            className="object-cover"
                          />
                          <AvatarFallback className="bg-primary/15 text-primary font-bold text-xs">
                            {getInitialsTextAvartar(artist.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-sm text-foreground truncate">
                              {artist.name}
                            </span>
                            {artist.isVerified && (
                              <ShieldCheck
                                className="size-3.5 text-info shrink-0"
                                aria-label="Đã xác minh"
                              />
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground truncate block">
                            {artist.user ? "Tài khoản liên kết" : "Hồ sơ nội bộ"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-xs font-semibold text-foreground/80">
                      {artist.nationality || "—"}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell font-mono tabular-nums text-xs font-semibold text-foreground">
                      {(artist.totalFollowers || 0).toLocaleString()}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell font-mono tabular-nums text-xs font-semibold text-foreground">
                      {artist.totalTracks || 0}
                    </TableCell>
                    <TableCell>
                      {artist.isDeleted ? (
                        <Badge
                          variant="outline"
                          className="bg-destructive/12 text-destructive border-destructive/30 font-bold text-[10px]"
                        >
                          Đã xóa
                        </Badge>
                      ) : artist.isActive ? (
                        <Badge
                          variant="outline"
                          className="bg-success/12 text-success border-success/30 font-bold text-[10px]"
                        >
                          Hoạt động
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-warning/12 text-warning border-warning/30 font-bold text-[10px]"
                        >
                          Đang ẩn
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Chỉnh sửa ${artist.name}`}
                          onClick={() => handleOpenEdit(artist)}
                          className="size-8 rounded-lg hover:bg-primary/10 hover:text-primary"
                        >
                          <Edit className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Xem trang ${artist.name}`}
                          onClick={() => navigate(`/artists/${artist.slug}`)}
                          className="size-8 rounded-lg hover:bg-surface-2"
                        >
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={
                            artist.isActive
                              ? `Ẩn ${artist.name}`
                              : `Hiện ${artist.name}`
                          }
                          onClick={() => toggleArtistStatusAsync(artist._id)}
                          className="size-8 rounded-lg hover:bg-surface-2"
                        >
                          {artist.isActive ? (
                            <EyeOff className="size-4 text-warning" aria-hidden="true" />
                          ) : (
                            <Eye className="size-4 text-success" aria-hidden="true" />
                          )}
                        </Button>
                        {artist.isDeleted ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Khôi phục ${artist.name}`}
                            onClick={() => restoreArtist(artist._id)}
                            className="size-8 rounded-lg text-success hover:bg-success/10"
                          >
                            <RotateCcw className="size-4" aria-hidden="true" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Xóa ${artist.name}`}
                            onClick={() => setArtistToDelete(artist)}
                            className="size-8 rounded-lg text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && artists.length > 0 && (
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

      {/* Modals */}
      <ArtistModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setArtistToEdit(null);
        }}
        artistToEdit={artistToEdit}
        onSubmit={handleSubmitForm}
        isPending={isMutating}
      />

      <ConfirmationModal
        isOpen={!!artistToDelete}
        onCancel={() => setArtistToDelete(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isMutating}
        title="Xóa hồ sơ Nghệ sĩ"
        confirmLabel={isMutating ? "Đang xóa…" : "Xác nhận xóa"}
        isDestructive
        description={
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Bạn có chắc chắn muốn xóa hồ sơ nghệ sĩ{" "}
              <strong className="text-foreground">
                "{artistToDelete?.name}"
              </strong>
              ?
            </p>
            <div className="flex gap-3 p-4 bg-destructive/10 rounded-xl border border-destructive/25">
              <AlertCircle
                className="size-5 text-destructive shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs text-destructive leading-relaxed font-medium">
                <strong>Lưu ý quan trọng:</strong> Các bài hát, album và thống kê
                liên quan có thể bị ảnh hưởng. Bạn có thể khôi phục nếu hồ sơ chỉ
                bị xóa mềm.
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
};

export default ArtistManagementPage;
