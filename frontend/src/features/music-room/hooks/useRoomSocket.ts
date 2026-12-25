// features/music-room/hooks/useRoomSocket.ts
/**
 * Hook quản lý tất cả Socket.io events cho Music Room.
 * Tự động đăng ký/huỷ listeners khi mount/unmount.
 */

import { useEffect, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useSocket } from "@/hooks/useSocket";
import {
  setRoomState,
  updateMemberCount,
  updatePlaybackState,
  setQueue,
  appendMessage,
  addFloatingReaction,
  removeFloatingReaction,
  setRoomError,
  leaveRoom,
  setNewHost,
  setTrackRequests,
  setRoomTheme,
  setCoHosts,
  setQueueMode,
  moodVideoUpdated,
  setKaraokeMode,
  appendKaraokeQueue,
  setNextKaraokeSinger,
  setKaraokeEnded,
  selectCurrentRoom,
  selectIsHost,
  selectIsCoHost,
} from "../store/roomSlice";
import { setIsPlaying } from "@/features/player/slice/playerSlice";
import type { PlaybackState, FloatingReaction } from "../types/room.types";
import { useAppSelector } from "@/store/hooks";
import { RoomErrorCode } from "@/config/constants";

let reactionIdCounter = 0;

export const useRoomSocket = (roomCode: string | undefined) => {
  const { socket } = useSocket();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentRoom = useSelector(selectCurrentRoom);
  const isHost = useSelector(selectIsHost);
  const isCoHost = useSelector(selectIsCoHost);
  const canControl = isHost || isCoHost;
  const currentUser = useAppSelector((state) => state.auth.user);
  const currentUserId = currentUser?._id || currentUser?.id;
  const currentUserIdRef = useRef(currentUserId);
  currentUserIdRef.current = currentUserId;
  const sessionEnded = useRef(false);
  const socketRef = useRef(socket);
  socketRef.current = socket;
  // ── JOIN ──────────────────────────────────────────────────────────────────

  const joinRoom = useCallback(
    (password?: string) => {
      if (!socket || !roomCode) return;
      socket.emit("room:join", { roomCode, password });
    },
    [socket, roomCode],
  );

  // ── LEAVE ─────────────────────────────────────────────────────────────────

  const leaveRoomSocket = useCallback(() => {
    if (sessionEnded.current) return;
    sessionEnded.current = true;
    // Socket đang ngắt thì không emit: gói leave sẽ bị xếp hàng và gửi khi nối lại,
    // server hiểu là host chủ động rời và đóng phòng.
    if (socket?.connected && roomCode) {
      socket.emit("room:leave", { roomCode });
    }
    dispatch(leaveRoom());
  }, [socket, roomCode, dispatch]);

  useEffect(() => {
    const code = roomCode;
    return () => {
      if (!code || sessionEnded.current) return;
      const active = socketRef.current;
      if (active?.connected) {
        active.emit("room:leave", { roomCode: code });
      }
      dispatch(leaveRoom());
    };
  }, [roomCode, dispatch]);

  // ── CHAT ──────────────────────────────────────────────────────────────────

  const sendMessage = useCallback(
    (content: string) => {
      if (!socket || !roomCode || !content.trim()) return;
      socket.emit("room:message", { roomCode, content: content.trim() });
    },
    [socket, roomCode],
  );

  // ── REACT ─────────────────────────────────────────────────────────────────

  const sendReaction = useCallback(
    (emoji: string) => {
      if (!socket || !roomCode) return;
      socket.emit("room:react", { roomCode, emoji });
    },
    [socket, roomCode],
  );

  // ── PLAYBACK (Host only) ──────────────────────────────────────────────────

  const playNext = useCallback(() => {
    if (!socket || !roomCode || !canControl) return;
    socket.emit("room:play_next", { roomCode });
  }, [socket, roomCode, canControl]);

  const togglePause = useCallback(
    (_currentPosition?: number) => {
      if (!socket || !roomCode || !canControl) return;
      socket.emit("room:toggle_pause", { roomCode });
    },
    [socket, roomCode, canControl],
  );

  // ── VOTE ──────────────────────────────────────────────────────────────────

  const voteTrack = useCallback(
    (trackId: string) => {
      if (!socket || !roomCode) return;
      socket.emit("room:vote", { roomCode, trackId });
    },
    [socket, roomCode],
  );

  // ── SOCKET EVENT LISTENERS ────────────────────────────────────────────────

  useEffect(() => {
    if (!socket) return;

    const onRoomState = (data: any) => {
      if (sessionEnded.current) return;
      dispatch(setIsPlaying(false));
      dispatch(setRoomState(data));
    };

    const onPlaybackUpdate = (state: PlaybackState) => {
      dispatch(updatePlaybackState(state));
    };

    const onQueueUpdate = ({ queue }: { queue: any[] }) => {
      dispatch(setQueue(queue));
    };

    const onMemberJoined = ({ memberCount }: { userId: string; memberCount: number }) => {
      dispatch(updateMemberCount(memberCount));
    };

    const onMemberLeft = ({ memberCount }: { userId: string; memberCount: number }) => {
      dispatch(updateMemberCount(memberCount));
    };

    const onNewMessage = (msg: any) => {
      dispatch(appendMessage(msg));
    };

    const onReaction = ({ emoji }: { userId: string; emoji: string }) => {
      const id = `reaction-${++reactionIdCounter}`;
      const reaction: FloatingReaction = {
        id,
        emoji,
        x: 10 + Math.random() * 80, // 10%-90% từ trái
      };
      dispatch(addFloatingReaction(reaction));
      // Tự xóa sau 3 giây
      setTimeout(() => dispatch(removeFloatingReaction(id)), 3000);
    };

    const onHostChanged = ({ newHostId }: { newHostId: string }) => {
      dispatch(setNewHost({ newHostId, currentUserId: currentUserIdRef.current }));
      toast.info("Host mới đã được chỉ định");
    };

    const onTrackRequestList = (requests: any[]) => {
      dispatch(setTrackRequests(requests));
    };

    const endSession = (message: string, errorCode: RoomErrorCode) => {
      sessionEnded.current = true;
      dispatch(leaveRoom());
      dispatch(setRoomError({ message, errorCode }));
    };

    const onRoomClosed = ({ reason }: { roomCode: string; reason?: string }) => {
      endSession(reason ?? "Phòng đã đóng", RoomErrorCode.ROOM_CLOSED);
    };

    const onKicked = ({ reason }: { roomCode: string; reason?: string }) => {
      endSession(reason ?? "Bạn đã bị đưa khỏi phòng", RoomErrorCode.KICKED);
    };

    const onError = ({ message, errorCode }: { message: string, errorCode: string }) => {
      if (errorCode === RoomErrorCode.UNAUTHORIZED) {
        dispatch(setRoomError(null));
        toast.error(message);
        navigate(`/login?next=/rooms/${roomCode ?? ""}`);
        return;
      }
      if (errorCode === RoomErrorCode.WRONG_PASSWORD || errorCode === RoomErrorCode.ROOM_FULL) {
        dispatch(setRoomError({ message, errorCode }));
        return;
      }
      dispatch(setRoomError({ message, errorCode }));
      toast.error(message);
    };

    const onCoHosts = ({ coHosts }: { coHosts: string[] }) => {
      dispatch(setCoHosts({ coHosts, currentUserId: currentUserIdRef.current }));
    };

    const onSettings = ({ queueMode }: { queueMode: "open" | "approval" }) => {
      dispatch(setQueueMode(queueMode));
    };

    const onThemeChanged = ({ theme }: { theme: string }) => {
      dispatch(setRoomTheme(theme as any));
      toast.success(`Host đã đổi không gian phòng`);
    };

    const onMoodVideoChanged = ({ currentMoodVideo }: { currentMoodVideo: any }) => {
      dispatch(moodVideoUpdated(currentMoodVideo));
    };

    const onUserMuted = ({ targetUserId }: { targetUserId: string }) => {
      if (targetUserId === currentUserIdRef.current) {
        toast.error("Bạn đã bị cấm chat bởi Host");
      }
    };

    const onUserUnmuted = ({ targetUserId }: { targetUserId: string }) => {
      if (targetUserId === currentUserIdRef.current) {
        toast.success("Host đã mở cấm chat cho bạn");
      }
    };

    const onQueueEmpty = ({ message }: { message: string }) => {
      toast.info(message, { duration: 5000 });
    };



    // Đăng ký listeners
    socket.on("room:state", onRoomState);
    socket.on("room:playback_update", onPlaybackUpdate);
    socket.on("room:queue_update", onQueueUpdate);
    socket.on("room:member_joined", onMemberJoined);
    socket.on("room:member_left", onMemberLeft);
    socket.on("room:new_message", onNewMessage);
    socket.on("room:reaction", onReaction);
    socket.on("room:host_changed", onHostChanged);
    socket.on("room:request_list", onTrackRequestList);
    socket.on("room:theme_changed", onThemeChanged);
    socket.on("room:mood_video_changed", onMoodVideoChanged);
    socket.on("room:user_muted", onUserMuted);
    socket.on("room:user_unmuted", onUserUnmuted);
    socket.on("room:queue_empty", onQueueEmpty);
    socket.on("room:closed", onRoomClosed);
    socket.on("room:kicked", onKicked);
    socket.on("room:error", onError);
    socket.on("room:cohosts_updated", onCoHosts);
    socket.on("room:settings_updated", onSettings);
    
    const onKaraokeToggled = ({ enabled }: { enabled: boolean }) => {
      dispatch(setKaraokeMode(Boolean(enabled)));
    };
    const onKaraokeQueueAdded = ({
      queueItem,
      karaokeQueue,
    }: {
      queueItem?: any;
      karaokeQueue?: any[];
    }) => {
      if (queueItem || Array.isArray(karaokeQueue)) {
        dispatch(appendKaraokeQueue({ queueItem, karaokeQueue }));
      }
    };
    const onKaraokeNext = ({
      videoId,
      singer,
      karaokeQueue,
    }: {
      videoId: string;
      singer: any;
      karaokeQueue?: any[];
    }) => {
      dispatch(setNextKaraokeSinger({ videoId, singer, karaokeQueue }));
    };
    const onKaraokeEnded = () => {
      dispatch(setKaraokeEnded());
    };
    const onKaraokeShared = (payload: { user?: { fullName?: string; username?: string } }) => {
      const displayName = payload?.user?.fullName || payload?.user?.username || "Ai đó";
      toast.info(`${displayName} vừa chia sẻ một bản thu âm Karaoke!`);
    };

    socket.on("room:karaoke_toggled", onKaraokeToggled);
    socket.on("room:karaoke_queue_added", onKaraokeQueueAdded);
    socket.on("room:karaoke_next", onKaraokeNext);
    socket.on("room:karaoke_ended", onKaraokeEnded);
    socket.on("room:karaoke_shared", onKaraokeShared);

    return () => {
      socket.off("room:state", onRoomState);
      socket.off("room:playback_update", onPlaybackUpdate);
      socket.off("room:queue_update", onQueueUpdate);
      socket.off("room:member_joined", onMemberJoined);
      socket.off("room:member_left", onMemberLeft);
      socket.off("room:new_message", onNewMessage);
      socket.off("room:reaction", onReaction);
      socket.off("room:host_changed", onHostChanged);
      socket.off("room:request_list", onTrackRequestList);
      socket.off("room:theme_changed", onThemeChanged);
      socket.off("room:mood_video_changed", onMoodVideoChanged);
      socket.off("room:user_muted", onUserMuted);
      socket.off("room:user_unmuted", onUserUnmuted);
      socket.off("room:queue_empty", onQueueEmpty);
      socket.off("room:closed", onRoomClosed);
      socket.off("room:kicked", onKicked);
      socket.off("room:error", onError);
      socket.off("room:cohosts_updated", onCoHosts);
      socket.off("room:settings_updated", onSettings);
      
      socket.off("room:karaoke_toggled", onKaraokeToggled);
      socket.off("room:karaoke_queue_added", onKaraokeQueueAdded);
      socket.off("room:karaoke_next", onKaraokeNext);
      socket.off("room:karaoke_ended", onKaraokeEnded);
      socket.off("room:karaoke_shared", onKaraokeShared);
    };
  }, [socket, dispatch, navigate, roomCode, currentUserId]);

  // Gửi request bài hát (Dành cho listener)
  const requestTrack = useCallback(
    (trackId: string) => {
      if (!socket || !roomCode || !trackId) return;
      socket.emit("room:request_track", { roomCode, trackId });
    },
    [socket, roomCode]
  );

  // Xử lý request (Dành cho host)
  const handleRequest = useCallback(
    (trackId: string, action: "approve" | "reject") => {
      if (!socket || !roomCode || !trackId) return;
      socket.emit("room:handle_request", { roomCode, trackId, action });
    },
    [socket, roomCode]
  );

  // Thay đổi theme phòng (Dành cho host)
  const changeTheme = useCallback(
    (theme: string) => {
      if (!socket || !roomCode || !theme) return;
      socket.emit("room:change_theme", { roomCode, theme });
    },
    [socket, roomCode]
  );

  const handleChangeMoodVideo = useCallback(
    (videoId: string | null) => {
      if (!socket || !roomCode) return;
      socket.emit("room:set_mood_video", { roomCode, videoId });
    },
    [socket, roomCode]
  );

  // ── KARAOKE ───────────────────────────────────────────────────────────────
  
  const toggleKaraokeMode = useCallback((enabled: boolean) => {
    if (!socket || !roomCode || !isHost) return;
    socket.emit("room:karaoke_toggle", { roomCode, enabled });
  }, [socket, roomCode, isHost]);

  const addKaraokeQueue = useCallback((youtubeVideoId: string, youtubeTitle: string) => {
    if (!socket || !roomCode) return;
    socket.emit("room:karaoke_add_queue", { roomCode, youtubeVideoId, youtubeTitle });
  }, [socket, roomCode]);

  const nextKaraokeSinger = useCallback(() => {
    if (!socket || !roomCode || !canControl) return;
    socket.emit("room:karaoke_next", { roomCode });
  }, [socket, roomCode, canControl]);

  const shareKaraokeRecording = useCallback((recordingId: string, audioUrl: string, title: string) => {
    if (!socket || !roomCode) return;
    socket.emit("room:karaoke_share", { roomCode, recordingId, audioUrl, title });
  }, [socket, roomCode]);

  return {
    joinRoom,
    leaveRoom: leaveRoomSocket,
    sendMessage,
    sendReaction,
    playNext,
    togglePause,
    voteTrack,
    requestTrack,
    handleRequest,
    changeTheme,
    handleChangeMoodVideo,
    toggleKaraokeMode,
    addKaraokeQueue,
    nextKaraokeSinger,
    shareKaraokeRecording,
    currentRoom,
    isHost,
    isCoHost,
    canControl,
  };
};
