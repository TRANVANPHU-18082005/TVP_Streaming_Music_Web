import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Calendar,
  Disc,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  Eye,
  EyeOff,
  RotateCcw,
  ExternalLink,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IAlbum } from "../types";

const TYPE_LABELS: Record<string, string> = {
  album: "Album",
  single: "Single",
  ep: "EP",
  compilation: "Tuyển tập",
};

interface AlbumCardProps {
  album: IAlbum;
  onEdit: (album: IAlbum) => void;
  onDelete: () => void;
  onRestore?: () => void;
  onToggleVisibility?: () => void;
  isMutating: boolean;
}

const AlbumCard: React.FC<AlbumCardProps> = ({
  album,
  onEdit,
  onDelete,
  onRestore,
  onToggleVisibility,
  isMutating,
}) => {
  const navigate = useNavigate();

  const handleView = () => {
    navigate(`/albums/${album.slug || album._id}`);
  };

  const handleAction = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    action();
  };

  const artistName =
    typeof album.artist === "object" && album.artist?.name
      ? album.artist.name
      : "";
  const typeLabel = TYPE_LABELS[album.type ?? "album"] || "Album";

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      onClick={handleView}
      className={cn(
        "group cursor-pointer bg-card rounded-2xl border border-border/60 shadow-raised hover:shadow-floating hover:border-primary/40 transition-all duration-300 flex flex-col overflow-hidden",
        (album.isDeleted || !album.isPublic) && "opacity-90",
      )}
    >
      {/* Artwork */}
      <div className="relative aspect-square overflow-hidden bg-surface-2">
        <ImageWithFallback
          src={album.coverImage}
          alt={album.title}
          className={cn(
            "size-full object-cover transition-transform duration-700 group-hover:scale-105",
            album.isDeleted && "grayscale",
          )}
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-media-bg/75 via-media-bg/15 to-media-bg/35 opacity-60 group-hover:opacity-80 transition-opacity"
        />

        {/* Top badges & visibility toggle */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-start gap-2 z-10">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge className="text-[10px] font-bold uppercase tracking-wider bg-media-bg/70 text-media-fg backdrop-blur-md border border-media-border/20">
              {typeLabel}
            </Badge>
            {album.themeColor && (
              <span
                title={`Màu chủ đề: ${album.themeColor}`}
                aria-label={`Màu chủ đề ${album.themeColor}`}
                className="size-4 rounded-full border border-media-border/40 shadow-raised shrink-0"
                style={{ backgroundColor: album.themeColor }}
              />
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleVisibility && !album.isDeleted && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isMutating}
                aria-label={album.isPublic ? "Chuyển riêng tư" : "Công khai đĩa nhạc"}
                title={album.isPublic ? "Đang công khai" : "Đang riêng tư"}
                onClick={(e) => handleAction(e, onToggleVisibility)}
                className={cn(
                  "size-7 rounded-full backdrop-blur-md border border-media-border/25 shadow-raised",
                  album.isPublic
                    ? "bg-success/25 text-success hover:bg-success/35"
                    : "bg-warning/25 text-warning hover:bg-warning/35",
                )}
              >
                {album.isPublic ? (
                  <Eye className="size-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="size-3.5" aria-hidden="true" />
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Status ribbons bottom */}
        {(album.isDeleted || !album.isPublic) && (
          <div className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5">
            {album.isDeleted ? (
              <Badge className="text-[10px] font-bold uppercase tracking-wider bg-destructive/85 text-destructive-foreground border-none shadow-raised">
                Đã xóa
              </Badge>
            ) : (
              <Badge className="text-[10px] font-bold uppercase tracking-wider bg-warning/90 text-media-bg border-none shadow-raised flex items-center gap-1">
                <EyeOff className="size-3" aria-hidden="true" /> Riêng tư
              </Badge>
            )}
          </div>
        )}

        {/* Center play button */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="size-12 sm:size-13 rounded-full bg-primary text-primary-foreground shadow-brand flex items-center justify-center opacity-0 scale-90 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100">
            <Play className="size-5 ml-0.5 fill-current" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Info Area */}
      <div className="p-3.5 sm:p-4 flex flex-col gap-2 flex-1">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className="font-display font-bold text-sm sm:text-[15px] leading-tight truncate text-foreground group-hover:text-primary transition-colors"
              title={album.title}
            >
              {album.title}
            </h3>
            <p
              className="text-xs text-muted-foreground truncate mt-0.5"
              title={artistName || undefined}
            >
              {artistName || (
                <span className="italic opacity-70">Nghệ sĩ ẩn danh</span>
              )}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Mở menu thao tác"
                className="size-7 -mr-1.5 text-muted-foreground hover:text-foreground shrink-0 rounded-lg"
              >
                <MoreVertical className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1">
              <DropdownMenuItem
                onClick={(e) => handleAction(e, () => onEdit(album))}
                className="font-medium cursor-pointer"
              >
                <Edit className="mr-2 size-4 text-primary" aria-hidden="true" />
                Chỉnh sửa
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => handleAction(e, handleView)}
                className="font-medium cursor-pointer"
              >
                <ExternalLink
                  className="mr-2 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Xem trang công khai
              </DropdownMenuItem>
              {onToggleVisibility && !album.isDeleted && (
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, onToggleVisibility)}
                  className="font-medium cursor-pointer"
                >
                  {album.isPublic ? (
                    <>
                      <EyeOff
                        className="mr-2 size-4 text-warning"
                        aria-hidden="true"
                      />
                      Chuyển riêng tư
                    </>
                  ) : (
                    <>
                      <Eye
                        className="mr-2 size-4 text-success"
                        aria-hidden="true"
                      />
                      Công khai đĩa nhạc
                    </>
                  )}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              {album.isDeleted ? (
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, () => (onRestore ?? onDelete)())}
                  className="font-bold cursor-pointer text-success focus:bg-success/10"
                >
                  <RotateCcw className="mr-2 size-4" aria-hidden="true" />
                  Khôi phục đĩa nhạc
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, onDelete)}
                  className="font-bold text-destructive focus:text-destructive cursor-pointer focus:bg-destructive/10"
                >
                  <Trash2 className="mr-2 size-4" aria-hidden="true" />
                  Xóa đĩa nhạc
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Metadata */}
        <div className="flex items-center gap-2.5 mt-auto pt-2.5 border-t border-dashed border-border/60 text-xs text-muted-foreground font-medium">
          <span className="flex items-center gap-1 font-mono tabular-nums">
            <Calendar className="size-3.5 opacity-75" aria-hidden="true" />
            {album.releaseYear || "—"}
          </span>
          <span className="size-1 rounded-full bg-border" aria-hidden="true" />
          <span className="flex items-center gap-1 font-mono tabular-nums">
            <Disc className="size-3.5 opacity-75" aria-hidden="true" />
            {album.totalTracks || 0}
            <span className="font-sans">bài</span>
          </span>
        </div>

        {/* 1-Click Quick Actions */}
        <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-border/50">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => handleAction(e, () => onEdit(album))}
            className="h-8 text-xs font-semibold rounded-lg border-border/60 hover:bg-primary/10 hover:text-primary hover:border-primary/35"
          >
            <Edit className="size-3.5 mr-1.5" aria-hidden="true" />
            Sửa
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={(e) => handleAction(e, handleView)}
            className="h-8 text-xs font-semibold rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-2"
          >
            <ExternalLink className="size-3.5 mr-1.5" aria-hidden="true" />
            Xem
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default AlbumCard;
