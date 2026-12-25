import { useRef, useEffect, useState, memo } from "react";
import { useSelector } from "react-redux";
import { Play, Pause, SkipForward, Music2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  selectPlaybackState,
  selectCurrentRoom,
  selectCanControlPlayback,
} from "../store/roomSlice";
import { roomPositionSeconds, useRoomPlayback } from "../hooks/useRoomPlayback";
import RoomVisualizer from "./RoomVisualizer";
import { ProgressBar } from "@/features/player/components/ProgressBar";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { formatRoomTrackArtist } from "../types/room.types";

interface Props {
  onPlayNext: () => void;
  onTogglePause: (currentPosition: number) => void;
}

const RoomPlayer = memo(({ onPlayNext, onTogglePause }: Props) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playbackState = useSelector(selectPlaybackState);
  const currentRoom = useSelector(selectCurrentRoom);
  const canControl = useSelector(selectCanControlPlayback);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const currentTrack = playbackState?.currentTrackId
    ? (currentRoom as { currentTrack?: typeof currentRoom extends null ? never : any })?.currentTrack ||
      currentRoom?.queue.find((q) => q.track._id === playbackState.currentTrackId)
        ?.track
    : null;

  const trackUrl = currentTrack?.hlsUrl || currentTrack?.trackUrl;
  const { needsUnlock, unlock, clockOffsetMs } = useRoomPlayback({
    audioRef,
    trackUrl,
  });

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onDurationChange = () => {
      if (!currentTrack?.duration) setDuration(audio.duration || 0);
    };
    const onEnded = () => {
      if (canControl) onPlayNext();
    };
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("ended", onEnded);
    };
  }, [canControl, currentTrack?.duration, onPlayNext]);

  useEffect(() => {
    const tick = () => {
      const fromClock = roomPositionSeconds(playbackState, clockOffsetMs);
      setProgress(fromClock);
      if (currentTrack?.duration) setDuration(currentTrack.duration);
    };
    tick();
    if (playbackState?.isPaused) return;
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [playbackState, clockOffsetMs, currentTrack?.duration]);

  const isPaused = playbackState?.isPaused ?? true;
  const hasTrack = Boolean(currentTrack);
  const queueEmpty = !currentRoom || currentRoom.queue.length === 0;

  const handlePrimary = () => {
    if (!canControl) return;
    if (!hasTrack) {
      onPlayNext();
      return;
    }
    onTogglePause(0);
  };

  return (
    <>
      <audio ref={audioRef} preload="metadata" className="hidden" />

      <div className="relative flex w-full flex-col items-center gap-5 rounded-3xl border border-border/70 bg-card/85 backdrop-blur-2xl p-6 sm:p-7 shadow-floating">
        {!hasTrack ? (
          <div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl border border-border/70 bg-surface-1 text-muted-foreground">
              <Music2 className="size-8 opacity-60" />
            </div>
            <h3 className="text-lg font-bold font-display text-foreground">
              Chưa có bài đang phát
            </h3>
            <p className="max-w-xs text-xs sm:text-sm text-muted-foreground">
              {canControl
                ? "Thêm bài vào hàng chờ rồi nhấn Phát để cả phòng cùng nghe."
                : "Chờ Host bắt đầu phát nhạc. Bạn vẫn có thể thêm hoặc bình chọn bài."}
            </p>
          </div>
        ) : (
          <>
            {/* Square Rounded Artwork Stage */}
            <div className="relative flex justify-center w-full">
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 left-1/2 size-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/40 blur-3xl transition-opacity duration-700",
                  !isPaused ? "opacity-75" : "opacity-0",
                )}
              />
              <div className="relative size-44 sm:size-52 rounded-3xl overflow-hidden bg-media-surface border border-border/60 shadow-floating">
                {currentTrack?.coverImage ? (
                  <ImageWithFallback
                    src={currentTrack.coverImage}
                    alt={currentTrack.title}
                    className={cn(
                      "size-full object-cover transition-transform duration-700",
                      !isPaused && "scale-105",
                    )}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center bg-media-surface text-media-fg-muted">
                    <Music2 className="size-12 opacity-40" />
                  </div>
                )}

                {/* Status chip */}
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-media-bg/75 border border-media-border/15 backdrop-blur-md px-2.5 py-1 text-[10px] font-semibold text-media-fg">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isPaused ? "bg-media-fg-muted" : "bg-success animate-pulse",
                    )}
                  />
                  {isPaused ? "Tạm dừng" : "Đồng bộ"}
                </span>
              </div>
            </div>

            {/* Track Info */}
            <div className="flex w-full flex-col items-center text-center gap-1 min-w-0">
              <h3 className="text-lg sm:text-xl font-bold font-display text-foreground max-w-full truncate">
                {currentTrack.title}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate max-w-full">
                {formatRoomTrackArtist(currentTrack)}
              </p>
            </div>

            {/* Read-only Synced Progress */}
            <div className="w-full">
              <ProgressBar
                currentTime={progress}
                duration={duration}
                onSeek={() => undefined}
                hasTimeLabels={true}
              />
            </div>
          </>
        )}

        {/* Unlock Audio CTA */}
        {needsUnlock && (
          <Button
            type="button"
            onClick={() => void unlock()}
            className="rounded-full px-5 gap-2 shadow-brand"
          >
            <Volume2 className="size-4" />
            Bật tiếng để nghe cùng phòng
          </Button>
        )}

        {/* Host/Co-host Controls OR Listener Status */}
        {canControl ? (
          <div className="flex w-full items-center justify-center gap-4 pt-1">
            <Button
              id="room-toggle-pause-btn"
              type="button"
              size="icon"
              onClick={handlePrimary}
              disabled={!hasTrack && queueEmpty}
              aria-label={!hasTrack || isPaused ? "Phát" : "Dừng"}
              className="size-14 rounded-full shadow-brand transition-transform hover:scale-105 active:scale-95"
            >
              {!hasTrack || isPaused ? (
                <Play className="size-6 fill-current ml-0.5" />
              ) : (
                <Pause className="size-6 fill-current" />
              )}
            </Button>

            <Button
              id="room-play-next-btn"
              type="button"
              variant="secondary"
              size="icon"
              onClick={onPlayNext}
              disabled={queueEmpty}
              aria-label="Bài tiếp theo"
              className="size-11 rounded-full"
            >
              <SkipForward className="size-5 fill-current" />
            </Button>
          </div>
        ) : (
          hasTrack &&
          !needsUnlock && (
            <div className="inline-flex items-center gap-3 rounded-full bg-surface-1/85 border border-border/65 px-4 py-1.5">
              <div className="w-8 h-4 flex items-end overflow-hidden">
                <RoomVisualizer
                  isPlaying={!isPaused}
                  accentColor="hsl(var(--primary))"
                  barsCount={6}
                />
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                {isPaused ? "Host đang tạm dừng" : "Đang nghe đồng bộ cùng phòng"}
              </span>
            </div>
          )
        )}
      </div>
    </>
  );
});

RoomPlayer.displayName = "RoomPlayer";
export default RoomPlayer;
