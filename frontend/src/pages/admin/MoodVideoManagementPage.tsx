"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Film,
  Layers,
  Plus,
  Video,
} from "lucide-react";
import { APP_CONFIG } from "@/config/constants";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/ui/PageHeader";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import Pagination from "@/utils/pagination";
import { useMoodVideoMutations } from "@/features/mood-video/hooks/useMoodVideoMutations";
import { useMoodVideosQuery } from "@/features/mood-video/hooks/useMoodVideoQuery";
import { useMoodVideoParams } from "@/features/mood-video/hooks/useMoodVideoParams";
import MoodVideoFilter from "@/features/mood-video/components/MoodVideoFilter";
import { MoodVideoGrid } from "@/features/mood-video/components/MoodVideoGrid";
import MoodVideoModal from "@/features/mood-video/components/MoodVideoModal";
import { IMoodVideo } from "@/features/mood-video/types";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { cn } from "@/lib/utils";

const MoodVideoManagementPage = () => {
  const onBack = useSmartBack();
  const isOffline = !useOnlineStatus();

  const {
    filterParams,
    handleSearch,
    handleFilterChange,
    handlePageChange,
    clearFilters,
  } = useMoodVideoParams(APP_CONFIG.PAGINATION_LIMIT || 12);

  const { data, isLoading, isFetching, refetch, isError, error } =
    useMoodVideosQuery(filterParams);

  const {
    createMoodVideoAsync,
    updateMoodVideoAsync,
    deleteMoodVideo,
    toggleActive,
    isMutating,
  } = useMoodVideoMutations();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<IMoodVideo | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<IMoodVideo | null>(null);

  const videos = useMemo<IMoodVideo[]>(
    () => data?.videos ?? [],
    [data?.videos],
  );
  const meta = data?.meta || {
    totalPages: 1,
    totalItems: 0,
    page: 1,
    pageSize: 12,
  };
  const hasResults = videos.length > 0;

  const kpis = useMemo(() => {
    const activeCount = videos.filter((v) => v.isActive).length;
    const inactiveCount = videos.length - activeCount;
    const totalUsage = videos.reduce((sum, v) => sum + (v.usageCount || 0), 0);
    return [
      {
        label: "Tổng Canvas",
        value: meta.totalItems,
        hint: "Toàn thư viện",
        icon: Film,
        tone: "text-primary bg-primary/10 border-primary/20",
      },
      {
        label: "Đang bật (trang)",
        value: activeCount,
        hint: "Khả dụng gán bài",
        icon: CheckCircle2,
        tone: "text-success bg-success/10 border-success/20",
      },
      {
        label: "Đang ẩn (trang)",
        value: inactiveCount,
        hint: "Tạm ngưng hiển thị",
        icon: EyeOff,
        tone: "text-warning bg-warning/10 border-warning/20",
      },
      {
        label: "Lượt gán bài hát (trang)",
        value: totalUsage,
        hint: `${videos.length} video đang xem`,
        icon: Layers,
        tone: "text-info bg-info/10 border-info/20",
      },
    ];
  }, [videos, meta.totalItems]);

  const handleOpenCreate = () => {
    setEditingVideo(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (video: IMoodVideo) => {
    setEditingVideo(video);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    const video = videos.find((v) => v._id === id);
    if (video) setVideoToDelete(video);
  };

  const handleConfirmDelete = () => {
    if (!videoToDelete) return;
    deleteMoodVideo(videoToDelete._id, {
      onSuccess: () => setVideoToDelete(null),
    });
  };

  // Rethrow errors so MoodVideoModal form handles server validation errors
  const handleFormSubmit = async (formData: FormData) => {
    if (editingVideo) {
      await updateMoodVideoAsync(editingVideo._id, formData);
    } else {
      await createMoodVideoAsync(formData);
    }
    setIsModalOpen(false);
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
    <div className="space-y-6 pb-12">
      {/* HEADER */}
      <PageHeader
        title="Thư viện Mood Video"
        subtitle={`Đang quản lý ${meta.totalItems.toLocaleString("vi-VN")} video nền Canvas dọc 9:16 cho bài hát.`}
        action={
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="shadow-brand bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-5 rounded-xl"
          >
            <Plus className="size-4 mr-1.5" /> Tải lên Canvas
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

      {/* FILTER */}
      <MoodVideoFilter
        params={filterParams}
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        onReset={clearFilters}
      />

      {/* CONTENT GRID */}
      <div
        className={cn(
          "min-h-[400px] transition-opacity duration-200",
          isFetching && hasResults && "opacity-75",
        )}
      >
        <MoodVideoGrid
          videos={videos}
          isLoading={isLoading}
          onEdit={handleEditClick}
          onDelete={handleDeleteClick}
          onToggleActive={toggleActive}
          onAddClick={handleOpenCreate}
        />
      </div>

      {/* PAGINATION */}
      {!isLoading && videos.length > 0 && (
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

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <MoodVideoModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          videoToEdit={editingVideo}
          onSubmit={handleFormSubmit}
          isPending={isMutating}
        />
      )}

      {/* DELETE CONFIRMATION */}
      <ConfirmationModal
        isOpen={Boolean(videoToDelete)}
        onCancel={() => setVideoToDelete(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isMutating}
        title="Xóa Mood Video?"
        description={
          <div className="space-y-3">
            <p className="text-sm text-foreground/80">
              Bạn có chắc chắn muốn xóa{" "}
              <strong className="text-foreground">
                {videoToDelete?.title}
              </strong>
              ?
            </p>
            <div className="bg-destructive/10 p-3 rounded-xl border border-destructive/25 text-destructive text-xs font-medium space-y-1">
              <p className="flex items-center gap-2 font-bold">
                <Video className="size-4 shrink-0" />
                Video này đang được gắn cho{" "}
                <span className="font-mono">
                  {videoToDelete?.usageCount || 0}
                </span>{" "}
                bài hát.
              </p>
              <p className="opacity-85 leading-relaxed">
                Hãy gỡ video khỏi các bài hát liên quan trước khi xóa vĩnh viễn.
              </p>
            </div>
          </div>
        }
        confirmLabel="Xác nhận xóa"
        isDestructive
      />
    </div>
  );
};

export default MoodVideoManagementPage;
