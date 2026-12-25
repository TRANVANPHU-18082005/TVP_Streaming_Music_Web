import React, { useState, useEffect, useCallback, lazy, Suspense, useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import { acquireScrollLock } from "@/utils/scrollLock";
import {
  selectCurrentTrack,
  selectIsCurrentTrackReady,
  selectPlayer,
} from "@/features/player/slice/playerSlice";
import { useAudioPlayer } from "@/features/player/hooks/useAudioPlayer";
import { useKeyboardControls } from "@/features/player/hooks/useKeyboardControls";
import { useCrossTabSync } from "@/features/player/hooks/useCrossTabSync";
import { useTrackMetadataResolver } from "../hooks/useTrackMetadataResolver";
import { MiniPlayer } from "./MiniPlayer";
import { PlayerContext } from "../context/PlayerContext";
const FullPlayerLazy = lazy(() =>
  import("./FullPlayer").then((m) => ({ default: m.FullPlayer ?? m.default })),
);
import { useTrackListeners } from "../hooks/useTrackListeners";
import { useTrackAnalytics } from "@/features/analytics/hooks/useTrackAnalytics";

import FullPlayerSkeleton from "./FullPlayerSkeleton";
import { CLIENT_PATHS } from "@/config/paths";
import { useTour } from "@/features/onboarding";
import { NightClockOverlay } from "../sleepTimer/NightClockOverlay";

function FullPlayerShell({ children }: { children: React.ReactNode }) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      initial={{ y: "100%", opacity: 0.85 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: "100%", opacity: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={
        isPresent
          ? "fixed inset-0 z-[60]"
          : "fixed inset-0 z-[60] pointer-events-none [&_*]:pointer-events-none"
      }
    >
      {children}
    </motion.div>
  );
}

export function MusicPlayer() {
  // 1. Lấy trạng thái từ Store
  const currentTrack = useSelector(selectCurrentTrack);
  const isTrackReady = useSelector(selectIsCurrentTrackReady);
  const { isPlaying, duration } = useSelector(selectPlayer);
  const [isExpanded, setIsExpanded] = useState(false);
  const location = useLocation();
  const isMashupPage = location.pathname.includes("/mashups");
  const isRoomSession = /^\/rooms\/[^/]+$/.test(location.pathname);
  const isShortsFeedPage =
    location.pathname !== `/${CLIENT_PATHS.SHORTS_CREATE}` &&
    (location.pathname === `/${CLIENT_PATHS.SHORTS}` ||
      /^\/shorts\/[^/]+$/.test(location.pathname));
  const isHiddenPlayerPage =
    location.pathname === `/${CLIENT_PATHS.FOR_ME}` ||
    isShortsFeedPage ||
    isMashupPage ||
    isRoomSession;
  const shouldShowFullPlayer = isExpanded && Boolean(currentTrack) && !isHiddenPlayerPage;
  const prevPathnameRef = useRef(location.pathname);

  const handleExpand = useCallback(() => setIsExpanded(true), []);
  const handleCollapse = useCallback(() => setIsExpanded(false), []);

  // Onboarding Tour: Register imperative expander and collapser so tour steps can open/close FullPlayer
  const { registerPlayerExpander, registerPlayerCollapser } = useTour();
  useEffect(() => {
    const unregisterExpander = registerPlayerExpander(handleExpand);
    const unregisterCollapser = registerPlayerCollapser(handleCollapse);
    return () => {
      unregisterExpander();
      unregisterCollapser();
    };
  }, [registerPlayerExpander, registerPlayerCollapser, handleExpand, handleCollapse]);

  // 2. DATA RESOLVER: Đặt lên đầu để đảm bảo metadata luôn được xử lý nếu cache miss
  // Resolver này sẽ kích hoạt fetch nếu currentTrackId có nhưng metadata chưa có.
  useTrackMetadataResolver();

  // 3. AUDIO ENGINE: Vận hành dựa trên URL từ metadata
  const { audioRef, currentTime, seek, getCurrentTime, events } =
    useAudioPlayer();

  // 4. UTILITY HOOKS: Điều khiển và đồng bộ
  useKeyboardControls(seek, getCurrentTime);
  useCrossTabSync();

  // Tự động đếm lượt nghe khi track thay đổi và đang phát
  const listenCount = useTrackListeners(currentTrack?._id, isPlaying);
  useTrackAnalytics();

  useEffect(() => {
    if (!shouldShowFullPlayer) return;
    return acquireScrollLock("full-player", { lockTouchAction: true });
  }, [shouldShowFullPlayer]);

  useEffect(() => {
    if (isExpanded && (!currentTrack || isHiddenPlayerPage)) {
      setIsExpanded(false);
    }
  }, [isExpanded, currentTrack, isHiddenPlayerPage]);

  useEffect(() => {
    if (prevPathnameRef.current !== location.pathname) {
      prevPathnameRef.current = location.pathname;
      if (isExpanded) {
        setIsExpanded(false);
      }
    }
  }, [location.pathname, isExpanded]);

  // 5. Cung cấp imperative audio functions qua Context (tránh prop drilling)
  // getCurrentTime và seek đều là stable useCallback refs từ useAudioPlayer — safe để memoize với []
  const playerContextValue = useMemo(
    () => ({ getCurrentTime, seek }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Không render gì nếu chưa có metadata bài hiện tại
  // <audio> element vẫn cần tồn tại để giữ trạng thái playback
  // PlayerContext.Provider luôn bao bọc — đảm bảo ForMeProgressBar
  // nhận được seek/getCurrentTime ngay cả khi track metadata đang load.
  if (!currentTrack) {
    return (
      <PlayerContext.Provider value={playerContextValue}>
        <audio id="global-audio-player" ref={audioRef} {...events} preload="auto" />
      </PlayerContext.Provider>
    );
  }

  return (
    <PlayerContext.Provider value={playerContextValue}>
      {/*
        <audio> luôn được mount từ đầu, không bao giờ unmount.
        Nếu đặt trong điều kiện !currentTrack thì React sẽ unmount/remount
        → audio bị reset về 0, mất trạng thái buffer.
      */}
      <audio id="global-audio-player" ref={audioRef} {...events} preload="auto" />

      {/*
        MiniPlayer luôn render khi có track — không unmount khi mở FullPlayer.
        Ẩn bằng CSS (invisible/opacity-0) thay vì conditional render
        → tránh React phải teardown/rebuild DOM, giữ animation state.
        delay-200: đợi FullPlayer slide in xong mới ẩn hoàn toàn.
        Cũng ẩn trên trang /for-me (MiniPlayer được thay bằng ForMeProgressBar).
      */}
      <div
        className={
          isExpanded || isHiddenPlayerPage
            ? "invisible opacity-0 transition-opacity duration-500 delay-200"
            : "visible opacity-100"
        }
      >
        <AnimatePresence mode="wait">
          <MiniPlayer
            key="mini-player"
            isLoading={!isTrackReady}
            isPlaying={isPlaying}
            duration={duration}
            track={currentTrack}
            currentTime={currentTime}
            getCurrentTime={getCurrentTime}
            onSeek={seek}
            onExpand={handleExpand}
          />
        </AnimatePresence>
      </div>

      {/*
        FullPlayer chỉ mount khi isExpanded = true.
        AnimatePresence giữ component trong DOM đủ lâu để exit animation chạy xong
        trước khi React unmount thật sự.
      */}
      <AnimatePresence>
        {shouldShowFullPlayer && (
          <FullPlayerShell key="full-player-shell">
            <Suspense fallback={<FullPlayerSkeleton onCollapse={handleCollapse} />}>
              <FullPlayerLazy
                listenCount={listenCount}
                isPlaying={isPlaying}
                isLoading={!isTrackReady}
                track={currentTrack}
                duration={duration}
                onSeek={seek}
                getCurrentTime={getCurrentTime}
                onCollapse={handleCollapse}
              />
            </Suspense>
          </FullPlayerShell>
        )}
      </AnimatePresence>

      {/* Minimalist Night Clock Overlay (OLED Bedtime Clock) */}
      <NightClockOverlay />
    </PlayerContext.Provider>
  );
}

export default MusicPlayer;
