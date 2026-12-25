import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Headphones,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Upload,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useMyKaraokePermission } from "../hooks/useKaraokeQueries";
import {
  useSubmitForReview,
  useUpdateRecording,
  useUploadRecording,
} from "../hooks/useKaraokeMutations";
import { useKaraokeRecorder } from "../hooks/useKaraokeRecorder";
import {
  computeInitialSyncOffsetMs,
  formatClock,
  LIVE_SYNC_DRIFT_SEC,
  loadYoutubeIframeApi,
  readApiError,
  syncVoiceElement,
  type YoutubePlayerHandle,
} from "../utils/mixSync";
import {
  acquirePlayback,
  bindPlaybackOwner,
  releasePlayback,
} from "@/features/player/utils/playbackSession";
import { KaraokeOffsetSlider, KaraokeVolumeSlider } from "./KaraokeMixControls";
import { KaraokeYoutubeSearch } from "./KaraokeYoutubeSearch";

type StudioPhase = "pick" | "ready" | "countdown" | "recording" | "review";

const STEPS = [
  { id: "pick", label: "Chọn beat" },
  { id: "ready", label: "Chuẩn bị" },
  { id: "recording", label: "Thu" },
  { id: "review", label: "Nghe lại" },
] as const;

const QUICK_BEAT_SUGGESTIONS = [
  "Sơn Tùng M-TP karaoke",
  "Ballad Việt karaoke",
  "Bolero karaoke",
  "Acoustic V-Pop karaoke",
  "Nhạc trẻ remix karaoke",
] as const;

const applyBackingVolume = (player: YoutubePlayerHandle | null, volume: number) => {
  if (!player) return;
  player.setVolume(volume);
  if (volume > 0) player.unMute();
};

export const KaraokePlayer = ({ initialQuery }: { initialQuery?: string }) => {
  const [searchSeed, setSearchSeed] = useState(0);
  const [searchQuery, setSearchQuery] = useState<string | undefined>(initialQuery);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState("");
  const [backingVolume, setBackingVolume] = useState(100);
  const [voiceVolume, setVoiceVolume] = useState(100);
  const [syncOffsetMs, setSyncOffsetMs] = useState(0);
  const [startAtSec, setStartAtSec] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [awaitingBlob, setAwaitingBlob] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewTimeSec, setPreviewTimeSec] = useState(0);
  const [playerReady, setPlayerReady] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const playerRef = useRef<YoutubePlayerHandle | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const mixRef = useRef({ backingVolume, voiceVolume, syncOffsetMs, startAtSec });
  const startAtSecRef = useRef(0);
  const recordingTimeRef = useRef(0);
  const isRecordingRef = useRef(false);
  const isPausedRef = useRef(false);
  const previewingRef = useRef(false);
  const intentionalStopRef = useRef(false);
  const awaitingLatencyRef = useRef(false);
  const armedAtRef = useRef(0);
  const sessionRef = useRef(0);
  const countdownTimerRef = useRef<number | null>(null);
  const handleYtStateRef = useRef<(state: number) => void>(() => undefined);

  const {
    isRecording,
    isPaused,
    audioBlob,
    audioUrl,
    recordingTime,
    micLevel,
    micReady,
    monitorVolume,
    setMonitorVolume,
    enableMic,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearRecording,
    error: micError,
  } = useKaraokeRecorder();

  const { data: permissionData, isLoading: permissionLoading } = useMyKaraokePermission();
  const uploadAudio = useUploadRecording();
  const updateDraft = useUpdateRecording();
  const submitReview = useSubmitForReview();
  const permission = permissionData?.data;
  const maxDuration = permission?.maxDuration ?? 0;

  mixRef.current = { backingVolume, voiceVolume, syncOffsetMs, startAtSec };
  startAtSecRef.current = startAtSec;
  recordingTimeRef.current = recordingTime;
  isRecordingRef.current = isRecording;
  isPausedRef.current = isPaused;

  const phase: StudioPhase = !videoId
    ? "pick"
    : countdown !== null
      ? "countdown"
      : isRecording || awaitingBlob
        ? "recording"
        : audioBlob
          ? "review"
          : "ready";

  const activeStep = phase === "countdown" ? "ready" : phase === "review" ? "review" : phase;

  const syncPreviewNow = useCallback((force: boolean) => {
    const player = playerRef.current;
    const audio = previewAudioRef.current;
    if (!previewingRef.current || !player || !audio) return;
    const ytTime = player.getCurrentTime();
    setPreviewTimeSec(Math.max(0, ytTime - mixRef.current.startAtSec));
    audio.volume = mixRef.current.voiceVolume / 100;
    const action = syncVoiceElement(audio, ytTime, mixRef.current, {
      force,
      maxDriftSec: LIVE_SYNC_DRIFT_SEC,
      fallbackDurationSec: recordingTimeRef.current,
    });
    if (
      action === "play" &&
      audio.paused &&
      player.getPlayerState() === window.YT?.PlayerState?.PLAYING
    ) {
      void audio.play().catch(() => undefined);
    }
  }, []);

  const resetTake = (announceDraft: boolean) => {
    sessionRef.current += 1;
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    intentionalStopRef.current = true;
    previewingRef.current = false;
    awaitingLatencyRef.current = false;
    isRecordingRef.current = false;
    isPausedRef.current = false;
    if (isRecording) stopRecording();
    playerRef.current?.pauseVideo?.();
    setCountdown(null);
    setAwaitingBlob(false);
    setIsPlayingPreview(false);
    setPreviewTimeSec(0);
    setSyncOffsetMs(0);
    clearRecording();
    if (announceDraft && savedId) {
      toast.info("Bản nháp trước vẫn nằm trong Bản thu của tôi");
    }
    setSavedId(null);
    setSubmitted(false);
  };

  const handleSelectVideo = (id: string, selectedTitle: string) => {
    if (id === videoId && !audioBlob && !isRecording) {
      setVideoTitle(selectedTitle);
      setTitle(selectedTitle);
      return;
    }
    resetTake(Boolean(savedId));
    setVideoId(id);
    setVideoTitle(selectedTitle);
    setTitle(selectedTitle);
    setStartAtSec(0);
  };

  const handleQuickBeat = (suggestion: string) => {
    setSearchQuery(suggestion);
    setSearchSeed((prev) => prev + 1);
  };

  useEffect(() => {
    const suspend = () => {
      playerRef.current?.pauseVideo?.();
      previewAudioRef.current?.pause();
      setIsPlayingPreview(false);
    };
    const unbind = bindPlaybackOwner("karaoke", suspend);
    acquirePlayback("karaoke", suspend);
    return () => {
      unbind();
      releasePlayback("karaoke", suspend);
    };
  }, []);

  useEffect(() => {
    if (!videoId) return;
    let cancelled = false;
    let player: YoutubePlayerHandle | undefined;

    const init = () => {
      if (cancelled || !window.YT?.Player) return;
      const mount = document.getElementById("youtube-player");
      if (!mount) return;
      const created = new window.YT.Player(mount, {
        width: "100%",
        height: "100%",
        videoId,
        playerVars: {
          controls: 1,
          rel: 0,
          modestbranding: 1,
        },
        events: {
          onReady: (event: { target: YoutubePlayerHandle }) => {
            if (cancelled) return;
            playerRef.current = event.target;
            setPlayerReady(true);
            applyBackingVolume(event.target, mixRef.current.backingVolume);
          },
          onStateChange: (event: { data: number }) => {
            handleYtStateRef.current(event.data);
          },
        },
      }) as YoutubePlayerHandle;
      player = created;
      playerRef.current = created;
    };

    void loadYoutubeIframeApi().then(() => {
      if (!cancelled) init();
    });

    return () => {
      cancelled = true;
      setPlayerReady(false);
      playerRef.current = null;
      try {
        player?.destroy();
      } catch {
        /* Player có thể đã bị gỡ khỏi DOM khi đổi video. */
      }
    };
  }, [videoId]);

  useEffect(() => {
    handleYtStateRef.current = (state: number) => {
      const playing = state === window.YT?.PlayerState?.PLAYING;
      const paused = state === window.YT?.PlayerState?.PAUSED;
      const buffering = state === window.YT?.PlayerState?.BUFFERING;
      const ended = state === window.YT?.PlayerState?.ENDED;
      const player = playerRef.current;

      // Hiệu chuẩn độ trễ khởi động YouTube: bỏ qua sự kiện PLAYING trước khi seekTo hoàn tất.
      if (playing && isRecordingRef.current && awaitingLatencyRef.current && player) {
        const wallMs = performance.now() - armedAtRef.current;
        const progressMs = (player.getCurrentTime() - startAtSecRef.current) * 1000;
        if (Math.abs(progressMs) <= 3000) {
          awaitingLatencyRef.current = false;
          setSyncOffsetMs(computeInitialSyncOffsetMs(wallMs, progressMs));
        }
      }

      // Tự tạm dừng ghi âm khi YouTube bị buffer giữa chừng để không thu khoảng lặng gây lệch nhịp.
      if (
        buffering &&
        isRecordingRef.current &&
        !awaitingLatencyRef.current &&
        !isPausedRef.current &&
        !intentionalStopRef.current
      ) {
        isPausedRef.current = true;
        pauseRecording();
      }

      if (playing && isRecordingRef.current && isPausedRef.current) {
        isPausedRef.current = false;
        resumeRecording();
      }

      if (paused && isRecordingRef.current && !isPausedRef.current && !intentionalStopRef.current) {
        isPausedRef.current = true;
        pauseRecording();
      }

      if (ended && isRecordingRef.current) {
        intentionalStopRef.current = true;
        isRecordingRef.current = false;
        setAwaitingBlob(true);
        stopRecording();
      }

      const audio = previewAudioRef.current;
      if (buffering && previewingRef.current) {
        audio?.pause();
        return;
      }

      if (!previewingRef.current || !audio || !player) {
        if (paused || ended) audio?.pause();
        return;
      }

      if (playing) {
        setIsPlayingPreview(true);
        const ytTime = player.getCurrentTime();
        setPreviewTimeSec(Math.max(0, ytTime - mixRef.current.startAtSec));
        audio.volume = mixRef.current.voiceVolume / 100;
        const action = syncVoiceElement(audio, ytTime, mixRef.current, {
          force: true,
          fallbackDurationSec: recordingTimeRef.current,
        });
        if (action === "play") void audio.play().catch(() => undefined);
        return;
      }

      audio.pause();
      setIsPlayingPreview(false);
      if (ended) previewingRef.current = false;
    };
  }, [pauseRecording, resumeRecording, stopRecording]);

  useEffect(() => {
    applyBackingVolume(playerRef.current, backingVolume);
  }, [backingVolume, playerReady]);

  useEffect(() => {
    if (audioBlob) setAwaitingBlob(false);
  }, [audioBlob]);

  useEffect(() => {
    if (!isRecording || maxDuration <= 0) return;
    if (recordingTime < maxDuration) return;
    intentionalStopRef.current = true;
    isRecordingRef.current = false;
    setAwaitingBlob(true);
    stopRecording();
    playerRef.current?.pauseVideo?.();
    toast.info("Đã dừng vì hết thời lượng cho phép");
  }, [isRecording, maxDuration, recordingTime, stopRecording]);

  useEffect(() => {
    if (!isPlayingPreview) return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!previewingRef.current || !player) return;
      if (player.getPlayerState() !== window.YT?.PlayerState?.PLAYING) return;
      syncPreviewNow(false);
    }, 150);
    return () => window.clearInterval(timer);
  }, [isPlayingPreview, syncPreviewNow]);

  useEffect(() => {
    const audio = previewAudioRef.current;
    if (!audio || !isPlayingPreview) return;
    syncPreviewNow(true);
  }, [syncOffsetMs, voiceVolume, isPlayingPreview, syncPreviewNow]);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) window.clearInterval(countdownTimerRef.current);
    };
  }, []);

  const beginRecording = async (token: number) => {
    const player = playerRef.current;
    if (!player) {
      setCountdown(null);
      toast.error("Video chưa sẵn sàng. Hãy đợi một chút.");
      return;
    }

    const started = await startRecording();
    if (sessionRef.current !== token) {
      if (started) stopRecording();
      return;
    }
    if (!started) {
      setCountdown(null);
      return;
    }

    isRecordingRef.current = true;
    isPausedRef.current = false;
    intentionalStopRef.current = false;
    previewingRef.current = false;
    player.seekTo(startAtSecRef.current, true);
    applyBackingVolume(player, mixRef.current.backingVolume);
    armedAtRef.current = performance.now();
    awaitingLatencyRef.current = true;
    player.playVideo();
    setCountdown(null);
  };

  const handleStart = async () => {
    if (!playerRef.current) {
      toast.error("Video chưa sẵn sàng. Hãy đợi một chút.");
      return;
    }
    const micOk = micReady || (await enableMic());
    if (!micOk) return;

    const token = sessionRef.current + 1;
    sessionRef.current = token;
    let left = 3;
    setCountdown(left);
    countdownTimerRef.current = window.setInterval(() => {
      if (sessionRef.current !== token) return;
      left -= 1;
      if (left <= 0) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setCountdown(0);
        void beginRecording(token);
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const handleCancelCountdown = () => {
    sessionRef.current += 1;
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  };

  const finishTake = () => {
    intentionalStopRef.current = true;
    isRecordingRef.current = false;
    isPausedRef.current = false;
    setAwaitingBlob(true);
    stopRecording();
    playerRef.current?.pauseVideo?.();
  };

  const handlePauseToggle = () => {
    if (isPausedRef.current) {
      isPausedRef.current = false;
      resumeRecording();
      playerRef.current?.playVideo?.();
      return;
    }
    isPausedRef.current = true;
    pauseRecording();
    playerRef.current?.pauseVideo?.();
  };

  const handleTogglePreview = () => {
    const player = playerRef.current;
    const audio = previewAudioRef.current;
    if (!player || !audio) return;

    if (isPlayingPreview) {
      player.pauseVideo();
      audio.pause();
      setIsPlayingPreview(false);
      return;
    }

    audio.volume = voiceVolume / 100;
    applyBackingVolume(player, backingVolume);
    previewingRef.current = true;
    intentionalStopRef.current = false;
    const startOffset =
      recordingTime > 0 && previewTimeSec < recordingTime - 0.5 ? previewTimeSec : 0;
    setPreviewTimeSec(startOffset);
    player.seekTo(startAtSec + startOffset, true);
    setIsPlayingPreview(true);
    player.playVideo();
  };

  const handlePreviewSeek = (posSec: number) => {
    const player = playerRef.current;
    const audio = previewAudioRef.current;
    const clamped = Math.max(0, Math.min(Math.max(recordingTime, 1), posSec));
    setPreviewTimeSec(clamped);
    if (!player) return;
    previewingRef.current = true;
    player.seekTo(startAtSec + clamped, true);
    if (audio) {
      audio.volume = voiceVolume / 100;
      const action = syncVoiceElement(audio, startAtSec + clamped, mixRef.current, {
        force: true,
        fallbackDurationSec: recordingTime,
      });
      if (action === "play" && isPlayingPreview) {
        void audio.play().catch(() => undefined);
      }
    }
  };

  const handleUseCurrentTime = () => {
    const current = playerRef.current?.getCurrentTime?.();
    if (typeof current !== "number" || Number.isNaN(current)) return;
    setStartAtSec(Math.max(0, Math.round(current * 10) / 10));
  };

  const handlePreviewAudioReady = () => {
    if (
      previewingRef.current &&
      playerRef.current?.getPlayerState() === window.YT?.PlayerState?.PLAYING
    ) {
      syncPreviewNow(true);
    }
  };

  const persistDraft = async (): Promise<string | null> => {
    if (!audioBlob || !videoId) {
      toast.error("Chưa có bản thu nào");
      return null;
    }
    if (!title.trim()) {
      toast.error("Vui lòng nhập tiêu đề");
      return null;
    }
    if (recordingTime < 1) {
      toast.error("Bản thu quá ngắn");
      return null;
    }
    if (!savedId && !permission?.hasPermission) {
      toast.error(
        "Bạn chưa được cấp quyền upload hoặc đã hết số lượt. Vui lòng liên hệ Admin.",
      );
      return null;
    }
    if (permission?.maxFileSize && audioBlob.size > permission.maxFileSize) {
      const maxMb = Math.floor(permission.maxFileSize / 1024 / 1024);
      toast.error(`Kích thước file vượt quá giới hạn cho phép (${maxMb}MB).`);
      return null;
    }

    const mix = {
      backingVolume: Math.round(backingVolume),
      voiceVolume: Math.round(voiceVolume),
      syncOffsetMs,
      startAtSec,
    };

    if (!savedId) {
      const result = await uploadAudio.mutateAsync({
        audio: audioBlob,
        title: title.trim(),
        youtubeVideoId: videoId,
        youtubeTitle: videoTitle || "Karaoke Video",
        description: description.trim() || undefined,
        audioDuration: recordingTime,
        ...mix,
      });
      setSavedId(result.data._id);
      return result.data._id;
    }

    await updateDraft.mutateAsync({
      id: savedId,
      payload: {
        title: title.trim(),
        description,
        ...mix,
      },
    });
    return savedId;
  };

  const handleSaveDraft = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const wasSaved = Boolean(savedId);
      const id = await persistDraft();
      if (id) toast.success(wasSaved ? "Đã cập nhật bản nháp" : "Đã lưu bản nháp");
    } catch (err: unknown) {
      toast.error(readApiError(err, "Lỗi khi lưu bản nháp"));
    }
  };

  const handleSaveAndSubmit = async () => {
    if (submitted) return;
    setIsPublishing(true);
    try {
      const id = await persistDraft();
      if (!id) return;
      await submitReview.mutateAsync(id);
      setSubmitted(true);
      toast.success("Đã lưu và gửi duyệt cho Admin!");
    } catch (err: unknown) {
      toast.error(readApiError(err, "Không thể lưu hoặc gửi duyệt"));
    } finally {
      setIsPublishing(false);
    }
  };

  const saving = uploadAudio.isPending || updateDraft.isPending || isPublishing;
  const activeStepIndex = STEPS.findIndex((item) => item.id === activeStep);
  const reviewDuration = Math.max(recordingTime, previewTimeSec, 1);

  return (
    <div className="flex w-full flex-col gap-5 p-3 sm:p-5">
      {/* Stepper */}
      <ol className="flex flex-wrap items-center justify-center gap-2">
        {STEPS.map((step, index) => {
          const done = index < activeStepIndex;
          const active = step.id === activeStep;
          return (
            <li
              key={step.id}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all",
                active && "border-primary bg-primary text-primary-foreground shadow-brand",
                done && !active && "border-primary/25 bg-primary/12 text-primary",
                !done && !active && "border-border/65 bg-surface-1/80 text-muted-foreground",
              )}
            >
              {done && <Check className="size-3.5" />}
              <span>
                {index + 1}. {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Search Bar */}
      {phase !== "recording" && phase !== "countdown" && (
        <div data-tour="karaoke-search-beat" className="w-full space-y-2.5">
          <KaraokeYoutubeSearch
            key={searchSeed}
            onSelectVideo={handleSelectVideo}
            initialQuery={searchQuery}
          />
          {phase === "pick" && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {QUICK_BEAT_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleQuickBeat(suggestion)}
                  className="rounded-full border border-border/70 bg-surface-1/85 px-3 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stage & Controls */}
      {!videoId ? (
        <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-border/70 bg-media-bg p-8 text-center shadow-floating">
          <div className="mb-4 flex size-16 items-center justify-center rounded-2xl border border-media-border/15 bg-media-surface text-destructive">
            <Youtube className="size-8" />
          </div>
          <p className="font-display text-lg font-bold text-media-fg">
            Tìm bài karaoke trên YouTube để bắt đầu.
          </p>
          <p className="mt-1 max-w-md text-xs text-media-fg-muted sm:text-sm">
            Chọn từ khóa gợi ý phía trên hoặc gõ tên bài hát kèm “karaoke” để hát cùng video beat.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
          {/* LEFT: Video Stage + Review Scrubber */}
          <div className="flex flex-col gap-3 min-w-0">
            <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-border/70 bg-media-bg shadow-floating">
              <div
                className={cn(
                  "absolute inset-0",
                  phase !== "ready" && phase !== "pick" && "pointer-events-none",
                )}
              >
                <div key={videoId} id="youtube-player" className="size-full" />
              </div>

              {countdown !== null && countdown > 0 && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-overlay/75 backdrop-blur-sm">
                  <motion.span
                    key={countdown}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-display text-8xl font-black text-primary drop-shadow-md"
                  >
                    {countdown}
                  </motion.span>
                  <p className="text-xs font-semibold uppercase tracking-widest text-media-fg-muted">
                    Chuẩn bị vào nhịp
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/65 bg-surface-1/80 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-foreground sm:text-base">
                  {videoTitle || "Beat đã chọn"}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      playerReady ? "bg-success" : "bg-warning animate-pulse",
                    )}
                  />
                  {playerReady ? "Video đã sẵn sàng" : "Đang tải video..."}
                </p>
              </div>
              {phase === "recording" && (
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-destructive/30 bg-destructive/12 px-3 py-1 font-mono tabular-nums text-xs font-bold text-destructive">
                  <span className="size-2 rounded-full bg-destructive animate-pulse" />
                  {formatClock(recordingTime)}
                  {maxDuration > 0 ? ` / ${formatClock(maxDuration)}` : ""}
                </span>
              )}
            </div>

            {/* Review Scrubber */}
            {phase === "review" && (
              <div className="space-y-2.5 rounded-2xl border border-border/65 bg-surface-1/85 p-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 text-right font-mono tabular-nums text-[11px] text-muted-foreground">
                    {formatClock(previewTimeSec)}
                  </span>
                  <Slider
                    value={[Math.min(previewTimeSec, reviewDuration)]}
                    min={0}
                    max={reviewDuration}
                    step={0.1}
                    onValueChange={([pos]) => handlePreviewSeek(pos ?? 0)}
                    aria-label="Tua xem trước bản thu"
                    className="flex-1"
                  />
                  <span className="w-10 font-mono tabular-nums text-[11px] text-muted-foreground">
                    {formatClock(recordingTime)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePreviewSeek(0)}
                    className="h-7 rounded-full px-3 text-[11px]"
                  >
                    Từ đầu
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePreviewSeek(previewTimeSec - 5)}
                    className="h-7 rounded-full px-3 text-[11px] font-mono tabular-nums"
                  >
                    -5s
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePreviewSeek(previewTimeSec + 5)}
                    className="h-7 rounded-full px-3 text-[11px] font-mono tabular-nums"
                  >
                    +5s
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Controls / Mixer / Save Form */}
          <div className="flex flex-col gap-4 rounded-3xl border border-border/70 bg-card/90 p-5 shadow-raised">
            {(phase === "ready" || phase === "countdown" || phase === "recording") && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs text-warning">
                <Headphones className="mt-0.5 size-4 shrink-0" />
                <p className="font-medium leading-relaxed">
                  Hãy đeo tai nghe. Mic chỉ ghi giọng của bạn, không ghi nhạc từ loa.
                </p>
              </div>
            )}

            {phase === "ready" && (
              <div data-tour="karaoke-mix-sliders" className="space-y-4">
                <div className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                  <KaraokeVolumeSlider
                    label="Nhạc nền"
                    value={backingVolume}
                    onChange={setBackingVolume}
                  />
                </div>
                <div className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                  <KaraokeVolumeSlider
                    label="Giọng nghe tai"
                    value={monitorVolume}
                    onChange={setMonitorVolume}
                  />
                </div>

                <div className="space-y-2 rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                  <Label htmlFor="start-at" className="text-xs font-semibold">
                    Bắt đầu từ (giây)
                  </Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="start-at"
                      type="number"
                      min={0}
                      step={0.1}
                      value={startAtSec}
                      onChange={(event) =>
                        setStartAtSec(Math.max(0, Number(event.target.value) || 0))
                      }
                      className="rounded-xl bg-background font-mono tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0 rounded-xl text-xs font-semibold"
                      onClick={handleUseCurrentTime}
                      disabled={!playerReady}
                    >
                      Dùng thời điểm này
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Mức mic</span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        micReady
                          ? "border-success/25 bg-success/12 text-success"
                          : "border-border/65 bg-card text-muted-foreground",
                      )}
                    >
                      {micReady ? "Đã bật" : "Chưa bật"}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full border border-border/60 bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-100"
                      style={{ width: `${Math.round(micLevel * 100)}%` }}
                    />
                  </div>
                  {micError && (
                    <p className="text-xs font-semibold text-destructive">{micError}</p>
                  )}
                </div>
              </div>
            )}

            {phase === "recording" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                  <KaraokeVolumeSlider
                    label="Nhạc nền"
                    value={backingVolume}
                    onChange={setBackingVolume}
                  />
                </div>
                <div className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                  <KaraokeVolumeSlider
                    label="Giọng nghe tai"
                    value={monitorVolume}
                    onChange={setMonitorVolume}
                  />
                </div>
                {isPaused && (
                  <p className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
                    Đang tạm dừng ghi âm để đồng bộ với video...
                  </p>
                )}
              </div>
            )}

            {phase === "review" && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                    <KaraokeVolumeSlider
                      label="Nhạc nền"
                      value={backingVolume}
                      onChange={setBackingVolume}
                    />
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5">
                    <KaraokeVolumeSlider
                      label="Giọng bản thu"
                      value={voiceVolume}
                      onChange={setVoiceVolume}
                    />
                  </div>
                </div>
                <div
                  data-tour="karaoke-offset-slider"
                  className="rounded-2xl border border-border/60 bg-surface-1/75 p-3.5"
                >
                  <KaraokeOffsetSlider value={syncOffsetMs} onChange={setSyncOffsetMs} />
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Nghe lại từ{" "}
                    <span className="font-mono tabular-nums font-semibold text-foreground">
                      {formatClock(startAtSec)}
                    </span>
                    . Hệ thống tự hiệu chuẩn khi bắt đầu và kéo lại nếu lệch quá 120 ms.
                  </p>
                </div>
              </div>
            )}

            {/* Primary Action Buttons */}
            <div data-tour="karaoke-record-btn" className="flex flex-wrap items-center gap-2.5 pt-1">
              {phase === "ready" && (
                <Button
                  type="button"
                  onClick={() => void handleStart()}
                  className="flex-1 gap-2 rounded-full py-6 text-sm font-bold shadow-brand"
                  disabled={!playerReady}
                >
                  <Mic className="size-4" /> Bắt đầu thu
                </Button>
              )}
              {phase === "countdown" && (
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 rounded-full py-5 font-semibold"
                  onClick={handleCancelCountdown}
                >
                  Hủy
                </Button>
              )}
              {phase === "recording" && (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    className="flex-1 gap-2 rounded-full font-bold"
                    onClick={finishTake}
                    disabled={awaitingBlob}
                  >
                    <Square className="size-4 fill-current" /> Dừng thu
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full px-5 font-semibold"
                    onClick={handlePauseToggle}
                    disabled={awaitingBlob}
                  >
                    {isPaused ? "Tiếp tục" : "Tạm dừng"}
                  </Button>
                  {awaitingBlob && (
                    <Loader2 className="size-5 animate-spin text-primary" />
                  )}
                </>
              )}
              {phase === "review" && (
                <>
                  <Button
                    type="button"
                    onClick={handleTogglePreview}
                    className="flex-1 gap-2 rounded-full font-bold shadow-brand"
                  >
                    {isPlayingPreview ? (
                      <Pause className="size-4 fill-current" />
                    ) : (
                      <Play className="size-4 fill-current" />
                    )}
                    {isPlayingPreview ? "Tạm dừng" : "Nghe lại"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5 rounded-full font-semibold"
                    onClick={() => resetTake(Boolean(savedId))}
                  >
                    <RotateCcw className="size-4" /> Thu lại
                  </Button>
                  {audioBlob && (
                    <span className="rounded-full border border-border/65 bg-surface-1 px-3 py-1 font-mono tabular-nums text-[11px] font-semibold text-muted-foreground">
                      {formatClock(recordingTime)} ·{" "}
                      {(audioBlob.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  )}
                </>
              )}
            </div>

            {phase === "ready" && (
              <p className="rounded-xl border border-border/60 bg-surface-1/65 px-3 py-2 text-center text-xs text-muted-foreground">
                {permissionLoading
                  ? "Đang kiểm tra quyền tải lên..."
                  : permission?.hasPermission
                    ? `Còn ${permission.uploadsRemaining === -1 ? "không giới hạn" : permission.uploadsRemaining} lượt tải lên${maxDuration > 0 ? ` · Tối đa ${Math.floor(maxDuration / 60)} phút/bản` : ""}.`
                    : "Bạn chưa có quyền tải lên hoặc đã hết lượt. Vẫn có thể thu để nghe thử."}
              </p>
            )}
          </div>
        </div>
      )}

      {audioUrl && (
        <audio
          ref={previewAudioRef}
          src={audioUrl}
          preload="auto"
          className="hidden"
          onCanPlay={handlePreviewAudioReady}
          onLoadedMetadata={handlePreviewAudioReady}
        />
      )}

      {/* Review Save / Submit Form */}
      {phase === "review" && (
        <form
          onSubmit={(event) => void handleSaveDraft(event)}
          className="flex flex-col gap-5 rounded-3xl border border-border/70 bg-card/90 p-5 shadow-raised sm:p-6"
        >
          <div>
            <h3 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
              <Upload className="size-5 text-primary" /> Lưu & Gửi duyệt bản thu
            </h3>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Bạn có thể lưu nháp để chỉnh thêm sau hoặc gửi duyệt ngay cho Admin chỉ với 1 lần nhấn.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="take-title" className="text-xs font-semibold">
                Tên bản thu
              </Label>
              <Input
                id="take-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={saving || submitted}
                required
                className="h-11 rounded-xl bg-surface-1/85"
                placeholder="VD: Cơn Mưa Ngang Qua (Cover)..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="take-desc" className="text-xs font-semibold">
                Mô tả (Tùy chọn)
              </Label>
              <Textarea
                id="take-desc"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={saving || submitted}
                rows={2}
                className="resize-none rounded-xl bg-surface-1/85"
                placeholder="Chia sẻ cảm nghĩ về bản thu của bạn..."
              />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="submit"
              variant="outline"
              className="gap-2 rounded-full px-6 font-semibold"
              disabled={saving || submitted || (!savedId && !permission?.hasPermission)}
            >
              {saving && !isPublishing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              {savedId ? "Cập nhật bản nháp" : "Lưu bản nháp"}
            </Button>
            <Button
              type="button"
              className="gap-2 rounded-full px-7 font-bold shadow-brand"
              disabled={
                saving ||
                submitted ||
                submitReview.isPending ||
                (!savedId && !permission?.hasPermission)
              }
              onClick={() => void handleSaveAndSubmit()}
            >
              {isPublishing || submitReview.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : submitted ? (
                <Check className="size-4" />
              ) : (
                <Send className="size-4" />
              )}
              {submitted
                ? "Đã gửi duyệt"
                : savedId
                  ? "Gửi duyệt cho Admin"
                  : "Lưu & Gửi duyệt ngay"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
