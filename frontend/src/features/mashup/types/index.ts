import { ITrackShort } from "@/features/shorts/types";

// All supported DJ transition types
export type TransitionType =
  | 'crossfade'
  | 'cut'
  | 'beatmatch'
  | 'echo-out'
  | 'filter-sweep'
  | 'stutter'
  | 'build-drop'
  | 'vinyl-scratch';

export interface IMashupShort {
  short: ITrackShort;
  order: number;
  transitionType: TransitionType;
  transitionDuration: number; // ms
  volume?: number;       // 0-1, default 1
  trimStart?: number;    // override short.startTime (seconds)
  trimEnd?: number;      // override short.endTime (seconds)
}

export interface IMashup {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  coverImage?: string;

  createdBy?: any;
  creationType: 'auto' | 'manual' | 'ai';

  shorts: IMashupShort[];

  compatibilityScore: number;
  avgTempo: number;
  avgEnergy: number;
  dominantMoods: string[];
  dominantGenres: any[];
  keySignature?: string;
  totalDuration: number;

  energyCurve: 'build-up' | 'chill' | 'peak' | 'wave' | 'custom';

  playCount: number;
  likeCount: number;
  shareCount: number;

  isPublished: boolean;
  status: 'draft' | 'generating' | 'ready' | 'failed';

  mashupAudioUrl?: string;

  createdAt: string;
  updatedAt: string;
}

export interface MashupResponse {
  success: boolean;
  data: IMashup;
}

export interface MashupFeedResponse {
  success: boolean;
  data: {
    feed: IMashup[];
    nextCursor?: string | null;
  };
}

export interface MashupSuggestResponse {
  success: boolean;
  data: ITrackShort[];
}

// Time-based mashup limits
export const MASHUP_MIN_DURATION = 20;  // 20 seconds minimum
export const MASHUP_MAX_DURATION = 420; // 7 minutes in seconds

/** Returns total duration (seconds) of a mashup's shorts */
export function calcMashupDuration(shorts: IMashupShort[]): number {
  return shorts.reduce((acc, s) => {
    if (!s?.short) return acc;
    const start = s.trimStart ?? s.short.startTime ?? 0;
    const end   = s.trimEnd   ?? s.short.endTime   ?? 0;
    return acc + Math.max(0, end - start);
  }, 0);
}

/** User-friendly formatted duration string */
export function formatMashupDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Display name for a mashup creator (User model uses fullName/username) */
export function getMashupCreatorName(
  createdBy?: { fullName?: string; username?: string; name?: string } | string | null,
): string {
  if (!createdBy || typeof createdBy !== "object") return "Ẩn danh";
  return createdBy.fullName?.trim() || createdBy.username?.trim() || createdBy.name?.trim() || "Ẩn danh";
}

type MashupArtistLike = { _id?: string; name?: string } | string | null | undefined;

/** Display name for a track's primary + featuring artists */
export function getShortTrackArtistName(
  track?: {
    artist?: MashupArtistLike;
    featuringArtists?: MashupArtistLike[] | null;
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

/** Transition type metadata for UI display */
export const TRANSITION_META: Record<TransitionType, {
  label: string;
  icon: string;
  color: string;
  badgeClass: string;
  description: string;
}> = {
  crossfade:      { label: 'Crossfade',      icon: '⇌', color: 'hsl(var(--primary))',     badgeClass: 'bg-primary/12 text-primary border-primary/25',         description: 'Fade mượt giữa 2 bài' },
  cut:            { label: 'Hard Cut',       icon: '✂', color: 'hsl(var(--destructive))', badgeClass: 'bg-destructive/12 text-destructive border-destructive/25', description: 'Cắt thẳng, không hiệu ứng' },
  beatmatch:      { label: 'Beat Match',     icon: '♻', color: 'hsl(var(--success))',     badgeClass: 'bg-success/12 text-success border-success/25',         description: 'Sync nhịp beat' },
  'echo-out':     { label: 'Echo Out',       icon: '〜', color: 'hsl(var(--warning))',     badgeClass: 'bg-warning/12 text-warning border-warning/25',         description: 'Fade out với tiếng echo' },
  'filter-sweep': { label: 'Filter Sweep',   icon: '◌', color: 'hsl(var(--wave-1))',      badgeClass: 'bg-wave-1/12 text-wave-1 border-wave-1/25',            description: 'Low-pass filter sweep' },
  stutter:        { label: 'Stutter',        icon: '≈', color: 'hsl(var(--wave-4))',      badgeClass: 'bg-wave-4/12 text-wave-4 border-wave-4/25',            description: 'Hiệu ứng lặp nhanh' },
  'build-drop':   { label: 'Build → Drop',   icon: '⚡', color: 'hsl(var(--warning))',     badgeClass: 'bg-warning/15 text-warning border-warning/30',         description: 'Build-up rồi drop' },
  'vinyl-scratch': { label: 'Vinyl Scratch', icon: '◎', color: 'hsl(var(--info))',        badgeClass: 'bg-info/12 text-info border-info/25',                  description: 'Vinyl scratch effect' },
};
