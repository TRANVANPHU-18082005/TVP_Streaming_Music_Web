import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ListMusic,
  Globe,
  Lock,
  Plus,
  Loader2,
  Search,
  Check,
  Music2,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { SP, SheetBackdrop, SheetWrapper, HandleBar } from "../sheetPrimitives";
import { toast } from "sonner";
import {
  IPlaylist,
  useMyPlaylists,
  usePlaylistMutations,
} from "@/features/playlist";
import { ITrack } from "@/features/track";

// Playlist cover component
const PlaylistCover = memo(({ playlist }: { playlist: IPlaylist }) => {
  if (playlist.coverImage) {
    return (
      <ImageWithFallback
        src={playlist.coverImage}
        alt={playlist.title}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    );
  }
  return (
    <div className="w-full h-full flex items-center justify-center bg-surface-2">
      <ListMusic className="w-4 h-4 text-muted-foreground" aria-hidden />
    </div>
  );
});
PlaylistCover.displayName = "PlaylistCover";

interface PlaylistRowProps {
  playlist: IPlaylist;
  trackId: string;
  isAdding: boolean;
  onAdd: (playlistId: string) => void;
  isAlreadyAdded?: boolean;
}

const PlaylistRow = memo(
  ({
    playlist,
    trackId,
    isAdding,
    onAdd,
    isAlreadyAdded,
  }: PlaylistRowProps) => {
    const included =
      isAlreadyAdded ?? playlist.tracks?.includes(trackId) ?? false;
    const VisibilityIcon = playlist.visibility === "public" ? Globe : Lock;
    const handleClick = useCallback(() => {
      if (!included && !isAdding) onAdd(playlist._id);
    }, [included, isAdding, onAdd, playlist._id]);

    return (
      <motion.button
        type="button"
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 6 }}
        transition={SP.item}
        onClick={handleClick}
        disabled={included || isAdding}
        aria-label={
          included
            ? `${playlist.title} — đã thêm`
            : `Thêm vào ${playlist.title}`
        }
        className={cn(
          "group relative flex items-center gap-3 w-full px-3.5 py-2.5",
          "text-left transition-all duration-150 select-none rounded-xl",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          included
            ? "opacity-55 cursor-default"
            : "hover:bg-surface-1/80 active:bg-surface-1 cursor-pointer",
        )}
      >
        <div className="shrink-0 w-11 h-11 rounded-xl overflow-hidden ring-1 ring-border">
          <PlaylistCover playlist={playlist} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-foreground truncate leading-snug">
            {playlist.title}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <VisibilityIcon
              className="w-2.5 h-2.5 text-muted-foreground"
              aria-hidden
            />
            <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
              {playlist.tracks?.length ?? 0} bài
            </span>
          </div>
        </div>

        <div className="shrink-0 ml-1">
          <AnimatePresence mode="wait" initial={false}>
            {isAdding ? (
              <motion.div
                key="loading"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={SP.pop}
              >
                <Loader2
                  className="w-4 h-4 text-muted-foreground animate-spin"
                  aria-hidden
                />
              </motion.div>
            ) : isAlreadyAdded ? (
              <motion.div
                key="done"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={SP.pop}
                className="w-6 h-6 rounded-full flex items-center justify-center bg-success/15 text-success"
              >
                <Check className="w-3.5 h-3.5 text-success" aria-hidden />
              </motion.div>
            ) : (
              <motion.div
                key="add"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
                transition={SP.pop}
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center",
                  "border border-border text-muted-foreground",
                  "group-hover:border-primary/40 group-hover:text-primary",
                  "group-hover:bg-primary/10 transition-all duration-150",
                )}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.button>
    );
  },
);
PlaylistRow.displayName = "PlaylistRow";

const PlaylistSkeleton = memo(() => (
  <div className="px-3.5 py-1 space-y-1">
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 py-2.5">
        <div className="skeleton w-11 h-11 rounded-xl shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-2/3 rounded-full" />
          <div className="skeleton h-2.5 w-1/3 rounded-full" />
        </div>
        <div className="skeleton w-6 h-6 rounded-full shrink-0" />
      </div>
    ))}
  </div>
));
PlaylistSkeleton.displayName = "PlaylistSkeleton";

const POPUP_SPRING = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.7,
} as const;

interface QuickCreatePopupProps {
  isOpen: boolean;
  isCreating: boolean;
  onConfirm: (title: string) => void;
  onDismiss: () => void;
}

const QuickCreatePopup = memo(
  ({ isOpen, isCreating, onConfirm, onDismiss }: QuickCreatePopupProps) => {
    const [value, setValue] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      if (isOpen) {
        const id = requestAnimationFrame(() => inputRef.current?.focus());
        return () => cancelAnimationFrame(id);
      } else {
        setValue("");
      }
    }, [isOpen]);

    const handleSubmit = useCallback(
      () => onConfirm(value.trim()),
      [value, onConfirm],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleSubmit();
        }
        if (e.key === "Escape") {
          e.preventDefault();
          onDismiss();
        }
      },
      [handleSubmit, onDismiss],
    );

    return (
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="qcp-bd"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="fixed inset-0 z-10"
              onClick={onDismiss}
              aria-hidden
            />

            <motion.div
              key="qcp-card"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={POPUP_SPRING}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-[calc(100%+0.75rem)] left-4 right-4 z-20 bg-popover text-popover-foreground border border-border/75 rounded-2xl shadow-floating overflow-hidden"
              role="dialog"
              aria-modal="false"
              aria-label="Tạo playlist mới"
            >
              <div className="flex items-center justify-between px-4 pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/12 text-primary flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" aria-hidden />
                  </div>
                  <span className="font-display text-sm font-bold text-foreground">
                    Playlist mới
                  </span>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  transition={SP.snappy}
                  onClick={onDismiss}
                  disabled={isCreating}
                  aria-label="Đóng"
                  className="p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:pointer-events-none"
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              </div>

              <div className="px-4 pb-3">
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Tên playlist… (tuỳ chọn)"
                    maxLength={100}
                    disabled={isCreating}
                    aria-label="Tên playlist"
                    className={cn(
                      "w-full h-10 px-3.5 pr-14 rounded-xl text-[13px]",
                      "bg-surface-1/80 border border-border/70",
                      "text-foreground placeholder:text-muted-foreground",
                      "focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20",
                      "transition-all duration-150",
                      "disabled:opacity-50",
                    )}
                  />
                  <AnimatePresence>
                    {value.length > 0 && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground tabular-nums pointer-events-none"
                      >
                        {value.length}/100
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1.5 px-0.5">
                  Để trống để tự động đặt tên
                </p>
              </div>

              <div className="h-px bg-border/60 mx-4" />

              <div className="flex items-center gap-2 px-4 py-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SP.snappy}
                  onClick={onDismiss}
                  disabled={isCreating}
                  className="flex-1 h-9 rounded-xl text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:pointer-events-none"
                >
                  Hủy
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SP.snappy}
                  onClick={handleSubmit}
                  disabled={isCreating}
                  className={cn(
                    "flex-1 h-9 rounded-xl text-[13px] font-semibold",
                    "flex items-center justify-center gap-1.5",
                    "bg-primary text-primary-foreground shadow-brand",
                    "hover:bg-primary/90 transition-colors",
                    "disabled:opacity-50 disabled:pointer-events-none",
                  )}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isCreating ? (
                      <motion.span
                        key="spin"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-1.5"
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang
                        tạo…
                      </motion.span>
                    ) : (
                      <motion.span
                        key="label"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" /> Tạo &amp; thêm
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    );
  },
);
QuickCreatePopup.displayName = "QuickCreatePopup";

export interface AddToPlaylistSheetProps {
  tracks: ITrack[] | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AddToPlaylistSheet = memo(
  ({ tracks, isOpen, onClose }: AddToPlaylistSheetProps) => {
    const [search, setSearch] = useState("");
    const [addingId, setAddingId] = useState<string | null>(null);
    const [addedPlaylistIds, setAddedPlaylistIds] = useState<Set<string>>(
      () => new Set(),
    );
    const [showCreatePopup, setShowCreatePopup] = useState(false);

    const { data: playlists, isLoading } = useMyPlaylists();
    const { addTracksAsync, createQuickPlaylistAsync, isCreating } =
      usePlaylistMutations();

    useEffect(() => {
      if (!isOpen) {
        setSearch("");
        setAddingId(null);
        setAddedPlaylistIds(new Set());
        setShowCreatePopup(false);
      }
    }, [isOpen]);

    useEffect(() => {
      if (!isOpen) return;
      const h = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          if (showCreatePopup) setShowCreatePopup(false);
          else onClose();
        }
      };
      document.addEventListener("keydown", h);
      return () => document.removeEventListener("keydown", h);
    }, [isOpen, showCreatePopup, onClose]);

    const filtered = useMemo(() => {
      if (!playlists) return [];
      const q = search.trim().toLowerCase();
      if (!q) return playlists;
      return playlists.filter((p: IPlaylist) =>
        p.title.toLowerCase().includes(q),
      );
    }, [playlists, search]);

    const handleAdd = useCallback(
      async (playlistId: string) => {
        if (!tracks || tracks.length === 0) return;
        setAddingId(playlistId);
        try {
          await addTracksAsync(
            playlistId,
            tracks.map((t) => t._id),
          );
          setAddedPlaylistIds((prev) => {
            const next = new Set(prev);
            next.add(playlistId);
            return next;
          });
        } catch {
          // Error already handled by mutation hook
        } finally {
          setAddingId(null);
        }
      },
      [tracks, addTracksAsync],
    );

    const handleOpenCreatePopup = useCallback(
      () => setShowCreatePopup(true),
      [],
    );

    const handleConfirmCreate = useCallback(
      async (title: string) => {
        if (!tracks || tracks.length === 0) return;
        try {
          const res = await createQuickPlaylistAsync({
            title: title || undefined,
            visibility: "private",
          });
          const newId = res?.data?._id;
          if (newId) {
            await addTracksAsync(
              newId,
              tracks.map((t) => t._id),
            );
            setAddedPlaylistIds((prev) => {
              const next = new Set(prev);
              next.add(newId);
              return next;
            });
            setShowCreatePopup(false);
            setTimeout(onClose, 300);
          }
        } catch {
          toast.error("Tạo playlist thất bại. Vui lòng thử lại.");
        }
      },
      [tracks, createQuickPlaylistAsync, addTracksAsync, onClose],
    );

    return (
      <>
        <AnimatePresence>
          {isOpen && tracks && tracks.length > 0 && (
            <SheetBackdrop key="backdrop" onClick={onClose} zIndex={92} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isOpen && tracks && tracks.length > 0 && (
            <SheetWrapper
              key="playlist-sheet"
              ariaLabel="Thêm vào playlist"
              zIndex={93}
              disableEscape
              onClose={onClose}
              className="flex flex-col max-h-[82dvh] sm:max-w-lg"
            >
              <HandleBar />

              <div className="flex items-center gap-3 px-4 py-3 border-b border-border/60 shrink-0">
                <div className="flex items-center gap-2.5 flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-1/80 border border-border/60">
                  {tracks[0].coverImage ? (
                    <ImageWithFallback
                      src={tracks[0].coverImage}
                      alt={tracks[0].title}
                      className="w-8 h-8 rounded-lg object-cover shrink-0 ring-1 ring-border"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-surface-2 shrink-0 flex items-center justify-center">
                      <Music2
                        className="w-3.5 h-3.5 text-muted-foreground"
                        aria-hidden
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-xs font-bold text-foreground truncate leading-snug">
                      {tracks.length > 1
                        ? `"${tracks[0].title}" và ${tracks.length - 1} bài khác`
                        : tracks[0].title}
                    </p>
                    {tracks.length === 1 && tracks[0].artist && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        {typeof tracks[0].artist === "object"
                          ? tracks[0].artist.name
                          : "—"}
                      </p>
                    )}
                    {tracks.length > 1 && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        Chọn playlist để thêm hàng loạt
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md shrink-0 bg-primary/10 text-primary border border-primary/20">
                    {tracks.length > 1 ? `${tracks.length} bài` : "Bài hát"}
                  </span>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  transition={SP.snappy}
                  onClick={onClose}
                  aria-label="Đóng"
                  className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              <div className="px-4 pt-3 pb-2 shrink-0">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none"
                    aria-hidden
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm playlist…"
                    aria-label="Tìm kiếm playlist"
                    className={cn(
                      "w-full h-9 pl-9 pr-9 rounded-xl text-[13px]",
                      "bg-surface-1/80 border border-border/70",
                      "text-foreground placeholder:text-muted-foreground",
                      "focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20",
                      "transition-all duration-150",
                    )}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Xóa từ khóa tìm playlist"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar px-2 py-1 min-h-[140px]">
                {isLoading ? (
                  <PlaylistSkeleton />
                ) : filtered.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm text-muted-foreground">
                    {search.trim()
                      ? "Không tìm thấy playlist phù hợp"
                      : "Bạn chưa có playlist nào"}
                  </div>
                ) : (
                  <AnimatePresence mode="wait" initial={false}>
                    {filtered.map((pl: IPlaylist) => (
                      <PlaylistRow
                        key={pl._id}
                        playlist={pl}
                        trackId={tracks[0]._id}
                        isAdding={addingId === pl._id}
                        onAdd={handleAdd}
                        isAlreadyAdded={
                          addedPlaylistIds.has(pl._id) ||
                          !!(
                            playlists &&
                            tracks.length === 1 &&
                            pl.tracks?.includes(tracks[0]._id)
                          )
                        }
                      />
                    ))}
                  </AnimatePresence>
                )}
              </div>

              <div className="relative px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-border/60 shrink-0">
                <QuickCreatePopup
                  isOpen={showCreatePopup}
                  isCreating={isCreating}
                  onConfirm={handleConfirmCreate}
                  onDismiss={() => setShowCreatePopup(false)}
                />

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SP.snappy}
                  onClick={handleOpenCreatePopup}
                  disabled={isCreating}
                  className={cn(
                    "w-full py-3 rounded-2xl flex items-center justify-center gap-2",
                    "border border-dashed text-[13px] font-semibold",
                    "transition-all duration-200",
                    "disabled:opacity-40 disabled:pointer-events-none",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    showCreatePopup
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border/80 bg-surface-1/40 text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/[0.06]",
                  )}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isCreating ? (
                      <motion.span
                        key="creating"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                        Đang tạo…
                      </motion.span>
                    ) : (
                      <motion.span
                        key="idle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        Tạo playlist mới &amp; thêm bài
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </SheetWrapper>
          )}
        </AnimatePresence>
      </>
    );
  },
);

AddToPlaylistSheet.displayName = "AddToPlaylistSheet";

export default AddToPlaylistSheet;
