import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Loader2, Mic2, Pause, Play, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { acquireScrollLock } from "@/utils/scrollLock";
import { cn } from "@/lib/utils";
import type { IKaraokeRecording } from "../types";
import {
  formatClock,
  LIVE_SYNC_DRIFT_SEC,
  loadYoutubeIframeApi,
  mixFromRecording,
  syncVoiceElement,
  type KaraokeMixSettings,
  type YoutubePlayerHandle,
} from "../utils/mixSync";
import { KaraokeOffsetSlider, KaraokeVolumeSlider } from "./KaraokeMixControls";
import {
  acquirePlayback,
  bindPlaybackOwner,
  releasePlayback,
} from "@/features/player/utils/playbackSession";

interface KaraokePlaybackModalProps {
  recording: IKaraokeRecording | null;
  onClose: () => void;
  onEnded?: () => void;
  footerSlot?: ReactNode;
}

export const KaraokePlaybackModal = ({
  recording,
  onClose,
  onEnded,
  footerSlot,
}: KaraokePlaybackModalProps) => {
  const ytPlayerRef = useRef<YoutubePlayerHandle | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onEndedRef = useRef(onEnded);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [showMixer, setShowMixer] = useState(false);

  onEndedRef.current = onEnded;

  const baseMix = useMemo(
    () => (recording ? mixFromRecording(recording) : null),
    [recording],
  );
  const [liveMix, setLiveMix] = useState<KaraokeMixSettings | null>(baseMix);
  const mixRef = useRef<KaraokeMixSettings | null>(baseMix);

  useEffect(() => {
    setLiveMix(baseMix);
    mixRef.current = baseMix;
    setCurrentTimeSec(0);
    setShowMixer(false);
  }, [baseMix]);

  useEffect(() => {
    mixRef.current = liveMix;
  }, [liveMix]);

  const fallbackDuration = recording?.audioDuration ?? 0;
  const durationRef = useRef(fallbackDuration);
  durationRef.current = fallbackDuration;

  useEffect(() => {
    if (!recording) return;
    const release = acquireScrollLock("KaraokePlaybackModal");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [recording, onClose]);

  useEffect(() => {
    if (!recording) return;
    const suspend = () => {
      ytPlayerRef.current?.pauseVideo?.();
      audioRef.current?.pause();
      setIsPlaying(false);
    };
    const unbind = bindPlaybackOwner("karaoke", suspend);
    acquirePlayback("karaoke", suspend);
    return () => {
      unbind();
      releasePlayback("karaoke", suspend);
    };
  }, [recording]);

  const syncNow = useCallback((force: boolean) => {
    const audio = audioRef.current;
    const player = ytPlayerRef.current;
    const currentMix = mixRef.current;
    if (!audio || !player || !currentMix) return;
    const ytTime = player.getCurrentTime();
    setCurrentTimeSec(Math.max(0, ytTime - currentMix.startAtSec));
    audio.volume = currentMix.voiceVolume / 100;
    const action = syncVoiceElement(audio, ytTime, currentMix, {
      force,
      maxDriftSec: LIVE_SYNC_DRIFT_SEC,
      fallbackDurationSec: durationRef.current,
    });
    if (action === "play" && audio.paused && player.getPlayerState() === window.YT?.PlayerState?.PLAYING) {
      void audio.play().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!recording || !baseMix) return;
    let cancelled = false;
    let player: YoutubePlayerHandle | undefined;

    const initPlayer = () => {
      if (cancelled || !window.YT?.Player) return;
      const mount = document.getElementById("playback-youtube-player");
      if (!mount) return;

      const created = new window.YT.Player(mount, {
        height: "100%",
        width: "100%",
        videoId: recording.youtubeVideoId,
        playerVars: {
          controls: 0,
          rel: 0,
          modestbranding: 1,
          autoplay: 0,
          disablekb: 1,
        },
        events: {
          onReady: (event: { target: YoutubePlayerHandle }) => {
            if (cancelled) return;
            ytPlayerRef.current = event.target;
            setIsReady(true);
            const currentMix = mixRef.current;
            if (!currentMix) return;
            event.target.setVolume(currentMix.backingVolume);
            if (currentMix.backingVolume > 0) event.target.unMute();
            event.target.seekTo(currentMix.startAtSec, true);
            event.target.playVideo();
          },
          onStateChange: (event: { data: number }) => {
            const audio = audioRef.current;
            const currentMix = mixRef.current;
            const currentPlayer = ytPlayerRef.current;
            if (!audio || !currentMix || !currentPlayer) return;

            if (event.data === window.YT.PlayerState.PLAYING) {
              audio.volume = currentMix.voiceVolume / 100;
              const ytTime = currentPlayer.getCurrentTime();
              setCurrentTimeSec(Math.max(0, ytTime - currentMix.startAtSec));
              const action = syncVoiceElement(audio, ytTime, currentMix, {
                force: true,
                fallbackDurationSec: durationRef.current,
              });
              if (action === "play") void audio.play().catch(() => undefined);
              setIsPlaying(true);
              return;
            }

            if (
              event.data === window.YT.PlayerState.PAUSED ||
              event.data === window.YT.PlayerState.BUFFERING
            ) {
              audio.pause();
              setIsPlaying(false);
              return;
            }

            if (event.data === window.YT.PlayerState.ENDED) {
              audio.pause();
              setIsPlaying(false);
              onEndedRef.current?.();
            }
          },
        },
      }) as YoutubePlayerHandle;
      player = created;
      ytPlayerRef.current = created;
    };

    void loadYoutubeIframeApi().then(() => {
      if (!cancelled) initPlayer();
    });

    return () => {
      cancelled = true;
      setIsReady(false);
      setIsPlaying(false);
      ytPlayerRef.current = null;
      try {
        player?.destroy();
      } catch {
        /* Modal đóng trước khi player gắn xong. */
      }
    };
  }, [recording, baseMix]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player || player.getPlayerState() !== window.YT?.PlayerState?.PLAYING) return;
      syncNow(false);
    }, 150);
    return () => window.clearInterval(timer);
  }, [isPlaying, syncNow]);

  useEffect(() => {
    if (!liveMix) return;
    const player = ytPlayerRef.current;
    if (player && isReady) {
      player.setVolume(liveMix.backingVolume);
      if (liveMix.backingVolume > 0) player.unMute();
    }
    const audio = audioRef.current;
    if (audio) audio.volume = liveMix.voiceVolume / 100;
    if (isPlaying) syncNow(true);
  }, [liveMix, isReady, isPlaying, syncNow]);

  const handleAudioReady = () => {
    if (ytPlayerRef.current?.getPlayerState() === window.YT?.PlayerState?.PLAYING) {
      syncNow(true);
    }
  };

  const togglePlay = () => {
    const player = ytPlayerRef.current;
    if (!player) return;
    if (isPlaying) player.pauseVideo();
    else player.playVideo();
  };

  const handleSeek = (posSec: number) => {
    const player = ytPlayerRef.current;
    const currentMix = mixRef.current;
    if (!player || !currentMix) return;
    const clamped = Math.max(0, Math.min(fallbackDuration || posSec, posSec));
    setCurrentTimeSec(clamped);
    player.seekTo(currentMix.startAtSec + clamped, true);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = currentMix.voiceVolume / 100;
      const action = syncVoiceElement(audio, currentMix.startAtSec + clamped, currentMix, {
        force: true,
        fallbackDurationSec: fallbackDuration,
      });
      if (action === "play" && isPlaying) void audio.play().catch(() => undefined);
    }
  };

  const handleRestart = () => {
    handleSeek(0);
    ytPlayerRef.current?.playVideo();
  };

  if (!recording || !liveMix) return null;

  const displayName = recording.user?.fullName || recording.user?.username || "Ẩn danh";
  const initials = (recording.user?.username || recording.user?.fullName || "?")
    .slice(0, 2)
    .toUpperCase();
  const effectiveDuration = Math.max(fallbackDuration, currentTimeSec, 1);

  const modalContent = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-overlay/80 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden="true"
        />

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={recording.title}
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border/75 bg-card text-card-foreground shadow-floating"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-surface-1/80 px-4 py-3 sm:px-6 sm:py-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="size-10 shrink-0 border-2 border-primary/50 sm:size-12">
                <AvatarImage src={recording.user?.avatar} />
                <AvatarFallback className="bg-primary/15 text-primary font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-bold text-foreground sm:text-lg">
                  {recording.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                  <Mic2 className="size-3 shrink-0 text-primary" />
                  <span className="font-semibold text-foreground">{displayName}</span>
                  <span className="hidden sm:inline">· Beat: {recording.youtubeTitle}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình phát"
              className="shrink-0 rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
            {/* Video Stage */}
            <div className="relative aspect-video w-full bg-media-bg">
              {!isReady && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-media-fg-muted">
                  <Loader2 className="mb-2 size-9 animate-spin text-primary" />
                  <p className="text-sm font-medium text-media-fg">
                    Đang chuẩn bị sân khấu...
                  </p>
                </div>
              )}
              <div
                id="playback-youtube-player"
                className="pointer-events-none absolute inset-0 size-full"
              />
            </div>

            {/* Always-visible Transport & Scrubber */}
            <div className="flex flex-col gap-3 border-b border-border/60 bg-surface-1/75 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  size="icon"
                  disabled={!isReady}
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                  className="size-10 shrink-0 rounded-full shadow-brand"
                >
                  {isPlaying ? (
                    <Pause className="size-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 size-4 fill-current" />
                  )}
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={!isReady}
                  onClick={handleRestart}
                  aria-label="Phát lại từ đầu"
                  className="size-8 shrink-0 rounded-full"
                >
                  <RotateCcw className="size-4" />
                </Button>

                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="w-10 text-right font-mono tabular-nums text-[11px] text-muted-foreground">
                    {formatClock(currentTimeSec)}
                  </span>
                  <Slider
                    value={[Math.min(currentTimeSec, effectiveDuration)]}
                    min={0}
                    max={effectiveDuration}
                    step={0.1}
                    disabled={!isReady}
                    onValueChange={([pos]) => handleSeek(pos ?? 0)}
                    aria-label="Tua bản thu karaoke"
                    className="flex-1"
                  />
                  <span className="w-10 font-mono tabular-nums text-[11px] text-muted-foreground">
                    {formatClock(fallbackDuration)}
                  </span>
                </div>

                <Button
                  type="button"
                  variant={showMixer ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setShowMixer((prev) => !prev)}
                  className="shrink-0 gap-1.5 rounded-full text-xs"
                >
                  <SlidersHorizontal className="size-3.5" />
                  <span className="hidden sm:inline">Trộn âm</span>
                </Button>
              </div>

              {showMixer && (
                <div className="grid gap-4 rounded-2xl border border-border/65 bg-card/90 p-4 sm:grid-cols-2">
                  <KaraokeVolumeSlider
                    label="Nhạc nền"
                    value={liveMix.backingVolume}
                    onChange={(backingVolume) =>
                      setLiveMix((prev) => (prev ? { ...prev, backingVolume } : prev))
                    }
                  />
                  <KaraokeVolumeSlider
                    label="Giọng bản thu"
                    value={liveMix.voiceVolume}
                    onChange={(voiceVolume) =>
                      setLiveMix((prev) => (prev ? { ...prev, voiceVolume } : prev))
                    }
                  />
                  <div className="sm:col-span-2">
                    <KaraokeOffsetSlider
                      value={liveMix.syncOffsetMs}
                      onChange={(syncOffsetMs) =>
                        setLiveMix((prev) => (prev ? { ...prev, syncOffsetMs } : prev))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between sm:col-span-2">
                    <p className="text-[11px] text-muted-foreground">
                      Thử chỉnh nhanh để nghe khớp nhịp (chỉ áp dụng tạm khi phát).
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setLiveMix(baseMix)}
                      className="rounded-full text-xs"
                    >
                      Đặt lại gốc
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {recording.description && (
              <div className="px-4 py-3 text-xs text-muted-foreground sm:px-6 sm:text-sm">
                <p className="whitespace-pre-wrap leading-relaxed">
                  {recording.description}
                </p>
              </div>
            )}
          </div>

          {footerSlot && (
            <div className="shrink-0 border-t border-border/60 bg-surface-1/80 px-4 py-3 sm:px-6">
              {footerSlot}
            </div>
          )}

          <audio
            ref={audioRef}
            src={recording.audioUrl}
            className="hidden"
            controlsList="nodownload"
            preload="auto"
            onCanPlay={handleAudioReady}
            onLoadedMetadata={handleAudioReady}
          />
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== "undefined"
    ? createPortal(modalContent, document.body)
    : modalContent;
};
