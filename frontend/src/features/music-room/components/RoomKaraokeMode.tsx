import { useEffect, useRef, useState } from "react";
import {
  Mic,
  ListMusic,
  Plus,
  Play,
  User2,
  FastForward,
  Square,
  Download,
  RefreshCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import { useAppSelector } from "@/store/hooks";
import { useKaraokeRecorder } from "../../karaoke/hooks/useKaraokeRecorder";
import { KaraokeYoutubeSearch } from "../../karaoke/components/KaraokeYoutubeSearch";

interface RoomKaraokeModeProps {
  videoId?: string;
  karaokeQueue: any[];
  currentSinger?: any;
  isHost: boolean;
  canAdvance?: boolean;
  onAddQueue: (videoId: string, title: string) => void;
  onNextSinger: () => void;
  onShareRecording: (recordingId: string, url: string, title: string) => void;
}

const formatRecTime = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
};

export const RoomKaraokeMode = ({
  videoId,
  karaokeQueue,
  currentSinger,
  isHost,
  canAdvance,
  onAddQueue,
  onNextSinger,
}: RoomKaraokeModeProps) => {
  const playerRef = useRef<any>(null);
  const currentUser = useAppSelector((state) => state.auth.user);
  const [confirmHeadphone, setConfirmHeadphone] = useState(false);
  const [ytReady, setYtReady] = useState(() =>
    Boolean(typeof window !== "undefined" && window.YT?.Player),
  );
  const allowAdvance = Boolean(canAdvance ?? isHost);

  useEffect(() => {
    if (window.YT?.Player) {
      setYtReady(true);
      return;
    }
    const prevReady = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      setYtReady(true);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    }
  }, []);

  const {
    isRecording,
    audioUrl,
    recordingTime,
    startRecording,
    stopRecording,
    clearRecording,
  } = useKaraokeRecorder();

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(audioUrl);
  const onNextSingerRef = useRef(onNextSinger);
  const allowAdvanceRef = useRef(allowAdvance);
  audioUrlRef.current = audioUrl;
  onNextSingerRef.current = onNextSinger;
  allowAdvanceRef.current = allowAdvance;

  useEffect(() => {
    if (!videoId || !ytReady || !window.YT?.Player) return;

    if (playerRef.current && typeof playerRef.current.destroy === "function") {
      playerRef.current.destroy();
    }

    playerRef.current = new window.YT.Player("room-karaoke-player", {
      height: "100%",
      width: "100%",
      videoId,
      playerVars: {
        controls: 1,
        rel: 0,
        modestbranding: 1,
        autoplay: 1,
      },
      events: {
        onStateChange: (event: any) => {
          if (event.data === window.YT.PlayerState.ENDED && allowAdvanceRef.current) {
            onNextSingerRef.current();
          }
          if (audioUrlRef.current && previewAudioRef.current) {
            if (event.data === window.YT.PlayerState.PLAYING) {
              void previewAudioRef.current.play();
            } else if (
              event.data === window.YT.PlayerState.PAUSED ||
              event.data === window.YT.PlayerState.ENDED
            ) {
              previewAudioRef.current.pause();
            }
          }
        },
      },
    });

    return () => {
      if (playerRef.current && typeof playerRef.current.destroy === "function") {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [videoId, ytReady]);

  const executeStartRecord = () => {
    setConfirmHeadphone(false);
    clearRecording();
    startRecording();
    if (playerRef.current && typeof playerRef.current.seekTo === "function") {
      playerRef.current.seekTo(0);
      playerRef.current.playVideo();
    }
  };

  const handleStopRecord = () => {
    stopRecording();
    if (playerRef.current && typeof playerRef.current.pauseVideo === "function") {
      playerRef.current.pauseVideo();
    }
  };

  const handlePlayPreview = () => {
    if (!audioUrl) return;
    if (playerRef.current && typeof playerRef.current.seekTo === "function") {
      playerRef.current.seekTo(0);
      playerRef.current.playVideo();
    }
  };

  const handleSelectVideo = (id: string, title: string) => {
    onAddQueue(id, title);
    toast.success("Đã đăng ký hát thành công!");
  };

  const isMyTurn = currentSinger?._id === (currentUser?._id || currentUser?.id);

  return (
    <div className="flex flex-col xl:flex-row gap-4 h-full bg-card/85 backdrop-blur-xl rounded-3xl p-4 border border-border/70 shadow-floating min-h-0">
      {/* Left: Stage */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div className="flex items-center gap-2">
          <Mic className="text-destructive animate-pulse size-5" />
          <h2 className="text-lg font-bold font-display text-foreground">
            Sân Khấu Karaoke
          </h2>
          {isRecording && (
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-destructive/15 border border-destructive/30 px-2.5 py-0.5 text-xs font-mono tabular-nums font-semibold text-destructive">
              <span className="size-1.5 rounded-full bg-destructive animate-pulse" />
              REC {formatRecTime(recordingTime)}
            </span>
          )}
        </div>

        <div className="w-full aspect-video bg-media-bg rounded-2xl overflow-hidden shadow-raised border border-media-border/15 relative flex items-center justify-center">
          {!videoId ? (
            <div className="flex flex-col items-center justify-center text-media-fg-muted p-8 text-center">
              <Mic className="size-12 mb-3 opacity-40" />
              <p className="font-semibold text-media-fg">
                Chưa có ai biểu diễn
              </p>
              <p className="text-xs mt-1">
                {karaokeQueue.length > 0
                  ? `Có ${karaokeQueue.length} bài đang chờ sẵn sàng lên sân khấu.`
                  : "Hãy đăng ký bài hát ở danh sách bên cạnh!"}
              </p>
              {karaokeQueue.length > 0 && allowAdvance && (
                <Button
                  type="button"
                  onClick={onNextSinger}
                  className="mt-4 gap-2 rounded-full shadow-brand"
                >
                  <FastForward className="size-4" /> Gọi người tiếp theo
                </Button>
              )}
            </div>
          ) : (
            <div id="room-karaoke-player" className="absolute inset-0 size-full" />
          )}
        </div>

        {currentSinger && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-1/85 p-3.5 rounded-2xl border border-border/65">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-11 rounded-full overflow-hidden border-2 border-primary shrink-0">
                <ImageWithFallback
                  src={currentSinger.avatar}
                  alt={currentSinger.fullName}
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">
                  Đang biểu diễn
                </p>
                <p className="font-bold text-sm sm:text-base text-foreground truncate">
                  {currentSinger.fullName}
                </p>
              </div>
            </div>

            {isMyTurn && (
              <div className="flex flex-wrap items-center gap-2">
                {!isRecording && !audioUrl && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setConfirmHeadphone(true)}
                    className="gap-2 rounded-full"
                  >
                    <Mic className="size-4" /> Bắt đầu hát
                  </Button>
                )}
                {isRecording && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleStopRecord}
                    className="gap-2 rounded-full border-destructive/40 text-destructive hover:bg-destructive/10"
                  >
                    <Square className="size-4 fill-current" /> Dừng & Lưu
                  </Button>
                )}
                {audioUrl && !isRecording && (
                  <>
                    <Button
                      type="button"
                      onClick={handlePlayPreview}
                      variant="outline"
                      className="gap-2 rounded-full"
                    >
                      <Play className="size-4" /> Nghe lại
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setConfirmHeadphone(true)}
                      variant="ghost"
                      size="icon"
                      className="rounded-full"
                      title="Thu âm lại"
                      aria-label="Thu âm lại"
                    >
                      <RefreshCcw className="size-4" />
                    </Button>
                    <Button
                      asChild
                      className="gap-2 rounded-full shadow-brand"
                    >
                      <a
                        href={audioUrl}
                        download={`karaoke-${currentSinger?.username || "ban-thu"}-${Date.now()}.webm`}
                      >
                        <Download className="size-4" /> Tải bản thu
                      </a>
                    </Button>
                    <audio ref={previewAudioRef} src={audioUrl} className="hidden" />
                  </>
                )}
              </div>
            )}

            {allowAdvance && (
              <Button
                type="button"
                variant="secondary"
                onClick={onNextSinger}
                className="gap-2 shrink-0 rounded-full"
              >
                <FastForward className="size-4" />
                {karaokeQueue.length > 0 ? "Người hát tiếp" : "Kết thúc lượt"}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Right: Queue & Add */}
      <div className="w-full xl:w-[300px] flex flex-col gap-3 shrink-0 min-h-0">
        <div className="flex flex-col gap-2.5 p-3.5 rounded-2xl border border-border/65 bg-surface-1/80">
          <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Plus className="size-4 text-primary" /> Đăng ký bài hát
          </h3>
          <div className="relative z-30">
            <KaraokeYoutubeSearch
              onSelectVideo={handleSelectVideo}
              placeholder="Tìm kiếm bài hát..."
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col rounded-2xl border border-border/65 bg-surface-1/80 overflow-hidden min-h-[160px]">
          <div className="px-3.5 py-2.5 border-b border-border/60 flex items-center justify-between gap-2 bg-card/60">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <ListMusic className="size-4 text-primary" /> Danh sách chờ
            </h3>
            <div className="flex items-center gap-1.5">
              {!videoId && karaokeQueue.length > 0 && allowAdvance && (
                <button
                  type="button"
                  onClick={onNextSinger}
                  className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-sm"
                >
                  Phát ngay
                </button>
              )}
              <span className="bg-primary/15 text-primary border border-primary/25 text-xs px-2 py-0.5 rounded-full font-mono tabular-nums font-bold">
                {karaokeQueue.length}
              </span>
            </div>
          </div>
          <ScrollArea className="flex-1 p-2">
            {karaokeQueue.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-8">
                Chưa có ai đăng ký bài tiếp theo.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {karaokeQueue.map((item, index) => (
                  <div
                    key={item._id || index}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-border/60 bg-card/80"
                  >
                    <span className="size-7 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold font-mono tabular-nums text-xs shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-xs truncate text-foreground">
                        {item.youtubeTitle}
                      </p>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                        <User2 className="size-3 shrink-0" />{" "}
                        {item.user?.fullName || "Ẩn danh"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>

      {/* Headphone confirmation AlertDialog */}
      <AlertDialog open={confirmHeadphone} onOpenChange={setConfirmHeadphone}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              Chuẩn bị thu âm Karaoke
            </AlertDialogTitle>
            <AlertDialogDescription>
              Vui lòng đảm bảo bạn đang đeo tai nghe để micro không thu lại nhạc nền từ video. Bạn đã sẵn sàng bắt đầu?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Để sau</AlertDialogCancel>
            <AlertDialogAction onClick={executeStartRecord}>
              Bắt đầu hát
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
