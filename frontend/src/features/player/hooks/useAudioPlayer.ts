import { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import { toast } from "sonner";
import { App } from "@capacitor/app";
import type { PluginListenerHandle } from "@capacitor/core";
import { playWakeLock, pauseWakeLock, destroyWakeLock } from "@/utils/audioWakeLock";
import { publishAudioClock } from "@/features/player/utils/audioClock";
import { createHls, isHlsSource, promotePrefetchToCatalog } from "@/features/player/utils/hlsProfile";
import {
  acquirePlayback,
  bindPlaybackOwner,
  releasePlayback,
} from "@/features/player/utils/playbackSession";
import {
  TVPNativeAudio,
  toNativeTrackItem,
  type NativeTrackItem,
} from "@/features/player/native/nativeAudioPlugin";
import { isNativeApp } from "@/lib/mobileAuth";
import {
  selectPlayer,
  selectCurrentTrack,
  selectNextTrack,
  setIsPlaying,
  setLoadingState,
  setDuration as setReduxDuration,
  seekTo,
  nextTrack,
  prevTrack,
  syncCurrentTrackFromNative,
  appendQueueIds,
  upsertMetadataCache,
  hasPlayableUrl,
  setCurrentSource,
} from "@/features/player/slice/playerSlice";
import trackApi from "@/features/track/api/trackApi";
import { recommendationApi } from "@/features/for-me/api/recommendationApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useSocket } from "@/hooks/useSocket";
import { RootState } from "@/store/store";
import { env } from "@/config/env";
import { CLIENT_PATHS } from "@/config/paths";
import { ITrack } from "@/features/track";

// ---------------------------------------------------------------------------
// Constants & pure helpers
// ---------------------------------------------------------------------------

const toLogVolume = (val: number): number => (val === 0 ? 0 : Math.pow(val, 2));
const MAX_RETRY_COUNT = 2;

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * @usage
 * const { audioRef, currentTime, seek, getCurrentTime, events } = useAudioPlayer();
 * <audio ref={audioRef} {...events} />
 *
 * audioRef PHẢI được gắn vào một <audio> element trong JSX.
 * Hook không tự tạo Audio() để đảm bảo React kiểm soát lifecycle DOM element.
 */
export const useAudioPlayer = () => {
  const dispatch = useAppDispatch();
  const { socket, isConnected } = useSocket();

  // ── Redux State ────────────────────────────────────────────────────────────
  const {
    isPlaying,
    volume,
    isMuted,
    seekPosition,
    lastSeekTime,
    duration: reduxDuration,
  } = useAppSelector(selectPlayer);

  const currentTrack = useAppSelector(selectCurrentTrack);
  const nextTrackPreload = useAppSelector(selectNextTrack);
  const currentTrackId = useAppSelector(
    (s: RootState) => s.player.currentTrackId,
  );
  const isCurrentCached = useAppSelector((s: RootState) =>
    hasPlayableUrl(s.player.trackMetadataCache[currentTrackId ?? ""]),
  );
  const nextTrackId = nextTrackPreload?._id ?? null;
  const isNextCached = useAppSelector((s: RootState) =>
    hasPlayableUrl(s.player.trackMetadataCache[nextTrackId ?? ""]),
  );
  const user = useAppSelector((state: RootState) => state.auth.user);
  const token = useAppSelector((state: RootState) => state.auth.token);
  const sourceId = useAppSelector((state: RootState) => state.player.currentSource?.id);
  const sourceType = useAppSelector((state: RootState) => state.player.currentSource?.type);
  const isLoggedIn = Boolean(user && token);
  const activeQueueIds = useAppSelector(
    (s: RootState) => s.player.activeQueueIds,
  );
  const activeQueueLen = activeQueueIds.length;
  const trackMetadataCache = useAppSelector(
    (s: RootState) => s.player.trackMetadataCache,
  );
  const currentIndex = useAppSelector((s: RootState) => s.player.currentIndex);
  const repeatMode = useAppSelector((s: RootState) => s.player.repeatMode);
  const autoplayEnabled = useAppSelector(
    (s: RootState) => s.player.autoplayEnabled,
  );

  // ── Audio Refs ─────────────────────────────────────────────────────────────
  const nativeMode = isNativeApp();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const preloadStateRef = useRef<{ hls: Hls; src: string; manifestParsed: boolean } | null>(null);
  const parkedPreloadRef = useRef<{ hls: Hls; src: string; manifestParsed: boolean } | null>(null);
  const loadStoppedRef = useRef(false);
  const positionStampRef = useRef(0);
  const completedFeedbackTrackIdRef = useRef<string | null>(null);
  const suspendSelfRef = useRef<() => void>(() => undefined);

  // ── Native Engine Refs ─────────────────────────────────────────────────────
  const nativeTimeRef = useRef(0);
  const nativeDurationRef = useRef(0);
  const nativeQueueIdsRef = useRef<string[]>([]);
  const nativeQueueKeyRef = useRef("");
  const nativeCurrentTrackIdRef = useRef<string | null>(null);
  const nativeTrackSyncRef = useRef(false);
  const nativeStateSyncRef = useRef(false);
  const nativeCommandLockUntilRef = useRef(0);
  const lastIntegerSecRef = useRef(-1);
  const lastSeekTimeRef = useRef(lastSeekTime);
  const lastSeekTimeValueRef = useRef(lastSeekTime);
  lastSeekTimeValueRef.current = lastSeekTime;
  const activeQueueIdsRef = useRef<string[]>(activeQueueIds);
  activeQueueIdsRef.current = activeQueueIds;
  const currentTrackIdRef = useRef<string | null>(currentTrackId);
  currentTrackIdRef.current = currentTrackId;
  const sourceIdRef = useRef(sourceId);
  sourceIdRef.current = sourceId;
  const sourceTypeRef = useRef(sourceType);
  sourceTypeRef.current = sourceType;
  const isLoggedInRef = useRef(isLoggedIn);
  isLoggedInRef.current = isLoggedIn;
  const handleEndedRef = useRef<() => Promise<void>>(async () => undefined);
  const handleRecordViewRef = useRef<(trackId: string) => void>(() => undefined);

  useEffect(() => {
    completedFeedbackTrackIdRef.current = null;
  }, [currentTrackId]);

  // ── Sync Refs (tránh stale closure trong effects có dep rỗng / dep tối thiểu) ──
  /**
   * @fix #1 — isPlaying stale closure
   * Effect C (track loader) chỉ re-run khi currentTrack._id đổi.
   * Đọc isPlaying trực tiếp trong closure → bị capture giá trị cũ.
   * Ref luôn phản ánh giá trị hiện tại.
   */
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Còn bài phía sau trong queue? (đọc từ closure của HLS error handler)
  const hasNextInQueueRef = useRef(false);
  hasNextInQueueRef.current =
    activeQueueLen > 1 && currentIndex < activeQueueLen - 1;

  /**
   * @fix #7 — handleTimeUpdate re-create mỗi khi reduxDuration đổi
   * reduxDuration trong dep array → handleTimeUpdate mới mỗi ~1s đầu bài
   * → event listener re-attach không cần thiết.
   */
  const reduxDurationRef = useRef(reduxDuration);
  useEffect(() => {
    reduxDurationRef.current = reduxDuration;
  }, [reduxDuration]);

  const retryCountRef = useRef(0);
  const hasCountedView = useRef<string | null>(null);

  // ── Local UI State ─────────────────────────────────────────────────────────
  const [currentTime, setCurrentTime] = useState(0);

  // ==========================================================================
  // A. VIEW RECORDING
  // ==========================================================================

  useEffect(() => {
    hasCountedView.current = null;
  }, [currentTrack?._id]);

  const handleRecordView = useCallback(
    (trackId: string): void => {
      if (hasCountedView.current === trackId) return;
      if (!socket || !isConnected) return;
      hasCountedView.current = trackId;
      const userId = user?._id ?? user?.id ?? undefined;
      socket.emit("interact_play", {
        targetId: trackId,
        targetType: "track",
        userId: userId,
        metadata: sourceId === CLIENT_PATHS.FOR_ME ? { source: "for-me" } : undefined,
      });
    },
    [socket, isConnected, sourceId, user],
  );

  handleRecordViewRef.current = handleRecordView;

  // ==========================================================================
  // B. SEEK — Handle seek từ Redux & F5 resume
  //
  // @fix #3 — loadedmetadata listener không cleanup
  // Nếu effect re-run (bài mới) trước khi loadedmetadata fire → listener cũ
  // còn treo trên audio element → thực thi với seekPosition của bài cũ.
  // Return cleanup đảm bảo listener bị remove trước khi effect chạy lại.
  // ==========================================================================

  useEffect(() => {
    if (nativeMode) {
      if (lastSeekTime === lastSeekTimeRef.current) return;
      if (!currentTrackIdRef.current) {
        lastSeekTimeRef.current = lastSeekTime;
        return;
      }
      if (Number.isFinite(seekPosition)) {
        nativeTimeRef.current = seekPosition;
        lastIntegerSecRef.current = Math.floor(seekPosition);
        setCurrentTime(seekPosition);
        publishAudioClock(seekPosition);
        void TVPNativeAudio.seekTo({ position: seekPosition }).catch(
          () => undefined,
        );
      }
      lastSeekTimeRef.current = lastSeekTime;
      return;
    }

    if (!audioRef.current) return;
    if (lastSeekTime === lastSeekTimeRef.current) return;

    const audio = audioRef.current;

    const performSeek = () => {
      if (!audioRef.current) return;
      if (Number.isFinite(seekPosition)) {
        // seek() already moved the element. Assigning currentTime again restarts
        // the HLS fragment load, so only do it when the position really differs.
        if (Math.abs(audioRef.current.currentTime - seekPosition) > 0.3) {
          audioRef.current.currentTime = seekPosition;
        }
        setCurrentTime(seekPosition);
      }
      lastSeekTimeRef.current = lastSeekTime;
    };

    if (audio.readyState > 0) {
      performSeek();
    } else {
      audio.addEventListener("loadedmetadata", performSeek, { once: true });
    }

    // @fix #3 — cleanup stale listener
    return () => {
      audio.removeEventListener("loadedmetadata", performSeek);
    };
  }, [lastSeekTime, seekPosition]);

  // ==========================================================================
  // C. MAIN TRACK LOADER
  //
  // Trigger: currentTrack?._id thay đổi
  // Guard:   currentTrack null → metadata chưa về, chờ useTrackMetadataResolver
  //
  // @fix #1 — đọc isPlayingRef.current thay vì isPlaying closure
  // @fix #5 — return cleanup destroy HLS khi effect re-run hoặc unmount
  // ==========================================================================

  useEffect(() => {
    if (nativeMode) return;
    const audio = audioRef.current;
    const src = currentTrack?.hlsUrl || currentTrack?.trackUrl || "";
    const parked = parkedPreloadRef.current;

    if (!currentTrack || !audio || !isCurrentCached || !src) {
      if (currentTrack && isCurrentCached && !src) {
        if (parked) {
          parked.hls.destroy();
          parkedPreloadRef.current = null;
        }
        dispatch(setLoadingState("idle"));
        dispatch(setIsPlaying(false));
      }
      return;
    }

    const wireCatalogHls = (hls: Hls, manifestReady: boolean) => {
      // Do NOT call hls.off(event) without a handler here: hls.js registers its
      // own internal controllers (stream, level, buffer, ABR) on these events, and
      // off(event) with no handler removes all of them, so no fragment ever loads.
      const startPlayback = () => {
        dispatch(setLoadingState("buffering"));
        if (isPlayingRef.current) {
          audio.play().catch(() => dispatch(setIsPlaying(false)));
        }
      };
      if (manifestReady) startPlayback();
      else hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);

      let waitingForOnline = false;
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            // Mất mạng: tạm dừng tải, tự phát tiếp khi có mạng lại (không tính vào số lần retry).
            if (typeof navigator !== "undefined" && navigator.onLine === false) {
              dispatch(setLoadingState("buffering"));
              if (!waitingForOnline) {
                waitingForOnline = true;
                toast.warning("Mất kết nối mạng. Bài hát sẽ tự phát tiếp khi có mạng.", {
                  id: "network-error",
                });
                window.addEventListener(
                  "online",
                  () => {
                    waitingForOnline = false;
                    if (hlsRef.current !== hls) return;
                    retryCountRef.current = 0;
                    hls.startLoad();
                  },
                  { once: true },
                );
              }
              break;
            }
            if (retryCountRef.current < MAX_RETRY_COUNT) {
              retryCountRef.current++;
              hls.startLoad();
            } else if (hasNextInQueueRef.current) {
              // Online nhưng bài này không tải được: bỏ qua, chuyển bài kế tiếp
              dispatch(setLoadingState("idle"));
              toast.error("Không thể phát bài hát này. Đang chuyển sang bài kế tiếp.");
              dispatch(nextTrack());
            } else {
              dispatch(setIsPlaying(false));
              dispatch(setLoadingState("idle"));
              toast.error("Không thể tải bài hát. Vui lòng thử lại sau.");
            }
            break;
          case Hls.ErrorTypes.MEDIA_ERROR:
            hls.recoverMediaError();
            break;
          default:
            hls.destroy();
            if (hlsRef.current === hls) hlsRef.current = null;
            dispatch(setIsPlaying(false));
            dispatch(setLoadingState("idle"));
            toast.error("Không thể phát bài hát này.");
        }
      });
    };

    retryCountRef.current = 0;

    if (parked?.src === src && isHlsSource(src) && Hls.isSupported()) {
      parkedPreloadRef.current = null;
      if (hlsRef.current && hlsRef.current !== parked.hls) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
      }
      const hls = parked.hls;
      promotePrefetchToCatalog(hls);
      hls.detachMedia();
      hls.once(Hls.Events.MEDIA_ATTACHED, () => {
        if (parked.manifestParsed) hls.startLoad(0);
      });
      hls.attachMedia(audio);
      hlsRef.current = hls;
      wireCatalogHls(hls, parked.manifestParsed);
    } else if (isHlsSource(src) && Hls.isSupported()) {
      if (parked) {
        parked.hls.destroy();
        parkedPreloadRef.current = null;
      }
      if (hlsRef.current) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      const hls = createHls("catalog");
      hls.loadSource(src);
      hls.attachMedia(audio);
      hlsRef.current = hls;
      wireCatalogHls(hls, false);
    } else {
      if (parked) {
        parked.hls.destroy();
        parkedPreloadRef.current = null;
      }
      if (hlsRef.current) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      audio.src = src;
      dispatch(setLoadingState("buffering"));
      if (isPlayingRef.current) {
        audio.play().catch(() => dispatch(setIsPlaying(false)));
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.detachMedia();
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    // Chỉ re-run khi đổi bài hoặc metadata playable vừa về.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?._id, isCurrentCached]);

  // ==========================================================================
  // D. PRELOAD NEXT TRACK
  //
  // Cleanup parks the instance so the main loader can attach it without a
  // second manifest request. A later effect destroys anything still parked
  // on unmount.
  // ==========================================================================

  useEffect(() => {
    if (nativeMode) return;
    const parked = parkedPreloadRef.current;
    const rawSrc = nextTrackPreload?.hlsUrl || nextTrackPreload?.trackUrl || "";
    const src = isNextCached ? rawSrc : "";

    if (!nextTrackPreload || !src) {
      if (parked) {
        parked.hls.destroy();
        parkedPreloadRef.current = null;
      }
      if (preloadStateRef.current) {
        preloadStateRef.current.hls.destroy();
        preloadStateRef.current = null;
      }
      if (preloadAudioRef.current) preloadAudioRef.current.src = "";
      return;
    }

    if (parked?.src === src) {
      preloadStateRef.current = parked;
      parkedPreloadRef.current = null;
    } else {
      if (parked) {
        parked.hls.destroy();
        parkedPreloadRef.current = null;
      }
      if (preloadStateRef.current && preloadStateRef.current.src !== src) {
        preloadStateRef.current.hls.destroy();
        preloadStateRef.current = null;
      }
    }

    if (!preloadStateRef.current && isHlsSource(src) && Hls.isSupported()) {
      if (!preloadAudioRef.current) {
        preloadAudioRef.current = new Audio();
        preloadAudioRef.current.muted = true;
      }
      const preloadAudio = preloadAudioRef.current;
      const hls = createHls("prefetch");
      const state = { hls, src, manifestParsed: false };
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        state.manifestParsed = true;
      });
      hls.loadSource(src);
      hls.attachMedia(preloadAudio);
      preloadStateRef.current = state;
    } else if (!isHlsSource(src)) {
      if (!preloadAudioRef.current) {
        preloadAudioRef.current = new Audio();
        preloadAudioRef.current.muted = true;
      }
      preloadAudioRef.current.src = src;
      preloadAudioRef.current.load();
    }

    return () => {
      const state = preloadStateRef.current;
      preloadStateRef.current = null;
      if (state) parkedPreloadRef.current = state;
    };
  }, [nextTrackPreload?._id, isNextCached, nextTrackPreload?.hlsUrl, nextTrackPreload?.trackUrl]);

  // ==========================================================================
  // E. SYNC PLAY/PAUSE
  //
  // @fix #2 — BỎ dispatch(seekTo) khi pause
  // Trước đây: pause → seekTo(currentTime) → lastSeekTime đổi → Effect B chạy
  // → audio.currentTime = seekPosition → vòng lặp ngầm.
  // seekTo chỉ nên được gọi khi user CHỦ ĐỘNG tua hoặc beforeunload.
  // ==========================================================================

  useEffect(() => {
    const suspend = () => {
      if (nativeMode) {
        nativeCommandLockUntilRef.current = Date.now() + 600;
        void TVPNativeAudio.pause().catch(() => undefined);
        if (isPlayingRef.current) {
          nativeStateSyncRef.current = true;
          dispatch(setIsPlaying(false));
        }
        return;
      }
      loadStoppedRef.current = true;
      audioRef.current?.pause();
      hlsRef.current?.stopLoad();
      if (isPlayingRef.current) dispatch(setIsPlaying(false));
    };
    suspendSelfRef.current = suspend;
    return bindPlaybackOwner("catalog", suspend);
  }, [dispatch, nativeMode]);

  // Clear native & web playback + OS media notification immediately when player closes
  useEffect(() => {
    if (currentTrackId) return;

    nativeQueueIdsRef.current = [];
    nativeQueueKeyRef.current = "";
    nativeCurrentTrackIdRef.current = null;
    nativeTrackSyncRef.current = false;
    nativeStateSyncRef.current = false;
    nativeCommandLockUntilRef.current = Date.now() + 600;
    nativeTimeRef.current = 0;
    nativeDurationRef.current = 0;
    lastIntegerSecRef.current = -1;
    setCurrentTime(0);
    publishAudioClock(0);
    releasePlayback("catalog", suspendSelfRef.current);

    if (nativeMode) {
      void TVPNativeAudio.stop().catch(() => undefined);
      return;
    }

    if (hlsRef.current) {
      hlsRef.current.detachMedia();
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    pauseWakeLock();
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
    }
  }, [currentTrackId, nativeMode]);

  useEffect(() => {
    if (nativeMode) {
      if (!currentTrackIdRef.current) return;
      if (nativeStateSyncRef.current) {
        nativeStateSyncRef.current = false;
        return;
      }
      nativeCommandLockUntilRef.current = Date.now() + 600;
      if (isPlaying) {
        acquirePlayback("catalog", suspendSelfRef.current);
        void TVPNativeAudio.play().catch(() => dispatch(setIsPlaying(false)));
      } else {
        void TVPNativeAudio.pause().catch(() => undefined);
        releasePlayback("catalog", suspendSelfRef.current);
      }
      return;
    }

    if (!audioRef.current) return;

    if (isPlaying) {
      acquirePlayback("catalog", suspendSelfRef.current);
      const audio = audioRef.current;
      if (loadStoppedRef.current && hlsRef.current) {
        loadStoppedRef.current = false;
        hlsRef.current.startLoad(Number.isFinite(audio.currentTime) ? audio.currentTime : -1);
      }
      audio.play().catch(() => dispatch(setIsPlaying(false)));
      playWakeLock();
    } else {
      audioRef.current.pause();
      pauseWakeLock();
      releasePlayback("catalog", suspendSelfRef.current);
    }
  }, [isPlaying, dispatch]);

  // ==========================================================================
  // F. VOLUME SYNC
  // ==========================================================================

  useEffect(() => {
    if (nativeMode) {
      const targetVol = isMuted ? 0 : toLogVolume(volume);
      void TVPNativeAudio.setVolume({ volume: targetVol }).catch(
        () => undefined,
      );
      return;
    }
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : toLogVolume(volume);
  }, [volume, isMuted, nativeMode]);

  useEffect(() => {
    if (!nativeMode) return;
    void TVPNativeAudio.setRepeatMode({ mode: repeatMode }).catch(
      () => undefined,
    );
  }, [repeatMode, nativeMode]);

  // ==========================================================================
  // G. MEDIA SESSION API
  //
  // @fix #8 — dep chỉ còn currentTrack?._id thay vì toàn bộ currentTrack object
  // Tránh re-setup khi cache update field không liên quan (playCount, v.v.)
  // currentTrack được đọc bên trong effect — closure vẫn fresh vì effect
  // re-run khi _id đổi (tức là khi currentTrack thực sự là bài khác).
  // ==========================================================================

  // ==========================================================================
  // G. MEDIA SESSION API (Bản Nâng Cấp Gánh Tải Chạy Ngầm)
  // ==========================================================================

  useEffect(() => {
    if (nativeMode) return;
    if (!("mediaSession" in navigator) || !currentTrack) return;

    const fullArtist =
      currentTrack.artist?.name +
      (currentTrack.featuringArtists.length > 0
        ? ` ft. ${currentTrack.featuringArtists.map((a) => a.name).join(", ")}`
        : "");

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: fullArtist,
      album: currentTrack.album?.title || "TVP Music Single",
      artwork: [
        {
          src: currentTrack.coverImage || "/default-cover.png",
          sizes: "512x512",
          type: "image/jpeg",
        },
      ],
    });

    // 🎯 VÁ LỖI ĐÓNG BĂNG: Báo trạng thái phát nhạc realtime cho Hệ điều hành thức tỉnh
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";

    navigator.mediaSession.setActionHandler("play", () =>
      dispatch(setIsPlaying(true)),
    );
    navigator.mediaSession.setActionHandler("pause", () =>
      dispatch(setIsPlaying(false)),
    );

    // 🎯 VÁ LỖI CRASH: Không đọc trực tiếp audioRef.current ở closure lồng để tránh sập Lockscreen khi tắt máy
    navigator.mediaSession.setActionHandler("previoustrack", () => {
      dispatch(prevTrack(0)); // Truyền fallback an toàn hoặc để slice tự quản lý thời gian
    });

    navigator.mediaSession.setActionHandler("nexttrack", () => {
      dispatch(nextTrack());
    });

    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime != null && audioRef.current) {
        audioRef.current.currentTime = details.seekTime;
        setCurrentTime(details.seekTime);
        publishAudioClock(details.seekTime);
        dispatch(seekTo(details.seekTime));
      }
    });

    return () => {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = "none";
    };
  }, [currentTrack?._id, isPlaying, dispatch]); // 🚀 THÊM 'isPlaying' vào đây để hệ thống Lockscreen không bị lệch trạng thái nút Play/Pause

  // ==========================================================================
  // H. DOM EVENT HANDLERS
  // ==========================================================================

  /**
   * @fix #7 — reduxDurationRef thay vì reduxDuration trong deps
   * handleTimeUpdate fire ~4 lần/giây. reduxDuration trong deps → callback
   * mới mỗi khi duration update (đầu mỗi bài) → event listener re-attach.
   * Dùng ref để đọc giá trị mới nhất mà không re-create callback.
   */
  const handleTimeUpdate = useCallback((): void => {
    if (!audioRef.current || !currentTrack) return;
    const { currentTime: curr, duration: dur } = audioRef.current;

    publishAudioClock(curr);

    if (curr >= Math.floor(currentTrack.duration * 0.9)) {
      handleRecordView(currentTrack._id);
    }

    if (
      isLoggedIn &&
      dur > 0 &&
      Number.isFinite(dur) &&
      curr >= dur * 0.75 &&
      (sourceType === "suggestions" || sourceId === CLIENT_PATHS.FOR_ME) &&
      completedFeedbackTrackIdRef.current !== currentTrack._id
    ) {
      completedFeedbackTrackIdRef.current = currentTrack._id;
      void recommendationApi
        .sendFeedback(currentTrack._id, "complete")
        .catch(() => undefined);
    }

    if (
      dur > 0 &&
      dur !== Infinity &&
      Math.floor(dur) !== Math.floor(reduxDurationRef.current)
    ) {
      dispatch(setReduxDuration(dur));
    }

    const now = performance.now();
    if (
      now - positionStampRef.current >= 1000 &&
      "mediaSession" in navigator &&
      navigator.mediaSession.setPositionState &&
      dur > 0 &&
      dur !== Infinity
    ) {
      positionStampRef.current = now;
      try {
        navigator.mediaSession.setPositionState({
          duration: dur,
          playbackRate: 1,
          position: Math.min(curr, dur),
        });
      } catch (e) {
        console.error("[MediaSession] Set position failed:", e);
      }
    }
  }, [currentTrack, handleRecordView, dispatch, isLoggedIn, sourceType, sourceId]);
  // reduxDuration đã bị loại khỏi deps — đọc qua ref

  /**
   * @fix #4 — BỎ xử lý repeat:one tại đây
   * Trước đây hook tự xử lý repeat:one (seek + play trực tiếp) → logic bị
   * split giữa hook và slice, dễ drift.
   * playerSlice.nextTrack() đã handle đầy đủ:
   *   repeat:one  → seekPosition = 0, isPlaying = true → Effect B + E tự chạy
   *   repeat:all  → wrap về index 0
   *   repeat:off  → dừng ở cuối
   * Slice là single source of truth duy nhất cho navigation logic.
   */
  const handleEnded = useCallback(async (): Promise<void> => {
    // If there's no current track, fallback to nextTrack behavior
    if (!currentTrack) {
      dispatch(nextTrack());
      return;
    }

    const atLast = activeQueueLen > 0 && currentIndex >= activeQueueLen - 1;

    // If we're at the end of the queue and repeat is off, consider Autoplay
    if (atLast && repeatMode === "off") {
      if (autoplayEnabled && currentTrack._id) {
        try {
          let ids: string[] = [];

          // 1. Ưu tiên Personalized Up-Next (cá nhân hóa + chèn Hidden Gems cùng vibe)
          try {
            const upNextRes = await recommendationApi.getUpNext(
              currentTrack._id,
              {
                limit: 10,
                excludeIds: activeQueueIds.slice(-40),
              },
            );
            const upNextTracks = upNextRes?.data?.tracks ?? [];
            if (upNextTracks.length > 0) {
              dispatch(upsertMetadataCache(upNextTracks));
              ids = upNextTracks.map((t: ITrack) => t._id).filter(Boolean);
            }
          } catch (upNextErr) {
            if (env.NODE_ENV === "development") {
              console.warn("Up-Next API failed, falling back:", upNextErr);
            }
          }

          // 2. Fallback: AI Auto-Mix nếu Up-Next rỗng hoặc lỗi
          if (ids.length === 0) {
            const lastTrackIds = activeQueueIds.slice(-3);
            const recentTracks = lastTrackIds
              .map(id => trackMetadataCache[id])
              .filter(t => t && t._id);

            if (recentTracks.length > 0) {
              try {
                const { default: aiApi } = await import('@/features/ai/api/aiApi');
                const autoMixRes = await aiApi.generateAutoMix(recentTracks);
                const aiTracks = autoMixRes.data?.data || [];
                ids = aiTracks.map((t: any) => t._id).filter(Boolean);
              } catch (aiError) {
                console.error("AI AutoMix thất bại, fallback sang thuật toán getSimilarTracks:", aiError);
              }
            }
          }

          // 3. Fallback cuối: getSimilarTracks
          if (ids.length === 0) {
            const resp = await trackApi.getSimilarTracks(currentTrack._id, 10);
            const recs = resp?.tracks ?? [];
            ids = recs.map((t: ITrack) => t._id).filter(Boolean);
          }

          if (ids.length > 0) {
            dispatch(appendQueueIds(ids));
            dispatch(
              setCurrentSource({
                type: "suggestions",
                id: currentTrack._id,
                title: "Đề xuất tiếp theo",
                url: `/tracks/${currentTrack._id}`,
              }),
            );
            dispatch(nextTrack());
            return;
          }
        } catch (err) {
          if (env.NODE_ENV === "development") {
            console.error("Autoplay fetch failed:", err);
          }
        }
      }

      // No autoplay or fetch failed → default behavior
      dispatch(nextTrack());
      return;
    }

    // Normal case: advance to next track
    dispatch(nextTrack());
  }, [
    dispatch,
    currentTrack,
    activeQueueLen,
    currentIndex,
    repeatMode,
    autoplayEnabled,
    activeQueueIds,
    trackMetadataCache,
  ]);

  const handleWaiting = useCallback(
    () => dispatch(setLoadingState("buffering")),
    [dispatch],
  );

  const handleCanPlay = useCallback(
    () => dispatch(setLoadingState("ready")),
    [dispatch],
  );

  const handleStalled = useCallback(() => {
    if (isPlayingRef.current) dispatch(setLoadingState("buffering"));
    // @note — dùng isPlayingRef để tránh isPlaying vào deps của callback
    // isPlaying thay đổi liên tục → callback mới liên tục nếu là dep trực tiếp
  }, [dispatch]);

  // Keep latest handleEnded ref for native listeners
  handleEndedRef.current = handleEnded;

  // ==========================================================================
  // G2. NATIVE AUDIO QUEUE SYNC & EVENTS (Capacitor Android Media3 ExoPlayer)
  // ==========================================================================

  useEffect(() => {
    if (!nativeMode) return;

    const handles: PluginListenerHandle[] = [];
    let disposed = false;

    const syncFromNativeState = async () => {
      try {
        const state = await TVPNativeAudio.getState();
        if (disposed || !state || !currentTrackIdRef.current) return;

        const pos = state.position || 0;
        nativeTimeRef.current = pos;
        nativeDurationRef.current = state.duration || 0;
        lastIntegerSecRef.current = Math.floor(pos);
        setCurrentTime(pos);
        publishAudioClock(pos);

        if (
          state.duration > 0 &&
          Number.isFinite(state.duration) &&
          Math.floor(state.duration) !== Math.floor(reduxDurationRef.current)
        ) {
          dispatch(setReduxDuration(state.duration));
        }

        if (state.trackId && state.trackId !== currentTrackIdRef.current) {
          const matchedIdx = activeQueueIdsRef.current.indexOf(state.trackId);
          if (matchedIdx !== -1) {
            nativeTrackSyncRef.current = true;
            nativeCurrentTrackIdRef.current = state.trackId;
            dispatch(
              syncCurrentTrackFromNative({
                index: matchedIdx,
                trackId: state.trackId,
              }),
            );
          }
        }

        if (
          Date.now() >= nativeCommandLockUntilRef.current &&
          state.isPlaying !== isPlayingRef.current
        ) {
          nativeStateSyncRef.current = true;
          dispatch(setIsPlaying(state.isPlaying));
        }
        dispatch(
          setLoadingState(
            state.isBuffering ? "buffering" : state.isPlaying ? "ready" : "idle",
          ),
        );
      } catch {
        // Ignore if service is not bound yet
      }
    };

    const setup = async () => {
      const register = async (p: Promise<PluginListenerHandle>) => {
        try {
          const h = await p;
          if (disposed) {
            void h.remove();
          } else {
            handles.push(h);
          }
        } catch {
          // ignore unsupported listener
        }
      };

      await register(
        TVPNativeAudio.addListener("timeUpdate", ({ position, duration, trackId }) => {
          if (!currentTrackIdRef.current) return;
          nativeTimeRef.current = position;
          nativeDurationRef.current = duration;
          publishAudioClock(position);

          const intSec = Math.floor(position);
          if (intSec !== lastIntegerSecRef.current) {
            lastIntegerSecRef.current = intSec;
            setCurrentTime(position);
          }

          if (
            duration > 0 &&
            Number.isFinite(duration) &&
            Math.floor(duration) !== Math.floor(reduxDurationRef.current)
          ) {
            dispatch(setReduxDuration(duration));
          }

          if (trackId && duration > 0 && Number.isFinite(duration)) {
            if (position >= Math.floor(duration * 0.9)) {
              handleRecordViewRef.current(trackId);
            }
            if (
              isLoggedInRef.current &&
              position >= duration * 0.75 &&
              (sourceTypeRef.current === "suggestions" ||
                sourceIdRef.current === CLIENT_PATHS.FOR_ME) &&
              completedFeedbackTrackIdRef.current !== trackId
            ) {
              completedFeedbackTrackIdRef.current = trackId;
              void recommendationApi
                .sendFeedback(trackId, "complete")
                .catch(() => undefined);
            }
          }
        }),
      );

      await register(
        TVPNativeAudio.addListener("trackChanged", ({ trackId }) => {
          if (!trackId || !currentTrackIdRef.current) return;
          if (trackId === nativeCurrentTrackIdRef.current) return;
          nativeCurrentTrackIdRef.current = trackId;
          if (trackId !== currentTrackIdRef.current) {
            const matchedIdx = activeQueueIdsRef.current.indexOf(trackId);
            if (matchedIdx !== -1) {
              nativeTrackSyncRef.current = true;
              lastIntegerSecRef.current = -1;
              nativeTimeRef.current = 0;
              setCurrentTime(0);
              publishAudioClock(0);
              dispatch(
                syncCurrentTrackFromNative({
                  index: matchedIdx,
                  trackId,
                }),
              );
            }
          }
        }),
      );

      await register(
        TVPNativeAudio.addListener("stateChanged", ({ isPlaying: playing, isBuffering }) => {
          if (!currentTrackIdRef.current) return;
          dispatch(
            setLoadingState(isBuffering ? "buffering" : playing ? "ready" : "idle"),
          );
          if (
            Date.now() >= nativeCommandLockUntilRef.current &&
            playing !== isPlayingRef.current
          ) {
            nativeStateSyncRef.current = true;
            dispatch(setIsPlaying(playing));
          }
        }),
      );

      await register(
        TVPNativeAudio.addListener("queueEnded", () => {
          void handleEndedRef.current();
        }),
      );

      await register(
        TVPNativeAudio.addListener("error", ({ message }) => {
          if (hasNextInQueueRef.current) {
            toast.error("Không thể phát bài hát này. Đang chuyển sang bài kế tiếp.");
            dispatch(nextTrack());
          } else {
            dispatch(setIsPlaying(false));
            dispatch(setLoadingState("idle"));
            toast.error(message || "Không thể phát bài hát này.");
          }
        }),
      );

      await register(
        App.addListener("appStateChange", ({ isActive }) => {
          if (isActive) {
            void syncFromNativeState();
          }
        }),
      );

      await syncFromNativeState();
    };

    void setup();

    return () => {
      disposed = true;
      handles.forEach((h) => {
        void h.remove();
      });
    };
  }, [dispatch, nativeMode]);

  useEffect(() => {
    if (!nativeMode) return;
    if (!currentTrack || !isCurrentCached) return;

    const currentNativeItem = toNativeTrackItem(currentTrack);
    if (!currentNativeItem) {
      dispatch(setLoadingState("idle"));
      dispatch(setIsPlaying(false));
      return;
    }

    if (
      nativeTrackSyncRef.current &&
      nativeCurrentTrackIdRef.current === currentTrack._id
    ) {
      nativeTrackSyncRef.current = false;
      return;
    }

    const playableItems: NativeTrackItem[] = [];
    for (const id of activeQueueIds) {
      const item = toNativeTrackItem(trackMetadataCache[id]);
      if (item) playableItems.push(item);
    }

    if (playableItems.length === 0) {
      playableItems.push(currentNativeItem);
    }

    const nextIds = playableItems.map((i) => i.id);
    const queueKey = nextIds.join("|");
    const targetPlayableIdx = nextIds.indexOf(currentTrack._id);

    if (targetPlayableIdx === -1) return;

    // Case 1: Nothing changed (ignore unrelated metadata cache updates)
    if (
      queueKey === nativeQueueKeyRef.current &&
      nativeCurrentTrackIdRef.current === currentTrack._id
    ) {
      return;
    }

    // Case 2: Same active track, queue changed (shuffle, reorder, remove, play-next, hydration)
    // → Reconcile native timeline seamlessly without reloading or interrupting playback
    if (
      nativeCurrentTrackIdRef.current === currentTrack._id &&
      queueKey !== nativeQueueKeyRef.current
    ) {
      nativeQueueIdsRef.current = nextIds;
      nativeQueueKeyRef.current = queueKey;
      void TVPNativeAudio.syncQueue({
        items: playableItems,
        currentIndex: targetPlayableIdx,
      }).catch(() => undefined);
      return;
    }

    // Case 3: Active track changed
    nativeCurrentTrackIdRef.current = currentTrack._id;
    nativeCommandLockUntilRef.current = Date.now() + 800;
    lastSeekTimeRef.current = lastSeekTimeValueRef.current;
    lastIntegerSecRef.current = -1;
    nativeTimeRef.current = 0;
    setCurrentTime(0);
    publishAudioClock(0);
    dispatch(setLoadingState("buffering"));

    if (queueKey === nativeQueueKeyRef.current) {
      void TVPNativeAudio.skipToIndex({
        index: targetPlayableIdx,
        autoPlay: isPlayingRef.current,
      }).catch(() => {
        dispatch(setLoadingState("idle"));
        dispatch(setIsPlaying(false));
      });
      return;
    }

    nativeQueueIdsRef.current = nextIds;
    nativeQueueKeyRef.current = queueKey;
    void TVPNativeAudio.setQueue({
      items: playableItems,
      startIndex: targetPlayableIdx,
      startPosition: 0,
      autoPlay: isPlayingRef.current,
    }).catch(() => {
      dispatch(setLoadingState("idle"));
      dispatch(setIsPlaying(false));
    });
  }, [
    nativeMode,
    currentTrack?._id,
    isCurrentCached,
    activeQueueIds,
    trackMetadataCache,
    dispatch,
  ]);

  // ==========================================================================
  // J. AUTO-RESUME: Tự động phục hồi khi màn hình bật lại hoặc có mạng trở lại
  // ==========================================================================

  useEffect(() => {
    if (nativeMode) return;
    const tryResume = () => {
      const audio = audioRef.current;
      if (!audio || !isPlayingRef.current) return;

      // Nếu redux biết đang play nhưng audio thực tế đang paused/stalled → kickstart lại
      if (audio.paused || audio.readyState < 2) {
        if (hlsRef.current) {
          // Khởi động lại HLS load từ vị trí hiện tại
          hlsRef.current.startLoad(audio.currentTime);
        }
        audio.play().catch(() => {
          // Autoplay bị chặn sau khi tab "đông cứng" — WakeLock sẽ xử lý lần sau
          console.warn("[AutoResume] play() blocked after visibility change");
        });
        // Đảm bảo WakeLock cũng được phục hồi cùng lúc
        playWakeLock();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        tryResume();
      }
    };

    const handleOnline = () => {
      tryResume();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
    };
  }, []); // Chỉ mount 1 lần — đọc state qua refs

  // Cleanup WakeLock khi toàn bộ Player component unmount
  useEffect(() => {
    return () => {
      parkedPreloadRef.current?.hls.destroy();
      parkedPreloadRef.current = null;
      preloadStateRef.current?.hls.destroy();
      preloadStateRef.current = null;
      if (preloadAudioRef.current) {
        preloadAudioRef.current.src = "";
        preloadAudioRef.current = null;
      }
      destroyWakeLock();
    };
  }, []);

  // ==========================================================================
  // I. IMPERATIVE HELPERS
  // ==========================================================================

  const getCurrentTime = useCallback(
    (): number =>
      nativeMode ? nativeTimeRef.current : (audioRef.current?.currentTime ?? 0),
    [nativeMode],
  );

  /**
   * @fix #9 — sync lastSeekTimeRef ngay lập tức sau khi seek
   * Trước đây: seek() dispatch(seekTo(t)) → Redux update → Effect B re-run
   * → audio.currentTime = t lần nữa (redundant double-seek).
   * Cập nhật lastSeekTimeRef trực tiếp → Effect B thấy ref đã bằng lastSeekTime
   * → skip, tránh double-seek.
   */
  const seek = useCallback(
    (time: number): void => {
      const validTime = Number.isFinite(time) ? time : 0;
      if (nativeMode) {
        nativeTimeRef.current = validTime;
        lastIntegerSecRef.current = Math.floor(validTime);
        setCurrentTime(validTime);
        publishAudioClock(validTime);
        lastSeekTimeRef.current = Date.now();
        dispatch(seekTo(validTime));
        void TVPNativeAudio.seekTo({ position: validTime }).catch(
          () => undefined,
        );
        return;
      }
      if (!audioRef.current) return;
      audioRef.current.currentTime = validTime;
      setCurrentTime(validTime);
      publishAudioClock(validTime);
      lastSeekTimeRef.current = Date.now(); // sync trước khi dispatch
      dispatch(seekTo(validTime));
    },
    [dispatch, nativeMode],
  );

  // ==========================================================================
  // Return
  // ==========================================================================

  return {
    /**
     * Gắn vào <audio> element trong JSX:
     * <audio ref={audioRef} {...events} />
     */
    audioRef,
    currentTime,
    seek,
    getCurrentTime,
    events: {
      onTimeUpdate: handleTimeUpdate,
      onEnded: handleEnded,
      onWaiting: handleWaiting,
      onStalled: handleStalled,
      onPlaying: handleCanPlay,
      onCanPlay: handleCanPlay,
      onSeeked: handleCanPlay,
    },
  };
};
