// features/music-room/types/room.types.ts

export type RoomTheme = "bar" | "lounge" | "festival" | "chill" | "hype";
export type QueueMode = "open" | "approval";
export type MessageType = "text" | "reaction" | "system";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK (minimal view trong context room)
// ─────────────────────────────────────────────────────────────────────────────

export interface RoomTrackMini {
  _id: string;
  title: string;
  coverImage: string;
  duration: number;
  artist?: { _id: string; name: string; slug?: string; avatar?: string };
  featuringArtists?: Array<{ _id: string; name: string; slug?: string }>;
  hlsUrl?: string;
  trackUrl?: string;
  moodVideo?: { _id: string; videoUrl: string; };
}

type ArtistLike = { _id?: string; name?: string } | string | null | undefined;

export function formatRoomTrackArtist(
  track?: {
    artist?: ArtistLike;
    featuringArtists?: ArtistLike[] | null;
  } | null,
): string {
  const primary =
    track?.artist && typeof track.artist === "object" ? track.artist : null;
  const primaryName = primary?.name?.trim();
  if (!primaryName) return "Nghệ sĩ ẩn danh";

  const seen = new Set<string>([
    primary?._id ? String(primary._id) : "",
    primaryName.toLowerCase(),
  ]);
  const featNames: string[] = [];
  for (const feat of track?.featuringArtists ?? []) {
    if (!feat || typeof feat !== "object") continue;
    const name = feat.name?.trim();
    const id = feat._id ? String(feat._id) : "";
    if (!name) continue;
    if ((id && seen.has(id)) || seen.has(name.toLowerCase())) continue;
    if (id) seen.add(id);
    seen.add(name.toLowerCase());
    featNames.push(name);
  }

  return featNames.length > 0
    ? `${primaryName} feat. ${featNames.join(", ")}`
    : primaryName;
}

export interface RoomMoodVideoMini {
  _id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl?: string;
  tags?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// TRACK REQUEST
// ─────────────────────────────────────────────────────────────────────────────

export interface TrackRequest {
  trackId: string;
  trackTitle: string;
  coverImage?: string;
  artistName?: string;
  count: number;
  requestedBy: string[];
  lastRequestedAt: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// QUEUE
// ─────────────────────────────────────────────────────────────────────────────

export interface QueueItem {
  _id: string;
  track: RoomTrackMini;
  addedBy: string;
  addedAt: string;
  votes: number;
  voters: string[];
}

export interface IKaraokeQueueItem {
  _id: string;
  user: RoomHost;
  youtubeVideoId: string;
  youtubeTitle: string;
  addedAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROOM
// ─────────────────────────────────────────────────────────────────────────────

export interface RoomHost {
  _id: string;
  fullName: string;
  username: string;
  avatar: string;
}

export interface MusicRoom {
  _id: string;
  roomCode: string;
  name: string;
  description?: string;
  coverImage?: string;
  theme: RoomTheme;
  host: RoomHost;
  coHosts?: string[];
  queueMode?: QueueMode;
  isPublic: boolean;
  maxMembers: number;
  isActive: boolean;
  memberCount: number;
  
  // Karaoke
  karaokeMode: boolean;
  currentKaraokeVideoId?: string;
  karaokeQueue: IKaraokeQueueItem[];
  currentSinger?: RoomHost;

  currentTrack?: RoomTrackMini;
  currentMoodVideo?: RoomMoodVideoMini;
  queue: QueueItem[];
  startedAt?: string;
  endsAt?: string | null;
  isPaused: boolean;
  pausedAt?: number;
  lastActivityAt: string;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// PLAYBACK STATE (từ Redis/Server)
// ─────────────────────────────────────────────────────────────────────────────

export interface PlaybackState {
  currentTrackId: string | null;
  startedAt: number | null;   // Unix timestamp ms
  isPaused: boolean;
  pausedAt: number;           // Giây
  endsAt?: number | null;
  serverNow?: number;
  track?: RoomTrackMini;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────────────────────────────────────────

export interface RoomMessage {
  _id: string;
  room: string;
  sender?: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  type: MessageType;
  reaction?: string;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// SOCKET EVENTS (Client ← Server)
// ─────────────────────────────────────────────────────────────────────────────

export interface RoomState {
  room: Pick<MusicRoom, "roomCode" | "name" | "theme" | "host" | "isPublic" | "memberCount" | "queue">;
  playbackState: PlaybackState;
  isHost: boolean;
}

export interface RoomMemberEvent {
  userId: string;
  memberCount: number;
}

export interface RoomReactionEvent {
  userId: string;
  emoji: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// FLOATING REACTION (UI animation)
// ─────────────────────────────────────────────────────────────────────────────

export interface FloatingReaction {
  id: string;
  emoji: string;
  x: number;   // % từ trái
}

// ─────────────────────────────────────────────────────────────────────────────
// THEME CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export const ROOM_THEMES: Record<RoomTheme, {
  label: string;
  gradient: string;
  accent: string;
  glow: string;
}> = {
  bar: {
    label: "Bar Lounge",
    gradient: "from-warning/25 via-primary/15 to-background",
    accent: "hsl(var(--warning))",
    glow: "hsl(var(--warning) / 0.28)",
  },
  lounge: {
    label: "Lounge",
    gradient: "from-wave-1/25 via-primary/15 to-background",
    accent: "hsl(var(--wave-1))",
    glow: "hsl(var(--wave-1) / 0.28)",
  },
  festival: {
    label: "Festival",
    gradient: "from-primary/30 via-wave-4/20 to-background",
    accent: "hsl(var(--primary))",
    glow: "hsl(var(--primary) / 0.30)",
  },
  chill: {
    label: "Chill Waves",
    gradient: "from-info/25 via-wave-2/15 to-background",
    accent: "hsl(var(--info))",
    glow: "hsl(var(--info) / 0.28)",
  },
  hype: {
    label: "Hype",
    gradient: "from-wave-4/30 via-warning/20 to-background",
    accent: "hsl(var(--wave-4))",
    glow: "hsl(var(--wave-4) / 0.30)",
  },
};

export const ALLOWED_REACTIONS = ["❤️", "🔥", "🎵", "🙌", "😍", "💯", "⚡", "🎉"];
