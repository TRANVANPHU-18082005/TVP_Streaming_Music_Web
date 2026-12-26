import React from "react";
import {
  AudioWaveform,
  CheckCircle2,
  ChevronUp,
  Disc,
  FileText,
  Film,
  Globe,
  Layers,
  ListPlus,
  Mic2,
  RefreshCw,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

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

  const hasStatusMenu = Boolean(
    onTogglePublic || onToggleExplicit || onChangeStatus || onEditLegal,
  );

  const hasRetryMenu = Boolean(
    onRetryCustom ||
      onRetryFull ||
      onRetryAi ||
      onRetryTranscode ||
      onRetryLyrics ||
      onRetryKaraoke ||
      onRetryMood,
  );

  return (
    <div
      className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-[45] max-w-[96vw] animate-in slide-in-from-bottom-8 fade-in duration-200"
      role="region"
      aria-label="Thanh thao tác hàng loạt"
    >
      <div
        className={cn(
          "relative flex items-center gap-1.5 sm:gap-2 p-2",
          "rounded-2xl bg-popover/95 backdrop-blur-2xl text-foreground",
          "border border-border/80 shadow-floating",
          "before:pointer-events-none before:absolute before:inset-x-4 before:top-0 before:h-px",
          "before:bg-gradient-to-r before:from-transparent before:via-primary/35 before:to-transparent",
        )}
      >
        {/* ── Left: Selection count + clear ── */}
        <div className="flex items-center gap-1.5 pr-1 shrink-0">
          <div className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground px-2.5 sm:px-3 py-1.5 rounded-xl font-bold text-xs shadow-raised select-none whitespace-nowrap">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span className="font-mono tabular-nums">{selectedCount}</span>
            <span className="hidden sm:inline">bài</span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClear}
            title="Bỏ chọn tất cả"
            aria-label="Bỏ chọn tất cả"
            className="size-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-surface-2 shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="h-6 w-px bg-border/70 shrink-0" aria-hidden="true" />

        {/* ── Quick Edit 1-click actions ── */}
        <div className="flex items-center gap-1 shrink-0">
          <DockButton
            icon={<Tags className="size-4" />}
            label="Metadata"
            onClick={onEditMetadata}
          />
          <DockButton
            icon={<Disc className="size-4" />}
            label="Album"
            onClick={onEditAlbum}
          />
          {onAddToPlaylist && (
            <DockButton
              icon={<ListPlus className="size-4" />}
              label="Playlist"
              onClick={onAddToPlaylist}
            />
          )}
        </div>

        {/* ── Dropdown: Status & Rights ── */}
        {hasStatusMenu && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 px-2.5 sm:px-3 rounded-xl gap-1.5 text-xs font-semibold text-foreground hover:bg-surface-2 shrink-0 whitespace-nowrap"
              >
                <SlidersHorizontal className="size-4 text-primary shrink-0" />
                <span className="hidden md:inline">Trạng thái &amp; Quyền</span>
                <ChevronUp className="size-3.5 text-muted-foreground hidden sm:inline" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="center"
              sideOffset={10}
              className="z-[140] w-56 rounded-2xl bg-popover border-border/80 shadow-floating p-1.5"
            >
              <DropdownMenuLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-2.5 py-1.5">
                Hiển thị &amp; Quyền
              </DropdownMenuLabel>
              {onTogglePublic && (
                <DropdownMenuItem
                  onClick={onTogglePublic}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <Globe className="size-4 text-success shrink-0" />
                  <span>Công khai / Riêng tư</span>
                </DropdownMenuItem>
              )}
              {onToggleExplicit && (
                <DropdownMenuItem
                  onClick={onToggleExplicit}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <ShieldCheck className="size-4 text-warning shrink-0" />
                  <span>Nhãn nội dung 18+</span>
                </DropdownMenuItem>
              )}
              {onChangeStatus && (
                <DropdownMenuItem
                  onClick={onChangeStatus}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <CheckCircle2 className="size-4 text-info shrink-0" />
                  <span>Đổi trạng thái xử lý</span>
                </DropdownMenuItem>
              )}
              {onEditLegal && (
                <>
                  <DropdownMenuSeparator className="my-1 bg-border/60" />
                  <DropdownMenuItem
                    onClick={onEditLegal}
                    className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                  >
                    <FileText className="size-4 text-muted-foreground shrink-0" />
                    <span>Bản quyền / ISRC</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* ── Dropdown: Retry Pipeline ── */}
        {hasRetryMenu && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 px-2.5 sm:px-3 rounded-xl gap-1.5 text-xs font-semibold text-foreground hover:bg-surface-2 shrink-0 whitespace-nowrap"
              >
                <RefreshCw className="size-4 text-info shrink-0" />
                <span className="hidden md:inline">Xử lý lại</span>
                <ChevronUp className="size-3.5 text-muted-foreground hidden sm:inline" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="center"
              sideOffset={10}
              className="z-[140] w-60 rounded-2xl bg-popover border-border/80 shadow-floating p-1.5"
            >
              <DropdownMenuLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-2.5 py-1.5">
                Tác vụ xử lý âm thanh
              </DropdownMenuLabel>
              {onRetryCustom && (
                <DropdownMenuItem
                  onClick={onRetryCustom}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-semibold text-primary focus:text-primary focus:bg-primary/10"
                >
                  <Sliders className="size-4 shrink-0" />
                  <span>Tùy chỉnh bước xử lý...</span>
                </DropdownMenuItem>
              )}
              {onRetryFull && (
                <DropdownMenuItem
                  onClick={onRetryFull}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <Layers className="size-4 text-primary shrink-0" />
                  <span>Chạy lại toàn bộ (Full)</span>
                </DropdownMenuItem>
              )}
              {(onRetryCustom || onRetryFull) &&
                (onRetryAi ||
                  onRetryTranscode ||
                  onRetryLyrics ||
                  onRetryKaraoke ||
                  onRetryMood) && (
                  <DropdownMenuSeparator className="my-1 bg-border/60" />
                )}
              {onRetryAi && (
                <DropdownMenuItem
                  onClick={onRetryAi}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <Sparkles className="size-4 text-info shrink-0" />
                  <span>Phân tích AI Metadata</span>
                </DropdownMenuItem>
              )}
              {onRetryTranscode && (
                <DropdownMenuItem
                  onClick={onRetryTranscode}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <AudioWaveform className="size-4 text-success shrink-0" />
                  <span>Xử lý âm thanh (HLS)</span>
                </DropdownMenuItem>
              )}
              {onRetryLyrics && (
                <DropdownMenuItem
                  onClick={onRetryLyrics}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <FileText className="size-4 text-warning shrink-0" />
                  <span>Tìm lại lời bài hát</span>
                </DropdownMenuItem>
              )}
              {onRetryKaraoke && (
                <DropdownMenuItem
                  onClick={onRetryKaraoke}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <Mic2 className="size-4 text-primary shrink-0" />
                  <span>Căn nhịp Karaoke</span>
                </DropdownMenuItem>
              )}
              {onRetryMood && (
                <DropdownMenuItem
                  onClick={onRetryMood}
                  className="rounded-xl gap-2.5 py-2 px-2.5 cursor-pointer font-medium"
                >
                  <Film className="size-4 text-muted-foreground shrink-0" />
                  <span>Tìm lại Mood Video</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <div className="h-6 w-px bg-border/70 shrink-0" aria-hidden="true" />

        {/* ── Right: Destructive delete ── */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDelete}
          aria-label={`Xóa ${selectedCount} bài hát đã chọn`}
          className="h-9 px-2.5 sm:px-3.5 rounded-xl gap-1.5 bg-destructive/10 text-destructive border border-destructive/25 hover:bg-destructive hover:text-destructive-foreground font-bold text-xs transition-colors shrink-0"
        >
          <Trash2 className="size-4 shrink-0" />
          <span className="hidden sm:inline">Xóa</span>
        </Button>
      </div>
    </div>
  );
};

const DockButton = ({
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
    title={label}
    aria-label={label}
    className="h-9 px-2.5 sm:px-3 rounded-xl gap-1.5 text-xs font-semibold text-foreground hover:bg-surface-2 hover:text-foreground transition-colors active:scale-95 shrink-0 whitespace-nowrap"
    onClick={onClick}
  >
    {icon}
    <span className="hidden sm:inline">{label}</span>
  </Button>
);

export default BulkActionBar;
