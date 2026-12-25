import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  LayoutGrid,
  List,
  ListMusic,
  Sparkles,
  Globe,
  Lock,
  Link as LinkIcon,
  FolderKanban,
  Edit,
  Trash2,
  RotateCcw,
  Music2,
  ExternalLink,
} from "lucide-react";
import { APP_CONFIG } from "@/config/constants";

// Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/ui/PageHeader";
import CardSkeleton from "@/components/ui/CardSkeleton";
import Pagination from "@/utils/pagination";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";

// Feature Components
import PlaylistFilter from "@/features/playlist/components/PlaylistFilter";
import PlaylistCard from "@/features/playlist/components/PlaylistCard";
import PlaylistModal from "@/features/playlist/components/PlaylistModal";
import { EditPlaylistTracksModal } from "@/features/playlist/components/EditPlaylistTracksModal";

// Hooks
import { usePlaylistParams } from "@/features/playlist/hooks/usePlaylistParams";
import { usePlaylistMutations } from "@/features/playlist/hooks/usePlaylistMutations";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import {
  IPlaylist,
  Playlistpageskeleton,
  usePlaylistsByAdminQuery,
} from "@/features/playlist";
import { cn } from "@/lib/utils";
import { formatTime } from "@/utils/format";

type ViewMode = "grid" | "table";

const VISIBILITY_BADGE = {
  public: {
    label: "Công khai",
    icon: Globe,
    className: "border-success/30 bg-success/10 text-success",
  },
  private: {
    label: "Riêng tư",
    icon: Lock,
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  unlisted: {
    label: "Bảo mật link",
    icon: LinkIcon,
    className: "border-info/30 bg-info/10 text-info",
  },
} as const;

const TYPE_LABELS: Record<string, string> = {
  playlist: "Playlist",
  album: "Album",
  radio: "Radio",
  mix: "Mix",
};

const PlaylistManagementPage = () => {
  const navigate = useNavigate();
  const onBack = useSmartBack();
  const isOffline = !useOnlineStatus();

  // --- 1. URL Params ---
  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters: handleReset,
  } = usePlaylistParams();

  // --- 2. Data Fetching ---
  const { data, isLoading, isFetching, isError, error, refetch } =
    usePlaylistsByAdminQuery(filterParams);

  // --- 3. Mutations ---
  const {
    createPlaylistAsync,
    updatePlaylistAsync,
    deletePlaylistAsync,
    restorePlaylistAsync,
    isMutating,
  } = usePlaylistMutations();

  // --- 4. Local UI State ---
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [playlistToEdit, setPlaylistToEdit] = useState<IPlaylist | null>(null);
  const [tracksModalPlaylistId, setTracksModalPlaylistId] = useState<
    string | undefined
  >(undefined);
  const [confirmTarget, setConfirmTarget] = useState<{
    playlist: IPlaylist;
    mode: "delete" | "restore";
  } | null>(null);

  // Safe Data
  const playlists: IPlaylist[] = useMemo(
    () => data?.playlists ?? [],
    [data?.playlists],
  );
  const meta = data?.meta || {
    totalPages: 1,
    totalItems: 0,
    page: 1,
    pageSize: 12,
  };
  const skeletonCount = meta.pageSize || APP_CONFIG.GRID_LIMIT;
  const hasResults = playlists.length > 0;
  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.type ||
      filterParams.visibility ||
      filterParams.isSystem !== undefined ||
      filterParams.isDeleted !== undefined,
  );

  // Live KPI metrics (current page breakdown + global total)
  const kpis = useMemo(() => {
    const systemCount = playlists.filter((p) => p.isSystem).length;
    const publicCount = playlists.filter(
      (p) => p.visibility === "public" && !p.isDeleted,
    ).length;
    const totalTracksOnPage = playlists.reduce(
      (sum, p) => sum + (p.totalTracks || 0),
      0,
    );
    return [
      {
        label: "Tổng playlist",
        value: meta.totalItems,
        hint: "Toàn hệ thống",
        icon: ListMusic,
        tone: "text-primary bg-primary/10 border-primary/20",
      },
      {
        label: "Hệ thống (trang)",
        value: systemCount,
        hint: `${playlists.length} mục đang xem`,
        icon: Sparkles,
        tone: "text-info bg-info/10 border-info/20",
      },
      {
        label: "Công khai (trang)",
        value: publicCount,
        hint: "Đang hiển thị",
        icon: Globe,
        tone: "text-success bg-success/10 border-success/20",
      },
      {
        label: "Tổng bài hát (trang)",
        value: totalTracksOnPage,
        hint: "Lượt gắn playlist",
        icon: Music2,
        tone: "text-warning bg-warning/10 border-warning/20",
      },
    ];
  }, [playlists, meta.totalItems]);

  // --- Handlers ---
  const handleOpenCreate = () => {
    setPlaylistToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (playlist: IPlaylist) => {
    setPlaylistToEdit(playlist);
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (formData: FormData) => {
    if (playlistToEdit) {
      await updatePlaylistAsync(playlistToEdit._id, formData);
    } else {
      await createPlaylistAsync(formData);
    }
    setIsModalOpen(false);
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    const { playlist, mode } = confirmTarget;
    try {
      if (mode === "restore") {
        await restorePlaylistAsync(playlist._id);
      } else {
        await deletePlaylistAsync(playlist._id);
      }
      setConfirmTarget(null);
    } catch {
      // toast handled by mutation onError; keep dialog open only if user needs to retry
      setConfirmTarget(null);
    }
  };

  // --- Guard States (offline first!) ---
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

  if (isLoading && !hasResults && !isFiltering) {
    return <Playlistpageskeleton cardCount={meta.pageSize} />;
  }

  if (isError && !hasResults) {
    return (
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
        <QueryErrorResult error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* --- HEADER --- */}
      <PageHeader
        title="Quản lý danh sách phát"
        subtitle={`Đang quản lý ${meta.totalItems} playlist trong hệ thống.`}
        action={
          <div className="flex items-center gap-2">
            {/* Grid / Table Toggle */}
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
              <Plus className="size-4 mr-1.5" /> Tạo Playlist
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
                <Icon className="size-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* --- FILTER --- */}
      <div className="bg-card border border-border/60 rounded-2xl shadow-raised p-3 sm:p-4">
        <PlaylistFilter
          isAdmin
          params={filterParams}
          onSearch={handleSearch}
          onFilterChange={handleFilterChange}
          onReset={handleReset}
        />
      </div>

      {/* --- CONTENT --- */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
          <CardSkeleton count={skeletonCount} />
        </div>
      ) : !hasResults ? (
        !isFiltering ? (
          <MusicResult
            variant="empty-playlists"
            description="Chưa có danh sách phát nào trong hệ thống"
          />
        ) : (
          <MusicResult
            variant="empty-playlists"
            description="Không tìm thấy playlist phù hợp! Thử bộ lọc khác."
            onClearFilters={handleReset}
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
          {playlists.map((playlist: IPlaylist) => (
            <PlaylistCard
              key={playlist._id}
              playlist={playlist}
              onEdit={() => handleOpenEdit(playlist)}
              isMutating={isMutating}
              onDelete={() =>
                setConfirmTarget({
                  playlist,
                  mode: playlist.isDeleted ? "restore" : "delete",
                })
              }
              onRestore={() =>
                setConfirmTarget({ playlist, mode: "restore" })
              }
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
                  <th className="py-3 px-4">Danh sách phát</th>
                  <th className="py-3 px-3">Chủ sở hữu</th>
                  <th className="py-3 px-3">Nguồn / Loại</th>
                  <th className="py-3 px-3">Hiển thị</th>
                  <th className="py-3 px-3 text-right">Bài hát</th>
                  <th className="py-3 px-3 text-right">Thời lượng</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-sm">
                {playlists.map((playlist) => {
                  const vis =
                    VISIBILITY_BADGE[playlist.visibility] ??
                    VISIBILITY_BADGE.public;
                  const VisIcon = vis.icon;
                  return (
                    <tr
                      key={playlist._id}
                      onClick={() => navigate(`/playlists/${playlist._id}`)}
                      className={cn(
                        "group cursor-pointer transition-colors hover:bg-surface-1/60",
                        playlist.isDeleted && "opacity-70",
                      )}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0 max-w-[280px]">
                          <div className="size-11 rounded-xl overflow-hidden bg-media-bg border border-border/50 shrink-0">
                            <ImageWithFallback
                              src={playlist.coverImage}
                              alt={playlist.title}
                              className="size-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="size-2 rounded-full shrink-0 border border-border/60"
                                style={{
                                  backgroundColor:
                                    playlist.themeColor || undefined,
                                }}
                              />
                              <p className="font-display font-bold text-foreground truncate group-hover:text-primary transition-colors">
                                {playlist.title}
                              </p>
                              {playlist.isDeleted && (
                                <Badge
                                  variant="destructive"
                                  className="text-[9px] px-1.5 py-0 h-4 shrink-0"
                                >
                                  Đã xóa
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {playlist.description || "Chưa có mô tả"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-muted-foreground font-medium">
                        <span className="truncate block max-w-[140px]">
                          {playlist.user?.fullName || "Không rõ"}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-col items-start gap-1">
                          {playlist.isSystem ? (
                            <Badge className="text-[10px] font-bold bg-primary/15 text-primary border border-primary/25 hover:bg-primary/20">
                              <Sparkles className="size-2.5 mr-1" /> Hệ thống
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-semibold bg-surface-2 text-muted-foreground"
                            >
                              Người dùng
                            </Badge>
                          )}
                          <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/80">
                            {TYPE_LABELS[playlist.type] ?? playlist.type}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-semibold gap-1",
                            vis.className,
                          )}
                        >
                          <VisIcon className="size-3" />
                          {vis.label}
                        </Badge>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-foreground">
                        {playlist.totalTracks || 0}
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-muted-foreground">
                        {playlist.totalDuration > 0
                          ? formatTime(playlist.totalDuration)
                          : "—"}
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
                            title="Quản lý bài hát"
                            aria-label="Quản lý bài hát"
                            onClick={() =>
                              setTracksModalPlaylistId(playlist._id)
                            }
                            className="size-8 rounded-lg text-muted-foreground hover:text-info hover:bg-info/10"
                          >
                            <FolderKanban className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Chỉnh sửa"
                            aria-label="Chỉnh sửa"
                            onClick={() => handleOpenEdit(playlist)}
                            className="size-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                          >
                            <Edit className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Mở trang chi tiết"
                            aria-label="Mở trang chi tiết"
                            onClick={() =>
                              navigate(`/playlists/${playlist._id}`)
                            }
                            className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-2"
                          >
                            <ExternalLink className="size-4" />
                          </Button>
                          {playlist.isDeleted ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Khôi phục"
                              aria-label="Khôi phục"
                              disabled={isMutating}
                              onClick={() =>
                                setConfirmTarget({ playlist, mode: "restore" })
                              }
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
                              onClick={() =>
                                setConfirmTarget({ playlist, mode: "delete" })
                              }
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
      {!isLoading && playlists.length > 0 && (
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

      {/* --- CREATE / EDIT STUDIO MODAL --- */}
      {isModalOpen && (
        <PlaylistModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          playlistToEdit={playlistToEdit}
          onSubmit={handleSubmitForm}
          isPending={isMutating}
        />
      )}

      {/* --- TABLE VIEW TRACK MANAGER MODAL --- */}
      {tracksModalPlaylistId && (
        <EditPlaylistTracksModal
          isOpen={Boolean(tracksModalPlaylistId)}
          onClose={() => setTracksModalPlaylistId(undefined)}
          playlistId={tracksModalPlaylistId}
        />
      )}

      {/* --- SINGLE DELETE / RESTORE CONFIRMATION MODAL --- */}
      <ConfirmationModal
        isOpen={Boolean(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmAction}
        title={
          confirmTarget?.mode === "restore"
            ? "Khôi phục playlist?"
            : "Xóa playlist?"
        }
        variant={confirmTarget?.mode === "restore" ? "info" : "destructive"}
        isLoading={isMutating}
        countdownSeconds={confirmTarget?.mode === "delete" ? 3 : 0}
        description={
          confirmTarget ? (
            <p className="text-sm text-foreground/80">
              Bạn có chắc chắn muốn{" "}
              {confirmTarget.mode === "restore" ? "khôi phục" : "xóa"}{" "}
              <strong className="text-foreground text-base">
                {confirmTarget.playlist.title}
              </strong>
              ?
            </p>
          ) : null
        }
        confirmLabel={confirmTarget?.mode === "restore" ? "Khôi phục" : "Xóa"}
        isDestructive={confirmTarget?.mode === "delete"}
      />
    </div>
  );
};

export default PlaylistManagementPage;
