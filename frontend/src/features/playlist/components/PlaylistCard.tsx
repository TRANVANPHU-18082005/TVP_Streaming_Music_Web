import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MoreVertical,
  Edit,
  Trash2,
  Globe,
  Lock,
  Link as LinkIcon,
  User,
  FolderKanban,
  Play,
  ListMusic,
  RotateCcw,
  ExternalLink,
  Clock,
  Sparkles,
} from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditPlaylistTracksModal } from "@/features/playlist/components/EditPlaylistTracksModal";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IPlaylist } from "../types";
import { cn } from "@/lib/utils";
import { formatTime } from "@/utils/format";

interface PlaylistCardProps {
  playlist: IPlaylist;
  isMutating: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onRestore?: () => void;
}

const VISIBILITY_META = {
  public: {
    label: "Công khai",
    icon: Globe,
    className: "text-success border-success/30 bg-overlay/75",
  },
  private: {
    label: "Riêng tư",
    icon: Lock,
    className: "text-destructive border-destructive/30 bg-overlay/75",
  },
  unlisted: {
    label: "Bảo mật link",
    icon: LinkIcon,
    className: "text-info border-info/30 bg-overlay/75",
  },
} as const;

const TYPE_LABELS: Record<string, string> = {
  playlist: "Playlist",
  album: "Album",
  radio: "Radio",
  mix: "Mix",
};

const PlaylistCard: React.FC<PlaylistCardProps> = ({
  playlist,
  isMutating,
  onEdit,
  onDelete,
  onRestore,
}) => {
  const navigate = useNavigate();
  const [editTrackPlaylist, setEditTrackPlaylist] = useState(false);

  const handleNavigate = () => {
    navigate(`/playlists/${playlist._id}`);
  };

  const handleAction = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    action();
  };

  const visibilityInfo =
    VISIBILITY_META[playlist.visibility] ?? VISIBILITY_META.public;
  const VisibilityIcon = visibilityInfo.icon;

  return (
    <>
      <motion.div
        whileHover={{ y: -3 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        onClick={handleNavigate}
        className={cn(
          "group cursor-pointer rounded-2xl border bg-card shadow-raised transition-all duration-300 flex flex-col overflow-hidden",
          playlist.isDeleted
            ? "border-destructive/40 opacity-85 hover:opacity-100"
            : "border-border/60 hover:border-primary/40 hover:shadow-floating",
        )}
      >
        {/* ================= ARTWORK ================= */}
        <div className="relative aspect-square overflow-hidden bg-media-bg">
          <ImageWithFallback
            src={playlist.coverImage}
            alt={playlist.title}
            className={cn(
              "size-full object-cover transition-transform duration-700 group-hover:scale-105",
              playlist.isDeleted && "grayscale-[0.5]",
            )}
          />

          {/* Gradient Scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-media-bg/90 via-media-bg/25 to-media-bg/40 opacity-65 group-hover:opacity-80 transition-opacity" />

          {/* Deleted Ribbon */}
          {playlist.isDeleted && (
            <div className="absolute top-3 -right-8 z-20 rotate-45 bg-destructive text-destructive-foreground px-9 py-0.5 text-[10px] font-bold uppercase tracking-widest shadow-raised">
              Đã xóa
            </div>
          )}

          {/* Top Badges */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 z-10">
            {playlist.isSystem ? (
              <Badge className="text-[10px] font-bold uppercase tracking-wider bg-primary/90 hover:bg-primary text-primary-foreground backdrop-blur-md border border-primary/40 flex items-center gap-1 shadow-raised">
                <Sparkles className="size-3" /> Hệ thống
              </Badge>
            ) : (
              <Badge className="text-[10px] font-bold uppercase tracking-wider bg-overlay/75 hover:bg-overlay/90 text-media-fg backdrop-blur-md border border-media-border flex items-center gap-1">
                <User className="size-3" /> Người dùng
              </Badge>
            )}

            {!playlist.isDeleted && (
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-semibold backdrop-blur-md flex items-center gap-1 px-2 py-0.5",
                  visibilityInfo.className,
                )}
              >
                <VisibilityIcon className="size-2.5" />
                <span className="hidden sm:inline">{visibilityInfo.label}</span>
              </Badge>
            )}
          </div>

          {/* Center Play Button Overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Button
              type="button"
              size="icon"
              aria-label={`Mở ${playlist.title}`}
              onClick={(e) => handleAction(e, handleNavigate)}
              className="pointer-events-auto size-12 sm:size-13 rounded-full bg-primary text-primary-foreground shadow-brand opacity-0 scale-90 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100 hover:bg-primary/90"
            >
              <Play className="size-5 ml-0.5 fill-current" />
            </Button>
          </div>

          {/* Bottom Type & Track Count */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10 text-media-fg">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              <span
                className="size-2 rounded-full border border-media-border shrink-0"
                style={{ backgroundColor: playlist.themeColor || undefined }}
              />
              {TYPE_LABELS[playlist.type] ?? playlist.type}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border px-2 py-0.5 text-[10px] font-mono font-bold tabular-nums">
              <ListMusic className="size-3 text-primary" />
              {playlist.totalTracks || 0}
            </span>
          </div>
        </div>

        {/* ================= INFO AREA ================= */}
        <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 flex-1">
          <div className="flex justify-between items-start gap-2">
            <div className="min-w-0 flex-1">
              <h3
                className="font-display font-bold text-[15px] leading-tight truncate text-foreground group-hover:text-primary transition-colors"
                title={playlist.title}
              >
                {playlist.title}
              </h3>
              <p
                className="text-xs text-muted-foreground truncate mt-1"
                title={playlist.description}
              >
                {playlist.description || (
                  <span className="italic opacity-65">Chưa có mô tả</span>
                )}
              </p>
            </div>

            {/* Action Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Mở menu tùy chọn"
                  className="size-8 -mr-1.5 text-muted-foreground hover:text-foreground shrink-0 rounded-lg"
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 rounded-xl border-border/60 bg-popover shadow-floating"
              >
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, handleNavigate)}
                  className="font-medium cursor-pointer"
                >
                  <ExternalLink className="mr-2 size-4 text-muted-foreground" />
                  Xem chi tiết
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) =>
                    handleAction(e, () => setEditTrackPlaylist(true))
                  }
                  className="font-medium cursor-pointer"
                >
                  <FolderKanban className="mr-2 size-4 text-info" />
                  Quản lý bài hát
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, onEdit)}
                  className="font-medium cursor-pointer"
                >
                  <Edit className="mr-2 size-4 text-primary" />
                  Chỉnh sửa thông tin
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {playlist.isDeleted ? (
                  <DropdownMenuItem
                    onClick={(e) =>
                      handleAction(e, () => (onRestore ? onRestore() : onDelete()))
                    }
                    className="font-medium cursor-pointer text-success focus:text-success focus:bg-success/10"
                    disabled={isMutating}
                  >
                    <RotateCcw className="mr-2 size-4" />
                    Khôi phục playlist
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onClick={(e) => handleAction(e, onDelete)}
                    className="font-medium cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                    disabled={isMutating}
                  >
                    <Trash2 className="mr-2 size-4" />
                    Xóa playlist
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Owner & Duration Meta */}
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 truncate min-w-0">
              <User className="size-3 shrink-0 opacity-70" />
              <span className="truncate font-medium">
                {playlist.user?.fullName || "Không rõ"}
              </span>
            </div>
            {playlist.totalDuration > 0 && (
              <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums text-[10px]">
                <Clock className="size-3 opacity-70" />
                {formatTime(playlist.totalDuration)}
              </div>
            )}
          </div>

          {/* 1-Click Quick Actions */}
          <div className="mt-auto pt-2.5 border-t border-border/50 grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={(e) => handleAction(e, () => setEditTrackPlaylist(true))}
              className="h-8 rounded-lg text-[11px] font-bold bg-surface-2 hover:bg-info/15 hover:text-info border border-transparent hover:border-info/25 transition-colors"
            >
              <FolderKanban className="size-3.5 mr-1" />
              Bài hát
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={(e) => handleAction(e, onEdit)}
              className="h-8 rounded-lg text-[11px] font-bold bg-surface-2 hover:bg-primary/15 hover:text-primary border border-transparent hover:border-primary/25 transition-colors"
            >
              <Edit className="size-3.5 mr-1" />
              Sửa
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Modal Quản lý bài hát */}
      <EditPlaylistTracksModal
        isOpen={editTrackPlaylist}
        onClose={() => setEditTrackPlaylist(false)}
        playlistId={playlist._id}
      />
    </>
  );
};

export default PlaylistCard;
