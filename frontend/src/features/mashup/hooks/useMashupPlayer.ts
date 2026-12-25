import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { IMashup, TransitionType } from "../types";
import {
  attachHighlightSource,
  isAutoplayBlocked,
  type HighlightAttachment,
} from "@/features/player/utils/highlightAudio";
import {
  acquirePlayback,
  bindPlaybackOwner,
  releasePlayback,
} from "@/features/player/utils/playbackSession";

export type TransitionState = "idle" | "transitioning";

export interface MashupPlayerState {
  isPlaying: boolean;
  isLoading: boolean;
  progress: number; // 0-100% overall mashup progress
  segmentProgress: number; // 0-100% progress within active short
  currentIndex: number;
  transitionState: TransitionState;
  activeTransitionType: TransitionType | null;
  analyserNode: AnalyserNode | null;
  autoplayBlocked: boolean;
}

/**
 * useMashupPlayer — DJ mashup playback engine
 *
 * Key fixes:
 * - Rebuilds audio graph strictly when `mashupKey` changes (not on cloned parent objects).
 * - Tracks `playingRef` independently from `shouldPlay` so manual play via `togglePlay()`
 *   or `skipTo(idx, true)` drives progress, hard-stop guards, and crossfade transitions.
 * - Guards cleared audio slots defensively in `stopAll()` and `skipTo()`.
 * - Resumes paused playback in-place without seeking back to segment start.
 * - Exposes `isLoading` while HLS manifest/segments are priming.
 */
export const useMashupPlayer = (
  mashup: IMashup | null,
  shouldPlay: boolean,
  onTransitionStart?: (
    fromIdx: number,
    toIdx: number,
    type: TransitionType,
  ) => void,
  onEnd?: () => void,
) => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audiosRef = useRef<Array<HTMLAudioElement | undefined>>([]);
  const gainNodesRef = useRef<Array<GainNode | undefined>>([]);
  const sourceNodesRef = useRef<Array<MediaElementAudioSourceNode | undefined>>([]);
  const filterNodesRef = useRef<Array<BiquadFilterNode | null>>([]);
  const playPromisesRef = useRef<Array<Promise<void> | null>>([]);
  const attachmentsRef = useRef<Array<HighlightAttachment | undefined>>([]);

  const mashupRef = useRef<IMashup | null>(mashup);
  mashupRef.current = mashup;

  const activeRef = useRef(shouldPlay);
  activeRef.current = shouldPlay;

  const prevShouldPlayRef = useRef(shouldPlay);
  const playingRef = useRef(false);
  const crossfadingRef = useRef(false);
  const rafRef = useRef<number>(0);
  const stutterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const effectTimersRef = useRef<Array<ReturnType<typeof setInterval>>>([]);

  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const onTransitionStartRef = useRef(onTransitionStart);
  onTransitionStartRef.current = onTransitionStart;
  const suspendSelfRef = useRef<() => void>(() => undefined);
  const syncWindowRef = useRef<(index: number) => void>(() => undefined);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [segmentProgress, setSegmentProgress] = useState(0);
  const [transitionState, setTransitionState] =
    useState<TransitionState>("idle");
  const [activeTransitionType, setActiveTransitionType] =
    useState<TransitionType | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  // Stable identity key: prevents rebuilding the audio graph on shallow object clones
  const mashupKey = useMemo(() => {
    if (!mashup) return "";
    const ids = (mashup.shorts ?? [])
      .map((s) => s?.short?._id ?? "")
      .join(",");
    return `${mashup._id}:${ids}`;
  }, [mashup]);

  const clearTimers = useCallback(() => {
    if (stutterTimerRef.current) {
      clearInterval(stutterTimerRef.current);
      stutterTimerRef.current = null;
    }
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    effectTimersRef.current.forEach((id) => clearInterval(id));
    effectTimersRef.current = [];
  }, []);

  // ── 1. Init AudioContext + AnalyserNode ─────────────────────────────────
  useEffect(() => {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    analyser.connect(ctx.destination);
    analyserRef.current = analyser;
    setAnalyserNode(analyser);

    return () => {
      playingRef.current = false;
      cancelAnimationFrame(rafRef.current);
      clearTimers();
      attachmentsRef.current.forEach((item) => item?.destroy());
      attachmentsRef.current = [];
      audiosRef.current.forEach((a) => {
        if (a) {
          a.pause();
          a.removeAttribute("src");
        }
      });
      audiosRef.current = [];
      if (ctx.state !== "closed") void ctx.close();
    };
  }, [clearTimers]);

  const releaseSlot = useCallback((idx: number) => {
    attachmentsRef.current[idx]?.destroy();
    const audio = audiosRef.current[idx];
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
    }
    try {
      sourceNodesRef.current[idx]?.disconnect();
    } catch {
      /* already disconnected */
    }
    try {
      filterNodesRef.current[idx]?.disconnect();
    } catch {
      /* already disconnected */
    }
    try {
      gainNodesRef.current[idx]?.disconnect();
    } catch {
      /* already disconnected */
    }
    attachmentsRef.current[idx] = undefined;
    audiosRef.current[idx] = undefined;
    gainNodesRef.current[idx] = undefined;
    sourceNodesRef.current[idx] = undefined;
    filterNodesRef.current[idx] = null;
    playPromisesRef.current[idx] = null;
  }, []);

  const ensureSlot = useCallback((idx: number) => {
    const currentMashup = mashupRef.current;
    const ctx = audioCtxRef.current;
    const analyser = analyserRef.current;
    if (!currentMashup || !ctx || !analyser) return;
    if (idx < 0 || idx >= currentMashup.shorts.length) return;
    if (audiosRef.current[idx] && attachmentsRef.current[idx]) return;

    const item = currentMashup.shorts[idx];
    if (!item?.short) return;

    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "auto";
    const src = item.short.track?.hlsUrl || item.short.track?.trackUrl || "";
    const attachment: HighlightAttachment = src
      ? attachHighlightSource(audio, src)
      : {
          whenReady: Promise.resolve(),
          prime: async () => undefined,
          suspend: () => audio.pause(),
          destroy: () => audio.pause(),
        };

    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 22050;

    let source: MediaElementAudioSourceNode;
    try {
      source = ctx.createMediaElementSource(audio);
    } catch (err) {
      attachment.destroy();
      console.warn("[MashupPlayer] audio source:", err);
      return;
    }

    source.connect(filter);
    filter.connect(gain);
    gain.connect(analyser);

    audiosRef.current[idx] = audio;
    gainNodesRef.current[idx] = gain;
    sourceNodesRef.current[idx] = source;
    filterNodesRef.current[idx] = filter;
    attachmentsRef.current[idx] = attachment;
    playPromisesRef.current[idx] = null;
  }, []);

  const syncWindow = useCallback(
    (index: number) => {
      const currentMashup = mashupRef.current;
      if (!currentMashup) return;
      const keep = new Set([index, index + 1]);
      const limit = Math.max(
        currentMashup.shorts.length,
        audiosRef.current.length,
      );
      for (let i = 0; i < limit; i += 1) {
        if (!keep.has(i) && (audiosRef.current[i] || attachmentsRef.current[i])) {
          releaseSlot(i);
        }
      }
      ensureSlot(index);
      ensureSlot(index + 1);
    },
    [ensureSlot, releaseSlot],
  );

  syncWindowRef.current = syncWindow;

  // ── 2. Rebuild audio graph strictly when `mashupKey` changes ────────────
  useEffect(() => {
    if (!mashupKey || !audioCtxRef.current || !analyserRef.current) return;

    playingRef.current = false;
    cancelAnimationFrame(rafRef.current);
    clearTimers();
    attachmentsRef.current.forEach((item) => item?.destroy());
    sourceNodesRef.current.forEach((node) => {
      try {
        node?.disconnect();
      } catch {
        /* already disconnected */
      }
    });
    attachmentsRef.current = [];
    audiosRef.current = [];
    gainNodesRef.current = [];
    sourceNodesRef.current = [];
    filterNodesRef.current = [];
    playPromisesRef.current = [];
    crossfadingRef.current = false;
    syncWindowRef.current(0);

    setCurrentIndex(0);
    currentIndexRef.current = 0;
    setProgress(0);
    setSegmentProgress(0);
    setIsPlaying(false);
    setIsLoading(false);
    setAutoplayBlocked(false);
    setTransitionState("idle");
    setActiveTransitionType(null);
  }, [mashupKey, clearTimers]);

  // Pre-warm next track slot
  useEffect(() => {
    const currentMashup = mashupRef.current;
    if (!currentMashup) return;
    syncWindowRef.current(currentIndex);
    const next = currentMashup.shorts[currentIndex + 1];
    if (!next?.short) return;
    void attachmentsRef.current[currentIndex + 1]?.prime(
      next.trimStart ?? next.short.startTime ?? 0,
    );
  }, [currentIndex, mashupKey]);

  // Global playback owner binding (stops other players when mashup starts)
  useEffect(() => {
    const suspend = () => {
      playingRef.current = false;
      cancelAnimationFrame(rafRef.current);
      clearTimers();
      audiosRef.current.forEach((audio) => audio?.pause());
      attachmentsRef.current.forEach((item) => item?.suspend());
      setIsPlaying(false);
      setIsLoading(false);
    };
    suspendSelfRef.current = suspend;
    return bindPlaybackOwner("mashup", suspend);
  }, [clearTimers]);

  // ── 3. DJ Crossfade / Effect transitions ────────────────────────────────
  const scheduleCrossfade = useCallback(
    (
      fromIdx: number,
      toIdx: number,
      durationMs: number,
      type: TransitionType,
    ) => {
      const currentMashup = mashupRef.current;
      if (!audioCtxRef.current || !currentMashup) return;
      if (toIdx >= currentMashup.shorts.length) {
        playingRef.current = false;
        setIsPlaying(false);
        setIsLoading(false);
        setProgress(100);
        setSegmentProgress(100);
        setTransitionState("idle");
        setActiveTransitionType(null);
        crossfadingRef.current = false;
        releasePlayback("mashup", suspendSelfRef.current);
        return;
      }

      syncWindowRef.current(fromIdx);
      const fromGain = gainNodesRef.current[fromIdx];
      const toGain = gainNodesRef.current[toIdx];
      const fromFilter = filterNodesRef.current[fromIdx];
      const toFilter = filterNodesRef.current[toIdx];
      const toAudio = audiosRef.current[toIdx];
      const toItem = currentMashup.shorts[toIdx];
      if (!fromGain || !toGain || !toAudio || !toItem?.short) {
        crossfadingRef.current = false;
        return;
      }
      const targetGain = toItem.volume ?? 1;

      setTransitionState("transitioning");
      setActiveTransitionType(type);
      onTransitionStartRef.current?.(fromIdx, toIdx, type);

      void (async () => {
        try {
          await attachmentsRef.current[toIdx]?.prime(
            toItem.trimStart ?? toItem.short.startTime ?? 0,
          );
        } catch {
          /* continue so transition does not stall */
        }
        if (!playingRef.current || !audioCtxRef.current) {
          crossfadingRef.current = false;
          setTransitionState("idle");
          setActiveTransitionType(null);
          return;
        }
        const ctx = audioCtxRef.current;
        const now = ctx.currentTime;
        const fadeSec = Math.max(0.1, durationMs / 1000);

        const doFinish = () => {
          audiosRef.current[fromIdx]?.pause();
          const fGain = gainNodesRef.current[fromIdx];
          if (fGain) fGain.gain.value = 0;
          const fFilter = filterNodesRef.current[fromIdx];
          if (fFilter) fFilter.frequency.value = 22050;
          currentIndexRef.current = toIdx;
          setCurrentIndex(toIdx);
          setSegmentProgress(0);
          setTransitionState("idle");
          setActiveTransitionType(null);
          crossfadingRef.current = false;
        };

        switch (type) {
          case "cut": {
            audiosRef.current[fromIdx]?.pause();
            fromGain.gain.setValueAtTime(0, now);
            toGain.gain.setValueAtTime(targetGain, now);
            playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
            transitionTimerRef.current = setTimeout(doFinish, 50);
            break;
          }

          case "echo-out": {
            let echoCount = 0;
            const maxEchoes = 5;
            const echoId = setInterval(() => {
              echoCount++;
              const echoGain = Math.max(0, 1 - echoCount / maxEchoes);
              fromGain.gain.setValueAtTime(echoGain * 0.5, ctx.currentTime);
              setTimeout(
                () => fromGain.gain.setValueAtTime(echoGain, ctx.currentTime + 0.02),
                30,
              );
              if (echoCount >= maxEchoes) clearInterval(echoId);
            }, durationMs / maxEchoes);
            effectTimersRef.current.push(echoId);
            fromGain.gain.setValueAtTime(fromGain.gain.value, now);
            fromGain.gain.linearRampToValueAtTime(0, now + fadeSec);
            toGain.gain.setValueAtTime(0, now + fadeSec * 0.5);
            toGain.gain.linearRampToValueAtTime(targetGain, now + fadeSec);
            playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
            transitionTimerRef.current = setTimeout(doFinish, durationMs);
            break;
          }

          case "filter-sweep": {
            if (fromFilter) {
              fromFilter.frequency.setValueAtTime(22050, now);
              fromFilter.frequency.linearRampToValueAtTime(200, now + fadeSec * 0.6);
            }
            fromGain.gain.setValueAtTime(fromGain.gain.value, now);
            fromGain.gain.linearRampToValueAtTime(0, now + fadeSec * 0.7);
            if (toFilter) {
              toFilter.frequency.setValueAtTime(200, now + fadeSec * 0.5);
              toFilter.frequency.linearRampToValueAtTime(22050, now + fadeSec);
            }
            toGain.gain.setValueAtTime(0, now + fadeSec * 0.5);
            toGain.gain.linearRampToValueAtTime(targetGain, now + fadeSec);
            playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
            transitionTimerRef.current = setTimeout(doFinish, durationMs);
            break;
          }

          case "stutter": {
            let stutterCount = 0;
            const totalStutters = 8;
            const stutterInterval = Math.max(40, durationMs / totalStutters);
            stutterTimerRef.current = setInterval(() => {
              stutterCount++;
              const isOn = stutterCount % 2 === 0;
              fromGain.gain.setValueAtTime(isOn ? 1 : 0, ctx.currentTime);
              if (stutterCount >= totalStutters) {
                if (stutterTimerRef.current) {
                  clearInterval(stutterTimerRef.current);
                  stutterTimerRef.current = null;
                }
                fromGain.gain.setValueAtTime(0, ctx.currentTime);
                toGain.gain.setValueAtTime(targetGain, ctx.currentTime);
                playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
                doFinish();
              }
            }, stutterInterval);
            break;
          }

          case "build-drop": {
            if (fromFilter) {
              fromFilter.frequency.setValueAtTime(22050, now);
              fromFilter.frequency.linearRampToValueAtTime(100, now + fadeSec * 0.8);
            }
            fromGain.gain.setValueAtTime(fromGain.gain.value, now);
            fromGain.gain.linearRampToValueAtTime(0, now + fadeSec * 0.85);
            toGain.gain.setValueAtTime(0, now + fadeSec * 0.85);
            toGain.gain.linearRampToValueAtTime(targetGain, now + fadeSec);
            playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
            transitionTimerRef.current = setTimeout(doFinish, durationMs);
            break;
          }

          case "vinyl-scratch": {
            let scratchCount = 0;
            const scratchSteps = 6;
            const scratchInt = Math.max(40, (durationMs * 0.4) / scratchSteps);
            const scratchId = setInterval(() => {
              scratchCount++;
              fromGain.gain.setValueAtTime(
                scratchCount % 2 === 0 ? 0.8 : 0.2,
                ctx.currentTime,
              );
              if (scratchCount >= scratchSteps) {
                clearInterval(scratchId);
                fromGain.gain.setValueAtTime(0, ctx.currentTime);
                toGain.gain.setValueAtTime(targetGain, ctx.currentTime);
                playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
                doFinish();
              }
            }, scratchInt);
            effectTimersRef.current.push(scratchId);
            break;
          }

          case "beatmatch":
          case "crossfade":
          default: {
            fromGain.gain.setValueAtTime(fromGain.gain.value, now);
            fromGain.gain.linearRampToValueAtTime(0, now + fadeSec);
            toGain.gain.setValueAtTime(0, now);
            toGain.gain.linearRampToValueAtTime(targetGain, now + fadeSec);
            playPromisesRef.current[toIdx] = toAudio.play().catch(() => {});
            transitionTimerRef.current = setTimeout(doFinish, durationMs);
            break;
          }
        }
      })();
    },
    [],
  );

  // ── 4. RAF progress updater + crossfade trigger ─────────────────────────
  useEffect(() => {
    const currentMashup = mashupRef.current;
    if (!currentMashup || !isPlaying) return;

    const totalDur = currentMashup.shorts.reduce((acc, s) => {
      if (!s?.short) return acc;
      return (
        acc +
        Math.max(
          0,
          (s.trimEnd ?? s.short.endTime ?? 0) -
            (s.trimStart ?? s.short.startTime ?? 0),
        )
      );
    }, 0);

    const cumulativeDurs: number[] = [];
    let acc = 0;
    for (const s of currentMashup.shorts) {
      cumulativeDurs.push(acc);
      if (s?.short) {
        acc += Math.max(
          0,
          (s.trimEnd ?? s.short.endTime ?? 0) -
            (s.trimStart ?? s.short.startTime ?? 0),
        );
      }
    }

    let lastProgressUpdate = 0;

    const tick = () => {
      if (!playingRef.current) return;

      const idx = currentIndexRef.current;
      const m = mashupRef.current;
      const audio = audiosRef.current[idx];
      const item = m?.shorts[idx];
      if (!m || !audio || !item?.short) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const start = item.trimStart ?? item.short.startTime ?? 0;
      const end = item.trimEnd ?? item.short.endTime ?? audio.duration ?? 0;
      const dur = end - start;

      // Hard stop / end-of-segment check
      if (end > 0 && audio.currentTime >= end) {
        if (!crossfadingRef.current && idx < m.shorts.length - 1) {
          crossfadingRef.current = true;
          scheduleCrossfade(
            idx,
            idx + 1,
            item.transitionDuration ?? 2000,
            item.transitionType ?? "crossfade",
          );
        } else if (idx === m.shorts.length - 1) {
          audio.pause();
          playingRef.current = false;
          setIsPlaying(false);
          setIsLoading(false);
          setProgress(100);
          setSegmentProgress(100);
          setTransitionState("idle");
          setActiveTransitionType(null);
          releasePlayback("mashup", suspendSelfRef.current);
          onEndRef.current?.();
          return;
        }
      }

      const nowMs = performance.now();
      if (nowMs - lastProgressUpdate > 80) {
        lastProgressUpdate = nowMs;
        const clampedSegTime = Math.max(0, audio.currentTime - start);
        const segPct =
          dur > 0 ? Math.max(0, Math.min(100, (clampedSegTime / dur) * 100)) : 0;
        const elapsed = (cumulativeDurs[idx] ?? 0) + clampedSegTime;
        const newProgress =
          totalDur > 0
            ? Math.max(0, Math.min(100, (elapsed / totalDur) * 100))
            : segPct;

        setSegmentProgress((p) => (Math.abs(p - segPct) > 0.2 ? segPct : p));
        setProgress((p) => (Math.abs(p - newProgress) > 0.1 ? newProgress : p));
      }

      // Trigger transition shortly before segment end
      const fadeDur = item.transitionDuration ?? 2000;
      const remaining = end - audio.currentTime;
      if (
        end > 0 &&
        remaining <= fadeDur / 1000 + 0.1 &&
        !crossfadingRef.current &&
        idx < m.shorts.length - 1
      ) {
        crossfadingRef.current = true;
        scheduleCrossfade(
          idx,
          idx + 1,
          fadeDur,
          item.transitionType ?? "crossfade",
        );
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    lastProgressUpdate = performance.now();
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying, mashupKey, scheduleCrossfade]);

  // ── 5. Activate / Deactivate (`shouldPlay` prop for feed auto-play) ─────
  useEffect(() => {
    const prevShouldPlay = prevShouldPlayRef.current;
    prevShouldPlayRef.current = shouldPlay;

    const currentMashup = mashupRef.current;
    const ctx = audioCtxRef.current;
    if (!currentMashup || !ctx) return;

    if (shouldPlay) {
      syncWindowRef.current(currentIndexRef.current);
      const idx = currentIndexRef.current;
      const audio = audiosRef.current[idx];
      const item = currentMashup.shorts[idx];
      const attachment = attachmentsRef.current[idx];
      if (!audio || !item?.short || !attachment) return;

      playingRef.current = true;
      setIsLoading(true);
      acquirePlayback("mashup", suspendSelfRef.current);
      if (ctx.state === "suspended") void ctx.resume();

      let cancelled = false;
      void (async () => {
        try {
          await attachment.prime(item.trimStart ?? item.short.startTime ?? 0);
          if (cancelled || !activeRef.current || !playingRef.current) return;
          const g = gainNodesRef.current[idx];
          if (g) g.gain.value = item.volume ?? 1;
          const pending = audio.play();
          playPromisesRef.current[idx] = pending;
          await pending;
          if (cancelled || !activeRef.current || !playingRef.current) {
            audio.pause();
            return;
          }
          setAutoplayBlocked(false);
          setIsLoading(false);
          setIsPlaying(true);

          const nextIdx = idx + 1;
          const nextItem = currentMashup.shorts[nextIdx];
          if (nextItem?.short && attachmentsRef.current[nextIdx]) {
            void attachmentsRef.current[nextIdx]?.prime(
              nextItem.trimStart ?? nextItem.short.startTime ?? 0,
            );
          }
        } catch (err) {
          playingRef.current = false;
          setIsPlaying(false);
          setIsLoading(false);
          if (isAutoplayBlocked(err)) setAutoplayBlocked(true);
          else if (!(err instanceof DOMException && err.name === "AbortError")) {
            console.warn("[MashupPlayer] play error:", err);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    // Only reset/stop when `shouldPlay` transitioned true -> false
    if (prevShouldPlay && !shouldPlay) {
      const stopAll = () => {
        playingRef.current = false;
        clearTimers();
        audiosRef.current.forEach((a, i) => {
          if (!a) return;
          a.pause();
          const g = gainNodesRef.current[i];
          if (g) g.gain.value = 0;
          const item = currentMashup.shorts[i];
          if (item?.short) {
            try {
              a.currentTime = item.trimStart ?? item.short.startTime ?? 0;
            } catch {
              /* media metadata not ready */
            }
          }
          const f = filterNodesRef.current[i];
          if (f) f.frequency.value = 22050;
        });
        playPromisesRef.current = playPromisesRef.current.map(() => null);
        crossfadingRef.current = false;
        setIsPlaying(false);
        setIsLoading(false);
        setCurrentIndex(0);
        currentIndexRef.current = 0;
        setProgress(0);
        setSegmentProgress(0);
        setTransitionState("idle");
        setActiveTransitionType(null);
        cancelAnimationFrame(rafRef.current);
        releasePlayback("mashup", suspendSelfRef.current);
      };

      const pending = playPromisesRef.current.filter(Boolean);
      if (pending.length > 0) {
        void Promise.allSettled(pending).then(stopAll);
      } else {
        stopAll();
      }
    }
  }, [shouldPlay, mashupKey, clearTimers]);

  // ── 6. togglePlay (supports in-place pause & resume) ────────────────────
  const togglePlay = useCallback(() => {
    const currentMashup = mashupRef.current;
    const ctx = audioCtxRef.current;
    if (!currentMashup || !ctx) return;

    if (isPlaying || playingRef.current) {
      playingRef.current = false;
      clearTimers();
      audiosRef.current.forEach((a) => a?.pause());
      setIsPlaying(false);
      setIsLoading(false);
      releasePlayback("mashup", suspendSelfRef.current);
      return;
    }

    const idx = currentIndexRef.current;
    syncWindowRef.current(idx);
    const audio = audiosRef.current[idx];
    const item = currentMashup.shorts[idx];
    const attachment = attachmentsRef.current[idx];
    if (!audio || !item?.short || !attachment) return;

    setAutoplayBlocked(false);
    setIsLoading(true);
    playingRef.current = true;
    acquirePlayback("mashup", suspendSelfRef.current);
    // Resume AudioContext synchronously inside the user gesture
    if (ctx.state === "suspended") void ctx.resume();

    const start = item.trimStart ?? item.short.startTime ?? 0;
    const end = item.trimEnd ?? item.short.endTime ?? 0;
    const canResumeInPlace =
      audio.readyState >= 2 &&
      audio.currentTime >= start &&
      (end <= start || audio.currentTime < end - 0.5);

    void (async () => {
      try {
        if (!canResumeInPlace) {
          await attachment.prime(start);
        }
        if (!playingRef.current) {
          setIsLoading(false);
          return;
        }
        const g = gainNodesRef.current[idx];
        if (g) g.gain.value = item.volume ?? 1;
        const pending = audio.play();
        playPromisesRef.current[idx] = pending;
        await pending;
        if (!playingRef.current) {
          audio.pause();
          setIsLoading(false);
          return;
        }
        setAutoplayBlocked(false);
        setIsLoading(false);
        setIsPlaying(true);
      } catch (err) {
        playingRef.current = false;
        setIsPlaying(false);
        setIsLoading(false);
        if (isAutoplayBlocked(err)) setAutoplayBlocked(true);
        else if (!(err instanceof DOMException && err.name === "AbortError")) {
          console.warn("[MashupPlayer] togglePlay error:", err);
        }
      }
    })();
  }, [isPlaying, clearTimers]);

  // ── 7. skipTo (supports explicit autoPlay) ──────────────────────────────
  const skipTo = useCallback(
    (idx: number, autoPlay?: boolean) => {
      const currentMashup = mashupRef.current;
      const ctx = audioCtxRef.current;
      if (!currentMashup || !ctx) return;
      if (idx < 0 || idx >= currentMashup.shorts.length) return;

      const shouldStart = autoPlay ?? (isPlaying || playingRef.current);

      clearTimers();
      audiosRef.current.forEach((a, i) => {
        a?.pause();
        const g = gainNodesRef.current[i];
        if (g) g.gain.value = 0;
        const f = filterNodesRef.current[i];
        if (f) f.frequency.value = 22050;
      });
      crossfadingRef.current = false;
      setTransitionState("idle");
      setActiveTransitionType(null);

      syncWindowRef.current(idx);
      currentIndexRef.current = idx;
      setCurrentIndex(idx);
      setSegmentProgress(0);

      // Compute starting overall progress % for immediate UI feedback
      const totalDur = currentMashup.shorts.reduce((acc, s) => {
        if (!s?.short) return acc;
        return (
          acc +
          Math.max(
            0,
            (s.trimEnd ?? s.short.endTime ?? 0) -
              (s.trimStart ?? s.short.startTime ?? 0),
          )
        );
      }, 0);
      let elapsedBefore = 0;
      for (let i = 0; i < idx; i++) {
        const s = currentMashup.shorts[i];
        if (s?.short) {
          elapsedBefore += Math.max(
            0,
            (s.trimEnd ?? s.short.endTime ?? 0) -
              (s.trimStart ?? s.short.startTime ?? 0),
          );
        }
      }
      setProgress(totalDur > 0 ? Math.min(100, (elapsedBefore / totalDur) * 100) : 0);

      const audio = audiosRef.current[idx];
      const item = currentMashup.shorts[idx];
      const attachment = attachmentsRef.current[idx];
      if (!audio || !item?.short || !attachment) return;

      if (shouldStart) {
        playingRef.current = true;
        setIsLoading(true);
        setAutoplayBlocked(false);
        acquirePlayback("mashup", suspendSelfRef.current);
        if (ctx.state === "suspended") void ctx.resume();
      } else {
        playingRef.current = false;
        setIsPlaying(false);
        setIsLoading(false);
      }

      void (async () => {
        try {
          await attachment.prime(item.trimStart ?? item.short.startTime ?? 0);
        } catch {
          /* best-effort seek */
        }
        const g = gainNodesRef.current[idx];
        if (g) g.gain.value = item.volume ?? 1;
        if (shouldStart && playingRef.current) {
          try {
            const pending = audio.play();
            playPromisesRef.current[idx] = pending;
            await pending;
            if (!playingRef.current) {
              audio.pause();
              setIsLoading(false);
              return;
            }
            setIsLoading(false);
            setIsPlaying(true);
          } catch (err) {
            playingRef.current = false;
            setIsPlaying(false);
            setIsLoading(false);
            if (isAutoplayBlocked(err)) setAutoplayBlocked(true);
          }
        }
      })();
    },
    [isPlaying, clearTimers],
  );

  return {
    isPlaying,
    isLoading,
    progress,
    segmentProgress,
    currentIndex,
    transitionState,
    activeTransitionType,
    analyserNode,
    autoplayBlocked,
    togglePlay,
    skipTo,
  };
};
