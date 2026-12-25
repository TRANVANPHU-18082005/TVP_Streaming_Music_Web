import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Music,
  Plus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/utils/pagination";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import TableSkeleton from "@/components/ui/TableSkeleton";

import { TrackFilters } from "@/features/track/components/TrackFilters";
import { TrackTable } from "@/features/track/components/TrackTable";
import TrackModal from "@/features/track/components/TrackModal";
import { BulkActionBar } from "@/features/track/components/BulkActionBar";
import { BulkEditModal } from "@/features/track/components/BulkEditModal";
import {
  BulkActionConfirmModal,
  BulkActionConfig,
} from "@/features/track/components/BulkActionConfirmModal";

import { useTrackParams } from "@/features/track/hooks/useTrackParams";
import { useTrackMutations } from "@/features/track/hooks/useTrackMutations";
import { BulkTrackFormValues } from "@/features/track/schemas/track.schema";
import { APP_CONFIG } from "@/config/constants";
import { ITrack } from "@/features/track/types";
import { useAdminTracks } from "@/features/track/hooks/useTracksQuery";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useContextSheet } from "@/app/provider/SheetProvider";
import { cn } from "@/lib/utils";

const TrackManagementPage = () => {
  const onBack = useSmartBack();
  const isOffline = !useOnlineStatus();
  const { openAddToPlaylistSheet } = useContextSheet();

  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useTrackParams();

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminTracks(filterParams);

  const {
    createTrackAsync,
    updateTrackAsync,
    deleteTrack,
    bulkDeleteTracks,
    retryFull,
    retryTranscode,
    retryLyrics,
    retryKaraoke,
    retryMood,
    bulkUpdateTrack,
    bulkRetryTranscode,
    bulkRetryLyrics,
    bulkRetryKaraoke,
    bulkRetryMood,
    bulkRetryFull,
    bulkRetryAi,
    bulkRetryCustom,
    isMutating,
  } = useTrackMutations();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [trackToEdit, setTrackToEdit] = useState<ITrack | null>(null);
  const [trackToDelete, setTrackToDelete] = useState<ITrack | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState<
    "metadata" | "album" | "mood" | "legal" | null
  >(null);
  const [bulkActionConfig, setBulkActionConfig] =
    useState<BulkActionConfig | null>(null);
  const [isCustomRetryModalOpen, setIsCustomRetryModalOpen] = useState(false);
  const [customTasks, setCustomTasks] = useState<string[]>([
    "lyrics",
    "ai",
    "mood",
  ]);

  const tracks = useMemo(() => data?.tracks ?? [], [data?.tracks]);
  const meta = data?.meta || {
    totalPages: 1,
    totalItems: 0,
    page: 1,
    pageSize: APP_CONFIG.PAGINATION_LIMIT,
  };
  const hasResults = tracks.length > 0;
  const isFiltering = Boolean(
    filterParams.keyword ||
      filterParams.status ||
      filterParams.isPublic !== undefined ||
      filterParams.genreId ||
      filterParams.artistId ||
      filterParams.albumId,
  );

  // Live KPI strip
  const kpis = useMemo(() => {
    const readyCount = tracks.filter((t) => t.status === "ready").length;
    const processingCount = tracks.filter(
      (t) => t.status === "processing" || t.status === "pending",
    ).length;
    const failedCount = tracks.filter((t) => t.status === "failed").length;
    return [
      {
        label: "Tổng bài hát",
        value: meta.totalItems,
        hint: "Toàn thư viện",
        icon: Music,
        tone: "text-primary bg-primary/10 border-primary/20",
      },
      {
        label: "Sẵn sàng (trang)",
        value: readyCount,
        hint: `${tracks.length} mục đang xem`,
        icon: CheckCircle2,
        tone: "text-success bg-success/10 border-success/20",
      },
      {
        label: "Đang xử lý (trang)",
        value: processingCount,
        hint: "Chờ / transcoding",
        icon: Loader2,
        tone: "text-warning bg-warning/10 border-warning/20",
      },
      {
        label: "Lỗi xử lý (trang)",
        value: failedCount,
        hint: "Cần chạy lại",
        icon: AlertTriangle,
        tone: "text-destructive bg-destructive/10 border-destructive/20",
      },
    ];
  }, [tracks, meta.totalItems]);

  const handleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id),
    );
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && tracks.length > 0) {
      setSelectedIds(tracks.map((t) => t._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleOpenCreate = () => {
    setTrackToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (track: ITrack) => {
    setTrackToEdit(track);
    setIsModalOpen(true);
  };

  // Rethrow error so useTrackForm's applyServerErrors shows field validation errors
  const handleSubmitForm = async (formData: FormData) => {
    if (trackToEdit) {
      await updateTrackAsync(trackToEdit._id, formData);
    } else {
      await createTrackAsync(formData);
    }
    setIsModalOpen(false);
  };

  const handleBulkSubmit = (formValues: BulkTrackFormValues) => {
    const cleanData = Object.fromEntries(
      Object.entries(formValues).filter(([_, v]) => v !== undefined),
    ) as BulkTrackFormValues;

    if (Object.keys(cleanData).length === 0) return;

    bulkUpdateTrack(
      { ids: selectedIds, data: cleanData },
      {
        onSuccess: () => {
          setBulkMode(null);
          setSelectedIds([]);
        },
      },
    );
  };

  const openBulkConfirm = (config: BulkActionConfig) => {
    if (selectedIds.length === 0) return;
    setBulkActionConfig(config);
  };

  const handleBulkConfirmAction = (extraData?: any) => {
    if (!bulkActionConfig || selectedIds.length === 0) return;

    const onSuccess = () => {
      setSelectedIds([]);
      setBulkActionConfig(null);
    };

    switch (bulkActionConfig.type) {
      case "retry_transcode":
        bulkRetryTranscode(selectedIds, { onSuccess });
        break;
      case "retry_lyrics":
        bulkRetryLyrics(selectedIds, { onSuccess });
        break;
      case "retry_mood":
        bulkRetryMood(selectedIds, { onSuccess });
        break;
      case "retry_karaoke":
        bulkRetryKaraoke(selectedIds, { onSuccess });
        break;
      case "retry_full":
        bulkRetryFull(selectedIds, { onSuccess });
        break;
      case "retry_ai":
        bulkRetryAi(selectedIds, { onSuccess });
        break;
      case "public":
        bulkUpdateTrack(
          { ids: selectedIds, data: { isPublic: true } },
          { onSuccess },
        );
        break;
      case "explicit":
        bulkUpdateTrack(
          { ids: selectedIds, data: { isExplicit: true } },
          { onSuccess },
        );
        break;
      case "status":
        if (extraData?.status) {
          bulkUpdateTrack(
            {
              ids: selectedIds,
              data: {
                status: extraData.status,
                errorReason: extraData.errorReason,
              },
            },
            { onSuccess },
          );
        }
        break;
      case "delete":
        bulkDeleteTracks(selectedIds, { onSuccess });
        break;
    }
  };

  const handleConfirmCustomRetry = () => {
    if (customTasks.length === 0) return;
    bulkRetryCustom(selectedIds, customTasks, {
      onSuccess: () => {
        setIsCustomRetryModalOpen(false);
        setSelectedIds([]);
      },
    });
  };

  const handleAddToPlaylist = () => {
    if (selectedIds.length === 0) return;
    const toAdd = tracks.filter((t) => selectedIds.includes(t._id));
    if (toAdd.length === 0) return;
    openAddToPlaylistSheet(undefined, toAdd);
  };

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
    <div className="space-y-6 pb-32">
      {/* HEADER */}
      <PageHeader
        title="Quản lý bài hát"
        subtitle={`Thư viện hiện có ${meta.totalItems.toLocaleString("vi-VN")} bài hát.`}
        action={
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="shadow-brand bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-5 rounded-xl"
          >
            <Plus className="size-4 mr-1.5" /> Tải lên bài hát
          </Button>
        }
      />

      {/* LIVE KPI STRIP */}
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

      {/* FILTERS */}
      <div className="bg-card border border-border/60 rounded-2xl shadow-raised p-3 sm:p-4">
        <TrackFilters
          isAdmin
          params={filterParams}
          onSearch={handleSearch}
          onFilterChange={handleFilterChange}
          onReset={clearFilters}
        />
      </div>

      {/* TABLE */}
      <div
        className={cn(
          "rounded-2xl border border-border/60 bg-card shadow-raised overflow-hidden transition-opacity duration-200",
          isFetching && hasResults && "opacity-75",
        )}
      >
        {isLoading ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[50px]" />
                <TableHead className="w-[300px]">Bài hát</TableHead>
                <TableHead>Album</TableHead>
                <TableHead>Thể loại</TableHead>
                <TableHead>Thống kê</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableSkeleton
                rows={meta.pageSize || APP_CONFIG.PAGINATION_LIMIT}
                cols={7}
                hasAvatar
              />
            </TableBody>
          </Table>
        ) : !hasResults ? (
          !isFiltering ? (
            <MusicResult
              variant="empty-tracks"
              description="Chưa có bài hát nào trong thư viện"
            />
          ) : (
            <MusicResult
              variant="empty-tracks"
              description="Không tìm thấy kết quả phù hợp! Thử bộ lọc khác."
              onClearFilters={clearFilters}
              onBack={onBack}
            />
          )
        ) : (
          <TrackTable
            tracks={tracks}
            isLoading={isLoading}
            onEdit={handleOpenEdit}
            onDelete={setTrackToDelete}
            retryFull={retryFull}
            retryTranscode={retryTranscode}
            retryLyrics={retryLyrics}
            retryKaraoke={retryKaraoke}
            retryMood={retryMood}
            startIndex={
              (meta.page - 1) * (meta.pageSize ?? APP_CONFIG.PAGINATION_LIMIT)
            }
            selectedIds={selectedIds}
            onSelectOne={handleSelectOne}
            onSelectAll={handleSelectAll}
          />
        )}
      </div>

      {/* PAGINATION */}
      {!isLoading && tracks.length > 0 && (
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

      {/* BULK ACTION BAR */}
      <BulkActionBar
        selectedCount={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onEditAlbum={() => setBulkMode("album")}
        onEditMetadata={() => setBulkMode("metadata")}
        onEditLegal={() => setBulkMode("legal")}
        onAddToPlaylist={handleAddToPlaylist}
        onDelete={() =>
          openBulkConfirm({
            type: "delete",
            title: "Xóa bài hát",
            isDestructive: true,
          })
        }
        onRetryTranscode={() =>
          openBulkConfirm({
            type: "retry_transcode",
            title: "Xử lý lại âm thanh (HLS)",
          })
        }
        onRetryLyrics={() =>
          openBulkConfirm({
            type: "retry_lyrics",
            title: "Tìm lại lời bài hát",
          })
        }
        onRetryKaraoke={() =>
          openBulkConfirm({
            type: "retry_karaoke",
            title: "Căn nhịp Karaoke",
          })
        }
        onRetryMood={() =>
          openBulkConfirm({
            type: "retry_mood",
            title: "Tìm lại Mood Video",
          })
        }
        onRetryFull={() =>
          openBulkConfirm({
            type: "retry_full",
            title: "Xử lý lại toàn bộ (Full Pipeline)",
          })
        }
        onRetryAi={() =>
          openBulkConfirm({
            type: "retry_ai",
            title: "Phân tích AI Metadata",
          })
        }
        onRetryCustom={() => {
          if (selectedIds.length === 0) return;
          setCustomTasks(["lyrics", "ai", "mood"]);
          setIsCustomRetryModalOpen(true);
        }}
        onTogglePublic={() =>
          openBulkConfirm({ type: "public", title: "Đặt công khai" })
        }
        onToggleExplicit={() =>
          openBulkConfirm({ type: "explicit", title: "Đặt nhãn 18+ (Explicit)" })
        }
        onChangeStatus={() =>
          openBulkConfirm({ type: "status", title: "Đổi trạng thái xử lý" })
        }
      />

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <TrackModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          trackToEdit={trackToEdit}
          onSubmit={handleSubmitForm}
          isPending={isMutating}
        />
      )}

      {/* BULK EDIT MODAL */}
      {bulkMode && (
        <BulkEditModal
          isOpen={Boolean(bulkMode)}
          onClose={() => setBulkMode(null)}
          selectedCount={selectedIds.length}
          initialTab={bulkMode}
          onSubmit={handleBulkSubmit}
          isPending={isMutating}
        />
      )}

      {/* BULK ACTION CONFIRM */}
      <BulkActionConfirmModal
        isOpen={Boolean(bulkActionConfig)}
        onClose={() => setBulkActionConfig(null)}
        onConfirm={handleBulkConfirmAction}
        config={bulkActionConfig}
        count={selectedIds.length}
        isPending={isMutating}
      />

      {/* DELETE CONFIRM */}
      <ConfirmationModal
        isOpen={Boolean(trackToDelete)}
        onCancel={() => setTrackToDelete(null)}
        onConfirm={() => {
          if (trackToDelete)
            deleteTrack(trackToDelete._id, {
              onSuccess: () => setTrackToDelete(null),
            });
        }}
        title="Xóa bài hát?"
        isLoading={isMutating}
        description={
          <div className="space-y-3">
            <p className="text-sm text-foreground/80">
              Bạn có chắc chắn muốn xóa vĩnh viễn bài hát{" "}
              <strong className="text-foreground">
                {trackToDelete?.title}
              </strong>
              ?
            </p>
            <div className="bg-destructive/10 p-3 rounded-xl border border-destructive/25 flex items-start gap-2.5 text-destructive">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span className="font-medium text-xs leading-relaxed">
                Cảnh báo: Thao tác này sẽ xóa vĩnh viễn tệp âm thanh và toàn bộ
                dữ liệu liên quan. Không thể hoàn tác.
              </span>
            </div>
          </div>
        }
        confirmLabel="Xóa vĩnh viễn"
        isDestructive
      />

      {/* CUSTOM RETRY MODAL */}
      <ConfirmationModal
        isOpen={isCustomRetryModalOpen}
        onCancel={() => setIsCustomRetryModalOpen(false)}
        onConfirm={handleConfirmCustomRetry}
        title="Tùy chỉnh xử lý lại"
        isLoading={isMutating}
        confirmLabel="Chạy tác vụ"
        description={
          <div className="space-y-4 py-2">
            <p className="text-sm text-foreground/80">
              Chọn các bước cần xử lý lại cho{" "}
              <strong className="font-mono">{selectedIds.length}</strong> bài
              hát (tối ưu chỉ tải audio một lần):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { id: "ai", label: "Phân tích AI" },
                { id: "lyrics", label: "Lấy lời (Lyrics)" },
                { id: "mood", label: "Video nền (Mood)" },
                { id: "karaoke", label: "Căn nhịp (Karaoke)" },
                { id: "transcode", label: "Xử lý âm thanh (HLS)" },
              ].map((task) => (
                <label
                  key={task.id}
                  className="flex items-center gap-2.5 p-3 border border-border/60 rounded-xl hover:bg-surface-1 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={customTasks.includes(task.id)}
                    onChange={(e) => {
                      setCustomTasks((prev) =>
                        e.target.checked
                          ? [...prev, task.id]
                          : prev.filter((t) => t !== task.id),
                      );
                    }}
                    className="rounded border-border text-primary focus:ring-primary size-4"
                  />
                  <span className="text-sm font-medium">{task.label}</span>
                </label>
              ))}
            </div>
          </div>
        }
      />
    </div>
  );
};

export default TrackManagementPage;
