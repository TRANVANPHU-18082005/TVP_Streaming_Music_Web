import { memo, useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import { Heart, ListPlus } from "lucide-react";

import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import {
  ActionButton,
  type ActionItem,
  CancelFooter,
  HandleBar,
  SheetBackdrop,
  SheetWrapper,
} from "../sheetPrimitives";
import { ITrack } from "@/features/track";
import { useInteraction } from "@/features/interaction";
import { useAppSelector } from "@/store/hooks";
import { selectIsInteracted } from "@/features/interaction/slice/interactionSlice";

const TrackPreviewRow = memo(({ track }: { track: ITrack }) => {
  const artistName =
    typeof track.artist === "object"
      ? (track.artist?.name ?? "Không rõ nghệ sĩ")
      : "Không rõ nghệ sĩ";
  return (
    <div className="flex items-center gap-3.5 px-5 py-3.5 border-b border-border/60 bg-surface-1/40">
      <ImageWithFallback
        src={track.coverImage}
        alt={track.title}
        className="w-12 h-12 rounded-xl object-cover ring-1 ring-border shrink-0"
      />
      <div className="flex-1 min-w-0">
        <p className="font-display text-sm font-bold text-foreground truncate">
          {track.title}
        </p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {artistName}
        </p>
      </div>
    </div>
  );
});
TrackPreviewRow.displayName = "TrackPreviewRow";

export interface TrackSheetProps {
  track: ITrack | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToPlaylist: (track: ITrack) => void;
}

export const TrackSheet = memo(
  ({ track, isOpen, onClose, onAddToPlaylist }: TrackSheetProps) => {
    const { handleToggle } = useInteraction();
    const isLiked = useAppSelector((state) =>
      selectIsInteracted(state, track?._id || "", "track"),
    );

    const actions = useMemo<ActionItem[]>(() => {
      if (!track) return [];
      return [
        {
          icon: ListPlus,
          label: "Thêm vào playlist",
          onClick: () => onAddToPlaylist(track),
        },
        {
          icon: Heart,
          label: isLiked ? "Bỏ thích" : "Thêm vào yêu thích",
          variant: isLiked ? "active" : "default",
          onClick: () => {
            handleToggle(track?._id || "", "track");
            onClose();
          },
        },
      ];
    }, [track, onAddToPlaylist, onClose, handleToggle, isLiked]);

    return (
      <>
        <AnimatePresence>
          {isOpen && track && (
            <SheetBackdrop key="backdrop" onClick={onClose} zIndex={90} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isOpen && track && (
            <SheetWrapper
              key="option-sheet"
              ariaLabel={`Tùy chọn cho ${track.title}`}
              zIndex={91}
              onClose={onClose}
            >
              <HandleBar />
              <TrackPreviewRow track={track} />
              <div className="px-2.5 py-2 space-y-0.5">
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
TrackSheet.displayName = "TrackSheet";
