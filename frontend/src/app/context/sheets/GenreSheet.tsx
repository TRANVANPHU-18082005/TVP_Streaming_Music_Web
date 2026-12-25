// ─────────────────────────────────────────────────────────────────────────────
// GENRE SHEET
// ─────────────────────────────────────────────────────────────────────────────

import { memo, useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Play,
  Shuffle,
  ListPlus,
  Share2,
  SkipForward,
  Pause,
  Music2,
} from "lucide-react";

import { CLIENT_PATHS } from "@/config/paths";
import { usePlayCollection } from "@/features/player/hooks/usePlayCollection";
import { buildShareUrl, shareOrCopy } from "@/utils/share";
import { genreKeys } from "@/features/genre/utils/genreKeys";
import genreApi from "@/features/genre/api/genreApi";

import {
  ActionButton,
  ActionItem,
  CancelFooter,
  HandleBar,
  SheetBackdrop,
  SheetWrapper,
} from "../sheetPrimitives";
import { formatCount } from "@/utils/track-helper";
import { useGenrePlayback } from "@/features/player/hooks/useGenrePlayback";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { IGenre, IGenreDetail } from "@/features/genre";
import { ITrack } from "@/features/track";
import { appendQueueIds, selectPlayer } from "@/features/player";

const GenrePreviewRow = memo(({ genre }: { genre: IGenre }) => (
  <div className="flex items-center gap-3.5 px-5 py-3.5 border-b border-border/60 bg-surface-1/40">
    {genre.image ? (
      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 ring-1 ring-border relative bg-media-bg">
        <ImageWithFallback
          src={genre.image}
          alt={genre.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {genre.color && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(135deg, ${genre.color}22, ${genre.color}44)`,
            }}
          />
        )}
      </div>
    ) : (
      <div
        className="w-14 h-14 rounded-xl bg-surface-2 flex items-center justify-center shrink-0 ring-1 ring-border"
        style={
          genre.gradient
            ? { background: genre.gradient }
            : genre.color
              ? { background: `${genre.color}22` }
              : undefined
        }
      >
        <Music2 className="w-6 h-6 text-muted-foreground" aria-hidden="true" />
      </div>
    )}
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        {genre.color && (
          <span
            className="size-2 rounded-full shrink-0 border border-border/60"
            style={{ backgroundColor: genre.color }}
            aria-hidden="true"
          />
        )}
        <p className="font-display text-sm font-bold text-foreground truncate">
          {genre.name}
        </p>
        <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-md text-muted-foreground bg-surface-2/80 border border-border/60 shrink-0">
          Thể loại
        </span>
      </div>
      <div className="flex items-center gap-3 mt-1">
        {genre.trackCount !== undefined && (
          <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
            {formatCount(genre.trackCount)} bài
          </span>
        )}
      </div>
      {genre.description && (
        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
          {genre.description}
        </p>
      )}
    </div>
  </div>
));
GenrePreviewRow.displayName = "GenrePreviewRow";

export interface GenreSheetProps {
  genre?: IGenreDetail;
  isOpen: boolean;
  onClose: () => void;
  onOpenAddToPlaylistSheet?: (tracks: ITrack[]) => void;
}

export const GenreSheet = memo(
  ({ genre, isOpen, onClose, onOpenAddToPlaylistSheet }: GenreSheetProps) => {
    const dispatch = useAppDispatch();
    const { togglePlayGenre, shuffleGenre, isThisGenrePlaying } =
      useGenrePlayback(genre as IGenre | undefined);
    const player = useAppSelector(selectPlayer);
    const { play } = usePlayCollection();

    const onGenreShare = (target: IGenreDetail) => {
      const item = target as IGenre;
      void shareOrCopy({
        title: item.name,
        text: `${item.name} trên TVP Music`,
        url: buildShareUrl(CLIENT_PATHS.GENRE_DETAIL(item.slug)),
      });
    };

    const onGenreAddToQueue = (target: IGenreDetail) => {
      if (
        !("trackIds" in target) ||
        !target.trackIds ||
        target.trackIds.length === 0
      ) {
        toast.error("Không có bài nào để thêm vào hàng đợi");
        return;
      }

      if (!player.activeQueueIds || player.activeQueueIds.length === 0) {
        play({
          queryKey: genreKeys.detail(target._id || target.slug),
          fetchFn: () => genreApi.getGenreDetail(target.slug),
          sourceType: "genre",
          startIndex: 0,
          collectionName: target.name,
          shuffle: false,
        });
        return;
      }

      const existingSet = new Set(
        (player.activeQueueIds && player.activeQueueIds.length > 0
          ? player.activeQueueIds
          : player.originalQueueIds) || [],
      );

      const newIds = target.trackIds.filter((id) => !existingSet.has(id));

      if (newIds.length === 0) {
        toast(`Tất cả bài của thể loại "${target.name}" đã có trong hàng đợi`);
        return;
      }

      dispatch(appendQueueIds(newIds));

      const addedCount = newIds.length;
      const dupCount = target.trackIds.length - addedCount;
      if (dupCount > 0) {
        toast.success(
          `Đã thêm ${addedCount} bài vào hàng đợi — ${dupCount} bài đã có sẵn`,
        );
      } else {
        toast.success(
          `Đã thêm ${addedCount} bài của thể loại "${target.name}" vào hàng đợi`,
        );
      }
    };

    const actions = useMemo<ActionItem[]>(() => {
      if (!genre) return [];
      return [
        {
          icon: isThisGenrePlaying ? Pause : Play,
          label: isThisGenrePlaying
            ? `Tạm dừng ${genre.name}`
            : `Phát nhạc ${genre.name}`,
          onClick: () => {
            togglePlayGenre();
            onClose();
          },
        },
        {
          icon: Shuffle,
          label: "Phát ngẫu nhiên",
          onClick: () => {
            shuffleGenre();
            onClose();
          },
        },
        {
          icon: SkipForward,
          label: "Thêm vào hàng chờ",
          onClick: () => {
            onGenreAddToQueue(genre);
            onClose();
          },
        },
        {
          icon: ListPlus,
          label: "Thêm tất cả vào playlist",
          onClick: () => {
            onClose();
            if (
              onOpenAddToPlaylistSheet &&
              "trackIds" in genre &&
              genre.trackIds &&
              genre.trackIds.length > 0
            ) {
              const tracks = genre.trackIds.map(
                (id: string) => ({ _id: id }) as ITrack,
              );
              setTimeout(() => onOpenAddToPlaylistSheet(tracks), 220);
            }
          },
        },
        {
          icon: Share2,
          label: "Chia sẻ",
          onClick: () => {
            onGenreShare(genre);
            onClose();
          },
        },
      ];
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [genre?._id, isThisGenrePlaying, onOpenAddToPlaylistSheet, onClose]);

    return (
      <>
        <AnimatePresence>
          {isOpen && genre && (
            <SheetBackdrop key="backdrop" onClick={onClose} zIndex={90} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isOpen && genre && (
            <SheetWrapper
              key="wrapper"
              ariaLabel={`Tùy chọn cho thể loại ${genre.name}`}
              zIndex={91}
              onClose={onClose}
            >
              <HandleBar />
              <GenrePreviewRow genre={genre} />
              <div className="px-2.5 py-2 space-y-0.5 max-h-[60dvh] overflow-y-auto custom-scrollbar">
                {actions.map((action) => (
                  <ActionButton key={action.label} {...action} />
                ))}
              </div>
              <CancelFooter onClose={onClose} />
            </SheetWrapper>
          )}
        </AnimatePresence>
      </>
    );
  },
);
GenreSheet.displayName = "GenreSheet";
