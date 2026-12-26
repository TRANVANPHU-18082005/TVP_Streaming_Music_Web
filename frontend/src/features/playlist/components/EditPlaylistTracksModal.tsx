"use client";

import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  memo,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { shallowEqual } from "react-redux";
import {
  ListMusic,
  Plus,
  Disc,
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  MoveVertical,
  Settings2,
  X,
  Music4,
  Undo2,
  AlertCircle,
  Search,
  RotateCcw,
} from "lucide-react";
import Pagination from "@/utils/pagination";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import MusicResult from "@/components/ui/Result";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import { prefersReducedMotion } from "@/utils/playerLayout";
import { formatDuration } from "@/utils/track-helper";

import {
  DndContext,
  closestCenter,
  DragEndEvent,
  DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import {
  usePlaylistDetail,
  usePlaylistTracksInfinite,
} from "@/features/playlist/hooks/usePlaylistsQuery";
import { usePlaylistMutations } from "@/features/playlist/hooks/usePlaylistMutations";
import { SortablePlaylistTrackRow } from "@/features/playlist/components/SortablePlaylistTrackRow";
import { ModalTrackFilter } from "@/features/track/components/ModalTrackFilter";
import { ITrack } from "@/features/track/types";
import { usePublicTracks } from "@/features/track/hooks/useTracksQuery";
import { TrackFilterParams } from "@/features/track";
import { APP_CONFIG } from "@/config/constants";
import { setIsPlaying, setQueue } from "@/features/player/slice/playerSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { handleError } from "@/utils/handleError";
import LazyImage from "@/features/track/components/LazyImage";
import ArtistDisplay from "@/features/artist/components/ArtistDisplay";
import { Link } from "react-router-dom";
import { TrackTitleMarquee } from "@/features/player/components/TrackTitleMarquee";

// ─── Types ─────────────────────────────────────────────────────────────────

type TabKey = "add" | "reorder" | "manage";

interface EditPlaylistTracksModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlistId: string | undefined;
}

// ─── Undo Toast ────────────────────────────────────────────────────────────

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

const UndoToast = memo(({ message, onUndo, onDismiss }: UndoToastProps) => {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 animate-in slide-in-from-bottom-3 fade-in duration-200 pointer-events-auto w-[calc(100%-2rem)] max-w-sm">
      <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-popover text-popover-foreground border border-border/75 shadow-floating text-sm font-medium">
        <span className="flex-1 truncate text-[13px]">{message}</span>
        <button
          type="button"
          onClick={onUndo}
          className="flex items-center gap-1.5 text-primary font-bold hover:opacity-80 transition-opacity shrink-0 text-[13px]"
        >
          <Undo2 className="size-3.5" />
          Hoàn tác
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="text-muted-foreground hover:text-foreground transition-colors shrink-0 ml-0.5"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
});
UndoToast.displayName = "UndoToast";

// ─── Confirm Dialog ────────────────────────────────────────────────────────

interface ConfirmDialogProps {
  message: string;
  description?: string;
  confirmLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog = memo(
  ({
    message,
    description,
    confirmLabel = "Xác nhận",
    isDestructive = true,
    onConfirm,
    onCancel,
  }: ConfirmDialogProps) => (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-5 bg-overlay/65 backdrop-blur-sm rounded-[inherit] animate-in fade-in duration-150">
      <div className="w-full max-w-xs bg-popover border border-border/75 rounded-2xl shadow-floating p-5 space-y-4 animate-in zoom-in-95 duration-200">
        <div className="flex gap-3">
          <div
            className={cn(
              "size-9 rounded-xl flex items-center justify-center shrink-0 border",
              isDestructive
                ? "bg-destructive/10 border-destructive/25 text-destructive"
                : "bg-primary/10 border-primary/25 text-primary",
            )}
          >
            {isDestructive ? (
              <AlertCircle className="size-4.5" />
            ) : (
              <Plus className="size-4.5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-foreground">{message}</p>
            {description && (
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="h-9 px-4 rounded-xl text-sm"
          >
            Huỷ
          </Button>
          <Button
            type="button"
            size="sm"
            variant={isDestructive ? "destructive" : "default"}
            onClick={onConfirm}
            className={cn(
              "h-9 px-4 rounded-xl text-sm font-bold",
              !isDestructive && "shadow-brand",
            )}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  ),
);
ConfirmDialog.displayName = "ConfirmDialog";

// ─── Skeleton ──────────────────────────────────────────────────────────────

const TrackListSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="space-y-2">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        style={{ animationDelay: `${i * 50}ms` }}
        className="flex items-center gap-3 p-2.5 rounded-2xl bg-card border border-border/50"
      >
        <div className="size-10 rounded-lg skeleton shrink-0 bg-surface-3" />
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="h-3 w-3/5 skeleton rounded-full bg-surface-3" />
          <div className="h-2.5 w-2/5 skeleton rounded-full bg-surface-2" />
        </div>
        <div className="h-7 w-16 rounded-full skeleton shrink-0 bg-surface-2" />
      </div>
    ))}
  </div>
);

// ─── Drag Preview Card ─────────────────────────────────────────────────────

const DragPreviewCard = ({ track }: { track: ITrack }) => (
  <div className="flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-primary/50 bg-popover/95 shadow-floating ring-1 ring-primary/25 cursor-grabbing">
    <div className="size-8 flex items-center justify-center text-primary shrink-0">
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-4">
        {[5, 12, 19].flatMap((cy) =>
          [9, 15].map((cx) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.5} />
          )),
        )}
      </svg>
    </div>
    <Avatar className="size-10 rounded-lg border border-border/60 shrink-0">
      <AvatarImage src={track.coverImage} className="object-cover" />
      <AvatarFallback className="bg-surface-2 rounded-lg">
        <Disc className="size-4 text-muted-foreground" />
      </AvatarFallback>
    </Avatar>
    <div className="min-w-0 flex-1">
      <p className="text-[13px] font-semibold text-primary truncate">
        {track.title}
      </p>
      <p className="text-[11px] text-muted-foreground truncate">
        {track.artist?.name}
      </p>
    </div>
  </div>
);

// ─── Shared Track Info Cell ────────────────────────────────────────────────

const TrackInfo = memo(
  ({ track, isActive }: { track: ITrack; isActive: boolean }) => {
    if (isActive) {
      return (
        <TrackTitleMarquee
          id={track._id}
          title={track.title}
          mainArtist={track.artist}
          featuringArtists={track.featuringArtists}
          className="text-[13px] font-semibold text-primary"
          artistClassName="text-xs text-muted-foreground"
        />
      );
    }
    return (
      <>
        <Link
          to={`/tracks/${track._id}`}
          title={track.title}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "block truncate text-[13px] font-semibold leading-snug mb-0.5",
            "text-foreground hover:text-primary",
            !prefersReducedMotion && "transition-colors duration-100",
          )}
        >
          {track.title}
        </Link>
        <ArtistDisplay
          mainArtist={track.artist}
          featuringArtists={track.featuringArtists}
          className={cn(
            "block truncate text-[11px] text-muted-foreground",
            "hover:text-foreground hover:underline underline-offset-2",
            !prefersReducedMotion && "transition-colors duration-100",
          )}
        />
      </>
    );
  },
);
TrackInfo.displayName = "TrackInfo";

// ─── Add Track Row ─────────────────────────────────────────────────────────

interface AddTrackRowProps {
  track: ITrack;
  index: number;
  isAdded: boolean;
  isThisMutating: boolean;
  isAnyMutating: boolean;
  isPlaying: boolean;
  isActive: boolean;
  onAdd: (id: string) => void;
  onPlay: (track: ITrack) => void;
}

const AddTrackRow = memo(
  ({
    track,
    index,
    isAdded,
    isThisMutating,
    isPlaying,
    isActive,
    isAnyMutating,
    onPlay,
    onAdd,
  }: AddTrackRowProps) => {
    const disabled = isAdded || isThisMutating || isAnyMutating;
    const isTrackLoading = useAppSelector(
      (s) =>
        isActive &&
        (s.player.loadingState === "loading" ||
          s.player.loadingState === "buffering"),
    );

    return (
      <div
        style={{ animationDelay: `${Math.min(index * 18, 180)}ms` }}
        className={cn(
          "flex items-center gap-2.5 p-2.5 rounded-2xl border transition-all duration-150 group",
          "animate-in fade-in slide-in-from-bottom-1",
          isAdded
            ? "bg-success/[0.08] border-success/25"
            : isActive
              ? "bg-primary/[0.06] border-primary/35"
              : "bg-card border-border/60 hover:bg-surface-1/80 hover:border-primary/35",
        )}
      >
        <div className="shrink-0">
          <LazyImage
            src={track.coverImage}
            alt={track.title}
            isActive={isActive}
            isLoading={isTrackLoading}
            isCurrentPlaying={isPlaying && isActive}
            onClick={() => onPlay(track)}
          />
        </div>

        <div className="min-w-0 flex-1 overflow-hidden">
          <TrackInfo track={track} isActive={isActive} />
        </div>

        <span className="hidden sm:inline font-mono text-xs tabular-nums text-muted-foreground shrink-0 px-1">
          {formatDuration(track.duration)}
        </span>

        <button
          type="button"
          disabled={disabled}
          onClick={() => !isAdded && onAdd(track._id)}
          aria-label={
            isAdded ? `${track.title} đã được thêm` : `Thêm ${track.title}`
          }
          className={cn(
            "shrink-0 inline-flex items-center justify-center gap-1 rounded-full h-8 px-3 text-xs font-bold",
            "transition-all duration-150 outline-none whitespace-nowrap",
            "focus-visible:ring-2 focus-visible:ring-ring",
            isAdded
              ? "bg-success/15 text-success border border-success/25 cursor-default"
              : [
                  "border border-border/70 bg-surface-1 text-foreground",
                  "hover:bg-primary hover:text-primary-foreground hover:border-primary",
                  "active:scale-95",
                  disabled &&
                    "opacity-45 cursor-not-allowed pointer-events-none",
                ],
          )}
        >
          {isThisMutating ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : isAdded ? (
            <>
              <CheckCircle2 className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">Đã có</span>
            </>
          ) : (
            <>
              <Plus className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">Thêm</span>
            </>
          )}
        </button>
      </div>
    );
  },
);
AddTrackRow.displayName = "AddTrackRow";

// ─── Manage Track Row ──────────────────────────────────────────────────────

interface ManageTrackRowProps {
  track: ITrack;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: (track: ITrack) => void;
  isRemoving: boolean;
  isAnyMutating: boolean;
  onRemove: (id: string) => void;
}

const ManageTrackRow = memo(
  ({
    isActive,
    isPlaying,
    onPlay,
    track,
    index,
    isRemoving,
    isAnyMutating,
    onRemove,
  }: ManageTrackRowProps) => {
    const isTrackLoading = useAppSelector(
      (s) =>
        isActive &&
        (s.player.loadingState === "loading" ||
          s.player.loadingState === "buffering"),
    );

    return (
      <div
        style={{ animationDelay: `${Math.min(index * 18, 180)}ms` }}
        className={cn(
          "flex items-center gap-2.5 p-2.5 rounded-2xl border transition-all duration-150 group",
          "animate-in fade-in slide-in-from-bottom-1",
          isActive
            ? "bg-primary/[0.06] border-primary/35"
            : "bg-card border-border/60 hover:bg-surface-1/80 hover:border-destructive/30",
        )}
      >
        <span className="w-6 text-center text-[11px] font-mono font-bold text-muted-foreground shrink-0 tabular-nums select-none">
          {String(index + 1).padStart(2, "0")}
        </span>

        <div className="shrink-0">
          <LazyImage
            src={track.coverImage}
            alt={track.title}
            isActive={isActive}
            isLoading={isTrackLoading}
            isCurrentPlaying={isPlaying && isActive}
            onClick={() => onPlay(track)}
          />
        </div>

        <div className="min-w-0 flex-1 overflow-hidden">
          <TrackInfo track={track} isActive={isActive} />
        </div>

        <span className="hidden sm:inline font-mono text-xs tabular-nums text-muted-foreground shrink-0 px-1">
          {formatDuration(track.duration)}
        </span>

        <button
          type="button"
          disabled={isRemoving || isAnyMutating}
          onClick={() => onRemove(track._id)}
          aria-label={`Xóa "${track.title}"`}
          title="Xóa khỏi playlist"
          className={cn(
            "shrink-0 flex items-center justify-center rounded-full size-8",
            "transition-all duration-150 outline-none",
            "focus-visible:ring-2 focus-visible:ring-destructive/50",
            isRemoving
              ? "cursor-wait text-muted-foreground"
              : [
                  "text-muted-foreground",
                  "hover:text-destructive hover:bg-destructive/10 active:scale-90",
                  isAnyMutating &&
                    !isRemoving &&
                    "opacity-35 cursor-not-allowed pointer-events-none",
                ],
          )}
        >
          {isRemoving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Trash2 className="size-4" />
          )}
        </button>
      </div>
    );
  },
);
ManageTrackRow.displayName = "ManageTrackRow";

// ─── Summary Bar ──────────────────────────────────────────────────────────

interface SummaryBarProps {
  left: React.ReactNode;
  right: React.ReactNode;
}
const SummaryBar = ({ left, right }: SummaryBarProps) => (
  <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border border-border/60 bg-card/92 backdrop-blur-md">
    <div className="min-w-0">{left}</div>
    <div className="shrink-0">{right}</div>
  </div>
);

// ─── Main Modal ────────────────────────────────────────────────────────────

export const EditPlaylistTracksModal: React.FC<
  EditPlaylistTracksModalProps
> = ({ isOpen, onClose, playlistId }) => {
  const [activeTab, setActiveTab] = useState<TabKey>("add");
  const [localSearch, setLocalSearch] = useState("");

  const [trackParams, setTrackParams] = useState<TrackFilterParams>({
    sort: "newest",
    page: 1,
    limit: APP_CONFIG.SELECTOR_LIMIT,
  });

  const [confirmDialog, setConfirmDialog] = useState<{
    message: string;
    description?: string;
    confirmLabel?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [undoToast, setUndoToast] = useState<{
    message: string;
    onUndo: () => void;
  } | null>(null);

  const [mutatingIds, setMutatingIds] = useState<Set<string>>(new Set());
  const [orderedTracks, setOrderedTracks] = useState<ITrack[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  // Reset ephemeral state when modal opens or switches playlist
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab("add");
    setIsDirty(false);
    setConfirmDialog(null);
    setUndoToast(null);
    setLocalSearch("");
  }, [isOpen, playlistId]);

  // ── Data fetching ──────────────────────────────────────────────────────
  const { data: searchRes, isLoading: isSearching } = usePublicTracks({
    ...trackParams,
    limit: 15,
    isPublic: true,
  });

  const { data: playlist, isLoading: isLoadingPlaylist } = usePlaylistDetail(
    playlistId ?? "",
  );

  const { data: tracksData, isLoading: isLoadingTracks } =
    usePlaylistTracksInfinite(playlistId, APP_CONFIG.MAX_LIMIT);

  const { addTracks, removeTracks, reorderTracks, isTrackMutating } =
    usePlaylistMutations();

  // ── Derived state ──────────────────────────────────────────────────────
  const searchResults = useMemo<ITrack[]>(
    () => searchRes?.tracks ?? [],
    [searchRes?.tracks],
  );
  const meta = useMemo(() => searchRes?.meta, [searchRes?.meta]);

  const currentTracks = useMemo<ITrack[]>(
    () => tracksData?.allTracks ?? [],
    [tracksData?.allTracks],
  );

  const totalDuration = useMemo(
    () => currentTracks.reduce((sum, t) => sum + (t.duration ?? 0), 0),
    [currentTracks],
  );

  const existingTrackIds = useMemo(
    () => new Set(currentTracks.map((t: ITrack) => t._id)),
    [currentTracks],
  );

  const addableTracks = useMemo(
    () => searchResults.filter((t) => !existingTrackIds.has(t._id)),
    [searchResults, existingTrackIds],
  );

  const filteredManagedTracks = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q) return currentTracks;
    return currentTracks.filter((t) => {
      const titleMatch = t.title?.toLowerCase().includes(q);
      const artistName =
        typeof t.artist === "string" ? t.artist : t.artist?.name ?? "";
      const artistMatch = artistName.toLowerCase().includes(q);
      return titleMatch || artistMatch;
    });
  }, [currentTracks, localSearch]);

  const isLoadingContent = isLoadingPlaylist || isLoadingTracks;
  const isBulkMutating =
    mutatingIds.has("bulk-add") || mutatingIds.has("bulk-remove");

  // ── Sync orderedTracks (including empty arrays so deleted tracks disappear) ──
  useEffect(() => {
    if (isDirty) return;
    const source = tracksData?.allTracks ?? [];
    if (source.length === 0) {
      setOrderedTracks([]);
      return;
    }
    const idOrder = playlist?.trackIds ?? source.map((t: ITrack) => t._id);
    const map = new Map(source.map((t: ITrack) => [t._id, t]));
    const ordered = idOrder
      .map((id: string) => map.get(id))
      .filter(Boolean) as ITrack[];
    setOrderedTracks(ordered.length > 0 ? ordered : source);
  }, [tracksData?.allTracks, playlist?.trackIds, isDirty]);

  // ── Clear mutatingIds after mutation settles ───────────────────────────
  const prevMutating = useRef(isTrackMutating);
  const onPageChange = useCallback(
    (page: number) => setTrackParams((prev) => ({ ...prev, page })),
    [],
  );
  useEffect(() => {
    if (prevMutating.current && !isTrackMutating) setMutatingIds(new Set());
    prevMutating.current = isTrackMutating;
  }, [isTrackMutating]);

  // ── Helpers ────────────────────────────────────────────────────────────
  const handleClose = useCallback(() => {
    setConfirmDialog(null);
    setUndoToast(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    return acquireScrollLock("edit-playlist-tracks-modal");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmDialog) {
        setConfirmDialog(null);
        return;
      }
      if (!isTrackMutating) handleClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, confirmDialog, isTrackMutating, handleClose]);

  const addToMutating = useCallback((...ids: string[]) => {
    setMutatingIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  // ── DnD & Quick Move ───────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
  );

  const activeDragTrack = useMemo(
    () =>
      activeDragId ? orderedTracks.find((t) => t._id === activeDragId) : null,
    [activeDragId, orderedTracks],
  );

  const handleDragStart = useCallback(
    (e: DragStartEvent) => setActiveDragId(String(e.active.id)),
    [],
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrderedTracks((items) => {
      const from = items.findIndex((t) => t._id === active.id);
      const to = items.findIndex((t) => t._id === over.id);
      if (from < 0 || to < 0) return items;
      return arrayMove(items, from, to);
    });
    setIsDirty(true);
  }, []);

  const handleMoveTrack = useCallback((from: number, to: number) => {
    setOrderedTracks((items) => {
      if (from < 0 || to < 0 || to >= items.length || from === to) return items;
      return arrayMove(items, from, to);
    });
    setIsDirty(true);
  }, []);

  // ── Track actions ──────────────────────────────────────────────────────
  const handleAddTrack = useCallback(
    (trackId: string) => {
      if (!playlistId) return;
      addToMutating(trackId);
      addTracks(playlistId, [trackId]);
    },
    [playlistId, addTracks, addToMutating],
  );

  const handleAddAllVisible = useCallback(() => {
    if (!playlistId || addableTracks.length === 0) return;
    setConfirmDialog({
      message: `Thêm ${addableTracks.length} bài hát?`,
      description: "Tất cả kết quả đang hiển thị sẽ được thêm vào playlist.",
      confirmLabel: "Thêm tất cả",
      isDestructive: false,
      onConfirm: () => {
        setConfirmDialog(null);
        addToMutating("bulk-add");
        addTracks(
          playlistId,
          addableTracks.map((t) => t._id),
        );
      },
    });
  }, [playlistId, addableTracks, addTracks, addToMutating]);

  const { currentTrackId, isPlaying: isGlobalPlaying } = useAppSelector(
    (s) => ({
      currentTrackId: s.player.currentTrackId,
      isPlaying: s.player.isPlaying,
    }),
    shallowEqual,
  );
  const dispatch = useAppDispatch();

  const handlePlayTrack = useCallback(
    async (t: ITrack) => {
      if (currentTrackId === t._id) {
        dispatch(setIsPlaying(!isGlobalPlaying));
        return;
      }
      try {
        dispatch(
          setQueue({
            trackIds: [t._id],
            initialMetadata: [t],
            startIndex: 0,
            isShuffling: false,
            source: { id: t._id, type: "single", title: t.title, url: "" },
          }),
        );
      } catch (err) {
        handleError(err, "Không thể phát bài hát này");
      }
    },
    [currentTrackId, isGlobalPlaying, dispatch],
  );

  const handleRemoveTrack = useCallback(
    (trackId: string) => {
      if (!playlistId) return;
      const track = currentTracks.find((t: ITrack) => t._id === trackId);
      addToMutating(trackId);
      removeTracks(playlistId, [trackId]);
      if (track) {
        setUndoToast({
          message: `Đã xóa "${track.title}"`,
          onUndo: () => {
            setUndoToast(null);
            handleAddTrack(trackId);
          },
        });
      }
    },
    [playlistId, currentTracks, removeTracks, addToMutating, handleAddTrack],
  );

  const handleRemoveAll = useCallback(() => {
    if (!playlistId || currentTracks.length === 0) return;
    setConfirmDialog({
      message: `Xóa tất cả ${currentTracks.length} bài hát?`,
      description: "Hành động này không thể hoàn tác.",
      confirmLabel: "Xóa tất cả",
      isDestructive: true,
      onConfirm: () => {
        setConfirmDialog(null);
        addToMutating("bulk-remove");
        removeTracks(
          playlistId,
          currentTracks.map((t: ITrack) => t._id),
        );
      },
    });
  }, [playlistId, currentTracks, removeTracks, addToMutating]);

  const handleSaveOrder = useCallback(() => {
    if (!playlistId) return;
    if (isDirty) {
      reorderTracks(
        playlistId,
        orderedTracks.map((t) => t._id),
      );
      setIsDirty(false);
    }
    handleClose();
  }, [playlistId, isDirty, orderedTracks, reorderTracks, handleClose]);

  const handleDiscardReorder = useCallback(() => {
    setOrderedTracks(currentTracks);
    setIsDirty(false);
  }, [currentTracks]);

  if (!isOpen) return null;

  const tabs = [
    {
      val: "add" as TabKey,
      icon: Plus,
      label: "Thêm nhạc",
      shortLabel: "Thêm",
    },
    {
      val: "reorder" as TabKey,
      icon: MoveVertical,
      label: "Sắp xếp",
      shortLabel: "Xếp",
      badge: isDirty ? "●" : undefined,
    },
    {
      val: "manage" as TabKey,
      icon: Settings2,
      label: "Đã lưu",
      shortLabel: "Đã lưu",
      badge:
        currentTracks.length > 0 ? String(currentTracks.length) : undefined,
    },
  ] as const;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý bài hát trong playlist"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-overlay/75 backdrop-blur-sm animate-in fade-in duration-200"
        aria-hidden="true"
        onClick={handleClose}
      />

      {/* Modal shell */}
      <div className="relative z-[101] w-full max-w-2xl flex flex-col h-[94dvh] sm:h-[88vh] sm:max-h-[760px] rounded-t-3xl sm:rounded-2xl bg-background border border-border/70 shadow-floating animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200 overflow-hidden">
        {/* ── HEADER ── */}
        <div className="relative shrink-0 px-4 sm:px-6 pt-5 sm:pt-4 pb-3.5 sm:pb-4 border-b border-border/60 flex items-center gap-3 bg-card/95 backdrop-blur-md z-10">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-border sm:hidden" />

          {playlist?.coverImage ? (
            <div className="size-10 sm:size-11 rounded-xl overflow-hidden border border-border/60 shrink-0 bg-surface-2">
              <img
                src={playlist.coverImage}
                alt={playlist.title}
                className="size-full object-cover"
              />
            </div>
          ) : (
            <div className="size-10 sm:size-11 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20 shrink-0">
              <ListMusic className="size-5 text-primary" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="font-display font-bold text-[15px] sm:text-[17px] text-foreground tracking-tight truncate leading-tight">
              Quản lý bài hát
            </h2>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] sm:text-xs text-muted-foreground min-w-0">
              <span className="truncate font-medium text-foreground/80">
                {isLoadingPlaylist
                  ? "Đang tải..."
                  : (playlist?.title ?? "Playlist")}
              </span>
              {!isLoadingTracks && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    •
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {currentTracks.length} bài · {formatDuration(totalDuration)}
                  </span>
                </>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClose}
            aria-label="Đóng"
            className="rounded-full size-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* ── TABS + FILTER ── */}
        <div className="shrink-0 px-4 sm:px-6 pt-3 pb-3 border-b border-border/50 bg-card/50 z-10 space-y-3">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as TabKey)}
          >
            <TabsList className="w-full h-10 sm:h-11 bg-surface-1 border border-border/60 p-1 grid grid-cols-3 rounded-xl">
              {tabs.map((item) => (
                <TabsTrigger
                  key={item.val}
                  value={item.val}
                  className={cn(
                    "flex items-center justify-center gap-1.5 h-full rounded-lg transition-all",
                    "text-[11px] sm:text-xs font-bold uppercase tracking-wide",
                    "data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-raised",
                    "text-muted-foreground",
                  )}
                >
                  <item.icon className="size-3.5 shrink-0" />
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline truncate">
                    {item.label}
                  </span>
                  {"badge" in item && item.badge && (
                    <span
                      className={cn(
                        "inline-flex items-center justify-center rounded-full leading-none",
                        item.badge === "●"
                          ? "text-warning text-[14px] -mt-0.5"
                          : "bg-primary/15 text-primary text-[10px] font-mono font-bold px-1.5 py-0.5 min-w-[18px]",
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {activeTab === "add" && (
            <div className="animate-in fade-in slide-in-from-top-1 duration-150">
              <ModalTrackFilter
                params={trackParams}
                onChange={setTrackParams}
              />
            </div>
          )}

          {activeTab === "manage" && currentTracks.length > 0 && (
            <div className="relative animate-in fade-in slide-in-from-top-1 duration-150">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Lọc nhanh bài hát hoặc nghệ sĩ trong playlist..."
                aria-label="Lọc bài hát trong playlist"
                className="pl-9 pr-9 h-10 rounded-xl bg-surface-1/70 border-border/60 text-sm focus-visible:bg-background focus-visible:border-primary"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Xóa từ khóa lọc"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── CONTENT AREA ── */}
        <div className="flex-1 min-h-0 relative flex flex-col">
          {/* ══ TAB: ADD ══ */}
          {activeTab === "add" && (
            <ScrollArea className="flex-1 min-h-0">
              <div className="px-4 sm:px-5 pt-3 pb-6 space-y-2.5">
                <SummaryBar
                  left={
                    <>
                      <p className="text-[13px] font-bold text-foreground font-mono tabular-nums">
                        {searchResults.length} kết quả
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {currentTracks.length} bài đã có trong playlist
                      </p>
                    </>
                  }
                  right={
                    <Button
                      type="button"
                      size="sm"
                      variant={addableTracks.length > 0 ? "default" : "secondary"}
                      disabled={
                        addableTracks.length === 0 ||
                        isBulkMutating ||
                        isTrackMutating
                      }
                      onClick={handleAddAllVisible}
                      className={cn(
                        "h-9 px-3.5 rounded-xl text-xs font-bold",
                        addableTracks.length > 0 && "shadow-brand",
                      )}
                    >
                      {mutatingIds.has("bulk-add") ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : addableTracks.length > 0 ? (
                        <>
                          <Plus className="size-3.5 mr-1" />
                          Thêm {addableTracks.length} bài
                        </>
                      ) : (
                        "Đã có tất cả"
                      )}
                    </Button>
                  }
                />

                {isSearching ? (
                  <TrackListSkeleton />
                ) : searchResults.length === 0 ? (
                  <MusicResult
                    variant="empty"
                    title="Không tìm thấy bài hát"
                    description="Thử tìm kiếm với tên ca sĩ hoặc bài hát khác."
                  />
                ) : (
                  <div className="space-y-1.5">
                    {searchResults.map((track, idx) => (
                      <AddTrackRow
                        key={track._id}
                        track={track}
                        index={idx}
                        isActive={currentTrackId === track._id}
                        isPlaying={
                          isGlobalPlaying && currentTrackId === track._id
                        }
                        isAdded={existingTrackIds.has(track._id)}
                        isThisMutating={
                          mutatingIds.has(track._id) && isTrackMutating
                        }
                        isAnyMutating={isTrackMutating}
                        onPlay={handlePlayTrack}
                        onAdd={handleAddTrack}
                      />
                    ))}
                  </div>
                )}

                {!isSearching && searchResults.length > 0 && (
                  <div className="pt-1">
                    <Pagination
                      currentPage={meta?.page || 1}
                      totalPages={meta?.totalPages || 1}
                      onPageChange={onPageChange}
                      totalItems={meta?.totalItems || 0}
                      pageSize={meta?.pageSize || APP_CONFIG.PAGINATION_LIMIT}
                    />
                  </div>
                )}
              </div>
            </ScrollArea>
          )}

          {/* ══ TAB: REORDER ══ */}
          {activeTab === "reorder" && (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <ScrollArea className="flex-1 min-h-0">
                <div className="px-4 sm:px-5 pt-3 pb-6 space-y-2.5">
                  {isLoadingContent ? (
                    <TrackListSkeleton />
                  ) : orderedTracks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-4 text-muted-foreground animate-in fade-in">
                      <div className="size-14 rounded-2xl bg-surface-2 border border-dashed border-border flex items-center justify-center">
                        <Music4 className="size-7 opacity-50" />
                      </div>
                      <p className="text-sm font-bold text-foreground">
                        Playlist đang trống
                      </p>
                      <Button
                        type="button"
                        variant="link"
                        onClick={() => setActiveTab("add")}
                        className="text-primary font-bold h-9"
                      >
                        Thêm nhạc ngay →
                      </Button>
                    </div>
                  ) : (
                    <>
                      <SummaryBar
                        left={
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <MoveVertical className="size-3.5 shrink-0 text-primary" />
                            <span>
                              Kéo thả hoặc dùng nút ↑↓.{" "}
                              <strong className="text-foreground">
                                Lưu thứ tự
                              </strong>{" "}
                              khi xong.
                            </span>
                          </div>
                        }
                        right={
                          isDirty ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={handleDiscardReorder}
                              className="h-8 px-2.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground"
                            >
                              <RotateCcw className="size-3 mr-1" />
                              Hoàn tác
                            </Button>
                          ) : (
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              {orderedTracks.length} bài
                            </span>
                          )
                        }
                      />

                      <SortableContext
                        items={orderedTracks.map((t) => t._id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="space-y-1.5">
                          {orderedTracks.map((track, idx) => (
                            <SortablePlaylistTrackRow
                              key={track._id}
                              track={track}
                              index={idx}
                              onPlay={handlePlayTrack}
                              onRemove={handleRemoveTrack}
                              isRemoving={
                                mutatingIds.has(track._id) && isTrackMutating
                              }
                              isActive={currentTrackId === track._id}
                              isPlaying={
                                isGlobalPlaying && currentTrackId === track._id
                              }
                              canMoveUp={idx > 0}
                              canMoveDown={idx < orderedTracks.length - 1}
                              onMoveUp={() => handleMoveTrack(idx, idx - 1)}
                              onMoveDown={() => handleMoveTrack(idx, idx + 1)}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </>
                  )}
                </div>
              </ScrollArea>

              <DragOverlay dropAnimation={{ duration: 150, easing: "ease" }}>
                {activeDragTrack && <DragPreviewCard track={activeDragTrack} />}
              </DragOverlay>
            </DndContext>
          )}

          {/* ══ TAB: MANAGE ══ */}
          {activeTab === "manage" && (
            <ScrollArea className="flex-1 min-h-0">
              <div className="px-4 sm:px-5 pt-3 pb-6 space-y-2.5">
                {currentTracks.length > 0 && (
                  <SummaryBar
                    left={
                      <>
                        <p className="text-[13px] font-bold text-foreground font-mono tabular-nums">
                          {localSearch.trim()
                            ? `${filteredManagedTracks.length} / ${currentTracks.length} bài hát`
                            : `${currentTracks.length} bài hát`}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Nhấn biểu tượng thùng rác để xóa từng bài.
                        </p>
                      </>
                    }
                    right={
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBulkMutating || isTrackMutating}
                        onClick={handleRemoveAll}
                        className="h-9 px-3 rounded-xl text-xs font-bold text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        {mutatingIds.has("bulk-remove") ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <>
                            <Trash2 className="size-3.5 mr-1" />
                            Xóa tất cả
                          </>
                        )}
                      </Button>
                    }
                  />
                )}

                {currentTracks.length === 0 ? (
                  isLoadingContent ? (
                    <TrackListSkeleton />
                  ) : (
                    <MusicResult
                      variant="empty"
                      title="Chưa có bài hát"
                      description="Chuyển sang tab Thêm nhạc để bắt đầu."
                    />
                  )
                ) : filteredManagedTracks.length === 0 ? (
                  <MusicResult
                    variant="empty"
                    title="Không tìm thấy bài hát phù hợp"
                    description={`Không có bài hát nào khớp với "${localSearch}".`}
                  />
                ) : (
                  <div className="space-y-1.5">
                    {filteredManagedTracks.map((track: ITrack, i: number) => (
                      <ManageTrackRow
                        key={track._id}
                        track={track}
                        index={i}
                        isActive={currentTrackId === track._id}
                        isPlaying={
                          isGlobalPlaying && currentTrackId === track._id
                        }
                        isRemoving={
                          mutatingIds.has(track._id) && isTrackMutating
                        }
                        isAnyMutating={isTrackMutating}
                        onPlay={handlePlayTrack}
                        onRemove={handleRemoveTrack}
                      />
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          )}

          {confirmDialog && (
            <ConfirmDialog
              message={confirmDialog.message}
              description={confirmDialog.description}
              confirmLabel={confirmDialog.confirmLabel}
              isDestructive={confirmDialog.isDestructive}
              onConfirm={confirmDialog.onConfirm}
              onCancel={() => setConfirmDialog(null)}
            />
          )}

          {undoToast && (
            <UndoToast
              message={undoToast.message}
              onUndo={undoToast.onUndo}
              onDismiss={() => setUndoToast(null)}
            />
          )}
        </div>

        {/* ── FOOTER ── */}
        <div
          className={cn(
            "shrink-0 px-4 sm:px-6 py-3",
            "pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
            "border-t border-border/60 bg-card/95 backdrop-blur-md",
            "flex items-center justify-between gap-3 z-20",
          )}
        >
          <p className="text-xs text-muted-foreground font-medium min-w-0 flex-1 hidden sm:block truncate">
            {activeTab === "reorder"
              ? isDirty
                ? "Có thay đổi chưa lưu — nhấn Lưu thứ tự để áp dụng."
                : "Kéo thả để sắp xếp, sau đó nhấn Lưu thứ tự."
              : "Thay đổi được đồng bộ tự động."}
          </p>

          {activeTab === "reorder" && isDirty && (
            <p className="text-xs text-warning font-bold sm:hidden flex-1 min-w-0 truncate">
              Chưa lưu thứ tự
            </p>
          )}

          <div className="flex gap-2 ml-auto shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={isTrackMutating}
              className="h-9 px-3.5 rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              Đóng
            </Button>

            {activeTab === "reorder" && isDirty && (
              <Button
                type="button"
                onClick={handleSaveOrder}
                disabled={isTrackMutating}
                className="h-9 px-4 rounded-xl text-sm font-bold shadow-brand animate-in zoom-in-95 duration-200"
              >
                {isTrackMutating ? (
                  <Loader2 className="size-3.5 animate-spin mr-1.5" />
                ) : (
                  <Save className="size-3.5 mr-1.5" />
                )}
                Lưu thứ tự
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default EditPlaylistTracksModal;
