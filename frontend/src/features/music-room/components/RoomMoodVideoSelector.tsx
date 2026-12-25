import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, RotateCcw, Search, Video, X } from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getMoodVideos } from "../api/room.api";
import { cn } from "@/lib/utils";
import type { RoomMoodVideoMini } from "../types/room.types";

interface Props {
  currentMoodVideoId: string | null;
  onChangeMoodVideo: (videoId: string | null) => void;
  accentColor?: string;
}

const RoomMoodVideoSelector = ({
  currentMoodVideoId,
  onChangeMoodVideo,
}: Props) => {
  const [videos, setVideos] = useState<RoomMoodVideoMini[]>([]);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const loadVideos = useCallback(() => {
    setLoading(true);
    setIsError(false);
    getMoodVideos(1, 50)
      .then((data) => {
        setVideos(data.docs || []);
      })
      .catch(() => {
        setIsError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setIsError(false);
    getMoodVideos(1, 50)
      .then((data) => {
        if (alive) setVideos(data.docs || []);
      })
      .catch(() => {
        if (alive) setIsError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const v of videos) {
      if (Array.isArray(v.tags)) {
        v.tags.forEach((t) => {
          if (t && t.trim()) tagSet.add(t.trim());
        });
      }
    }
    return Array.from(tagSet).slice(0, 10);
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      if (activeTag && (!Array.isArray(v.tags) || !v.tags.includes(activeTag))) {
        return false;
      }
      if (!q) return true;
      const inTitle = v.title.toLowerCase().includes(q);
      const inTags = Array.isArray(v.tags)
        ? v.tags.some((t) => t.toLowerCase().includes(q))
        : false;
      return inTitle || inTags;
    });
  }, [videos, search, activeTag]);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-display text-sm font-bold flex items-center gap-2 text-foreground">
          <Video className="size-4 text-primary" /> Nền Video (Mood Video)
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Chọn video chuyển động dọc làm hình nền cho cả phòng.
        </p>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc thẻ cảm xúc..."
          aria-label="Tìm Mood Video"
          className="h-9 pl-8 pr-8 rounded-xl bg-surface-1/60 border-border/70 text-xs"
        />
        {search && (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => setSearch("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* 1-click tag chips */}
      {!loading && allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            className={cn(
              "h-6 px-2.5 rounded-full text-[10px] font-semibold border transition-colors",
              activeTag === null
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-primary/35",
            )}
          >
            Tất cả
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              className={cn(
                "h-6 px-2.5 rounded-full text-[10px] font-semibold border transition-colors",
                activeTag === tag
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-primary/35",
              )}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton aspect-[3/4] rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border/60 bg-surface-1/50 p-6 flex flex-col items-center text-center gap-3">
          <Video className="size-7 text-muted-foreground/50" />
          <p className="text-xs text-muted-foreground">
            Không thể tải danh sách Mood Video.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadVideos}
            className="h-8 rounded-xl text-xs gap-1.5"
          >
            <RotateCcw className="size-3.5" /> Thử lại
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pb-1">
          {/* Disable Video Card */}
          <button
            type="button"
            onClick={() => onChangeMoodVideo(null)}
            className={cn(
              "relative flex flex-col items-center justify-center p-3 aspect-[3/4] rounded-2xl border transition-all",
              !currentMoodVideoId
                ? "border-primary bg-primary/10 ring-2 ring-primary/30 text-primary"
                : "border-border/70 bg-surface-1/75 text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {!currentMoodVideoId && (
              <span className="absolute top-2 right-2 size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                <Check className="size-3" />
              </span>
            )}
            <X className="size-6 mb-1.5" />
            <span className="text-xs font-bold">Tắt Video</span>
            <span className="text-[10px] opacity-75 mt-0.5 text-center">
              Nền ảnh bìa tĩnh
            </span>
          </button>

          {filteredVideos.map((video) => {
            const isActive = currentMoodVideoId === video._id;
            const isHovered = hoveredId === video._id;
            return (
              <button
                key={video._id}
                type="button"
                onClick={() => onChangeMoodVideo(video._id)}
                onMouseEnter={() => setHoveredId(video._id)}
                onMouseLeave={() => setHoveredId(null)}
                className={cn(
                  "group relative rounded-2xl overflow-hidden border transition-all aspect-[3/4] bg-media-surface text-left",
                  isActive
                    ? "border-primary ring-2 ring-primary/40"
                    : "border-border/70 hover:border-primary/45",
                )}
              >
                {isHovered && video.videoUrl ? (
                  <video
                    src={video.videoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="size-full object-cover"
                  />
                ) : video.thumbnailUrl ? (
                  <ImageWithFallback
                    src={video.thumbnailUrl}
                    alt={video.title}
                    className="size-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                  />
                ) : (
                  <video
                    src={video.videoUrl}
                    className="size-full object-cover opacity-90"
                    muted
                    loop
                    playsInline
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-media-bg/90 via-media-bg/30 to-transparent" />
                {isActive && (
                  <span className="absolute top-2 right-2 size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                    <Check className="size-3" />
                  </span>
                )}
                <span className="absolute inset-x-2.5 bottom-2 text-xs font-bold text-media-fg line-clamp-2 leading-tight">
                  {video.title}
                </span>
              </button>
            );
          })}

          {filteredVideos.length === 0 && videos.length > 0 && (
            <div className="col-span-full py-6 text-center space-y-2">
              <p className="text-xs text-muted-foreground">
                Không tìm thấy video phù hợp.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveTag(null);
                }}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RoomMoodVideoSelector;
