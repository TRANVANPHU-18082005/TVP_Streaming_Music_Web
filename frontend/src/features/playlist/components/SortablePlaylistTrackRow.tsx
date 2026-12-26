import { memo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Loader2,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ITrack } from "@/features/track/types";
import LazyImage from "@/features/track/components/LazyImage";
import { useAppSelector } from "@/store/hooks";
import { prefersReducedMotion } from "@/utils/playerLayout";
import { formatDuration } from "@/utils/track-helper";
import { ArtistDisplay } from "@/features/artist/components/ArtistDisplay";
import { TrackTitleMarquee } from "@/features/player/components/TrackTitleMarquee";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SortablePlaylistTrackRowProps {
  track: ITrack;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  onPlay?: (track: ITrack) => void;
  onRemove?: (id: string) => void;
  /** true khi đang xử lý xóa track này */
  isRemoving?: boolean;
  /** Hiện số thứ tự hay không */
  showIndex?: boolean;
  /** Hỗ trợ di chuyển nhanh bằng nút bấm */
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const SortablePlaylistTrackRow = memo(
  ({
    track,
    isActive,
    isPlaying,
    index,
    onPlay,
    onRemove,
    isRemoving = false,
    showIndex = true,
    canMoveUp = false,
    canMoveDown = false,
    onMoveUp,
    onMoveDown,
  }: SortablePlaylistTrackRowProps) => {
    const {
      attributes,
      listeners,
      setNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({ id: track._id });

    const isTrackLoading = useAppSelector(
      (s) =>
        isActive &&
        (s.player.loadingState === "loading" ||
          s.player.loadingState === "buffering"),
    );

    const style: React.CSSProperties = {
      transform: CSS.Transform.toString(transform),
      transition: transition ?? "transform 200ms ease",
      zIndex: isDragging ? 999 : undefined,
      position: "relative",
    };

    const showQuickMove = Boolean(onMoveUp || onMoveDown);

    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          "relative group flex items-center gap-2 sm:gap-2.5 pl-1.5 pr-2.5 py-2 rounded-2xl border select-none",
          !prefersReducedMotion && "transition-all duration-150",
          isDragging
            ? [
                "bg-popover border-primary/60",
                "shadow-floating ring-1 ring-primary/25",
                "scale-[1.02] opacity-95 cursor-grabbing",
              ]
            : isActive
              ? "bg-primary/[0.06] border-primary/35 hover:bg-primary/[0.09]"
              : [
                  "bg-card border-border/60",
                  "hover:bg-surface-1/80 hover:border-border",
                ],
        )}
        aria-label={`${track.title} — vị trí ${index + 1}`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-primary"
          />
        )}

        {/* ── Drag handle ── */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          className={cn(
            "flex items-center justify-center size-8 rounded-xl shrink-0",
            "touch-none outline-none cursor-grab active:cursor-grabbing",
            "focus-visible:ring-2 focus-visible:ring-ring",
            "transition-colors duration-150",
            isDragging
              ? "text-primary bg-primary/10"
              : "text-muted-foreground hover:text-foreground hover:bg-surface-2",
          )}
          aria-label="Kéo để thay đổi vị trí"
          title="Kéo để sắp xếp"
        >
          <GripVertical className="size-4" />
        </button>

        {/* ── Index badge ── */}
        {showIndex && (
          <div
            className={cn(
              "hidden sm:flex items-center justify-center size-7 rounded-lg shrink-0",
              "text-[11px] font-mono font-bold tabular-nums",
              isDragging || isActive
                ? "bg-primary/12 text-primary"
                : "bg-surface-2 text-muted-foreground",
            )}
          >
            {String(index + 1).padStart(2, "0")}
          </div>
        )}

        {/* ── Cover ── */}
        <LazyImage
          src={track.coverImage}
          alt={track.title}
          isActive={isActive}
          isLoading={isTrackLoading}
          isCurrentPlaying={isPlaying && isActive}
          onClick={() => onPlay?.(track)}
        />

        {/* ── Track info ── */}
        <div className="min-w-0 flex-1 overflow-hidden">
          {isActive ? (
            <TrackTitleMarquee
              id={track._id}
              title={track.title}
              mainArtist={track.artist}
              featuringArtists={track.featuringArtists}
              className="text-sm font-semibold text-primary"
              artistClassName="text-xs text-muted-foreground"
            />
          ) : (
            <>
              <Link
                to={`/tracks/${track._id}`}
                title={track.title}
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "block max-w-full truncate",
                  "text-sm font-medium leading-snug mb-0.5",
                  "text-foreground hover:text-primary",
                  !prefersReducedMotion && "transition-colors duration-100",
                )}
              >
                {track.title}
              </Link>

              <div className="min-w-0 overflow-hidden">
                <ArtistDisplay
                  mainArtist={track.artist}
                  featuringArtists={track.featuringArtists}
                  className={cn(
                    "block truncate",
                    "text-xs text-muted-foreground",
                    "hover:text-foreground hover:underline underline-offset-2",
                    !prefersReducedMotion && "transition-colors duration-100",
                  )}
                />
              </div>
            </>
          )}
        </div>

        {/* ── Duration ── */}
        <span className="hidden sm:inline font-mono text-xs tabular-nums text-muted-foreground shrink-0 px-1">
          {formatDuration(track.duration)}
        </span>

        {/* ── Quick move up/down buttons ── */}
        {showQuickMove && (
          <div className="hidden sm:flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onMoveUp?.()}
              aria-label={`Di chuyển "${track.title}" lên`}
              title="Di chuyển lên"
              className={cn(
                "flex items-center justify-center size-7 rounded-lg",
                "text-muted-foreground hover:text-foreground hover:bg-surface-2",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "disabled:opacity-25 disabled:pointer-events-none transition-colors",
              )}
            >
              <ChevronUp className="size-3.5" />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onMoveDown?.()}
              aria-label={`Di chuyển "${track.title}" xuống`}
              title="Di chuyển xuống"
              className={cn(
                "flex items-center justify-center size-7 rounded-lg",
                "text-muted-foreground hover:text-foreground hover:bg-surface-2",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "disabled:opacity-25 disabled:pointer-events-none transition-colors",
              )}
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>
        )}

        {/* ── Remove button (optional) ── */}
        {onRemove && (
          <button
            type="button"
            onClick={() => !isRemoving && onRemove(track._id)}
            disabled={isRemoving}
            aria-label={`Xóa "${track.title}" khỏi playlist`}
            title="Xóa khỏi playlist"
            className={cn(
              "flex items-center justify-center size-8 rounded-full shrink-0",
              "transition-all duration-150 outline-none",
              "focus-visible:ring-2 focus-visible:ring-destructive/50",
              isRemoving
                ? "cursor-wait text-muted-foreground"
                : "text-muted-foreground hover:text-destructive hover:bg-destructive/10 active:scale-90",
            )}
          >
            {isRemoving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
          </button>
        )}
      </div>
    );
  },
);

SortablePlaylistTrackRow.displayName = "SortablePlaylistTrackRow";
export default SortablePlaylistTrackRow;
