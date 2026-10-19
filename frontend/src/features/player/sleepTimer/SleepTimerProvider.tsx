// src/features/player/sleepTimer/SleepTimerProvider.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setIsPlaying,
  setVolume,
  stopPlaying,
} from "@/features/player/slice/playerSlice";
import {
  ambientSoundEngine,
  type AmbientSoundType,
} from "./ambientSound.service";

export type SleepMode = "fade" | "pause" | "stop" | "after-track" | "end-of-queue";
export type MixPreset = "music-heavy" | "balanced" | "ambient-heavy" | "ambient-only";

export interface SleepTimerContextValue {
  active: boolean;
  remainingMs: number;
  totalDurationMs: number;
  mode: SleepMode;
  fadeDurationMs: number;
  open: (
    minutes: number,
    opts?: { mode?: SleepMode; fadeDurationMs?: number; targetEndTime?: number },
  ) => void;
  extendMinutes: (additionalMins: number) => void;
  cancel: () => void;
  openModal: () => void;
  closeModal: () => void;
  showModal: boolean;
  getSessions: () => any[];
  clearSessions: () => void;
  // Ambient Sound (9 Soundscapes)
  ambientType: AmbientSoundType;
  ambientVolume: number;
  setAmbientSound: (type: AmbientSoundType) => void;
  setAmbientVolume: (vol: number) => void;
  // Dual Audio Cross-Mixer
  musicVolume: number;
  setMusicVolume: (vol: number) => void;
  balanceRatio: number; // 0 (100% ambient) to 1 (100% music)
  applyMixPreset: (preset: MixPreset) => void;
  syncWithMusic: boolean;
  setSyncWithMusic: (sync: boolean) => void;
  // Minimalist Bedtime Night Clock
  isNightMode: boolean;
  setIsNightMode: (active: boolean) => void;
}

const DEFAULT: SleepTimerContextValue = {
  active: false,
  remainingMs: 0,
  totalDurationMs: 0,
  mode: "fade",
  fadeDurationMs: 60000,
  open: () => {},
  extendMinutes: () => {},
  cancel: () => {},
  openModal: () => {},
  closeModal: () => {},
  showModal: false,
  getSessions: () => [],
  clearSessions: () => {},
  ambientType: "none",
  ambientVolume: 0.5,
  setAmbientSound: () => {},
  setAmbientVolume: () => {},
  musicVolume: 1,
  setMusicVolume: () => {},
  balanceRatio: 0.5,
  applyMixPreset: () => {},
  syncWithMusic: true,
  setSyncWithMusic: () => {},
  isNightMode: false,
  setIsNightMode: () => {},
};

const SleepTimerContext = createContext<SleepTimerContextValue>(DEFAULT);

const STORAGE_KEY = "tvp_sleep_timer_v2";
const BC_NAME = "tvp_sleep_timer_v2";
const SESSIONS_KEY = "tvp_sleep_timer_sessions_v2";

export const SleepTimerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const dispatch = useAppDispatch();
  const reduxVolume = useAppSelector((s) => s.player.volume);
  const isPlaying = useAppSelector((s) => s.player.isPlaying);
  const activeQueueIds = useAppSelector((s) => s.player.activeQueueIds);
  const currentIndex = useAppSelector((s) => s.player.currentIndex);
  const currentTrackId = useAppSelector((s) => s.player.currentTrackId);

  const [active, setActive] = useState(false);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [totalDurationMs, setTotalDurationMs] = useState<number>(0);
  const [mode, setMode] = useState<SleepMode>("fade");
  const [fadeDurationMs, setFadeDurationMs] = useState<number>(60000);
  const [remainingMs, setRemainingMs] = useState(0);
  const [showModal, setShowModal] = useState(false);

  // Ambient sound state with persisted volume preference
  const [ambientType, setAmbientType] = useState<AmbientSoundType>("none");
  const [ambientVolume, setAmbientVolumeState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("tvp_ambient_volume");
      if (saved != null) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) return parsed;
      }
    } catch (e) {}
    return 0.5;
  });

  // Smart sync with music play/pause preference
  const [syncWithMusic, setSyncWithMusicState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("tvp_sleep_sync_music");
      if (saved !== null) return saved === "true";
    } catch (e) {}
    return true;
  });

  // Minimalist Night Clock state
  const [isNightMode, setIsNightMode] = useState(false);

  const origVolumeRef = useRef<number | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);
  const timeoutIdRef = useRef<number | null>(null);
  const fadeTimeoutRef = useRef<number | null>(null);
  const programmaticVolumeRef = useRef<number | null>(null);
  const isFadingRef = useRef(false);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const currentTrackIdRef = useRef<string | null>(currentTrackId);
  const prevTrackIdRef = useRef<string | null>(currentTrackId);
  const startedTrackIdRef = useRef<string | null>(null);
  const audioEndedHandlerRef = useRef<((ev?: Event) => void) | null>(null);

  useEffect(() => {
    currentTrackIdRef.current = currentTrackId;
  }, [currentTrackId]);

  // PLAYER KILL DETECTION & RECOVERY:
  // If player was active and is now stopped/cleared (currentTrackId becomes null),
  // immediately stop ambient sounds, exit night clock, clear sleep timer and restore original audio volume.
  useEffect(() => {
    const prevId = prevTrackIdRef.current;
    prevTrackIdRef.current = currentTrackId;

    if (prevId && !currentTrackId) {
      // 1. Dập tắt ngay lập tức toàn bộ sound effects
      ambientSoundEngine.stop();
      setAmbientType("none");

      // 2. Tắt màn hình đêm nếu đang mở
      setIsNightMode(false);

      // 3. Hủy bỏ hẹn giờ ngủ nếu đang chạy
      clearTimers();
      setActive(false);
      setEndTime(null);
      setTotalDurationMs(0);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      if (bcRef.current) bcRef.current.postMessage({ type: "cancel" });

      // 4. Khôi phục âm lượng nếu đang trong tiến trình fade
      if (origVolumeRef.current != null) {
        dispatch(setVolume(origVolumeRef.current));
        origVolumeRef.current = null;
      }
    }
  }, [currentTrackId, dispatch]);

  // Smart sync with music play/pause
  useEffect(() => {
    if (!syncWithMusic) return;
    if (ambientType === "none") return;

    if (isPlaying) {
      ambientSoundEngine.resume();
    } else {
      ambientSoundEngine.pause();
    }
  }, [isPlaying, syncWithMusic, ambientType]);

  // If user skips track while waiting for "after-track", cancel timer
  useEffect(() => {
    if (!active) return;
    if (mode !== "after-track") return;
    const started = startedTrackIdRef.current;
    if (
      started &&
      currentTrackIdRef.current &&
      started !== currentTrackIdRef.current
    ) {
      cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrackId]);

  // Dynamically update countdown when user seeks during "after-track" mode
  useEffect(() => {
    if (!active || mode !== "after-track") return;
    const audio = document.querySelector("audio");
    if (!audio) return;

    const syncAfterTrackRemaining = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        const remSec = Math.max(0, audio.duration - audio.currentTime);
        const remMs = remSec * 1000;
        const newEnd = Date.now() + remMs;
        setEndTime(newEnd);
        setRemainingMs(remMs);
      }
    };

    audio.addEventListener("seeked", syncAfterTrackRemaining);
    return () => {
      audio.removeEventListener("seeked", syncAfterTrackRemaining);
    };
  }, [active, mode]);

  // BroadcastChannel and Hydration
  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      try {
        bcRef.current = new BroadcastChannel(BC_NAME);
        bcRef.current.onmessage = (ev) => {
          const data = ev.data as any;
          if (!data || !data.type) return;
          if (data.type === "start") startFromState(data.state, false);
          if (data.type === "cancel") cancel(false);
        };
      } catch (e) {
        bcRef.current = null;
      }
    }

    // Hydrate from localStorage
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.endTime && parsed?.active && parsed.endTime > Date.now()) {
          startFromState(parsed, false);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch (e) {
      // ignore
    }

    return () => {
      if (bcRef.current) bcRef.current.close();
      clearTimers();
      ambientSoundEngine.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tick interval for remainingMs
  useEffect(() => {
    if (!active || !endTime) {
      setRemainingMs(0);
      return;
    }
    const tick = () => {
      const now = Date.now();
      const rem = Math.max(0, endTime - now);
      setRemainingMs(rem);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => clearInterval(id);
  }, [active, endTime]);

  const clearTimers = () => {
    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
    isFadingRef.current = false;
    programmaticVolumeRef.current = null;

    try {
      const audio = document.querySelector("audio");
      if (audio && audioEndedHandlerRef.current) {
        audio.removeEventListener("ended", audioEndedHandlerRef.current);
        audioEndedHandlerRef.current = null;
      }
    } catch (e) {
      // ignore
    }
  };

  const finalizeAction = useCallback(
    (actionMode: SleepMode) => {
      clearTimers();
      const orig = origVolumeRef.current;
      if (orig != null) {
        dispatch(setVolume(orig));
        origVolumeRef.current = null;
      }
      if (actionMode === "stop") {
        dispatch(stopPlaying());
      } else {
        dispatch(setIsPlaying(false));
      }

      // Stop ambient sound
      ambientSoundEngine.stop();
      setAmbientType("none");

      // complete session log
      try {
        const sid = sessionIdRef.current;
        if (sid) {
          const raw = localStorage.getItem(SESSIONS_KEY) || "[]";
          const arr = JSON.parse(raw);
          const idx = arr.findIndex((s: any) => s.id === sid);
          if (idx !== -1) {
            arr[idx] = {
              ...arr[idx],
              endedAt: Date.now(),
              completed: true,
              actionMode,
            };
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(arr));
          }
        }
      } catch (e) {
        // ignore
      }

      toast.success("Nhạc đã dừng. Chúc bạn ngủ ngon 🌙");
      setActive(false);
      setEndTime(null);
      setTotalDurationMs(0);
      setMode("fade");
      setFadeDurationMs(60000);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      if (bcRef.current) bcRef.current.postMessage({ type: "cancel" });
    },
    [dispatch],
  );

  /**
   * Exponential / Logarithmic Audio Fade-out Curve
   * Aligns with the Weber-Fechner law of human acoustic perception to prevent abrupt awakening.
   */
  const startFade = useCallback(
    (end: number, duration: number, actionMode: SleepMode) => {
      if (duration <= 0) {
        finalizeAction(actionMode);
        return;
      }

      const origVol =
        origVolumeRef.current ??
        (typeof reduxVolume === "number" ? reduxVolume : 1);
      origVolumeRef.current = origVol;
      const origAmbient = ambientVolume;
      isFadingRef.current = true;
      const total = Math.max(1, duration);
      const stepMs = 100;
      programmaticVolumeRef.current = origVol;

      fadeIntervalRef.current = window.setInterval(() => {
        const now = Date.now();
        const elapsed = Math.min(total, now - (end - total));
        const t = Math.max(0, Math.min(1, elapsed / total));
        // Exponential curve: drops very smoothly from 1 to 0
        const curve = Math.pow(1 - t, 2.2);
        const newVol = Math.max(0, origVol * curve);
        programmaticVolumeRef.current = newVol;
        dispatch(setVolume(newVol));

        // Co-fade ambient sound simultaneously!
        if (origAmbient > 0) {
          ambientSoundEngine.setVolume(origAmbient * curve);
        }
      }, stepMs);

      timeoutIdRef.current = window.setTimeout(
        () => {
          if (fadeIntervalRef.current) {
            clearInterval(fadeIntervalRef.current);
            fadeIntervalRef.current = null;
          }
          dispatch(setVolume(origVol));
          ambientSoundEngine.setVolume(origAmbient);
          finalizeAction(actionMode);
        },
        Math.max(0, end - Date.now()),
      );
    },
    [dispatch, finalizeAction, reduxVolume, ambientVolume],
  );

  const startFromState = (state: any, broadcast = true) => {
    clearTimers();
    setActive(true);
    setEndTime(state.endTime);
    setTotalDurationMs(state.totalDurationMs || (state.endTime - Date.now()));
    setMode(state.mode || "fade");
    setFadeDurationMs(state.fadeDurationMs ?? 60000);

    try {
      let sid = state.sessionId;
      if (!sid) {
        sid = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        state.sessionId = sid;
      }
      sessionIdRef.current = sid;

      const raw = localStorage.getItem(SESSIONS_KEY) || "[]";
      const arr = JSON.parse(raw);
      const exists = arr.find((s: any) => s.id === sid);
      if (!exists) {
        arr.push({
          id: sid,
          startedAt: Date.now(),
          plannedEnd: state.endTime,
          mode: state.mode,
          fadeDurationMs: state.fadeDurationMs ?? 60000,
        });
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(arr));
      }

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...state, active: true }),
      );
    } catch (e) {}

    if (broadcast && bcRef.current) {
      bcRef.current.postMessage({ type: "start", state });
    }

    const now = Date.now();
    const end = state.endTime;
    const chosenMode = state.mode;
    const fadeMs = state.fadeDurationMs ?? 60000;
    const finalDelay = Math.max(0, end - now);

    try {
      startedTrackIdRef.current = currentTrackIdRef.current;
    } catch (e) {
      startedTrackIdRef.current = null;
    }

    // Audio 'ended' handler for after-track and end-of-queue
    if (chosenMode === "after-track" || chosenMode === "end-of-queue") {
      try {
        const audio = document.querySelector("audio") as HTMLMediaElement | null;
        if (audio) {
          const handler = () => {
            if (chosenMode === "after-track") {
              if (
                startedTrackIdRef.current &&
                currentTrackIdRef.current === startedTrackIdRef.current
              ) {
                finalizeAction("after-track");
              }
            } else if (chosenMode === "end-of-queue") {
              const isLast = activeQueueIds.length === 0 || currentIndex >= activeQueueIds.length - 1;
              if (isLast) {
                finalizeAction("end-of-queue");
              }
            }
          };
          audioEndedHandlerRef.current = handler;
          audio.addEventListener("ended", handler);
        }
      } catch (e) {
        // ignore
      }
    }

    if (chosenMode === "fade") {
      const fadeStartDelay = Math.max(0, finalDelay - fadeMs);
      fadeTimeoutRef.current = window.setTimeout(() => {
        startFade(end, fadeMs, chosenMode);
      }, fadeStartDelay);
      timeoutIdRef.current = window.setTimeout(() => {
        if (!isFadingRef.current) finalizeAction(chosenMode);
      }, finalDelay);
    } else if (chosenMode === "pause" || chosenMode === "stop") {
      timeoutIdRef.current = window.setTimeout(
        () => finalizeAction(chosenMode),
        finalDelay,
      );
    }
    // Note: 'after-track' and 'end-of-queue' are handled by the audio 'ended' event listener,
    // so seeking within the track does NOT trigger an early timeout!
  };

  const start = useCallback(
    (
      minutes: number,
      opts?: { mode?: SleepMode; fadeDurationMs?: number; targetEndTime?: number },
    ) => {
      const chosenMode = opts?.mode ?? "fade";
      const fadeMs = opts?.fadeDurationMs ?? 60000;
      let durationMs = Math.max(0, Math.floor(minutes)) * 60000;

      if (opts?.targetEndTime) {
        durationMs = Math.max(0, opts.targetEndTime - Date.now());
      } else if (chosenMode === "after-track") {
        const audio = document.querySelector("audio");
        if (
          audio &&
          (audio as HTMLMediaElement).duration &&
          isFinite((audio as HTMLMediaElement).duration)
        ) {
          const rem = Math.max(
            0,
            (((audio as HTMLMediaElement).duration || 0) -
              ((audio as HTMLMediaElement).currentTime || 0)) *
              1000,
          );
          durationMs = rem || durationMs;
        }
      }

      const end = Date.now() + durationMs;
      const state = {
        active: true,
        endTime: end,
        totalDurationMs: durationMs,
        mode: chosenMode,
        fadeDurationMs: fadeMs,
      };

      startFromState(state, true);
      const minsDisplay = Math.round(durationMs / 60000);
      toast.success(
        minsDisplay > 0
          ? `Đã hẹn giờ ngủ — tự tắt sau ${minsDisplay} phút 🌙`
          : "Đã bật hẹn giờ ngủ 🌙"
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const extendMinutes = useCallback(
    (additionalMins: number) => {
      if (!active || !endTime) {
        start(additionalMins, { mode, fadeDurationMs });
        return;
      }
      const addMs = additionalMins * 60000;
      const newEnd = endTime + addMs;
      const newTotal = totalDurationMs + addMs;

      setEndTime(newEnd);
      setTotalDurationMs(newTotal);
      toast.success(`Đã gia hạn thêm ${additionalMins} phút 🌙`);

      const state = {
        active: true,
        endTime: newEnd,
        totalDurationMs: newTotal,
        mode,
        fadeDurationMs,
        sessionId: sessionIdRef.current,
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}

      if (bcRef.current) bcRef.current.postMessage({ type: "start", state });

      // Reschedule timers with new end timestamp
      clearTimers();
      const now = Date.now();
      const finalDelay = Math.max(0, newEnd - now);

      if (mode === "fade") {
        const fadeStartDelay = Math.max(0, finalDelay - fadeDurationMs);
        fadeTimeoutRef.current = window.setTimeout(() => {
          startFade(newEnd, fadeDurationMs, mode);
        }, fadeStartDelay);
        timeoutIdRef.current = window.setTimeout(() => {
          if (!isFadingRef.current) finalizeAction(mode);
        }, finalDelay);
      } else {
        timeoutIdRef.current = window.setTimeout(
          () => finalizeAction(mode),
          finalDelay,
        );
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, endTime, mode, fadeDurationMs, totalDurationMs, start],
  );

  const cancel = useCallback(
    (broadcast = true) => {
      clearTimers();
      const orig = origVolumeRef.current;
      if (orig != null) {
        dispatch(setVolume(orig));
        origVolumeRef.current = null;
      }
      setActive(false);
      setEndTime(null);
      setTotalDurationMs(0);
      setMode("fade");
      setFadeDurationMs(60000);

      ambientSoundEngine.stop();
      setAmbientType("none");

      try {
        const sid = sessionIdRef.current;
        if (sid) {
          const raw = localStorage.getItem(SESSIONS_KEY) || "[]";
          const arr = JSON.parse(raw);
          const idx = arr.findIndex((s: any) => s.id === sid);
          if (idx !== -1) {
            arr[idx] = { ...arr[idx], endedAt: Date.now(), cancelled: true };
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(arr));
          }
          sessionIdRef.current = null;
        }
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}

      toast("Đã hủy hẹn giờ ngủ");
      if (broadcast && bcRef.current) {
        bcRef.current.postMessage({ type: "cancel" });
      }
    },
    [dispatch],
  );

  // If user changes volume manually while we are fading, cancel fade to avoid fighting user
  const currentReduxVolume = useAppSelector((s) => s.player.volume);
  useEffect(() => {
    if (!isFadingRef.current) return;
    if (programmaticVolumeRef.current == null) return;
    if (
      Math.abs(
        (currentReduxVolume ?? 0) - (programmaticVolumeRef.current ?? 0),
      ) > 0.02
    ) {
      cancel();
    }
  }, [currentReduxVolume, cancel]);

  // Ambient sound setters
  const setAmbientSound = useCallback(
    (type: AmbientSoundType) => {
      setAmbientType(type);
      if (type === "none") {
        ambientSoundEngine.stop();
      } else {
        ambientSoundEngine.play(type, ambientVolume);
      }
    },
    [ambientVolume],
  );

  const setAmbientVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setAmbientVolumeState(clamped);
    ambientSoundEngine.setVolume(clamped);
    try {
      localStorage.setItem("tvp_ambient_volume", clamped.toString());
    } catch (e) {}
  }, []);

  const setMusicVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      dispatch(setVolume(clamped));
    },
    [dispatch],
  );

  const setSyncWithMusic = useCallback((sync: boolean) => {
    setSyncWithMusicState(sync);
    try {
      localStorage.setItem("tvp_sleep_sync_music", sync ? "true" : "false");
    } catch (e) {}
  }, []);

  const balanceRatio = useMemo(() => {
    const m = reduxVolume ?? 1;
    const a = ambientVolume;
    const sum = m + a;
    if (sum === 0) return 0.5;
    return m / sum;
  }, [reduxVolume, ambientVolume]);

  const applyMixPreset = useCallback(
    (preset: MixPreset) => {
      let targetMusic = 1;
      let targetAmbient = 0.5;
      let label = "";

      switch (preset) {
        case "music-heavy":
          targetMusic = 0.85;
          targetAmbient = 0.20;
          label = "Nhạc chủ đạo (85 / 20)";
          break;
        case "balanced":
          targetMusic = 0.50;
          targetAmbient = 0.50;
          label = "Hòa âm cân bằng (50 / 50)";
          break;
        case "ambient-heavy":
          targetMusic = 0.20;
          targetAmbient = 0.80;
          label = "Âm nền chủ đạo (20 / 80)";
          break;
        case "ambient-only":
          targetMusic = 0;
          targetAmbient = 0.80;
          label = "Chỉ âm thanh thiên nhiên ru ngủ";
          break;
      }

      dispatch(setVolume(targetMusic));
      setAmbientVolume(targetAmbient);

      if (preset === "ambient-only") {
        if (ambientType === "none") setAmbientSound("rain");
        dispatch(setIsPlaying(false));
      } else {
        if (ambientType === "none") setAmbientSound("rain");
        if (!isPlaying) dispatch(setIsPlaying(true));
      }

      toast.success(`Đã áp dụng: ${label}`);
    },
    [dispatch, ambientType, isPlaying, setAmbientVolume, setAmbientSound],
  );

  const value: SleepTimerContextValue = {
    active,
    remainingMs,
    totalDurationMs,
    mode,
    fadeDurationMs,
    open: start,
    extendMinutes,
    cancel: () => cancel(true),
    openModal: () => setShowModal(true),
    closeModal: () => setShowModal(false),
    showModal,
    getSessions: () => {
      try {
        const raw = localStorage.getItem(SESSIONS_KEY) || "[]";
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    },
    clearSessions: () => {
      try {
        localStorage.removeItem(SESSIONS_KEY);
      } catch (e) {}
    },
    ambientType,
    ambientVolume,
    setAmbientSound,
    setAmbientVolume,
    musicVolume: reduxVolume ?? 1,
    setMusicVolume,
    balanceRatio,
    applyMixPreset,
    syncWithMusic,
    setSyncWithMusic,
    isNightMode,
    setIsNightMode,
  };

  return (
    <SleepTimerContext.Provider value={value}>
      {children}
    </SleepTimerContext.Provider>
  );
};

export const useSleepTimer = () => useContext(SleepTimerContext);

export default SleepTimerProvider;
