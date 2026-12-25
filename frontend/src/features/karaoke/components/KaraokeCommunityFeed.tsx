import { useState, type MouseEvent } from "react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { Clock, Globe, Headphones, Heart, Mic2, Music2, Play, Search, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { useDebounce } from "@/hooks/useDebounce";
import { useAppSelector } from "@/store/hooks";
import Pagination from "@/utils/pagination";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { usePublicRecordings } from "../hooks/useKaraokeQueries";
import { useIncrementPlayCount, useToggleLike } from "../hooks/useKaraokeMutations";
import { formatClock } from "../utils/mixSync";
import type { IKaraokeRecording, KaraokeFilterParams } from "../types";
import { KaraokePlaybackModal } from "./KaraokePlaybackModal";

type FeedSort = NonNullable<KaraokeFilterParams["sort"]>;

const SORT_OPTIONS: Array<{ id: FeedSort; label: string }> = [
  { id: "newest", label: "Mới nhất" },
  { id: "popular", label: "Nghe nhiều" },
  { id: "most_liked", label: "Yêu thích" },
];

export const KaraokeCommunityFeed = ({
  onGoToStudio,
}: {
  onGoToStudio?: () => void;
}) => {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<FeedSort>("newest");
  const [searchInput, setSearchInput] = useState("");
  const keyword = useDebounce(searchInput.trim(), 350);
  const [playingRec, setPlayingRec] = useState<IKaraokeRecording | null>(null);

  const { data, isLoading, isError, error, refetch } = usePublicRecordings({
    page,
    limit: 12,
    sort,
    keyword: keyword || undefined,
  });

  const { mutate: incrementPlay } = useIncrementPlayCount();

  const handlePlay = (rec: IKaraokeRecording) => {
    setPlayingRec(rec);
    incrementPlay(rec._id);
  };

  const recordings = data?.data?.data || [];
  const meta = data?.data?.meta;

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground md:text-2xl">
            <Globe className="size-5 text-primary md:size-6" /> Cộng đồng Karaoke
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Khám phá và lắng nghe những giọng ca nổi bật từ cộng đồng.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm bản thu, tên bài..."
              className="h-9 rounded-full bg-surface-1/85 pl-9 pr-8 text-xs sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => {
                  setSearchInput("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSort(opt.id);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                  sort === opt.id
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/70 bg-surface-1 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* States */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="skeleton h-64 rounded-3xl border border-border/50" />
          ))}
        </div>
      ) : isError ? (
        <div className="py-12">
          <QueryErrorResult error={error} onRetry={() => void refetch()} size="md" />
        </div>
      ) : !recordings.length ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/70 bg-surface-1/50 px-6 py-16 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/12 text-primary">
            <Music2 className="size-7" />
          </div>
          <p className="font-display text-lg font-bold text-foreground">
            {keyword ? "Không tìm thấy bản thu nào" : "Chưa có bản thu nào công khai"}
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm">
            {keyword
              ? "Thử đổi từ khóa khác hoặc xóa bộ lọc tìm kiếm."
              : "Hãy vào phòng thu để đóng góp giọng ca đầu tiên nhé!"}
          </p>
          {keyword ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSearchInput("");
                setPage(1);
              }}
              className="mt-5 rounded-full px-5"
            >
              Xóa tìm kiếm
            </Button>
          ) : (
            onGoToStudio && (
              <Button
                type="button"
                onClick={onGoToStudio}
                className="mt-5 gap-2 rounded-full px-6 shadow-brand"
              >
                <Mic2 className="size-4" /> Vào phòng thu
              </Button>
            )
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recordings.map((rec: IKaraokeRecording) => (
              <RecordingCard key={rec._id} recording={rec} onPlay={() => handlePlay(rec)} />
            ))}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="mt-4 flex justify-center">
              <Pagination
                currentPage={page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
                totalItems={meta.total || meta.totalItems || 0}
                pageSize={meta.limit || meta.pageSize || 12}
              />
            </div>
          )}
        </>
      )}

      {playingRec && (
        <KaraokePlaybackModal recording={playingRec} onClose={() => setPlayingRec(null)} />
      )}
    </div>
  );
};

const RecordingCard = ({
  recording,
  onPlay,
}: {
  recording: IKaraokeRecording;
  onPlay: () => void;
}) => {
  const currentUser = useAppSelector((state) => state.auth.user);
  const { mutate: toggleLike, isPending: isLiking } = useToggleLike();
  const viewerId = currentUser?._id || currentUser?.id;

  const hasLiked = viewerId ? Boolean(recording.likedBy?.includes(viewerId)) : false;
  const singerName = recording.user?.fullName || recording.user?.username || "Ẩn danh";
  const initials = (recording.user?.username || recording.user?.fullName || "?")
    .slice(0, 2)
    .toUpperCase();

  const handleLike = (e: MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) {
      toast.error("Vui lòng đăng nhập để thích bản thu này");
      return;
    }
    toggleLike(recording._id);
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-surface-1/80 shadow-raised transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-floating">
      {/* Thumbnail */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Phát ${recording.title}`}
        className="relative aspect-video w-full overflow-hidden bg-media-bg text-left"
      >
        <ImageWithFallback
          src={
            recording.youtubeThumbnail ||
            `https://img.youtube.com/vi/${recording.youtubeVideoId}/hqdefault.jpg`
          }
          alt={recording.youtubeTitle}
          className="size-full object-cover opacity-90 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-media-bg/90 via-media-bg/20 to-transparent" />

        <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-primary/95 text-primary-foreground shadow-brand opacity-0 scale-75 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100">
          <Play className="ml-0.5 size-5 fill-current" />
        </span>

        <div className="absolute bottom-2 left-2.5 flex items-center gap-2 rounded-full border border-media-border/15 bg-media-bg/75 px-2 py-0.5 font-mono tabular-nums text-[10px] font-semibold text-media-fg backdrop-blur-sm">
          <span className="flex items-center gap-1">
            <Headphones className="size-3" /> {recording.playCount}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="size-3" /> {formatClock(recording.audioDuration)}
          </span>
        </div>
      </button>

      {/* Info */}
      <div className="relative flex flex-1 flex-col gap-2.5 p-4">
        <button
          type="button"
          onClick={handleLike}
          disabled={isLiking}
          aria-pressed={hasLiked}
          aria-label={hasLiked ? "Bỏ thích" : "Thích bản thu"}
          className={cn(
            "absolute -top-5 right-3.5 flex size-10 items-center justify-center rounded-full border shadow-raised transition-transform hover:scale-110 active:scale-95",
            hasLiked
              ? "border-destructive bg-destructive text-destructive-foreground"
              : "border-border/75 bg-card text-muted-foreground hover:text-destructive",
          )}
        >
          <Heart className={cn("size-4", hasLiked && "fill-current")} />
        </button>

        <div className="pr-10">
          <h3
            onClick={onPlay}
            title={recording.title}
            className="line-clamp-1 cursor-pointer font-display text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base"
          >
            {recording.title}
          </h3>
          <p
            title={recording.youtubeTitle}
            className="mt-0.5 line-clamp-1 text-xs text-muted-foreground"
          >
            Beat: {recording.youtubeTitle}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar className="size-7 shrink-0 border border-border/70">
              <AvatarImage src={recording.user?.avatar} />
              <AvatarFallback className="bg-primary/15 text-[10px] font-bold text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{singerName}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {formatDistanceToNow(new Date(recording.createdAt), {
                  addSuffix: true,
                  locale: vi,
                })}
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/60 bg-card px-2 py-0.5 font-mono tabular-nums text-[11px] font-semibold text-muted-foreground">
            <Heart className="size-3" /> {recording.likeCount}
          </span>
        </div>
      </div>
    </article>
  );
};
