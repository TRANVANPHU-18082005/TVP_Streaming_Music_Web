import React from "react";
import {
  X,
  Disc,
  Plus,
  Tags,
  Trash2,
  CheckCircle2,
  RefreshCw,
  FileText,
  Video,
  Sparkles,
  Layers,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface BulkActionBarProps {
  selectedCount: number;
  onClear: () => void;
  onEditAlbum: () => void;
  onEditMetadata: () => void;
  onEditLegal?: () => void;
  onDelete: () => void;
  onAddToPlaylist?: () => void;
  onRetryTranscode?: () => void;
  onRetryLyrics?: () => void;
  onRetryKaraoke?: () => void;
  onRetryMood?: () => void;
  onRetryFull?: () => void;
  onRetryAi?: () => void;
  onRetryCustom?: () => void;
  onTogglePublic?: () => void;
  onToggleExplicit?: () => void;
  onChangeStatus?: () => void;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  onClear,
  onEditAlbum,
  onRetryLyrics,
  onRetryMood,
  onRetryKaraoke,
  onRetryTranscode,
  onRetryFull,
  onRetryAi,
  onRetryCustom,
  onEditMetadata,
  onDelete,
  onTogglePublic,
  onToggleExplicit,
  onAddToPlaylist,
  onChangeStatus,
  onEditLegal,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[45] flex justify-center animate-in slide-in-from-bottom-10 fade-in duration-300 w-max max-w-[95vw]">
      <div className="bg-foreground text-background rounded-full shadow-floating p-2 pr-3 flex items-center gap-2 sm:gap-3 border border-border/20 overflow-x-auto no-scrollbar">
        {/* === Left: Info & Clear === */}
        <div className="flex items-center gap-2 pl-1 shrink-0">
          <div className="flex items-center gap-2 bg-primary text-primary-foreground px-3 py-1.5 rounded-full font-bold text-xs shadow-raised select-none whitespace-nowrap">
            <CheckCircle2 className="size-3.5 fill-current" />
            <span className="font-mono tabular-nums">{selectedCount}</span>
            <span className="hidden sm:inline">đã chọn</span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClear}
            className="text-background/70 hover:text-background hover:bg-background/20 size-8 rounded-full shrink-0"
            title="Bỏ chọn"
            aria-label="Bỏ chọn"
          >
            <X className="size-4 stroke-[2.5]" />
          </Button>
        </div>

        <Separator
          orientation="vertical"
          className="h-6 bg-background/20 hidden sm:block shrink-0"
        />

        {/* === Right: Actions === */}
        <div className="flex items-center gap-1">
          {onTogglePublic && (
            <ActionButton
              icon={<Globe className="size-4" />}
              label="Công khai"
              onClick={onTogglePublic}
            />
          )}
          {onToggleExplicit && (
            <ActionButton
              icon={<ShieldCheck className="size-4" />}
              label="18+"
              onClick={onToggleExplicit}
            />
          )}

          <div className="mx-1 w-px h-5 bg-background/20 shrink-0" />

          <ActionButton
            icon={<Disc className="size-4" />}
            label="Album"
            onClick={onEditAlbum}
          />
          <ActionButton
            icon={<Tags className="size-4" />}
            label="Metadata"
            onClick={onEditMetadata}
          />
          {onAddToPlaylist && (
            <ActionButton
              icon={<Plus className="size-4" />}
              label="Playlist"
              onClick={onAddToPlaylist}
            />
          )}
          {onEditLegal && (
            <ActionButton
              icon={<FileText className="size-4" />}
              label="Bản quyền"
              onClick={onEditLegal}
            />
          )}

          {onChangeStatus && (
            <>
              <ActionButton
                icon={<CheckCircle2 className="size-4" />}
                label="Trạng thái"
                onClick={onChangeStatus}
              />
              <div className="mx-1 w-px h-5 bg-background/20 shrink-0" />
            </>
          )}

          {(onRetryTranscode ||
            onRetryLyrics ||
            onRetryKaraoke ||
            onRetryMood ||
            onRetryFull ||
            onRetryAi ||
            onRetryCustom) && (
            <>
              {onRetryCustom && (
                <ActionButton
                  icon={<Sparkles className="size-4 text-primary" />}
                  label="Tùy chỉnh"
                  onClick={onRetryCustom}
                />
              )}
              {onRetryAi && (
                <ActionButton
                  icon={<Sparkles className="size-4 text-info" />}
                  label="Chạy AI"
                  onClick={onRetryAi}
                />
              )}
              {onRetryTranscode && (
                <ActionButton
                  icon={<RefreshCw className="size-4" />}
                  label="Xử lý HLS"
                  onClick={onRetryTranscode}
                />
              )}
              {onRetryLyrics && (
                <ActionButton
                  icon={<FileText className="size-4" />}
                  label="Lời bài hát"
                  onClick={onRetryLyrics}
                />
              )}
              {onRetryKaraoke && (
                <ActionButton
                  icon={<Video className="size-4" />}
                  label="Karaoke"
                  onClick={onRetryKaraoke}
                />
              )}
              {onRetryMood && (
                <ActionButton
                  icon={<Sparkles className="size-4" />}
                  label="Mood Video"
                  onClick={onRetryMood}
                />
              )}
              {onRetryFull && (
                <ActionButton
                  icon={<Layers className="size-4" />}
                  label="Chạy toàn bộ"
                  onClick={onRetryFull}
                />
              )}

              <div className="mx-1 w-px h-5 bg-background/20 shrink-0" />
            </>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="text-destructive hover:text-destructive-foreground hover:bg-destructive gap-2 h-9 rounded-full px-3 sm:px-4 transition-all group shrink-0"
          >
            <Trash2 className="size-4 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline font-bold">Xóa</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

const ActionButton = ({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    className="text-background font-semibold hover:bg-background/20 hover:text-background gap-2 h-9 rounded-full px-3 transition-all active:scale-95 shrink-0 whitespace-nowrap"
    onClick={onClick}
  >
    {icon}
    <span className="hidden sm:inline">{label}</span>
  </Button>
);

export default BulkActionBar;
