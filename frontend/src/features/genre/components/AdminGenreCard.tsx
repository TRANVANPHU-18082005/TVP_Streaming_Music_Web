import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  MoreVertical,
  Edit,
  Trash2,
  TrendingUp,
  RotateCcw,
  PowerOff,
  Power,
  Hash,
  ExternalLink,
  Music2,
  FolderTree,
} from "lucide-react";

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
import { getContrastInk } from "@/utils/color";
import { cn } from "@/lib/utils";
import { IGenre } from "../types";

interface AdminGenreCardProps {
  genre: IGenre;
  onEdit: (genre: IGenre) => void;
  onDelete: (genre: IGenre) => void;
  onRestore: (genre: IGenre) => void;
  onToggleStatus: (genre: IGenre) => void;
  isMutating: boolean;
}

const AdminGenreCard: React.FC<AdminGenreCardProps> = ({
  genre,
  onEdit,
  onDelete,
  onRestore,
  onToggleStatus,
  isMutating,
}) => {
  const navigate = useNavigate();

  const handleAction = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    action();
  };

  const parentName =
    typeof genre.parentId === "object" && genre.parentId?.name
      ? genre.parentId.name
      : null;

  const monogramInk =
    genre.color && getContrastInk(genre.color) === "dark"
      ? "text-media-bg/60"
      : "text-media-fg/55";

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      onClick={() => navigate(`/genres/${genre.slug}`)}
      className={cn(
        "group cursor-pointer rounded-2xl border bg-card shadow-raised transition-all duration-300 flex flex-col overflow-hidden",
        genre.isDeleted
          ? "border-destructive/40 opacity-85 hover:opacity-100"
          : !genre.isActive
            ? "border-warning/35 hover:border-warning/60"
            : "border-border/60 hover:border-primary/40 hover:shadow-floating",
      )}
    >
      {/* ================= ARTWORK ================= */}
      <div
        className="relative aspect-square overflow-hidden bg-media-bg"
        style={{
          background: genre.gradient || genre.color || undefined,
        }}
      >
        {genre.image ? (
          <ImageWithFallback
            src={genre.image}
            alt={genre.name}
            className={cn(
              "size-full object-cover transition-transform duration-700 group-hover:scale-105",
              (genre.isDeleted || !genre.isActive) && "grayscale-[0.45]",
            )}
          />
        ) : (
          <div
            className={cn(
              "size-full flex items-center justify-center font-display font-extrabold text-4xl uppercase tracking-wider select-none",
              monogramInk,
            )}
          >
            {genre.name.substring(0, 2)}
          </div>
        )}

        {/* Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-media-bg/90 via-media-bg/20 to-media-bg/40 opacity-70 group-hover:opacity-85 transition-opacity" />

        {/* Deleted Ribbon */}
        {genre.isDeleted && (
          <div className="absolute top-3 -right-8 z-20 rotate-45 bg-destructive text-destructive-foreground px-9 py-0.5 text-[10px] font-bold uppercase tracking-widest shadow-raised">
            Đã xóa
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1.5 flex-wrap z-10">
          {genre.isTrending ? (
            <Badge className="text-[10px] font-bold uppercase tracking-wider bg-overlay/75 hover:bg-overlay/90 text-warning backdrop-blur-md border border-warning/35 flex items-center gap-1">
              <TrendingUp className="size-3" /> Thịnh hành
            </Badge>
          ) : (
            <Badge className="text-[10px] font-semibold bg-overlay/75 text-media-fg backdrop-blur-md border border-media-border/50 flex items-center gap-1">
              <FolderTree className="size-2.5" />
              {parentName ? parentName : "Thể loại gốc"}
            </Badge>
          )}

          {!genre.isDeleted && !genre.isActive && (
            <Badge
              variant="outline"
              className="text-[10px] font-bold uppercase tracking-wider bg-overlay/75 text-warning border-warning/40 backdrop-blur-md"
            >
              Đang ẩn
            </Badge>
          )}
        </div>

        {/* Bottom Color Swatch & Track Count */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10 text-media-fg">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border/50 px-2 py-0.5 text-[10px] font-mono uppercase">
            <span
              className="size-2.5 rounded-full border border-media-border shrink-0"
              style={{ backgroundColor: genre.color || undefined }}
              aria-hidden="true"
            />
            {genre.color || "—"}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border/50 px-2 py-0.5 text-[10px] font-mono font-bold tabular-nums">
            <Music2 className="size-3 text-primary" aria-hidden="true" />
            {(genre.trackCount || 0).toLocaleString("vi-VN")}
          </span>
        </div>
      </div>

      {/* ================= INFO AREA ================= */}
      <div className="p-3.5 sm:p-4 flex flex-col gap-2.5 flex-1">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0 flex-1">
            <Link
              to={`/genres/${genre.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="block font-display font-bold text-[15px] leading-tight truncate text-foreground group-hover:text-primary transition-colors"
              title={genre.name}
            >
              {genre.name}
            </Link>
            <p
              className="text-xs text-muted-foreground truncate mt-1"
              title={genre.description}
            >
              {genre.description || (
                <span className="italic opacity-65">Chưa có mô tả</span>
              )}
            </p>
          </div>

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
              className="w-48 rounded-xl border-border/60 bg-popover shadow-floating"
            >
              <DropdownMenuItem
                onClick={(e) =>
                  handleAction(e, () => navigate(`/genres/${genre.slug}`))
                }
                className="font-medium cursor-pointer"
              >
                <ExternalLink className="mr-2 size-4 text-muted-foreground" />
                Xem trang chi tiết
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => handleAction(e, () => onEdit(genre))}
                className="font-medium cursor-pointer"
              >
                <Edit className="mr-2 size-4 text-primary" />
                Chỉnh sửa thông tin
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => handleAction(e, () => onToggleStatus(genre))}
                disabled={isMutating || genre.isDeleted}
                className="font-medium cursor-pointer"
              >
                {genre.isActive ? (
                  <>
                    <PowerOff className="mr-2 size-4 text-warning" />
                    Ẩn thể loại
                  </>
                ) : (
                  <>
                    <Power className="mr-2 size-4 text-success" />
                    Hiện thể loại
                  </>
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {genre.isDeleted ? (
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, () => onRestore(genre))}
                  disabled={isMutating}
                  className="font-medium cursor-pointer text-success focus:text-success focus:bg-success/10"
                >
                  <RotateCcw className="mr-2 size-4" />
                  Khôi phục thể loại
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={(e) => handleAction(e, () => onDelete(genre))}
                  disabled={isMutating}
                  className="font-medium text-destructive focus:text-destructive cursor-pointer focus:bg-destructive/10"
                >
                  <Trash2 className="mr-2 size-4" />
                  Xóa thể loại
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Metadata */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground font-mono tabular-nums">
          <div className="flex items-center gap-1" title="Độ ưu tiên">
            <Hash className="size-3 opacity-70" aria-hidden="true" />
            <span>Ưu tiên: {genre.priority ?? 0}</span>
          </div>
          <span>{(genre.trackCount || 0).toLocaleString("vi-VN")} bài hát</span>
        </div>

        {/* 1-Click Quick Actions */}
        <div className="mt-auto pt-2.5 border-t border-border/50 grid grid-cols-2 gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={(e) => handleAction(e, () => onEdit(genre))}
            className="h-8 rounded-lg text-[11px] font-bold bg-surface-2 hover:bg-primary/15 hover:text-primary border border-transparent hover:border-primary/25 transition-colors"
          >
            <Edit className="size-3.5 mr-1" />
            Sửa
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isMutating || genre.isDeleted}
            onClick={(e) => handleAction(e, () => onToggleStatus(genre))}
            className={cn(
              "h-8 rounded-lg text-[11px] font-bold bg-surface-2 border border-transparent transition-colors",
              genre.isActive
                ? "hover:bg-warning/15 hover:text-warning hover:border-warning/25"
                : "hover:bg-success/15 hover:text-success hover:border-success/25",
            )}
          >
            {genre.isActive ? (
              <>
                <PowerOff className="size-3.5 mr-1" />
                Ẩn
              </>
            ) : (
              <>
                <Power className="size-3.5 mr-1" />
                Hiện
              </>
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminGenreCard;
