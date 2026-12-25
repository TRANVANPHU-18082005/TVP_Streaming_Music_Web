import { memo } from "react";
import { useSelector } from "react-redux";
import { ThumbsUp, Crown, ListMusic, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import {
  selectRoomQueue,
  selectIsHost,
  selectCurrentRoom,
} from "../store/roomSlice";
import type { QueueItem } from "../types/room.types";
import { formatRoomTrackArtist } from "../types/room.types";
import { RoomAddTrack } from "./RoomAddTrack";
import { cn } from "@/lib/utils";

interface Props {
  onVote: (trackId: string) => void;
  onRemove?: (trackId: string) => void;
  votedTracks?: Set<string>;
  isListener?: boolean;
  hideHeader?: boolean;
}

const QueueTrackCard = memo(
  ({
    item,
    rank,
    isHost,
    isTopVoted,
    hasVoted,
    onVote,
    onRemove,
  }: {
    item: QueueItem;
    rank: number;
    isHost: boolean;
    isTopVoted: boolean;
    hasVoted: boolean;
    onVote: (id: string) => void;
    onRemove?: (id: string) => void;
  }) => (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
      transition={{ duration: 0.25, ease: "circOut" }}
      className={cn(
        "flex items-center gap-2.5 p-2 rounded-2xl transition-all border group",
        isTopVoted
          ? "bg-primary/10 border-primary/35 ring-1 ring-primary/20 shadow-sm"
          : "bg-surface-1/75 border-border/55 hover:border-primary/30",
      )}
    >
      <div className="flex items-center justify-center w-6 shrink-0">
        {isTopVoted ? (
          <Crown className="size-3.5 text-primary" />
        ) : (
          <span className="text-[11px] font-bold font-mono tabular-nums text-muted-foreground">
            {rank}
          </span>
        )}
      </div>

      <div className="relative size-10 shrink-0 overflow-hidden rounded-xl bg-media-surface">
        <ImageWithFallback
          src={item.track.coverImage}
          alt={item.track.title}
          className="size-full object-cover"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-[13px] font-semibold truncate text-foreground">
          {item.track.title}
        </p>
        <p className="text-[11px] truncate text-muted-foreground mt-0.5">
          {formatRoomTrackArtist(item.track)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          id={`vote-btn-${item.track._id}`}
          type="button"
          onClick={() => onVote(item.track._id)}
          aria-pressed={hasVoted}
          aria-label={hasVoted ? "Bỏ bình chọn" : "Bình chọn bài này"}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono tabular-nums transition-all border",
            hasVoted
              ? "bg-primary text-primary-foreground border-primary shadow-sm"
              : "bg-card border-border/70 text-foreground hover:border-primary/40 hover:text-primary",
          )}
        >
          <ThumbsUp className={cn("size-3", hasVoted && "fill-current")} />
          <span>{item.votes}</span>
        </button>

        {isHost && onRemove && (
          <button
            id={`remove-queue-btn-${item.track._id}`}
            type="button"
            onClick={() => onRemove(item.track._id)}
            aria-label="Xóa khỏi hàng chờ"
            className="size-7 flex items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/12 hover:text-destructive transition-colors"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </motion.div>
  ),
);
QueueTrackCard.displayName = "QueueTrackCard";

const RoomQueue = memo(
  ({
    onVote,
    onRemove,
    votedTracks = new Set(),
    isListener = false,
    hideHeader = false,
  }: Props) => {
    const queue = useSelector(selectRoomQueue);
    const isHost = useSelector(selectIsHost);
    const currentRoom = useSelector(selectCurrentRoom);

    const sortedQueue = [...queue].sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
    });
    const maxVotes = sortedQueue[0]?.votes ?? 0;

    return (
      <div className="flex flex-1 min-h-0 flex-col w-full">
        {!hideHeader && (
          <div className="mb-3 flex items-center justify-between px-1 shrink-0">
            <h3 className="text-sm font-bold font-display text-foreground flex items-center gap-2">
              <ListMusic className="size-4 text-primary" />
              Hàng chờ{" "}
              <span className="font-mono tabular-nums text-xs text-muted-foreground font-normal">
                ({queue.length}/30)
              </span>
            </h3>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-surface-1 border border-border/60 px-2 py-0.5 rounded-full">
              Vote để ưu tiên
            </span>
          </div>
        )}

        {!isListener && currentRoom && (
          <div className="mb-3 hidden lg:block shrink-0">
            <RoomAddTrack roomCode={currentRoom.roomCode} />
          </div>
        )}

        <div className="scrollbar-glass flex-1 space-y-2 overflow-y-auto px-0.5 pb-2 min-h-0">
          {sortedQueue.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center gap-2.5 py-10 text-center"
            >
              <div className="size-12 rounded-2xl bg-surface-1 flex items-center justify-center border border-border/60 text-muted-foreground">
                <ListMusic className="size-6 opacity-50" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Hàng chờ đang trống
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Thêm bài hát, playlist hoặc album để cả phòng nghe tiếp.
                </p>
              </div>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              {sortedQueue.map((item, idx) => (
                <QueueTrackCard
                  key={item._id}
                  item={item}
                  rank={idx + 1}
                  isHost={isHost}
                  isTopVoted={maxVotes > 0 && item.votes === maxVotes && idx === 0}
                  hasVoted={votedTracks.has(item.track._id)}
                  onVote={onVote}
                  onRemove={onRemove}
                />
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    );
  },
);

RoomQueue.displayName = "RoomQueue";
export default RoomQueue;
