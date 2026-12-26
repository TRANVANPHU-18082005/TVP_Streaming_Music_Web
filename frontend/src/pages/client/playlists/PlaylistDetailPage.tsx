import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  memo,
  Suspense,
  type FC,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  Globe,
  Link as LinkIcon,
  PenSquare,
  ListMusic,
  ChevronLeft,
  Clock,
  Users,
  Sparkles,
  Tag,
} from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import { useAppSelector } from "@/store/hooks";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { ITrack } from "@/features/track/types";
import { IPlaylist, IPlaylistDetail } from "@/features/playlist/types";
import { usePlaylistMutations } from "@/features/playlist/hooks/usePlaylistMutations";
import {
  usePlaylistDetail,
  usePlaylistTracksInfinite,
} from "@/features/playlist/hooks/usePlaylistsQuery";
import { useSyncInteractions } from "@/features/interaction/hooks/useSyncInteractions";
import PlaylistDetailSkeleton from "@/features/playlist/components/PlaylistDetailSkeleton";
import { usePlaylistPlayback } from "@/features/player/hooks/usePlaylistPlayback";
import { formatDuration } from "@/utils/track-helper";
import { buildPalette, calibrateAccentForSurface } from "@/utils/color";
import { useScrollY } from "@/hooks/useScrollY";
import { useTitleStyle } from "@/hooks/useTitleStyle";
import { useTheme } from "@/hooks/useTheme";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { APP_CONFIG, SP_GENTLE, SP_HERO, SP_SNAPPY } from "@/config/constants";
import { useContextSheet } from "@/app/provider/SheetProvider";
import {
  PlaylistActionBar,
  type PlaylistActionBarProps,
} from "./components/PlaylistActionBar";
import { PlaylistCover } from "./components/PlaylistCover";
import { useSmartBack } from "@/hooks/useSmartBack";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { WaveformBars } from "@/components/MusicVisualizer";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import type { QueueSourceType } from "@/features/player/slice/playerSlice";

dayjs.extend(relativeTime);

const LazyTrackList = React.lazy(() =>
  import("@/features/track/components/TrackList").then((m) => ({
    default: m.TrackList,
  })),
);
const LazyPlaylistModal = React.lazy(() =>
  import("@/features/playlist/components/PlaylistModal").then((m) => ({
    default: m.default,
  })),
);
const LazyEditPlaylistTracksModal = React.lazy(() =>
  import("@/features/playlist/components/EditPlaylistTracksModal").then(
    (m) => ({
      default: m.EditPlaylistTracksModal,
    }),
  ),
);

function isUnusableThemeColor(color?: string): boolean {
  const c = color?.trim().toLowerCase();
  return !c || c === "#fff" || c === "#ffffff";
}

function getCSSVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

export interface PlaylistDetailPageProps {
  variant?: "page" | "embedded";
  slugOverride?: string;
  onClose?: () => void;
}

const VisibilityBadge = memo<{ visibility?: string }>(({ visibility }) => {
  if (visibility === "private") {
    return (
      <Badge
        variant="outline"
        className="uppercase text-[9px] font-bold tracking-widest px-2.5 py-0.5 gap-1 shrink-0 bg-destructive/12 text-destructive border-destructive/30 rounded-full"
      >
        <Lock className="size-2.5" aria-hidden="true" /> Riêng tư
      </Badge>
    );
  }
  if (visibility === "unlisted") {
    return (
      <Badge
        variant="outline"
        className="uppercase text-[9px] font-bold tracking-widest px-2.5 py-0.5 gap-1 shrink-0 bg-info/12 text-info border-info/30 rounded-full"
      >
        <LinkIcon className="size-2.5" aria-hidden="true" /> Bảo mật link
      </Badge>
    );
  }
  if (visibility === "public") {
    return (
      <Badge
        variant="outline"
        className="uppercase text-[9px] font-bold tracking-widest px-2.5 py-0.5 gap-1 shrink-0 bg-success/12 text-success border-success/30 rounded-full"
      >
        <Globe className="size-2.5" aria-hidden="true" /> Công khai
      </Badge>
    );
  }
  return null;
});
VisibilityBadge.displayName = "VisibilityBadge";

const PlaylistMeta = memo<{
  trackCount: number;
  durationSec: number;
  createdAt?: string;
  className?: string;
  compact?: boolean;
}>(({ trackCount, durationSec, createdAt, className, compact }) => (
  <div
    className={cn(
      "flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium text-muted-foreground",
      compact ? "text-[11px]" : "text-[13px]",
      className,
    )}
  >
    <span className="font-mono tabular-nums font-bold text-foreground">
      {trackCount} <span className="font-sans font-medium text-muted-foreground">bài hát</span>
    </span>
    {durationSec > 0 && (
      <>
        <span className="opacity-40 hidden sm:inline" aria-hidden="true">
          ·
        </span>
        <span className="font-mono tabular-nums">{formatDuration(durationSec)}</span>
      </>
    )}
    {createdAt && !compact && (
      <>
        <span className="opacity-40 hidden sm:inline" aria-hidden="true">
          ·
        </span>
        <span>{dayjs(createdAt).fromNow()}</span>
      </>
    )}
  </div>
));
PlaylistMeta.displayName = "PlaylistMeta";

const PlaylistModals = memo<{
  playlist?: IPlaylist;
  isEditMetaOpen: boolean;
  isManageTracksOpen: boolean;
  isDeleteOpen: boolean;
  isMutating: boolean;
  handleSubmitForm: (data: FormData) => Promise<void>;
  onCloseEditMeta: () => void;
  onCloseManageTracks: () => void;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
}>(
  ({
    playlist,
    isEditMetaOpen,
    isManageTracksOpen,
    isDeleteOpen,
    isMutating,
    handleSubmitForm,
    onCloseEditMeta,
    onCloseManageTracks,
    onCloseDelete,
    onConfirmDelete,
  }) => (
    <>
      {isEditMetaOpen && (
        <Suspense fallback={null}>
          <LazyPlaylistModal
            isOpen
            onClose={onCloseEditMeta}
            playlistToEdit={playlist}
            onSubmit={handleSubmitForm}
            isPending={isMutating}
          />
        </Suspense>
      )}
      {isManageTracksOpen && (
        <Suspense fallback={null}>
          <LazyEditPlaylistTracksModal
            isOpen
            onClose={onCloseManageTracks}
            playlistId={playlist?._id}
          />
        </Suspense>
      )}
      <ConfirmationModal
        isOpen={isDeleteOpen}
        onCancel={onCloseDelete}
        onConfirm={onConfirmDelete}
        isLoading={isMutating}
        title="Xóa danh sách phát?"
        description={`Hành động này không thể hoàn tác. "${playlist?.title}" sẽ bị xóa khỏi thư viện.`}
        confirmLabel="Xóa danh sách phát"
        isDestructive
      />
    </>
  ),
);
PlaylistModals.displayName = "PlaylistModals";

function sumDuration(tracks: ITrack[]): number {
  return tracks.reduce((s, t) => s + (t.duration ?? 0), 0);
}

const PlaylistDetailPage: FC<PlaylistDetailPageProps> = ({
  variant = "page",
  slugOverride,
  onClose,
}) => {
  const { id: paramId } = useParams<{ id: string }>();
  const id = slugOverride ?? paramId ?? "";
  const navigate = useNavigate();

  const isEmbedded = variant === "embedded";
  const user = useAppSelector((s) => s.auth.user);
  const isOnline = useOnlineStatus();

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollY = useScrollY(scrollRef, !isEmbedded);
  const isScrolled = scrollY > (isEmbedded ? 140 : 285);

  const [isEditMetaOpen, setIsEditMetaOpen] = useState(false);
  const [isManageTracksOpen, setIsManageTracksOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { data: playlist, isLoading, isError, error, refetch } =
    usePlaylistDetail(id);

  const {
    data: tracksData,
    isLoading: isLoadingTracks,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: tracksError,
    refetch: refetchTracks,
  } = usePlaylistTracksInfinite(playlist?._id);

  const {
    togglePlayPlaylist,
    shufflePlaylist,
    isThisPlaylistPlaying,
    isThisPlaylistActive,
    isFetching,
  } = usePlaylistPlayback(playlist);

  const allTracks = useMemo<ITrack[]>(
    () => tracksData?.allTracks ?? [],
    [tracksData?.allTracks],
  );

  const totalItems = playlist?.trackIds.length ?? tracksData?.totalItems ?? 0;

  const totalDurationSec = useMemo(() => {
    if (playlist?.totalDuration && playlist.totalDuration > 0) {
      return playlist.totalDuration;
    }
    return sumDuration(allTracks);
  }, [playlist?.totalDuration, allTracks]);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const palette = useMemo(() => {
    const raw = isUnusableThemeColor(playlist?.themeColor)
      ? getCSSVar("--primary", "258 90% 56%")
      : playlist!.themeColor;
    return buildPalette(raw);
  }, [playlist?.themeColor]);

  const accentTextColor = useMemo(
    () =>
      calibrateAccentForSurface(palette.hex, isDark ? "dark" : "light", {
        fallback: "hsl(var(--primary))",
      }),
    [palette.hex, isDark],
  );

  const heroStyle = useMemo(
    () => ({ background: palette.heroGradient }),
    [palette.heroGradient],
  );
  const stickyStyle = useMemo(
    () =>
      ({
        "--local-shadow-color": palette.hslChannels || "var(--primary)",
      }) as React.CSSProperties,
    [palette.hslChannels],
  );

  const playlistIds = useMemo(
    () => (playlist?._id ? [playlist._id] : []),
    [playlist?._id],
  );
  useSyncInteractions(playlistIds, "like", "playlist", !!playlist?._id);

  const { className: titleCls, style: titleStyle } = useTitleStyle(
    playlist?.title ?? "",
  );

  const { updatePlaylistAsync, deletePlaylistAsync, isMutating } =
    usePlaylistMutations();

  const isOwner = useMemo(() => {
    const userId = user?._id || user?.id;
    return Boolean(
      (userId && playlist?.user?._id && playlist.user._id === userId) ||
        user?.role === "admin",
    );
  }, [playlist?.user?._id, user?._id, user?.id, user?.role]);

  useEffect(() => {
    void import("@/features/track/components/TrackList");
  }, []);

  const handleBack = useSmartBack();

  const handleSubmitForm = useCallback(
    async (formData: FormData) => {
      if (!playlist) return;
      await updatePlaylistAsync(playlist._id, formData);
      setIsEditMetaOpen(false);
    },
    [playlist, updatePlaylistAsync],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!playlist) return;
    try {
      await deletePlaylistAsync(playlist._id);
      setIsDeleteOpen(false);
      if (isEmbedded && onClose) onClose();
      else navigate("/playlists");
    } catch {
      // Handled by mutation
    }
  }, [playlist, deletePlaylistAsync, isEmbedded, onClose, navigate]);

  const closeEditMeta = useCallback(() => setIsEditMetaOpen(false), []);
  const closeManageTracks = useCallback(() => setIsManageTracksOpen(false), []);
  const closeDelete = useCallback(() => setIsDeleteOpen(false), []);
  const openEditMeta = useCallback(() => setIsEditMetaOpen(true), []);
  const openManageTracks = useCallback(() => setIsManageTracksOpen(true), []);
  const openDelete = useCallback(() => setIsDeleteOpen(true), []);

  const { openPlaylistSheet } = useContextSheet();
  const handleMoreOptions = useCallback(
    (p: IPlaylistDetail) => openPlaylistSheet(p),
    [openPlaylistSheet],
  );

  const sharedActionBarProps: PlaylistActionBarProps = useMemo(
    () => ({
      playlist: playlist!,
      handleMoreOptions,
      palette,
      isLoadingPlay: isFetching,
      isLoadingShuffle: isFetching,
      isPlaying: isThisPlaylistPlaying,
      hasTracks: totalItems > 0,
      isOwner,
      onPlay: togglePlayPlaylist,
      onShuffle: shufflePlaylist,
      onManageTracks: openManageTracks,
      onEditMeta: openEditMeta,
      onDelete: openDelete,
    }),
    [
      playlist,
      handleMoreOptions,
      palette,
      isFetching,
      isThisPlaylistPlaying,
      totalItems,
      isOwner,
      togglePlayPlaylist,
      shufflePlaylist,
      openManageTracks,
      openEditMeta,
      openDelete,
    ],
  );

  const trackListProps = useMemo(
    () => ({
      allTrackIds: playlist?.trackIds,
      tracks: allTracks,
      totalItems,
      isLoading: isLoadingTracks,
      error: tracksError as Error | null,
      isFetchingNextPage,
      hasNextPage: hasNextPage ?? false,
      onFetchNextPage: fetchNextPage,
      onRetry: refetchTracks,
      source: {
        id: playlist?._id ?? "",
        type: "playlist" as QueueSourceType,
        title: playlist?.title,
        url: `/playlists/${playlist?._id}`,
      },
    }),
    [
      playlist?.trackIds,
      allTracks,
      totalItems,
      isLoadingTracks,
      tracksError,
      isFetchingNextPage,
      hasNextPage,
      fetchNextPage,
      refetchTracks,
      playlist?._id,
      playlist?.title,
    ],
  );

  const modalProps = useMemo(
    () => ({
      playlist,
      isEditMetaOpen,
      isManageTracksOpen,
      isDeleteOpen,
      isMutating,
      handleSubmitForm,
      onCloseEditMeta: closeEditMeta,
      onCloseManageTracks: closeManageTracks,
      onCloseDelete: closeDelete,
      onConfirmDelete: handleConfirmDelete,
    }),
    [
      playlist,
      isEditMetaOpen,
      isManageTracksOpen,
      isDeleteOpen,
      isMutating,
      handleSubmitForm,
      closeEditMeta,
      closeManageTracks,
      closeDelete,
      handleConfirmDelete,
    ],
  );

  // ── Render guards ─────────────────────────────────────────────────────────
  if (!isOnline) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (isLoading && !playlist) return <PlaylistDetailSkeleton variant={variant} />;

  if (isError || !playlist) {
    return (
      <div className="section-container space-y-6 pt-4 pb-4">
        <QueryErrorResult error={error} missing={!playlist} onRetry={refetch} />
      </div>
    );
  }

  const collaborators = Array.isArray(playlist.collaborators)
    ? playlist.collaborators
    : [];

  // ─── EMBEDDED ──────────────────────────────────────────────────────────────
  if (isEmbedded) {
    return (
      <>
        <div
          ref={scrollRef}
          className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
          role="region"
          aria-label={`Playlist: ${playlist.title}`}
        >
          <div
            aria-hidden="true"
            className="sticky top-0 h-[160px] shrink-0 pointer-events-none z-0"
            style={heroStyle}
          />

          <div className="relative z-10 -mt-[160px] px-4 pb-10">
            {onClose && (
              <div className="pt-4 pb-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center gap-1.5 text-sm font-bold text-foreground/75 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg px-2 py-1"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" /> Đóng
                </button>
              </div>
            )}

            <motion.div
              className="flex items-center gap-3.5 pt-3 pb-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SP_GENTLE}
            >
              <PlaylistCover
                playlist={playlist}
                palette={palette}
                isOwner={isOwner}
                size="sm"
                onEditCover={openEditMeta}
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    {playlist.isSystem ? "Hệ thống" : "Playlist"}
                  </span>
                  <VisibilityBadge visibility={playlist.visibility} />
                </div>

                <h2 className="font-display text-xl font-black tracking-tight leading-tight line-clamp-2 text-foreground">
                  {playlist.title}
                </h2>

                <PlaylistMeta
                  trackCount={totalItems}
                  durationSec={totalDurationSec}
                  createdAt={playlist.createdAt}
                  className="mt-1"
                  compact
                />

                <AnimatePresence>
                  {isThisPlaylistPlaying && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="flex items-center gap-1.5 mt-2"
                    >
                      <WaveformBars color={accentTextColor} active />
                      <span
                        className="text-[9px] font-bold uppercase tracking-widest"
                        style={{ color: accentTextColor }}
                      >
                        Đang phát
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            <div className="mb-5">
              <PlaylistActionBar {...sharedActionBarProps} density="compact" />
            </div>

            {playlist.description && (
              <p className="text-sm text-muted-foreground font-medium leading-relaxed mb-4 line-clamp-3">
                {playlist.description}
              </p>
            )}

            <Suspense fallback={<WaveformBars active />}>
              <LazyTrackList {...trackListProps} />
            </Suspense>
          </div>
        </div>

        <PlaylistModals {...modalProps} />
      </>
    );
  }

  // ─── PAGE ─────────────────────────────────────────────────────────────────
  return (
    <main className="relative min-h-screen bg-background text-foreground overflow-x-clip selection:bg-primary/25 selection:text-primary">
      <div
        aria-hidden="true"
        className="absolute inset-0 h-[66vh] pointer-events-none transition-colors duration-1000"
        style={heroStyle}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 h-[66vh] bg-gradient-to-b from-transparent via-background/55 to-background pointer-events-none"
      />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-32">
        {/* Back button */}
        <div className="pt-5 pb-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground bg-card/75 hover:bg-card border border-border/60 shadow-raised backdrop-blur-md transition-colors px-3.5 py-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden="true" /> Quay lại
          </button>
        </div>

        {/* Hero section */}
        <motion.section
          aria-label="Thông tin playlist"
          className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 pt-8 pb-8 md:pt-12 md:pb-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SP_HERO, delay: 0.08 }}
          >
            <PlaylistCover
              playlist={playlist}
              palette={palette}
              isOwner={isOwner}
              isPlaying={isThisPlaylistPlaying}
              size="lg"
              onEditCover={openEditMeta}
            />
          </motion.div>

          <motion.div
            className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SP_HERO, delay: 0.14 }}
          >
            {/* Badges */}
            <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card/80 backdrop-blur-md border border-border/60 shadow-raised text-[10px] font-bold uppercase tracking-[0.16em] text-foreground">
                {playlist.isSystem ? (
                  <>
                    <Sparkles className="size-3 text-primary" aria-hidden="true" /> Hệ thống
                  </>
                ) : (
                  <>
                    <Users className="size-3 text-primary" aria-hidden="true" /> Cộng đồng
                  </>
                )}
              </div>
              <VisibilityBadge visibility={playlist.visibility} />
            </div>

            {/* Title */}
            <h1
              className={cn(
                "font-display font-black tracking-tight text-foreground drop-shadow-lg w-full",
                "text-center md:text-left",
                titleCls,
              )}
              style={titleStyle}
            >
              {playlist.title}
            </h1>

            {/* Description */}
            {playlist.description ? (
              <p className="text-sm md:text-[15px] text-muted-foreground font-medium line-clamp-2 max-w-xl mt-0.5 text-center md:text-left">
                {playlist.description}
              </p>
            ) : isOwner ? (
              <button
                type="button"
                onClick={openEditMeta}
                className="text-sm text-muted-foreground italic hover:text-primary transition-colors flex items-center gap-1.5 mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg px-1"
              >
                <PenSquare className="size-3.5" aria-hidden="true" /> Thêm mô tả cho
                danh sách phát…
              </button>
            ) : null}

            {/* Owner + Meta + Collaborators */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised">
                <Avatar className="size-6 border border-border/60">
                  <AvatarImage
                    src={playlist.user?.avatar}
                    alt={playlist.user?.fullName || "TVP Music"}
                    className="object-cover"
                  />
                  <AvatarFallback className="text-[9px] font-bold bg-primary/15 text-primary">
                    {(playlist.user?.fullName || "H").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-display font-bold text-foreground">
                  {playlist.isSystem
                    ? "TVP Music"
                    : playlist.user?.fullName || "Ẩn danh"}
                </span>
              </div>

              <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised">
                <PlaylistMeta
                  trackCount={totalItems}
                  durationSec={totalDurationSec}
                  createdAt={playlist.createdAt}
                />
              </div>

              {collaborators.length > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised">
                  <div className="flex -space-x-2">
                    {collaborators.slice(0, 3).map((collab: any, idx: number) => (
                      <Avatar
                        key={collab?._id || idx}
                        className="size-5 border-2 border-card"
                      >
                        <AvatarImage src={collab?.avatar} alt={collab?.fullName} />
                        <AvatarFallback className="text-[8px] font-bold bg-primary/15 text-primary">
                          {(collab?.fullName || "C").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono tabular-nums font-semibold text-muted-foreground">
                    +{collaborators.length} cộng tác
                  </span>
                </div>
              )}
            </div>

            {/* Tags */}
            {playlist.tags && playlist.tags.length > 0 && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-0.5">
                <Tag className="size-3.5 text-muted-foreground" aria-hidden="true" />
                {playlist.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-2/85 border border-border/60 text-foreground/85"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Playing Pill */}
            <AnimatePresence>
              {isThisPlaylistActive && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.88, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.88, y: 4 }}
                  transition={SP_SNAPPY}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md bg-card/80 shadow-raised"
                  style={{ borderColor: palette.r(0.35) }}
                >
                  <WaveformBars
                    color={accentTextColor}
                    active={isThisPlaylistPlaying}
                  />
                  <span
                    className="text-[10px] font-bold uppercase tracking-widest"
                    style={{ color: accentTextColor }}
                  >
                    {isThisPlaylistPlaying ? "Đang phát" : "Đã tạm dừng"}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.section>

        {/* Sticky action bar (strict single row, no overflow) */}
        <div
          className={cn(
            "sticky z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-8",
            "flex flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0",
            "transition-[background,box-shadow,border-color] duration-300",
            "top-[var(--navbar-height,64px)]",
            "shadow-brand-dynamic",
            isScrolled
              ? "bg-background/88 backdrop-blur-2xl border-b border-border/60 shadow-raised"
              : "bg-transparent border-b border-transparent",
          )}
          style={stickyStyle}
        >
          <PlaylistActionBar {...sharedActionBarProps} density="full" />

          <AnimatePresence>
            {isScrolled && (
              <motion.div
                className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0 overflow-hidden pointer-events-none select-none"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={SP_GENTLE}
                aria-hidden="true"
              >
                {isThisPlaylistPlaying && (
                  <span className="hidden sm:flex shrink-0">
                    <WaveformBars
                      color={accentTextColor}
                      active={isThisPlaylistPlaying}
                    />
                  </span>
                )}

                <span className="text-sm font-display font-bold text-foreground/85 truncate min-w-0 max-w-[180px] lg:max-w-[260px] hidden md:block">
                  {playlist.title}
                </span>

                <div
                  className={cn(
                    "size-9 sm:size-10 rounded-lg overflow-hidden shrink-0 border bg-surface-2 flex items-center justify-center transition-all duration-300",
                    isThisPlaylistPlaying
                      ? "border-transparent"
                      : "border-border/60",
                  )}
                  style={
                    isThisPlaylistPlaying
                      ? { boxShadow: `0 0 0 2px ${palette.r(0.7)}` }
                      : undefined
                  }
                >
                  {playlist.coverImage ? (
                    <ImageWithFallback
                      src={playlist.coverImage}
                      alt=""
                      aria-hidden="true"
                      className="size-full object-cover"
                    />
                  ) : (
                    <ListMusic
                      className="size-4 text-muted-foreground/50"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Track list */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SP_GENTLE, delay: 0.22 }}
        >
          <Suspense fallback={<WaveformBars active />}>
            <LazyTrackList
              {...trackListProps}
              maxHeight="auto"
              skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
              moodColor={palette.hslChannels}
              staggerAnimation
            />
          </Suspense>
        </motion.div>

        {/* Footer */}
        {totalItems > 0 && (
          <footer className="mt-14 pt-6 border-t border-border/50 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground font-medium pb-8">
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-primary" aria-hidden="true" />
              Tạo ngày {dayjs(playlist.createdAt).format("DD/MM/YYYY")}
            </span>
            <span className="opacity-40 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums font-bold text-foreground/80">
              {totalItems} bài hát
            </span>
            {totalDurationSec > 0 && (
              <>
                <span className="opacity-40 hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  {formatDuration(totalDurationSec)}
                </span>
              </>
            )}
          </footer>
        )}
      </div>

      <PlaylistModals {...modalProps} />
    </main>
  );
};

export default PlaylistDetailPage;
