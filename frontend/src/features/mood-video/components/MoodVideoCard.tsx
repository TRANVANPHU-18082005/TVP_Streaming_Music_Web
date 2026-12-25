"use client";

import React, { useRef, useState, useCallback, memo } from "react";
import {
  Play,
  Pause,
  Trash2,
  Edit2,
  CheckCircle2,
  XCircle,
  Eye,
  Waves,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { IMoodVideo } from "../types";

interface MoodVideoCardProps {
  video: IMoodVideo;
  onEdit: (video: IMoodVideo) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, isActive: boolean) => void;
}

export const MoodVideoCard = memo(
  ({ video, onEdit, onDelete, onToggleActive }: MoodVideoCardProps) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    const handlePointerEnter = useCallback(() => {
      const el = videoRef.current;
      if (!el) return;
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }, []);

    const handlePointerLeave = useCallback(() => {
      const el = videoRef.current;
      if (!el) return;
      el.pause();
      el.currentTime = 0;
      setIsPlaying(false);
    }, []);

    const handleEdit = useCallback(() => onEdit(video), [onEdit, video]);
    const handleDelete = useCallback(
      () => onDelete(video._id),
      [onDelete, video._id],
    );
    const handleToggleActive = useCallback(
      () => onToggleActive(video._id, !video.isActive),
      [onToggleActive, video._id, video.isActive],
    );

    return (
      <article
        className={cn(
          "group relative rounded-2xl overflow-hidden border bg-card shadow-raised transition-all duration-300",
          video.isActive
            ? "border-border/60 hover:border-primary/40 hover:shadow-floating"
            : "border-warning/30 opacity-80 hover:opacity-100",
        )}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        aria-label={`Mood video: ${video.title}`}
      >
        {/* ══════ MEDIA CONTAINER ══════ */}
        <div className="relative aspect-[9/16] w-full bg-media-bg overflow-hidden">
          <video
            ref={videoRef}
            src={video.videoUrl}
            poster={video.thumbnailUrl}
            muted
            loop
            playsInline
            preload="metadata"
            className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            aria-hidden="true"
          />

          {/* Bottom gradient scrim */}
          <div
            className="absolute inset-x-0 bottom-0 h-2/3 pointer-events-none bg-gradient-to-t from-media-bg/95 via-media-bg/50 to-transparent"
            aria-hidden="true"
          />

          {/* Top-left: Usage count chip */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-overlay/75 backdrop-blur-md border border-media-border/40 text-[10px] font-mono tabular-nums font-bold text-media-fg">
            <Eye className="size-2.5 shrink-0" aria-hidden="true" />
            {video.usageCount}
          </div>

          {/* Top-right: Active status badge */}
          <div
            className={cn(
              "absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-0.5 rounded-full backdrop-blur-md border text-[10px] font-bold",
              video.isActive
                ? "bg-overlay/75 border-success/40 text-success"
                : "bg-overlay/75 border-media-border/40 text-media-fg/65",
            )}
          >
            {video.isActive ? (
              <>
                <CheckCircle2 className="size-2.5" aria-hidden="true" />
                Bật
              </>
            ) : (
              <>
                <XCircle className="size-2.5" aria-hidden="true" />
                Ẩn
              </>
            )}
          </div>

          {/* Center Play / Pause indicator */}
          <div
            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
            aria-hidden="true"
          >
            <div className="flex items-center justify-center size-12 rounded-full bg-overlay/70 backdrop-blur-sm border border-media-border/50 text-media-fg transition-transform duration-200 group-hover:scale-110">
              {isPlaying ? (
                <Pause className="size-5 fill-current" />
              ) : (
                <Play className="size-5 fill-current translate-x-0.5" />
              )}
            </div>
          </div>

          {/* Bottom overlay: title + tags */}
          <div className="absolute inset-x-0 bottom-0 p-3 space-y-1.5">
            <h4 className="font-display text-sm font-bold text-media-fg leading-tight line-clamp-2 drop-shadow-sm">
              {video.title}
            </h4>

            {video.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {video.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] px-1.5 py-0.5 rounded-md bg-overlay/60 backdrop-blur-sm border border-media-border/40 text-media-fg/85 font-medium"
                  >
                    #{tag}
                  </span>
                ))}
                {video.tags.length > 3 && (
                  <span className="text-[10px] text-media-fg/70 font-mono self-center">
                    +{video.tags.length - 3}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center gap-1 pt-0.5">
              <Waves
                className="size-3 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="eq-bars eq-bars--thin h-3" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className={cn("eq-bar bg-primary", !isPlaying && "paused")}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ══════ ACTION BAR ══════ */}
        <div className="flex items-center gap-2 p-2.5 border-t border-border/50 bg-card">
          <button
            type="button"
            onClick={handleToggleActive}
            aria-pressed={video.isActive}
            aria-label={video.isActive ? "Ẩn video" : "Bật video"}
            title={video.isActive ? "Đang bật — nhấn để ẩn" : "Đang ẩn — nhấn để bật"}
            className={cn(
              "size-8 flex items-center justify-center rounded-lg border transition-colors shrink-0",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              video.isActive
                ? "border-success/35 bg-success/10 text-success hover:bg-success/20"
                : "border-border/60 bg-surface-1 text-muted-foreground hover:text-foreground hover:bg-surface-2",
            )}
          >
            {video.isActive ? (
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
            ) : (
              <XCircle className="size-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleEdit}
            aria-label={`Sửa ${video.title}`}
            className="flex-1 h-8 flex items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-surface-1 text-[11px] font-bold text-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Edit2 className="size-3" aria-hidden="true" />
            Sửa
          </button>

          <button
            type="button"
            onClick={handleDelete}
            aria-label={`Xóa ${video.title}`}
            className="size-8 flex items-center justify-center rounded-lg border border-destructive/25 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  },
);

MoodVideoCard.displayName = "MoodVideoCard";
export default MoodVideoCard;
