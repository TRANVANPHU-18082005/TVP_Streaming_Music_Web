import React, { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Loader2, BadgeCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { fadeUp, SPRING_MEDIUM, TopResultItem } from "@/features/search";
import { ITrack } from "@/features/track";

interface Props {
  item: TopResultItem;
  isCurrentPlaying: boolean;
  isLoadingThis: boolean;
  onPlay: (e: React.MouseEvent, track: ITrack) => void;
}

const TYPE_META = {
  artist: { label: "Nghệ sĩ", pill: "bg-info/12 text-info border-info/25" },
  album: { label: "Album", pill: "bg-success/12 text-success border-success/25" },
  playlist: { label: "Playlist", pill: "bg-warning/12 text-warning border-warning/25" },
  genre: { label: "Thể loại", pill: "bg-primary/12 text-primary border-primary/25" },
  track: { label: "Bài hát", pill: "bg-primary/12 text-primary border-primary/25" },
} as const;

const TopResultCard = React.memo(
  ({ item, isCurrentPlaying, isLoadingThis, onPlay }: Props) => {
    const type = item.type;
    const navigate = useNavigate();

    const onNavigate = () => {
      if (type === "album") navigate(`/albums/${item.slug}`);
      else if (type === "artist") navigate(`/artists/${item.slug}`);
      else if (type === "playlist") navigate(`/playlists/${item._id}`);
      else if (type === "track") navigate(`/tracks/${item._id}`);
      else if (type === "genre") navigate(`/genres/${item.slug}`);
    };

    const displayName =
      type !== "artist" && type !== "genre" ? item.title : item.name;

    const imgSrc =
      type === "artist"
        ? item.avatar
        : type === "genre"
          ? item.image
          : item.coverImage;

    const subtitle = useMemo(() => {
      if (type === "artist") {
        const count = Number(item.totalFollowers || 0);
        return count > 0
          ? `${count.toLocaleString("vi-VN")} người theo dõi`
          : "Nghệ sĩ nổi bật";
      }
      if (type === "album") {
        const artistName =
          typeof item.artist === "object" ? item.artist?.name : null;
        return [artistName, item.releaseYear].filter(Boolean).join(" · ") || "Album";
      }
      if (type === "playlist") {
        const count = Number(item.totalTracks || 0);
        return count > 0 ? `${count} bài hát` : "Danh sách phát";
      }
      if (type === "genre") {
        const count = Number(item.trackCount || 0);
        return count > 0 ? `${count} bài hát` : "Thể loại âm nhạc";
      }
      return typeof item.artist === "object" ? item.artist?.name || "" : "";
    }, [type, item]);

    const typeMeta = TYPE_META[type] || TYPE_META.track;
    const isRound = type === "artist";

    return (
      <motion.div
        variants={fadeUp}
        custom={0}
        className="h-full flex flex-col gap-3"
      >
        <h2 className="text-overline text-muted-foreground">
          Kết quả hàng đầu
        </h2>

        <motion.div
          role="button"
          tabIndex={0}
          onClick={onNavigate}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onNavigate();
            }
          }}
          whileHover={{ y: -2 }}
          transition={SPRING_MEDIUM}
          className={cn(
            "group relative flex-1 flex flex-col justify-between gap-5 p-6 rounded-2xl overflow-hidden cursor-pointer",
            "bg-card border border-border/60 shadow-raised",
            "hover:border-primary/40 hover:shadow-elevated transition-all duration-300",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "min-h-[228px]",
          )}
        >
          {/* Ambient primary glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          />

          {/* Top artwork */}
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div
              className={cn(
                "size-24 sm:size-28 shrink-0 overflow-hidden shadow-elevated ring-1 ring-border/60 bg-surface-2 transition-transform duration-500 group-hover:scale-[1.04]",
                isRound ? "rounded-full" : "rounded-2xl",
              )}
            >
              <ImageWithFallback
                src={imgSrc}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            </div>

            <span
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0",
                typeMeta.pill,
              )}
            >
              {type === "artist" && item.isVerified && (
                <BadgeCheck className="size-3" aria-hidden="true" />
              )}
              {typeMeta.label}
            </span>
          </div>

          {/* Bottom title + metadata + play button */}
          <div className="relative z-10 flex items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h3
                className="font-display text-2xl font-black tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors leading-tight"
                dangerouslySetInnerHTML={{
                  __html: item.highlightHtml || displayName,
                }}
              />
              {subtitle && (
                <p className="text-sm text-muted-foreground font-medium truncate">
                  {subtitle}
                </p>
              )}
            </div>

            {type === "track" && (
              <motion.button
                type="button"
                aria-label={isCurrentPlaying ? "Tạm dừng bài hát" : "Phát bài hát"}
                onClick={(e) => onPlay(e, item as ITrack)}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_MEDIUM}
                disabled={isLoadingThis}
                className={cn(
                  "flex items-center justify-center size-12 rounded-full shrink-0",
                  "bg-primary text-primary-foreground shadow-brand",
                  "transition-all duration-200",
                  isCurrentPlaying
                    ? "opacity-100 scale-100"
                    : "opacity-95 sm:opacity-90 group-hover:opacity-100",
                )}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isLoadingThis ? (
                    <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                  ) : isCurrentPlaying ? (
                    <Pause className="size-5 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="size-5 fill-current ml-0.5" aria-hidden="true" />
                  )}
                </AnimatePresence>
              </motion.button>
            )}
          </div>
        </motion.div>
      </motion.div>
    );
  },
);

TopResultCard.displayName = "TopResultCard";
export default TopResultCard;
