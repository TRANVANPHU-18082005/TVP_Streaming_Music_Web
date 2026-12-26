import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import type { ITrack } from "@/features/track/types";
import { env } from "@/config/env";

export interface NativeTrackItem {
  id: string;
  url: string;
  title: string;
  artist: string;
  album: string;
  artwork?: string;
  duration: number;
}

export type NativeRepeatMode = "off" | "all" | "one";

export interface NativePlaybackState {
  trackId: string | null;
  index: number;
  isPlaying: boolean;
  isBuffering: boolean;
  position: number;
  duration: number;
}

export interface TVPNativeAudioPlugin {
  setQueue(options: {
    items: NativeTrackItem[];
    startIndex: number;
    startPosition?: number;
    autoPlay: boolean;
  }): Promise<void>;
  appendQueue(options: { items: NativeTrackItem[] }): Promise<void>;
  syncQueue(options: {
    items: NativeTrackItem[];
    currentIndex: number;
  }): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  seekTo(options: { position: number }): Promise<void>;
  skipToIndex(options: { index: number; autoPlay?: boolean }): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  setVolume(options: { volume: number }): Promise<void>;
  setRepeatMode(options: { mode: NativeRepeatMode }): Promise<void>;
  stop(): Promise<void>;
  getState(): Promise<NativePlaybackState>;
  addListener(
    eventName: "timeUpdate",
    listenerFunc: (data: {
      position: number;
      duration: number;
      trackId: string | null;
    }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: "trackChanged",
    listenerFunc: (data: { index: number; trackId: string | null }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: "stateChanged",
    listenerFunc: (data: {
      isPlaying: boolean;
      playWhenReady?: boolean;
      isBuffering: boolean;
      playbackState: number;
    }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: "queueEnded",
    listenerFunc: (data: { lastTrackId: string | null }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: "error",
    listenerFunc: (data: { message: string; trackId: string | null }) => void,
  ): Promise<PluginListenerHandle>;
}

export const TVPNativeAudio = registerPlugin<TVPNativeAudioPlugin>(
  "TVPNativeAudio",
);

function resolveMediaUrl(raw?: string): string {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = (env.CDN_DOMAIN || "").replace(/\/+$/, "");
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return base ? `${base}${path}` : raw;
}

export function toNativeTrackItem(track?: ITrack | null): NativeTrackItem | null {
  if (!track?._id) return null;
  const rawUrl = track.hlsUrl || track.trackUrl || "";
  const url = resolveMediaUrl(rawUrl);
  if (!url) return null;

  const mainArtist =
    typeof track.artist === "string"
      ? track.artist
      : track.artist?.name ?? "Nghệ sĩ";
  const feat = Array.isArray(track.featuringArtists)
    ? track.featuringArtists
        .map((a) => (typeof a === "string" ? a : a?.name))
        .filter(Boolean)
    : [];
  const artist = feat.length > 0 ? `${mainArtist} ft. ${feat.join(", ")}` : mainArtist;

  return {
    id: track._id,
    url,
    title: track.title || "TVP Music",
    artist,
    album: track.album?.title || "TVP Music Single",
    artwork: track.coverImage ? resolveMediaUrl(track.coverImage) : undefined,
    duration: Number.isFinite(track.duration) ? track.duration : 0,
  };
}
