// socket.ts

import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import analyticsService from "./services/analytics.service";
import { getRealtimeChart } from "./services/chart.service";
import { viewQueue } from "./queue/view.queue";
import { cacheRedis } from "./config/redis";
import config from "./config/env";
import { PlayInteraction } from "./types/interaction.type";
import musicRoomService from "./services/musicRoom.service";
import MusicRoom from "./models/MusicRoom";
import { roomPasswordMatches } from "./utils/roomPassword";
import RoomMessage from "./models/RoomMessage";
import User, { type IUser } from "./models/User";
import { RoomErrorCode } from "./config/constants";
import logger from "./utils/logger";
import {
  applyConnectionIdentity,
  authenticateSocketToken,
  canClientJoinRoom,
  canJoinAdminDashboard,
  isRoomHost,
  isSocketInMusicRoom,
  privateNotificationRoom,
  readVerifiedUserId,
  resolveActivityUserId,
  resolveConnectionIdentity,
  resolvePlayRateLimitIdentity,
  resolvePlayUserId,
  selectNextHostId,
  type HandshakeAuthResult,
  type SocketUserRecord,
} from "./socket/identity";

let io: Server;

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function disconnectDetail(description: unknown): string | undefined {
  if (!description) return undefined;
  if (typeof description === "string") return description.slice(0, 200);
  if (description instanceof Error) return description.message.slice(0, 200);
  if (typeof description === "object" && "description" in description) {
    const nested = (description as { description?: unknown }).description;
    return typeof nested === "string" ? nested.slice(0, 200) : undefined;
  }
  return undefined;
}

const getClientIp = (socket: Socket): string => {
  const forwarded = socket.handshake.headers["x-forwarded-for"];
  if (forwarded) {
    const ipList = typeof forwarded === "string" ? forwarded : forwarded[0];
    return ipList.split(",")[0].trim();
  }
  return socket.handshake.address ?? "";
};

/** Tổng số socket đang kết nối (cả guest lẫn authenticated) */
export const getActiveNowCount = (): number => io?.sockets.sockets.size ?? 0;

export const getIO = (): Server => {
  if (!io) throw new Error("Socket.io not initialized!");
  return io;
};

const HOST_DISCONNECT_GRACE_MS = 20_000;
const hostGoneTimers = new Map<string, ReturnType<typeof setTimeout>>();

function cancelHostGoneTimer(roomCode: string) {
  const timer = hostGoneTimers.get(roomCode);
  if (!timer) return;
  clearTimeout(timer);
  hostGoneTimers.delete(roomCode);
}

function scheduleHostGone(roomCode: string, hostId: string) {
  cancelHostGoneTimer(roomCode);
  const timer = setTimeout(() => {
    hostGoneTimers.delete(roomCode);
    void settleHostDisconnect(roomCode, hostId);
  }, HOST_DISCONNECT_GRACE_MS);
  hostGoneTimers.set(roomCode, timer);
}

async function settleHostDisconnect(roomCode: string, hostId: string) {
  const sessionCount = Number(await cacheRedis.hget(`room:sessions:${roomCode}`, hostId) || 0);
  if (sessionCount > 0) return;

  const room = await MusicRoom.findOne({ roomCode, isActive: true }).select("host").lean();
  if (!room || room.host.toString() !== hostId) return;

  const roomSocketKey = `music_room:${roomCode}`;
  const remaining = Array.from(io.sockets.adapter.rooms.get(roomSocketKey) ?? []);
  const nextUserId = selectNextHostId(
    remaining.map((socketId) => readVerifiedUserId(io.sockets.sockets.get(socketId)?.data)),
    hostId,
  );

  if (nextUserId) {
    await musicRoomService.transferHost(roomCode, nextUserId);
    io.to(roomSocketKey).emit("room:host_changed", { newHostId: nextUserId });
    return;
  }

  await MusicRoom.updateOne({ roomCode }, { isActive: false });
  io.to(roomSocketKey).emit("room:closed", { reason: "Host ngắt kết nối, phòng không có người" });
  await cacheRedis.del(`room:sessions:${roomCode}`);
}

async function findSocketUser(id: string): Promise<SocketUserRecord | null> {
  const user = await User.findById(id)
    .select("role fullName avatar isActive")
    .lean<{
      _id: { toString(): string };
      role: SocketUserRecord["role"];
      fullName?: string;
      avatar?: string;
      isActive?: boolean;
    }>();
  if (!user) return null;
  return {
    id: user._id.toString(),
    role: user.role,
    fullName: user.fullName,
    avatar: user.avatar,
    isActive: user.isActive === true,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────────────────────

export const initSocket = (httpServer: HttpServer): Server => {
  io = new Server(httpServer, {
    cors: {
      origin: config.allowedOrigins || [],
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingTimeout: 60_000,
    transports: ["websocket", "polling"],
  });

  io.use(async (socket, next) => {
    try {
      // handshake.query.userId is client-controlled and is never an identity.
      const result = await authenticateSocketToken(
        socket.handshake.auth?.token,
        config.jwtSecret || "",
        findSocketUser,
      );
      if (result.status === "rejected") {
        next(new Error(result.reason));
        return;
      }
      socket.data.authResult = result;
      next();
    } catch (error) {
      next(error instanceof Error ? error : new Error("SOCKET_AUTH_FAILED"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const userIp = getClientIp(socket);

    const authResult = (socket.data.authResult ?? {
      status: "guest",
    }) as HandshakeAuthResult;
    const identity = resolveConnectionIdentity(authResult, socket.id);
    applyConnectionIdentity(socket.data, identity);
    const isGuest = identity.isGuest;
    const notificationRoom = privateNotificationRoom(identity);
    if (notificationRoom) {
      socket.join(notificationRoom);
    }

    const connectionUserId = (): string => {
      const stored = socket.data.userId;
      if (typeof stored === "string" && stored.length > 0) return stored;
      return `guest_${socket.id}`;
    };
    const callerIsHost = (hostId: unknown): boolean => {
      const actor = socket.data.user;
      if (!actor || socket.data.userId !== actor.id) return false;
      return isRoomHost(hostId, actor);
    };
    const joinedMusicRoom = (roomCode: string): boolean =>
      isSocketInMusicRoom(socket.rooms, roomCode);
    const verifiedSocketUser = (): IUser | null => {
      const actor = socket.data.user;
      if (!actor || socket.data.userId !== actor.id) return null;
      return {
        _id: actor.id,
        role: actor.role,
        fullName: actor.fullName,
        avatar: actor.avatar,
      } as unknown as IUser;
    };

    void analyticsService.touchSession({
      socketId: socket.id,
      userId: connectionUserId(),
      ip: userIp,
    });

    // ─────────────────────────────────────────────────────────────────────────
    // EVENTS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Client-supplied room names are not trusted.
     * Chart, track, and music-room membership use their own events.
     */
    socket.on("join_room", (room: string) => {
      if (!canClientJoinRoom(room)) return;
      socket.join(room);
    });

    /**
     * Đăng ký nghe một track cụ thể.
     * Tự động rời phòng track cũ và thông báo cập nhật listeners_count.
     */
    socket.on("listening_track", (trackId: string) => {
      if (!trackId || typeof trackId !== "string") return;

      const newRoom = `track:${trackId}`;

      // Rời tất cả phòng track cũ
      Array.from(socket.rooms).forEach((room) => {
        if (room.startsWith("track:") && room !== newRoom) {
          socket.leave(room);
          const prevCount = io.sockets.adapter.rooms.get(room)?.size ?? 0;
          io.to(room).emit("listeners_count", prevCount);
        }
      });

      socket.join(newRoom);
      const count = io.sockets.adapter.rooms.get(newRoom)?.size ?? 0;
      io.to(newRoom).emit("listeners_count", count);
    });

    /**
     * Heartbeat: Client gửi mỗi 30s để duy trì trạng thái online.
     * FIX: userId từ payload có thể là guest_ → analyticsService xử lý được.
     */
    socket.on("client_heartbeat", ({ trackId }) => {
      const activityUserId = resolveActivityUserId(
        socket.data.user,
        undefined,
        socket.id,
      );
      void analyticsService.touchSession({
        socketId: socket.id,
        userId: activityUserId,
        trackId: typeof trackId === "string" ? trackId : "",
        ip: userIp,
      });
    });

    socket.on("interact_play", async (data: PlayInteraction) => {
      try {
        const { targetId, targetType } = data;

        // 1. Validate cơ bản
        if (
          !targetId ||
          !["track", "album", "playlist", "artist", "genre"].includes(
            targetType,
          )
        ) {
          return;
        }

        // 2. Chống spam (Dùng chung key hoặc tách theo loại)
        const identity = resolvePlayRateLimitIdentity(
          socket.data.user,
          socket.id,
          userIp,
        );
        const spamKey = `limit:play:${targetType}:${targetId}:${identity}`;

        if (await cacheRedis.get(spamKey)) return;
        await cacheRedis.set(spamKey, "1", "EX", 600);

        // 3. Tăng View Buffer trong Redis
        await cacheRedis.incr(`views:${targetType}:${targetId}`);

        // 4. CHỈ Log lịch sử nếu là Track
        if (targetType === "track") {
          try {
            await analyticsService.recordHourPlay(targetId);
          } catch (error) {
            console.error("[Socket] hour play error:", error);
          }
          await viewQueue.add(
            "log-listen-history",
            {
              trackId: targetId,
              userId: resolvePlayUserId(socket.data.user),
              ip: userIp,
              timestamp: new Date(),
              source: data.metadata?.source === "for-me" ? "for-me" : "web",
            },
            { removeOnComplete: true, removeOnFail: { count: 100 } },
          );
        }

        // 5. Nếu cần Analytics khác (như realtime dashboard), bạn có thể gọi thêm service tại đây
      } catch (error) {
        console.error("[Socket] interact_play error:", error);
      }
    });

    /** Join chart page — nhận push update mỗi 10s */
    socket.on("join_chart_page", () => {
      socket.join("live_chart_room");
      getRealtimeChart()
        .then((data) => socket.emit("chart_update", data))
        .catch(console.error);
    });

    /** Rời chart page — dừng nhận push update mỗi 10s */
    socket.on("leave_chart_page", () => {
      socket.leave("live_chart_room");
    });

    /** Join admin dashboard — nhận push update mỗi 5s */
    socket.on("join_admin_dashboard", () => {
      if (!canJoinAdminDashboard(socket.data.user)) return;
      socket.join("admin_room");
      analyticsService
        .getStats()
        .then((stats) => socket.emit("admin_analytics_update", stats))
        .catch(console.error);
    });

    /** Rời admin dashboard (khi Admin đóng tab analytics) */
    socket.on("leave_admin_dashboard", () => {
      socket.leave("admin_room");
    });

    socket.on("mark_notifications_read", () => {
      // placeholder — logic đọc notification
    });

    // ═════════════════════════════════════════════════════════════════════════
    // MUSIC ROOM EVENTS
    // ═════════════════════════════════════════════════════════════════════════

    /**
     * Vào phòng music room.
     * Emit "room:state" cho client vừa join để sync playback.
     * Broadcast "room:member_joined" cho những người còn lại.
     */
    socket.on("room:join", async ({ roomCode, password }: { roomCode: string; password?: string }) => {
      if (!roomCode || typeof roomCode !== "string") return;
      if (isGuest) {
        socket.emit("room:error", { message: "Vui lòng đăng nhập để vào phòng", errorCode: RoomErrorCode.UNAUTHORIZED });
        return;
      }

      try {
        const roomSocketKey = `music_room:${roomCode}`;

        // Rời phòng music room cũ nếu đang trong (của socket này)
        Array.from(socket.rooms).forEach((room) => {
          if (room.startsWith("music_room:") && room !== roomSocketKey) {
            const oldCode = room.replace("music_room:", "");
            socket.leave(room);
            
            (async () => {
              try {
                const count = await cacheRedis.hincrby(`room:sessions:${oldCode}`, connectionUserId(), -1);
                if (count <= 0) {
                  await cacheRedis.hdel(`room:sessions:${oldCode}`, connectionUserId());
                  const newCount = await cacheRedis.hlen(`room:sessions:${oldCode}`);
                  await MusicRoom.updateOne({ roomCode: oldCode }, { memberCount: newCount });
                  io.to(room).emit("room:member_left", {
                    userId: connectionUserId(),
                    memberCount: newCount,
                  });
                }
              } catch (e) {
                console.error("[Socket] join -> leave old room error:", e);
              }
            })();
          }
        });

        // Kiểm tra phòng tồn tại & password
        const room = await MusicRoom.findOne({ roomCode, isActive: true })
          .select("+password")
          .populate({
            path: "currentTrack",
            select: "title coverImage duration artist featuringArtists hlsUrl trackUrl moodVideo",
            populate: [
              { path: "artist", select: "name slug avatar" },
              { path: "featuringArtists", select: "name slug" },
              { path: "moodVideo" }
            ],
          })
          .populate({
            path: "queue.track",
            select: "title coverImage duration artist featuringArtists",
            populate: [
              { path: "artist", select: "name slug" },
              { path: "featuringArtists", select: "name slug" },
            ],
          })
          .populate("karaokeQueue.user", "fullName username avatar")
          .populate("currentSinger", "fullName username avatar")
          .populate("currentMoodVideo");

        if (!room) {
          socket.emit("room:error", { message: "Phòng không tồn tại hoặc đã đóng", errorCode: RoomErrorCode.NOT_FOUND });
          return;
        }

        if (!room.isPublic && !(await roomPasswordMatches(room.password, password))) {
          socket.emit("room:error", { message: "Mật khẩu phòng không đúng", errorCode: RoomErrorCode.WRONG_PASSWORD });
          return;
        }

        // Một user nhiều tab vẫn là một chỗ. Đếm theo Redis, không theo số socket của máy này.
        const alreadyJoined = await cacheRedis.hexists(`room:sessions:${roomCode}`, connectionUserId());
        const uniqueMembers = await cacheRedis.hlen(`room:sessions:${roomCode}`);
        if (!alreadyJoined && uniqueMembers >= room.maxMembers) {
          socket.emit("room:error", { message: "Phòng đã đầy", errorCode: RoomErrorCode.ROOM_FULL });
          return;
        }

        socket.join(roomSocketKey);
        const sessionCount = await cacheRedis.hincrby(`room:sessions:${roomCode}`, connectionUserId(), 1);
        if (callerIsHost(room.host.toString())) {
          cancelHostGoneTimer(roomCode);
        }

        // Cập nhật memberCount
        const newCount = await cacheRedis.hlen(`room:sessions:${roomCode}`);
        await MusicRoom.updateOne({ roomCode }, { memberCount: newCount, lastActivityAt: new Date() });

        // Lấy playback state (ưu tiên Redis)
        const playbackState = await musicRoomService.getPlaybackStateFromRedis(roomCode) ?? {
          currentTrackId: room.currentTrack?._id?.toString() ?? room.currentTrack?.toString() ?? null,
          startedAt: room.startedAt?.getTime() ?? null,
          isPaused: room.isPaused,
          pausedAt: room.pausedAt ?? 0,
          endsAt: room.endsAt?.getTime() ?? null,
          serverNow: Date.now(),
        };

        const coHostIds = (room.coHosts ?? []).map((id) => id.toString());
        const isHost = callerIsHost(room.host.toString());

        // Gửi full state cho user vừa join để sync
        socket.emit("room:state", {
          room: {
            roomCode: room.roomCode,
            name: room.name,
            theme: room.theme,
            host: room.host,
            isPublic: room.isPublic,
            memberCount: newCount,
            queue: room.queue,
            queueMode: room.queueMode ?? "open",
            coHosts: coHostIds,
            currentTrack: room.currentTrack ?? null,
            currentMoodVideo: room.currentMoodVideo ?? null,
            karaokeMode: room.karaokeMode,
            karaokeQueue: room.karaokeQueue,
            currentKaraokeVideoId: room.currentKaraokeVideoId,
            currentSinger: room.currentSinger,
          },
          playbackState,
          isHost,
          isCoHost: !isHost && coHostIds.includes(connectionUserId()),
        });

        if (callerIsHost(room.host.toString())) {
          const requests = await musicRoomService.getTrackRequests(roomCode);
          socket.emit("room:request_list", requests);
        }

        // Broadcast cho phòng (nếu là thiết bị đầu tiên)
        if (sessionCount === 1) {
          socket.to(roomSocketKey).emit("room:member_joined", {
            userId: connectionUserId(),
            memberCount: newCount,
          });

          // System message
          const displayName = socket.data.fullName || "Một thành viên";
          const sysMsg = await RoomMessage.create({
            room: room._id,
            senderName: "System",
            content: `${displayName} đã vào phòng`,
            type: "system",
          });
          io.to(roomSocketKey).emit("room:new_message", sysMsg);
        }
      } catch (err) {
        console.error("[Socket] room:join error:", err);
        socket.emit("room:error", { message: "Lỗi khi vào phòng", errorCode: RoomErrorCode.UNKNOWN });
      }
    });

    /**
     * Rời phòng music room.
     * Nếu là Host → tự động chuyển Host cho người tiếp theo.
     */
    socket.on("room:leave", async ({ roomCode }: { roomCode: string }) => {
      if (!roomCode) return;
      const roomSocketKey = `music_room:${roomCode}`;

      try {
        cancelHostGoneTimer(roomCode);
        socket.leave(roomSocketKey);

        const count = await cacheRedis.hincrby(`room:sessions:${roomCode}`, connectionUserId(), -1);
        if (count > 0) {
           // User vẫn còn kết nối khác trong phòng
           return;
        }

        // Hết kết nối -> User thực sự rời phòng
        await cacheRedis.hdel(`room:sessions:${roomCode}`, connectionUserId());
        const newCount = await cacheRedis.hlen(`room:sessions:${roomCode}`);
        await MusicRoom.updateOne({ roomCode }, { memberCount: newCount });

        const leaver = isGuest ? null : await User.findById(connectionUserId()).select("fullName").lean();
        const leaverName = leaver?.fullName || "Khách ẩn danh";

        io.to(roomSocketKey).emit("room:member_left", {
          userId: connectionUserId(),
          memberCount: newCount,
        });

        // Gửi tin nhắn rời phòng
        const roomForMsg = await MusicRoom.findOne({ roomCode }).lean();
        if (roomForMsg) {
          const leaveMsg = await RoomMessage.create({
            room: roomForMsg._id,
            senderName: "System",
            content: `${leaverName} đã rời phòng`,
            type: "system",
          });
          io.to(roomSocketKey).emit("room:new_message", leaveMsg);
        }

        // Nếu Host rời → auto-transfer
        const room = await MusicRoom.findOne({ roomCode, isActive: true }).lean();
        if (room && callerIsHost(room.host.toString())) {
          const remaining = Array.from(io.sockets.adapter.rooms.get(roomSocketKey) ?? []);
          const nextUserId = selectNextHostId(
            remaining.map((socketId) =>
              readVerifiedUserId(io.sockets.sockets.get(socketId)?.data),
            ),
            connectionUserId(),
          );

          if (nextUserId) {
            await musicRoomService.transferHost(roomCode, nextUserId);
            io.to(roomSocketKey).emit("room:host_changed", { newHostId: nextUserId });
            const requests = await musicRoomService.getTrackRequests(roomCode);
            const liveSockets = await io.in(roomSocketKey).fetchSockets();
            for (const s of liveSockets) {
              if (readVerifiedUserId(s.data) === nextUserId) {
                s.emit("room:request_list", requests);
              }
            }
          } else {
            // Không có ai → đóng phòng
            await MusicRoom.updateOne({ roomCode }, { isActive: false });
            io.to(roomSocketKey).emit("room:closed", { reason: "Host đã rời, phòng không có người" });
            await cacheRedis.del(`room:sessions:${roomCode}`);
          }
        }
      } catch (err) {
        console.error("[Socket] room:leave error:", err);
      }
    });

    /**
     * Gửi tin nhắn chat trong phòng.
     * Rate-limit: 5 msg / 5s xử lý trong service.
     */
    socket.on("room:message", async ({ roomCode, content }: { roomCode: string; content: string }) => {
      if (!roomCode || !content || isGuest) return;

      try {
        // Chỉ cho phép nếu socket đang trong phòng
        if (!socket.rooms.has(`music_room:${roomCode}`)) return;

        // Tên hiển thị lấy từ user đã xác thực ở handshake, hoặc từ DB theo id đó.
        const room = await MusicRoom.findOne({ roomCode, isActive: true }).lean();
        if (!room) return;

        if (room.mutedUsers && room.mutedUsers.map(String).includes(connectionUserId())) {
          socket.emit("room:error", { message: "Bạn đã bị cấm chat trong phòng này" });
          return;
        }

        // Tạo message trực tiếp (tránh lookup user lại)
        const rateKey = `room:ratelimit:msg:${connectionUserId()}`;
        const count = await cacheRedis.incr(rateKey);
        if (count === 1) await cacheRedis.expire(rateKey, 5);
        if (count > 5) {
          socket.emit("room:error", { message: "Gửi tin quá nhanh, vui lòng chậm lại" });
          return;
        }

        let senderName = socket.data.fullName ?? "Ẩn danh";
        let senderAvatar = socket.data.avatar ?? "";

        if (!isGuest && connectionUserId() && !socket.data.fullName) {
          const user = await User.findById(connectionUserId()).select("fullName avatar").lean();
          if (user) {
            senderName = user.fullName;
            senderAvatar = user.avatar ?? "";
            socket.data.fullName = user.fullName;
            socket.data.avatar = user.avatar;
          }
        }

        const msg = await RoomMessage.create({
          room: room._id,
          sender: isGuest ? undefined : connectionUserId(),
          senderName,
          senderAvatar,
          content: String(content).slice(0, 300),
          type: "text",
        });

        io.to(`music_room:${roomCode}`).emit("room:new_message", msg);
      } catch (err) {
        console.error("[Socket] room:message error:", err);
      }
    });

    /**
     * Gửi reaction emoji — broadcast animation cho cả phòng.
     */
    socket.on("room:react", ({ roomCode, emoji }: { roomCode: string; emoji: string }) => {
      if (!roomCode || !emoji || isGuest) return;
      if (!socket.rooms.has(`music_room:${roomCode}`)) return;

      // Whitelist emoji để tránh abuse
      const allowed = ["❤️", "🔥", "🎵", "🙌", "😍", "💯", "⚡", "🎉"];
      if (!allowed.includes(emoji)) return;

      io.to(`music_room:${roomCode}`).emit("room:reaction", {
        userId: connectionUserId(),
        emoji,
      });
    });

    /**
     * Host: Phát bài tiếp theo trong queue.
     */
    socket.on("room:play_next", async ({ roomCode }: { roomCode: string }) => {
      if (!roomCode || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;

      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true }).select("host coHosts queue").lean();
        const coHostIds = (room?.coHosts ?? []).map((id) => id.toString());
        const allowed = !!room && (callerIsHost(room.host.toString()) || coHostIds.includes(connectionUserId()));
        if (!room || !allowed) {
          socket.emit("room:error", { message: "Chỉ Host mới có thể điều khiển phát nhạc" });
          return;
        }

        if (room.queue.length === 0) {
          io.to(`music_room:${roomCode}`).emit("room:queue_empty", {
            message: "Hết nhạc rồi. Hãy thêm bài mới để nghe tiếp.",
          });
          return;
        }

        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.playNext(roomCode, actor);
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi chuyển bài" });
      }
    });

    /**
     * Host: Pause/Resume phát nhạc.
     */
    socket.on("room:toggle_pause", async ({ roomCode }: { roomCode: string }) => {
      if (!roomCode || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;

      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true }).select("host coHosts").lean();
        const coHostIds = (room?.coHosts ?? []).map((id) => id.toString());
        const allowed = !!room && (callerIsHost(room.host.toString()) || coHostIds.includes(connectionUserId()));
        if (!allowed) {
          socket.emit("room:error", { message: "Chỉ Host mới có thể điều khiển phát nhạc" });
          return;
        }

        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.togglePause(roomCode, actor);
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi pause/resume" });
      }
    });

    /**
     * Vote bài tiếp theo — broadcast queue update.
     */
    socket.on("room:vote", async ({ roomCode, trackId }: { roomCode: string; trackId: string }) => {
      if (!roomCode || !trackId || isGuest) return;
      if (!socket.rooms.has(`music_room:${roomCode}`)) return;

      try {
        const actor = verifiedSocketUser();
        if (!actor) return;
        const result = await musicRoomService.voteTrack(roomCode, trackId, actor);

        socket.emit("room:vote_ack", { trackId, voted: result.voted });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi vote" });
      }
    });

    /**
     * Listener yêu cầu thêm bài hát vào phòng.
     */
    socket.on("room:request_track", async ({ roomCode, trackId }: { roomCode: string; trackId: string }) => {
      if (!roomCode || !trackId || isGuest) return;
      if (!socket.rooms.has(`music_room:${roomCode}`)) return;

      try {
        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.requestTrack(roomCode, trackId, actor);
        
        // Cập nhật danh sách request cho Host
        const room = await MusicRoom.findOne({ roomCode, isActive: true }).lean();
        if (room && room.host) {
          const requests = await musicRoomService.getTrackRequests(roomCode);
          // Gửi cho Host (vì Host có thể có nhiều session/tab)
          const hostSockets = await io.in(`music_room:${roomCode}`).fetchSockets();
          for (const s of hostSockets) {
            const uid = readVerifiedUserId(s.data);
            if (uid === room.host.toString()) {
              s.emit("room:request_list", requests);
            }
          }
        }
        
        socket.emit("room:request_ack", { trackId, success: true });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi yêu cầu bài hát" });
      }
    });

    /**
     * Host duyệt/từ chối yêu cầu bài hát.
     */
    socket.on("room:handle_request", async ({ roomCode, trackId, action }: { roomCode: string; trackId: string; action: "approve" | "reject" }) => {
      if (!roomCode || !trackId || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      
      try {
        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.handleRequest(roomCode, trackId, action, actor);
        
        // Gửi lại danh sách cập nhật cho mọi tab/session của Host
        const room = await MusicRoom.findOne({ roomCode, isActive: true }).select("host").lean();
        const requests = await musicRoomService.getTrackRequests(roomCode);
        if (room?.host) {
          const hostSockets = await io.in(`music_room:${roomCode}`).fetchSockets();
          for (const s of hostSockets) {
            if (readVerifiedUserId(s.data) === room.host.toString()) {
              s.emit("room:request_list", requests);
            }
          }
        } else {
          socket.emit("room:request_list", requests);
        }
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi xử lý yêu cầu" });
      }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // KARAOKE MODE EVENTS
    // ─────────────────────────────────────────────────────────────────────────
    
    socket.on("room:karaoke_toggle", async ({ roomCode, enabled }: { roomCode: string, enabled: boolean }) => {
      if (!roomCode || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.toggleKaraokeMode(roomCode, actor, enabled);
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi bật/tắt Karaoke" });
      }
    });

    socket.on("room:karaoke_add_queue", async ({ roomCode, youtubeVideoId, youtubeTitle }: { roomCode: string, youtubeVideoId: string, youtubeTitle: string }) => {
      if (!roomCode || !youtubeVideoId || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.addKaraokeQueue(roomCode, actor, youtubeVideoId, youtubeTitle);
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi thêm bài hát Karaoke" });
      }
    });

    socket.on("room:karaoke_next", async ({ roomCode }: { roomCode: string }) => {
      if (!roomCode || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const actor = verifiedSocketUser();
        if (!actor) return;
        await musicRoomService.nextKaraokeSinger(roomCode, actor);
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi chuyển bài Karaoke" });
      }
    });

    socket.on("room:karaoke_share", async ({ roomCode, recordingId, audioUrl, title }: { roomCode: string, recordingId: string, audioUrl: string, title: string }) => {
      if (!roomCode || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const user = await User.findById(connectionUserId()).lean();
        if (user) {
           await musicRoomService.shareKaraokeRecording(roomCode, user as any, recordingId, audioUrl, title);
        }
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi chia sẻ bản thu" });
      }
    });

    /**
     * Host thay đổi theme phòng
     */
    socket.on("room:change_theme", async ({ roomCode, theme }: { roomCode: string; theme: string }) => {
      if (!roomCode || !theme || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true });
        if (!room || !callerIsHost(room.host.toString())) {
          throw new Error("Không có quyền đổi không gian phòng");
        }
        
        room.theme = theme as any;
        await room.save();
        
        // Broadcast sự kiện thay đổi theme cho toàn bộ client trong phòng
        io.to(`music_room:${roomCode}`).emit("room:theme_changed", { roomCode, theme });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi đổi không gian phòng" });
      }
    });

    /**
     * Host thay đổi mood video
     */
    socket.on("room:set_mood_video", async ({ roomCode, videoId }: { roomCode: string; videoId: string | null }) => {
      if (!roomCode || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true });
        if (!room || !callerIsHost(room.host.toString())) {
          throw new Error("Không có quyền đổi video nền");
        }
        
        room.currentMoodVideo = videoId as any;
        await room.save();
        await room.populate("currentMoodVideo");
        
        io.to(`music_room:${roomCode}`).emit("room:mood_video_changed", { 
          roomCode, 
          currentMoodVideo: room.currentMoodVideo ?? null 
        });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi đổi video nền" });
      }
    });

    /**
     * Host xóa tin nhắn
     */
    socket.on("room:delete_message", async ({ roomCode, messageId }: { roomCode: string; messageId: string }) => {
      if (!roomCode || !messageId || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true });
        if (!room || !callerIsHost(room.host.toString())) {
          throw new Error("Không có quyền thao tác");
        }
        await RoomMessage.findByIdAndDelete(messageId);
        io.to(`music_room:${roomCode}`).emit("room:message_deleted", { messageId });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi xóa tin nhắn" });
      }
    });

    /**
     * Host cấm chat (Mute user)
     */
    socket.on("room:mute_user", async ({ roomCode, targetUserId }: { roomCode: string; targetUserId: string }) => {
      if (!roomCode || !targetUserId || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true });
        if (!room || !callerIsHost(room.host.toString())) {
          throw new Error("Không có quyền thao tác");
        }
        if (!room.mutedUsers.includes(targetUserId as any)) {
          room.mutedUsers.push(targetUserId as any);
          await room.save();
        }
        io.to(`music_room:${roomCode}`).emit("room:user_muted", { targetUserId });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi cấm chat" });
      }
    });

    /**
     * Host mở cấm chat (Unmute user)
     */
    socket.on("room:unmute_user", async ({ roomCode, targetUserId }: { roomCode: string; targetUserId: string }) => {
      if (!roomCode || !targetUserId || isGuest) return;
      if (!joinedMusicRoom(roomCode)) return;
      try {
        const room = await MusicRoom.findOne({ roomCode, isActive: true });
        if (!room || !callerIsHost(room.host.toString())) {
          throw new Error("Không có quyền thao tác");
        }
        if (room.mutedUsers.includes(targetUserId as any)) {
          room.mutedUsers = room.mutedUsers.filter((id) => id.toString() !== targetUserId) as any;
          await room.save();
        }
        io.to(`music_room:${roomCode}`).emit("room:user_unmuted", { targetUserId });
      } catch (err: any) {
        socket.emit("room:error", { message: err.message ?? "Lỗi khi mở cấm chat" });
      }
    });

    /**
     * Cleanup khi disconnect.
     * FIX: Dọn trạng thái online ngay lập tức thay vì chờ timeout 1 phút.
     */
    socket.on("disconnecting", () => {
      // Lấy danh sách các phòng bài hát mà user này đang ở
      const rooms = Array.from(socket.rooms);

      rooms.forEach((room) => {
        if (room.startsWith("track:")) {
          // Vì socket này chuẩn bị thoát, size thực tế sẽ là size hiện tại - 1
          const currentSize = io.sockets.adapter.rooms.get(room)?.size ?? 0;
          const nextSize = Math.max(0, currentSize - 1);

          // Gửi cho những người còn lại trong phòng bài hát đó
          io.to(room).emit("listeners_count", nextSize);
        }

        // Xử lý music room
        if (room.startsWith("music_room:")) {
          const roomCode = room.replace("music_room:", "");

          (async () => {
             try {
                const count = await cacheRedis.hincrby(`room:sessions:${roomCode}`, connectionUserId(), -1);
                if (count > 0) return; // Vẫn còn kết nối khác

                await cacheRedis.hdel(`room:sessions:${roomCode}`, connectionUserId());
                const nextSize = await cacheRedis.hlen(`room:sessions:${roomCode}`);
                await MusicRoom.updateOne({ roomCode }, { memberCount: nextSize });

                io.to(room).emit("room:member_left", {
                  userId: connectionUserId(),
                  memberCount: nextSize,
                });

                const roomInfo = await MusicRoom.findOne({ roomCode, isActive: true }).select("host").lean();
                if (roomInfo && callerIsHost(roomInfo.host.toString())) {
                  scheduleHostGone(roomCode, connectionUserId());
                }
             } catch (e) {
                 console.error("[Socket] disconnecting music room error:", e);
             }
          })();
        }
      });
    });

    /**
     * Dọn dẹp trạng thái Online vĩnh viễn
     */
    socket.on("disconnect", async (reason, description) => {
      try {
        await analyticsService.endSession(socket.id, connectionUserId());
      } catch (err) {
        console.error("[Socket] analytics end session error:", err);
      }
      logger.info("Socket disconnected", {
        socketId: socket.id,
        userId: connectionUserId(),
        reason,
        description: disconnectDetail(description),
      });
    });
  });

  // ── SERVER PUSH INTERVALS ────────────────────────────────────────────────

  /**
   * Admin dashboard push mỗi 5 giây.
   * Chỉ query khi có ít nhất 1 Admin đang online.
   */
  const adminInterval = setInterval(async () => {
    const adminRoom = io.sockets.adapter.rooms.get("admin_room");
    if (!adminRoom?.size) return;

    try {
      const stats = await analyticsService.getStats();
      io.to("admin_room").emit("admin_analytics_update", stats);
    } catch (error) {
      console.error("[Socket] Admin push error:", error);
    }
  }, 5_000);

  // unref() để interval không giữ process sống khi tắt server
  adminInterval.unref();

  /**
   * Chart push mỗi 10 giây.
   */
  const chartInterval = setInterval(async () => {
    if (!io.sockets.adapter.rooms.get("live_chart_room")?.size) return;

    try {
      const chartData = await getRealtimeChart();
      io.to("live_chart_room").emit("chart_update", chartData);
    } catch (error) {
      console.error("[Socket] Chart push error:", error);
    }
  }, 10_000);

  chartInterval.unref();

  /**
   * Room heartbeat push mỗi 30 giây.
   * Sync memberCount cho tất cả active music rooms.
   */
  const roomHeartbeatInterval = setInterval(async () => {
    try {
      const activeRoomKeys = Array.from(io.sockets.adapter.rooms.keys()).filter(
        (k) => k.startsWith("music_room:"),
      );
      for (const roomKey of activeRoomKeys) {
        const roomCode = roomKey.replace("music_room:", "");
        const count = await cacheRedis.hlen(`room:sessions:${roomCode}`);
        io.to(roomKey).emit("room:heartbeat", { roomCode, memberCount: count });
      }
    } catch (err) {
      console.error("[Socket] Room heartbeat error:", err);
    }
  }, 30_000);

  roomHeartbeatInterval.unref();

  return io;
};
