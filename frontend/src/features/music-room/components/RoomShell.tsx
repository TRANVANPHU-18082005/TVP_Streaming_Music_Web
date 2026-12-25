import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { useSocket } from "@/hooks/useSocket";
import {
  Check,
  ListMusic,
  LogOut,
  MessageSquare,
  Mic,
  Plus,
  Settings,
  Share2,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { CompassTourButton } from "@/features/onboarding";
import { searchApi } from "@/features/search";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import RoomThemeBackground from "./RoomThemeBackground";
import RoomReactions, { ReactionButtons } from "./RoomReactions";
import RoomPlayer from "./RoomPlayer";
import RoomQueue from "./RoomQueue";
import RoomChat from "./RoomChat";
import { RoomAddTrack } from "./RoomAddTrack";
import { RoomRequestTrack } from "./RoomRequestTrack";
import RoomMoodVideoSelector from "./RoomMoodVideoSelector";
import { RoomKaraokeMode } from "./RoomKaraokeMode";
import { RoomShareSheet } from "./RoomShareSheet";
import {
  ROOM_THEMES,
  type IKaraokeQueueItem,
  type QueueMode,
  type RoomHost,
  type RoomMessage,
  type RoomTheme,
  type TrackRequest,
} from "../types/room.types";
import {
  addCollectionToQueue,
  assignHost,
  getMembers,
  kickUser,
  setCoHost,
  updateRoomSettings,
  type RoomMember,
} from "../api/room.api";

type Sheet = "queue" | "add" | "chat" | "people" | "settings" | null;

type ConfirmAction =
  | { kind: "closeRoom" }
  | { kind: "transferHost"; member: RoomMember }
  | { kind: "kick"; member: RoomMember }
  | null;

const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches,
  );

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return isDesktop;
};

interface Props {
  roomCode: string;
  roomName: string;
  theme: RoomTheme;
  memberCount: number;
  isHost: boolean;
  canControl: boolean;
  coHosts?: string[];
  queueMode: QueueMode;
  isPublic: boolean;
  messages: RoomMessage[];
  chatEndRef: RefObject<HTMLDivElement | null>;
  chatContainerRef: RefObject<HTMLDivElement | null>;
  isLoadingHistory: boolean;
  hasMoreHistory: boolean;
  onSendMessage: (msg: string) => void;
  onLoadMoreHistory: () => void;
  currentUserId?: string;
  hostId?: string;
  votedTracks: Set<string>;
  onVote: (trackId: string) => void;
  onRemoveFromQueue: (trackId: string) => void;
  onPlayNext: () => void;
  onTogglePause: (currentPosition: number) => void;
  onSendReaction: (emoji: string) => void;
  onLeaveRoom: () => void;
  onCloseRoom: () => void;
  onRequestTrack: (trackId: string) => void;
  trackRequests: TrackRequest[];
  onHandleRequest: (trackId: string, action: "approve" | "reject") => void;
  onChangeTheme: (theme: string) => void;
  onChangeMoodVideo: (videoId: string | null) => void;
  currentMoodVideoId: string | null;
  moodVideoUrl?: string | null;
  disconnected: boolean;
  karaokeMode: boolean;
  currentKaraokeVideoId?: string;
  karaokeQueue: IKaraokeQueueItem[];
  currentSinger?: RoomHost;
  onToggleKaraokeMode: (enabled: boolean) => void;
  onAddKaraokeQueue: (videoId: string, title: string) => void;
  onNextKaraokeSinger: () => void;
  onShareKaraokeRecording: (
    recordingId: string,
    url: string,
    title: string,
  ) => void;
}

export const RoomShell = ({
  roomCode,
  roomName,
  theme,
  memberCount,
  isHost,
  canControl,
  coHosts = [],
  queueMode,
  isPublic,
  messages,
  chatEndRef,
  chatContainerRef,
  isLoadingHistory,
  hasMoreHistory,
  onSendMessage,
  onLoadMoreHistory,
  currentUserId,
  hostId,
  votedTracks,
  onVote,
  onRemoveFromQueue,
  onPlayNext,
  onTogglePause,
  onSendReaction,
  onLeaveRoom,
  onCloseRoom,
  onRequestTrack,
  trackRequests,
  onHandleRequest,
  onChangeTheme,
  onChangeMoodVideo,
  currentMoodVideoId,
  moodVideoUrl,
  disconnected,
  karaokeMode,
  currentKaraokeVideoId,
  karaokeQueue,
  currentSinger,
  onToggleKaraokeMode,
  onAddKaraokeQueue,
  onNextKaraokeSinger,
  onShareKaraokeRecording,
}: Props) => {
  const isDesktop = useIsDesktop();
  const { reconnect: reconnectSocket } = useSocket();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [playlistQuery, setPlaylistQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"track" | "collection">("track");
  const debouncedPlaylist = useDebounce(playlistQuery, 400);
  const [collections, setCollections] = useState<
    { id: string; title: string; kind: "playlist" | "album" }[]
  >([]);

  const needsApproval = queueMode === "approval" && !canControl;
  const canAddCollection = queueMode === "open" || canControl;
  const role = isHost ? "host" : canControl ? "cohost" : "member";
  const roleLabel =
    role === "host" ? "Host" : role === "cohost" ? "Co-host" : "Thành viên";
  const roleBadgeClass =
    role === "host"
      ? "bg-primary/15 text-primary border-primary/25"
      : role === "cohost"
        ? "bg-info/15 text-info border-info/25"
        : "bg-surface-1 text-muted-foreground border-border/60";
  const coHostsKey = coHosts.join(",");
  // Desktop shows side panel for ALL roles (Host, Co-host, and Members)
  const showAside = isDesktop;
  const showBottomNav = !showAside;

  useEffect(() => {
    if (role !== "host" && sheet === "settings") setSheet(null);
  }, [role, sheet]);

  useEffect(() => {
    if (!sheet) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheet]);

  useEffect(() => {
    let alive = true;
    getMembers(roomCode)
      .then((rows) => {
        if (alive) setMembers(rows);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [roomCode, memberCount, hostId, coHostsKey]);

  useEffect(() => {
    if (!debouncedPlaylist.trim() || !canAddCollection) {
      setCollections([]);
      return;
    }
    searchApi
      .search({ q: debouncedPlaylist, limit: 5 })
      .then((data) => {
        const playlists = (data.playlists ?? []).map((item) => ({
          id: item._id,
          title: item.title,
          kind: "playlist" as const,
        }));
        const albums = (data.albums ?? []).map((item) => ({
          id: item._id,
          title: item.title,
          kind: "album" as const,
        }));
        setCollections([...playlists, ...albums].slice(0, 6));
      })
      .catch(() => setCollections([]));
  }, [debouncedPlaylist, canAddCollection]);

  const addCollection = async (item: {
    id: string;
    kind: "playlist" | "album";
  }) => {
    try {
      const result = await addCollectionToQueue(
        roomCode,
        item.kind === "playlist"
          ? { playlistId: item.id }
          : { albumId: item.id },
      );
      toast.success(`Đã thêm ${result.added} bài`);
      setPlaylistQuery("");
      setCollections([]);
    } catch {
      toast.error("Không thêm được danh sách bài");
    }
  };

  const toggleQueueMode = async () => {
    const next: QueueMode = queueMode === "open" ? "approval" : "open";
    try {
      await updateRoomSettings(roomCode, next);
      toast.success(
        next === "open" ? "Mọi người có thể thêm bài" : "Bài mới cần bạn duyệt",
      );
    } catch {
      toast.error("Không đổi được chế độ hàng chờ");
    }
  };

  const toggleCoHost = async (member: RoomMember) => {
    try {
      await setCoHost(roomCode, member.userId, !member.isCoHost);
      setMembers((rows) =>
        rows.map((row) =>
          row.userId === member.userId
            ? { ...row, isCoHost: !member.isCoHost }
            : row,
        ),
      );
    } catch {
      toast.error("Không cập nhật được co-host");
    }
  };

  const handleConfirmExecute = () => {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);

    if (action.kind === "closeRoom") {
      onCloseRoom();
      return;
    }
    if (action.kind === "transferHost") {
      void assignHost(roomCode, action.member.userId).catch(() =>
        toast.error("Không chuyển được host"),
      );
      return;
    }
    if (action.kind === "kick") {
      void kickUser(roomCode, action.member.userId)
        .then(() =>
          setMembers((rows) =>
            rows.filter((row) => row.userId !== action.member.userId),
          ),
        )
        .catch(() => toast.error("Không đuổi được thành viên"));
    }
  };

  const toggleSheet = (name: Sheet) =>
    setSheet((current) => (current === name ? null : name));

  const renderAddControls = (inlineMode = false) => (
    <div className={cn("flex flex-col gap-2 min-h-0", inlineMode && "flex-1 h-full")}>
      {canAddCollection && (
        <div className="flex bg-surface-1 border border-border/60 p-1 rounded-xl shrink-0">
          <button
            type="button"
            className={cn(
              "flex-1 text-[11px] py-1.5 rounded-lg font-semibold transition-all",
              searchMode === "track"
                ? "bg-card shadow-sm text-foreground border border-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setSearchMode("track")}
          >
            {needsApproval ? "Yêu cầu bài hát" : "Thêm bài hát"}
          </button>
          <button
            type="button"
            className={cn(
              "flex-1 text-[11px] py-1.5 rounded-lg font-semibold transition-all",
              searchMode === "collection"
                ? "bg-card shadow-sm text-foreground border border-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => setSearchMode("collection")}
          >
            Playlist & Album
          </button>
        </div>
      )}

      <div className="relative flex flex-col flex-1 min-h-0">
        {searchMode === "track" || !canAddCollection ? (
          needsApproval ? (
            <RoomRequestTrack
              roomCode={roomCode}
              compact={!inlineMode}
              onRequestTrack={(trackId) => {
                onRequestTrack(trackId);
                setSheet(null);
              }}
            />
          ) : (
            <RoomAddTrack roomCode={roomCode} inline={inlineMode} />
          )
        ) : (
          <div className="relative flex-none">
            <ListMusic className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <input
              value={playlistQuery}
              onChange={(event) => setPlaylistQuery(event.target.value)}
              placeholder="Tìm playlist hoặc album..."
              className="w-full bg-surface-1/90 border border-border/70 focus:border-primary/55 focus:ring-2 focus:ring-ring/35 rounded-xl pl-9 pr-4 py-2 text-sm outline-none transition-all text-foreground placeholder:text-muted-foreground"
            />
            {collections.length > 0 && (
              <div className="absolute z-50 mt-2 w-full rounded-2xl border border-border/75 bg-popover/95 text-popover-foreground backdrop-blur-xl shadow-floating overflow-hidden py-1">
                {collections.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    className="block w-full truncate px-3 py-2 text-left text-xs font-medium hover:bg-accent/60 transition-colors"
                    onClick={() => void addCollection(item)}
                  >
                    <span className="text-primary text-[10px] font-bold uppercase tracking-wider mr-2">
                      {item.kind === "album" ? "Album" : "Playlist"}
                    </span>
                    {item.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const requestList = isHost && trackRequests.length > 0 && (
    <ul className="mb-3 space-y-2">
      {trackRequests.map((request) => (
        <li
          key={request.trackId}
          className="flex items-center gap-2.5 rounded-2xl border border-border/65 bg-surface-1/85 p-2"
        >
          <ImageWithFallback
            src={request.coverImage}
            alt=""
            className="size-10 shrink-0 rounded-xl object-cover bg-media-surface"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {request.trackTitle}
            </p>
            <p className="truncate text-[11px] text-muted-foreground font-mono tabular-nums">
              {request.artistName || "Bài yêu cầu"} · {request.count} lượt
            </p>
          </div>
          <button
            type="button"
            className="rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-primary-foreground shadow-sm"
            onClick={() => onHandleRequest(request.trackId, "approve")}
          >
            Duyệt
          </button>
          <button
            type="button"
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
            aria-label="Từ chối yêu cầu"
            onClick={() => onHandleRequest(request.trackId, "reject")}
          >
            <X className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );

  const queueBody = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        {requestList}
        <div className="mb-3 hidden lg:block">{renderAddControls(false)}</div>
      </div>
      <div className="min-h-0 flex-1 flex flex-col">
        <RoomQueue
          onVote={onVote}
          onRemove={isHost ? onRemoveFromQueue : undefined}
          votedTracks={votedTracks}
          isListener
          hideHeader
        />
      </div>
    </div>
  );

  const chatBody = (
    <RoomChat
      messages={messages}
      onSendMessage={onSendMessage}
      chatEndRef={chatEndRef as RefObject<HTMLDivElement>}
      chatContainerRef={chatContainerRef as RefObject<HTMLDivElement>}
      isLoadingHistory={isLoadingHistory}
      hasMoreHistory={hasMoreHistory}
      onLoadMore={onLoadMoreHistory}
      currentUserId={currentUserId}
      hostId={hostId}
      hideHeader
    />
  );

  const peopleBody = (
    <div className="flex-1 overflow-y-auto min-h-0 scrollbar-glass">
      <ul className="space-y-2">
        {members.length === 0 && (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Chưa tải được danh sách thành viên.
          </p>
        )}
        {members.map((member) => (
          <li
            key={member.userId}
            className="flex items-center justify-between gap-2 rounded-2xl bg-surface-1/70 border border-border/55 px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {member.avatar ? (
                <ImageWithFallback
                  src={member.avatar}
                  alt=""
                  className="size-9 shrink-0 rounded-full object-cover ring-1 ring-border/60"
                />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
                  {(member.fullName || member.username || "?")
                    .slice(0, 1)
                    .toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {member.fullName || member.username}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {member.isHost
                    ? "Host"
                    : member.isCoHost
                      ? "Co-host"
                      : "Thành viên"}
                </p>
              </div>
            </div>
            {isHost && !member.isHost && member.userId !== currentUserId && (
              <span className="flex shrink-0 flex-wrap justify-end gap-1">
                <button
                  type="button"
                  className="rounded-full px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary/12 transition-colors"
                  onClick={() =>
                    setConfirmAction({ kind: "transferHost", member })
                  }
                >
                  Chuyển host
                </button>
                <button
                  type="button"
                  className="rounded-full px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary/12 transition-colors"
                  onClick={() => void toggleCoHost(member)}
                >
                  {member.isCoHost ? "Gỡ co-host" : "Co-host"}
                </button>
                <button
                  type="button"
                  className="rounded-full px-2.5 py-1 text-[11px] font-medium text-destructive hover:bg-destructive/12 transition-colors"
                  onClick={() => setConfirmAction({ kind: "kick", member })}
                >
                  Đuổi
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );

  const settingsBody = (
    <div className="flex-1 overflow-y-auto min-h-0 space-y-5 scrollbar-glass pr-1">
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">
          Không khí phòng
        </p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ROOM_THEMES) as RoomTheme[]).map((key) => {
            const active = theme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeTheme(key)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/70 bg-surface-1 text-foreground hover:border-primary/40",
                )}
              >
                {active && <Check className="mr-1 inline size-3" />}
                {ROOM_THEMES[key].label}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => void toggleQueueMode()}
        className="w-full rounded-2xl border border-border/70 bg-surface-1/85 hover:border-primary/40 px-4 py-3 text-left text-sm transition-colors"
      >
        <span className="font-semibold text-foreground">Chế độ hàng chờ:</span>{" "}
        <span className="text-muted-foreground">
          {queueMode === "open" ? "Ai cũng thêm được" : "Cần Host duyệt"}
        </span>
      </button>

      <RoomMoodVideoSelector
        currentMoodVideoId={currentMoodVideoId}
        onChangeMoodVideo={onChangeMoodVideo}
      />

      <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Mic className="size-4 text-primary" />
            Karaoke
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Chuyển sân khấu sang chế độ hát cùng phòng.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onToggleKaraokeMode(!karaokeMode)}
          className={cn(
            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
            karaokeMode ? "bg-primary" : "bg-muted",
          )}
          aria-pressed={karaokeMode}
          aria-label="Bật karaoke"
        >
          <span
            className={cn(
              "inline-block size-4 rounded-full bg-background shadow-sm transition-transform",
              karaokeMode ? "translate-x-6" : "translate-x-1",
            )}
          />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setConfirmAction({ kind: "closeRoom" })}
        className="w-full rounded-2xl bg-destructive/12 hover:bg-destructive/20 border border-destructive/25 px-4 py-2.5 text-sm font-semibold text-destructive transition-colors"
      >
        Đóng phòng
      </button>
    </div>
  );

  const sheetTitle: Record<Exclude<Sheet, null>, string> = {
    queue: "Hàng chờ",
    add: needsApproval ? "Yêu cầu bài hát" : "Thêm bài",
    chat: "Trò chuyện",
    people: "Đang trong phòng",
    settings: "Cài đặt phòng",
  };

  const sheetBody: Record<Exclude<Sheet, null>, ReactNode> = {
    queue: queueBody,
    add: renderAddControls(true),
    chat: chatBody,
    people: peopleBody,
    settings: settingsBody,
  };

  const overlaySheet =
    sheet === "people" || sheet === "settings" ? sheet : null;
  const mobileSheet =
    sheet && sheet !== "people" && sheet !== "settings" ? sheet : null;

  const renderSheet = (
    name: Exclude<Sheet, null>,
    className: string,
    isMobileView: boolean,
  ) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className={className}
    >
      <button
        type="button"
        className="absolute inset-0 bg-overlay/65 backdrop-blur-sm size-full"
        aria-label="Đóng"
        onClick={() => setSheet(null)}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={sheetTitle[name]}
        initial={isMobileView ? { y: "100%" } : { opacity: 0, scale: 0.96 }}
        animate={isMobileView ? { y: 0 } : { opacity: 1, scale: 1 }}
        exit={isMobileView ? { y: "100%" } : { opacity: 0, scale: 0.96 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative z-10 flex max-h-[85%] min-h-[45vh] w-full flex-col overflow-hidden rounded-t-3xl border border-border/75 bg-card/95 backdrop-blur-2xl shadow-floating sm:max-w-lg sm:rounded-3xl lg:max-h-[72vh] lg:min-h-0"
      >
        <div className="flex justify-center pt-3 lg:hidden">
          <div className="h-1 w-10 rounded-full bg-muted-foreground/35" />
        </div>
        <div className="flex items-center justify-between px-5 py-3 border-b border-border/60">
          <h2 className="text-sm font-bold font-display text-foreground">
            {sheetTitle[name]}
          </h2>
          <button
            type="button"
            onClick={() => setSheet(null)}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Đóng"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 flex flex-col p-4">{sheetBody[name]}</div>
      </motion.div>
    </motion.div>
  );

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-background text-foreground">
      <RoomReactions />
      {moodVideoUrl ? (
        <video
          key={moodVideoUrl}
          className="pointer-events-none absolute inset-0 z-0 size-full object-cover"
          src={moodVideoUrl}
          autoPlay
          muted
          loop
          playsInline
        />
      ) : (
        <RoomThemeBackground theme={theme} />
      )}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-background/80 via-background/60 to-background/90" />

      {/* ── HEADER ── */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/60 px-4 bg-background/75 backdrop-blur-2xl">
        <div className="min-w-0" data-tour="room-header-info">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold font-display text-foreground">
              {roomName}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 border border-destructive/25 px-2 py-0.5 text-[10px] font-bold text-destructive shrink-0">
              <span className="size-1.5 rounded-full bg-destructive animate-pulse" />
              Live
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2 py-px text-[10px] font-bold shrink-0",
                roleBadgeClass,
              )}
            >
              {roleLabel}
            </span>
            <span className="truncate">
              <span className="font-mono tabular-nums">{memberCount}</span> người ·{" "}
              <span className="font-mono tabular-nums">{roomCode}</span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <CompassTourButton variant="header" className="hover:bg-muted" />
          <button
            type="button"
            className="rounded-full p-2 hover:bg-muted transition-colors"
            onClick={() => toggleSheet("people")}
            aria-label="Thành viên"
            title="Thành viên"
          >
            <Users className="size-4" />
          </button>
          <button
            type="button"
            className="rounded-full p-2 hover:bg-muted transition-colors"
            onClick={() => setShareOpen(true)}
            aria-label="Chia sẻ phòng"
            title="Chia sẻ"
          >
            <Share2 className="size-4" />
          </button>
          {isHost ? (
            <button
              type="button"
              data-tour="room-karaoke-btn"
              className={cn(
                "rounded-full p-2 hover:bg-muted transition-colors",
                karaokeMode && "bg-primary/15 text-primary",
              )}
              onClick={() => onToggleKaraokeMode(!karaokeMode)}
              aria-label="Karaoke phòng"
              title="Bật/tắt Karaoke"
            >
              <Mic className="size-4" />
            </button>
          ) : (
            karaokeMode && (
              <span
                data-tour="room-karaoke-btn"
                className="inline-flex items-center gap-1 rounded-full bg-primary/15 border border-primary/25 px-2 py-0.5 text-[10px] font-semibold text-primary"
              >
                <Mic className="size-3" /> Karaoke
              </span>
            )
          )}
          {isHost && (
            <button
              type="button"
              data-tour="room-settings-btn"
              className="rounded-full p-2 hover:bg-muted transition-colors"
              onClick={() => toggleSheet("settings")}
              aria-label="Cài đặt phòng"
              title="Cài đặt"
            >
              <Settings className="size-4" />
            </button>
          )}
          {isHost ? (
            <button
              type="button"
              className="rounded-full p-2 text-destructive hover:bg-destructive/12 transition-colors"
              aria-label="Đóng phòng"
              title="Đóng phòng"
              onClick={() => setConfirmAction({ kind: "closeRoom" })}
            >
              <LogOut className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              className="rounded-full p-2 hover:bg-muted transition-colors"
              onClick={onLeaveRoom}
              aria-label="Rời phòng"
              title="Rời phòng"
            >
              <LogOut className="size-4" />
            </button>
          )}
        </div>
      </header>

      {disconnected && (
        <div className="relative z-20 flex items-center justify-center gap-2 bg-warning/15 border-b border-warning/30 px-3 py-2 text-xs text-warning">
          <WifiOff className="size-3.5" />
          <span>Mất kết nối. Đang vào lại phòng...</span>
          <button
            type="button"
            onClick={reconnectSocket}
            className="rounded-full border border-warning/40 px-2.5 py-0.5 font-semibold hover:bg-warning/15 transition-colors"
          >
            Kết nối lại
          </button>
        </div>
      )}

      {/* ── MAIN STAGE ── */}
      <div className="relative z-10 grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-4 lg:p-4">
        <section className="flex min-h-0 flex-col overflow-y-auto lg:overflow-hidden scrollbar-glass">
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              karaokeMode && "min-h-[70vh] lg:min-h-0",
            )}
          >
            {karaokeMode ? (
              <div className="min-h-0 flex-1 p-3 lg:p-0">
                <RoomKaraokeMode
                  videoId={currentKaraokeVideoId}
                  karaokeQueue={karaokeQueue}
                  currentSinger={currentSinger}
                  isHost={isHost}
                  canAdvance={canControl}
                  onAddQueue={onAddKaraokeQueue}
                  onNextSinger={onNextKaraokeSinger}
                  onShareRecording={onShareKaraokeRecording}
                />
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center p-4">
                <div className="w-full max-w-md" data-tour="room-player">
                  <RoomPlayer
                    onPlayNext={onPlayNext}
                    onTogglePause={onTogglePause}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="shrink-0 overflow-x-auto px-4 py-3">
            <ReactionButtons onReact={onSendReaction} />
          </div>
        </section>

        {showAside && (
          <aside className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
            {!karaokeMode && (
              <section
                data-tour="room-queue-panel"
                className="flex min-h-0 flex-1 flex-col rounded-3xl border border-border/70 bg-card/85 backdrop-blur-xl p-3.5 shadow-raised"
              >
                <div className="mb-2.5 flex items-center justify-between px-0.5">
                  <h2 className="text-sm font-bold font-display flex items-center gap-1.5 text-foreground">
                    <ListMusic className="size-4 text-primary" />
                    Hàng chờ
                  </h2>
                  {isHost && trackRequests.length > 0 && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold font-mono tabular-nums text-primary-foreground">
                      {trackRequests.length} yêu cầu
                    </span>
                  )}
                </div>
                <div className="min-h-0 flex-1 flex flex-col overflow-hidden">
                  {queueBody}
                </div>
              </section>
            )}

            <section
              data-tour="room-chat-panel"
              className="flex min-h-0 flex-1 flex-col rounded-3xl border border-border/70 bg-card/85 backdrop-blur-xl p-3.5 shadow-raised"
            >
              <div className="mb-2.5 flex items-center justify-between px-0.5">
                <h2 className="text-sm font-bold font-display flex items-center gap-1.5 text-foreground">
                  <MessageSquare className="size-4 text-primary" />
                  Trò chuyện
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 border border-destructive/25 px-2 py-0.5 text-[10px] font-bold text-destructive">
                  <span className="size-1.5 rounded-full bg-destructive animate-pulse" />
                  Live
                </span>
              </div>
              <div className="min-h-0 flex-1 flex flex-col overflow-hidden">
                {chatBody}
              </div>
            </section>
          </aside>
        )}

        <AnimatePresence>
          {overlaySheet &&
            renderSheet(
              overlaySheet,
              "absolute inset-0 z-40 flex items-end justify-center lg:items-center lg:p-4",
              !isDesktop,
            )}
        </AnimatePresence>
        <AnimatePresence>
          {showBottomNav &&
            mobileSheet &&
            renderSheet(
              mobileSheet,
              "absolute inset-0 z-40 flex items-end justify-center lg:items-center lg:p-4",
              !isDesktop,
            )}
        </AnimatePresence>
      </div>

      {/* ── MOBILE BOTTOM NAV ── */}
      {showBottomNav && (
        <nav
          className="relative z-20 shrink-0 border-t border-border/60 bg-background/85 backdrop-blur-2xl"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="grid grid-cols-4">
            {(
              [
                {
                  id: "queue" as const,
                  icon: ListMusic,
                  label: "Hàng chờ",
                  badge: isHost ? trackRequests.length : 0,
                },
                {
                  id: "add" as const,
                  icon: Plus,
                  label: needsApproval ? "Yêu cầu" : "Thêm bài",
                  badge: 0,
                },
                {
                  id: "chat" as const,
                  icon: MessageSquare,
                  label: "Chat",
                  badge: 0,
                },
                {
                  id: "people" as const,
                  icon: Users,
                  label: "Mọi người",
                  badge: 0,
                },
              ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                data-tour={
                  item.id === "queue"
                    ? "room-tab-queue"
                    : item.id === "chat"
                      ? "room-tab-chat"
                      : undefined
                }
                onClick={() => toggleSheet(item.id)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  sheet === item.id
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative">
                  <item.icon className="size-5" />
                  {item.badge > 0 && (
                    <span className="absolute -right-2 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-mono tabular-nums font-bold text-primary-foreground">
                      {item.badge}
                    </span>
                  )}
                </span>
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      {shareOpen && (
        <RoomShareSheet
          roomCode={roomCode}
          isPublic={isPublic}
          onClose={() => setShareOpen(false)}
        />
      )}

      {/* Confirmation AlertDialog (replaces window.confirm) */}
      <AlertDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              {confirmAction?.kind === "closeRoom"
                ? "Đóng phòng nhạc?"
                : confirmAction?.kind === "transferHost"
                  ? "Chuyển quyền chủ phòng?"
                  : "Đưa thành viên khỏi phòng?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.kind === "closeRoom"
                ? "Phòng sẽ kết thúc đối với tất cả mọi người đang nghe."
                : confirmAction?.kind === "transferHost"
                  ? `Chuyển quyền chủ phòng cho "${confirmAction.member.fullName || confirmAction.member.username}"?`
                  : confirmAction?.kind === "kick"
                    ? `Đưa "${confirmAction.member.fullName || confirmAction.member.username}" ra khỏi phòng này?`
                    : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmExecute}
              className={
                confirmAction?.kind === "transferHost"
                  ? undefined
                  : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              }
            >
              Xác nhận
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
