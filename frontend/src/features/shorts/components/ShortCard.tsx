import { ITrackShort } from "../types";
import { motion } from "framer-motion";
import {
  Edit2,
  Trash2,
  Eye,
  Heart,
  TvMinimalPlay,
  Sparkles,
  BadgeCheck,
  Ban,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";

interface ShortCardProps {
  short: ITrackShort;
  index: number;
  onEdit: (short: ITrackShort) => void;
  onDelete: (id: string) => void;
  onTogglePublish: (id: string, isPublished: boolean) => void;
  onReject?: (short: ITrackShort) => void;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
}

const fmtCount = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".0", "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(".0", "")}K`;
  return String(n || 0);
};

export const ShortCard = ({
  short,
  index,
  onEdit,
  onDelete,
  onTogglePublish,
  onReject,
  isSelected,
  onSelect,
}: ShortCardProps) => {
  const statusPill = (() => {
    if (short.moderationStatus === "rejected") {
      return {
        label: "Từ chối",
        cls: "bg-destructive/90 text-destructive-foreground",
      };
    }
    if (short.moderationStatus === "pending") {
      return {
        label: "Chờ duyệt",
        cls: "bg-warning/90 text-media-bg",
      };
    }
    if (short.isPublished) {
      return {
        label: "Hiển thị",
        cls: "bg-success/90 text-media-fg",
      };
    }
    return {
      label: "Nháp",
      cls: "bg-media-bg/75 backdrop-blur-sm text-media-fg/85",
    };
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.3) }}
      className={`group relative flex flex-col rounded-3xl overflow-hidden border transition-all duration-300 cursor-pointer bg-card/90 shadow-raised ${
        isSelected
          ? "border-primary shadow-brand ring-2 ring-primary/60 bg-primary/[0.04]"
          : "border-border/70 hover:border-primary/40 hover:shadow-elevated hover:-translate-y-1"
      }`}
    >
      {/* ── Thumbnail (9:16 ratio) ────────────────────────────────────────── */}
      <div
        className="relative w-full overflow-hidden bg-media-surface"
        style={{ aspectRatio: "9/16" }}
      >
        <ImageWithFallback
          src={short.moodVideo?.thumbnailUrl || short.track?.coverImage}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Scrim overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-media-bg/85 via-media-bg/20 to-transparent" />

        {/* Select checkbox */}
        {onSelect && (
          <button
            type="button"
            aria-label={isSelected ? "Bỏ chọn Short" : "Chọn Short"}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(short._id);
            }}
            className={`absolute top-2.5 left-2.5 z-20 size-6 rounded-md border-2 transition-all duration-200 flex items-center justify-center shadow-sm ${
              isSelected
                ? "bg-primary border-primary"
                : "bg-media-bg/50 border-media-border/60 opacity-0 group-hover:opacity-100 hover:bg-media-bg/75 hover:border-media-border"
            }`}
          >
            {isSelected && (
              <BadgeCheck className="size-4 text-primary-foreground" />
            )}
          </button>
        )}

        {/* AI Badge */}
        {short.suggestedByAi && (
          <div className="absolute top-2.5 right-2.5 z-10">
            <div className="flex items-center gap-1 bg-primary/90 text-primary-foreground shadow-sm backdrop-blur-sm px-1.5 py-0.5 rounded-md">
              <Sparkles className="size-2.5" />
              <span className="text-[9px] font-bold">AI</span>
            </div>
          </div>
        )}

        {/* Duration badge */}
        <div className="absolute bottom-2.5 right-2.5 z-10 bg-media-bg/75 shadow-sm backdrop-blur-sm px-1.5 py-0.5 rounded text-[10px] font-bold text-media-fg font-mono tabular-nums">
          {short.duration?.toFixed(0)}s
        </div>

        {/* Moderation / publish status */}
        <div className="absolute bottom-2.5 left-2.5 z-10">
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold shadow-sm ${statusPill.cls}`}
          >
            {short.isPublished && short.moderationStatus !== "rejected" ? (
              <TvMinimalPlay className="size-2.5" />
            ) : (
              <span className="size-1.5 rounded-full bg-current inline-block" />
            )}
            {statusPill.label}
          </span>
        </div>

        {/* Hover action overlay */}
        <div className="absolute inset-0 z-10 bg-media-bg/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(short);
            }}
            className="size-9 rounded-full media-control hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-all duration-200 hover:scale-110"
            title="Chỉnh sửa"
            aria-label="Chỉnh sửa"
          >
            <Edit2 className="size-4" />
          </button>
          {onReject && short.moderationStatus === "pending" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onReject(short);
              }}
              className="size-9 rounded-full media-control hover:bg-warning hover:text-media-bg flex items-center justify-center transition-all duration-200 hover:scale-110"
              title="Từ chối"
              aria-label="Từ chối"
            >
              <Ban className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(short._id);
            }}
            className="size-9 rounded-full media-control hover:bg-destructive hover:text-destructive-foreground flex items-center justify-center transition-all duration-200 hover:scale-110"
            title="Xóa"
            aria-label="Xóa"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {/* ── Card Info ─────────────────────────────────────────────────────── */}
      <div className="p-3.5 flex flex-col gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-foreground truncate leading-tight">
            {short.track?.title || "Không rõ bài hát"}
          </p>
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
            {short.track?.artist?.name || "Nghệ sĩ ẩn danh"}
          </p>
        </div>

        {/* Time range & metrics */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground font-mono tabular-nums">
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 font-mono tabular-nums text-muted-foreground border-border/70"
          >
            {short.startTime?.toFixed(0)}s–{short.endTime?.toFixed(0)}s
          </Badge>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-0.5">
              <Eye className="size-3" />
              {fmtCount(short.viewCount || 0)}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Heart className="size-3" />
              {fmtCount(short.likeCount || 0)}
            </span>
          </div>
        </div>

        {/* Publish toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-border/60">
          <span className="text-xs text-muted-foreground">
            {short.isPublished ? "Đang hiển thị" : "Ẩn"}
          </span>
          <Switch
            checked={short.isPublished}
            onCheckedChange={(checked) => onTogglePublish(short._id, checked)}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      </div>
    </motion.div>
  );
};
