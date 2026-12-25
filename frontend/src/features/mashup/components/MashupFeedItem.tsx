import { IMashup } from "../types";
import { useMashupPlayer } from "../hooks/useMashupPlayer";
import { VideoMoodEngine } from "@/features/player/components/VideoMoodEngine";
import {
  Play,
  Loader2,
  ChevronRight,
  Share2,
  FileText,
  Wand2,
  Repeat,
  ChevronDown,
  Heart,
  MoreHorizontal,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { useNavigate } from "react-router-dom";
import { useCallback, useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useLongPress } from "@/hooks/useLongPress";
import {
  ActionButton,
  type ActionItem,
  CancelFooter,
  HandleBar,
  SheetBackdrop,
  SheetWrapper,
} from "@/app/context/sheetPrimitives";
import { MashupTransitionEffect } from "./MashupTransitionEffect";
import { CLIENT_PATHS } from "@/config/paths";
import { buildShareUrl, shareOrCopy } from "@/utils/share";
import { mashupApi } from "../api/mashupApi";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MashupFeedItemProps {
  mashup: IMashup;
  isActive: boolean;
  onEnd?: () => void;
  isAutoNext?: boolean;
  onToggleAutoNext?: () => void;
}

export const MashupFeedItem = ({
  mashup,
  isActive,
  onEnd,
  isAutoNext,
  onToggleAutoNext,
}: MashupFeedItemProps) => {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(mashup.likeCount || 0);

  useEffect(() => {
    setLikeCount(mashup.likeCount || 0);
  }, [mashup._id, mashup.likeCount]);

  const hasShorts = Boolean(mashup.shorts?.length);

  const {
    isPlaying,
    isLoading,
    segmentProgress,
    currentIndex,
    transitionState,
    activeTransitionType,
    autoplayBlocked,
    togglePlay,
    skipTo,
  } = useMashupPlayer(
    hasShorts ? mashup : null,
    isActive && hasShorts,
    undefined,
    onEnd,
  );

  const currentShort = mashup.shorts?.[currentIndex]?.short;
  const nextShort = mashup.shorts?.[currentIndex + 1]?.short;
  const fallbackCover =
    currentShort?.track?.coverImage ||
    mashup.coverImage ||
    mashup.shorts?.[0]?.short?.track?.coverImage;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const longPressTriggeredRef = useRef(false);
  const longPress = useLongPress(() => {
    longPressTriggeredRef.current = true;
    setIsDrawerOpen(true);
  }, 500);

  const handleNavigateDetail = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      navigate(`/mashups/${mashup._id}`);
    },
    [navigate, mashup._id],
  );

  const handleLike = useCallback(
    async (e?: React.MouseEvent) => {
      e?.stopPropagation();
      try {
        const res = await mashupApi.likeMashup(mashup._id);
        setLiked(Boolean(res.data?.liked));
        if (typeof res.data?.likeCount === "number") {
          setLikeCount(res.data.likeCount);
        }
      } catch {
        toast.error("Đăng nhập để thả tim Mashup");
      }
    },
    [mashup._id],
  );

  const handleShare = useCallback(
    async (e?: React.MouseEvent) => {
      e?.stopPropagation();
      const url = buildShareUrl(`/mashups/${mashup._id}`);
      const result = await shareOrCopy({ title: mashup.title, url });
      if (result !== "dismissed") {
        try {
          await mashupApi.shareMashup(mashup._id);
        } catch {
          /* ignore */
        }
      }
    },
    [mashup._id, mashup.title],
  );

  const actions = useMemo<ActionItem[]>(() => {
    const list: ActionItem[] = [
      {
        icon: FileText,
        label: "Chi tiết Mashup",
        onClick: () => {
          navigate(`/mashups/${mashup._id}`);
          setIsDrawerOpen(false);
        },
      },
    ];

    if (onToggleAutoNext) {
      list.push({
        icon: isAutoNext ? ChevronDown : Repeat,
        label: isAutoNext
          ? "Tự động lướt: Đang BẬT"
          : "Tự động lướt: Đang TẮT",
        onClick: () => {
          onToggleAutoNext();
          setIsDrawerOpen(false);
        },
      });
    }

    list.push(
      {
        icon: Wand2,
        label: "Tạo Mashup",
        onClick: () => {
          navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`);
          setIsDrawerOpen(false);
        },
      },
      {
        icon: Share2,
        label: "Chia sẻ",
        onClick: () => {
          void handleShare();
          setIsDrawerOpen(false);
        },
      },
    );
    return list;
  }, [mashup._id, isAutoNext, onToggleAutoNext, navigate, handleShare]);

  if (!hasShorts) {
    return (
      <div className="relative w-full h-full media-stage snap-start snap-always flex items-center justify-center p-6 text-center">
        <p className="text-sm text-media-fg-muted">
          Mashup này chưa có đoạn nhạc khả dụng.
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full media-stage snap-start snap-always overflow-hidden select-none"
      style={{ height: "100%" }}
      {...longPress}
      onClick={() => {
        if (longPressTriggeredRef.current) {
          longPressTriggeredRef.current = false;
          return;
        }
        togglePlay();
      }}
    >
      {/* Autoplay blocked prompt */}
      {isActive && autoplayBlocked && (
        <button
          type="button"
          className="absolute inset-0 z-40 flex items-center justify-center bg-media-bg/45"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
        >
          <span className="px-5 py-2.5 rounded-full bg-media-fg text-media-bg text-sm font-semibold shadow-floating">
            Chạm để bật tiếng
          </span>
        </button>
      )}

      {/* ── Background Media (Mood Video OR Blurred Cover Fallback) ───── */}
      <div className="absolute inset-0 z-0 bg-media-surface">
        {currentShort?.moodVideo?.videoUrl ? (
          <>
            {currentShort.moodVideo.thumbnailUrl && (
              <ImageWithFallback
                src={currentShort.moodVideo.thumbnailUrl}
                className="absolute inset-0 size-full object-cover"
              />
            )}
            <VideoMoodEngine
              src={currentShort.moodVideo.videoUrl}
              isPlaying={isActive && isPlaying}
              blur={0}
            />
          </>
        ) : (
          <>
            <ImageWithFallback
              src={fallbackCover}
              className="absolute inset-0 size-full object-cover scale-125 blur-3xl opacity-65"
            />
            <div className="absolute inset-0 flex items-center justify-center pb-24 pointer-events-none">
              <div className="size-44 sm:size-48 rounded-3xl overflow-hidden shadow-floating ring-1 ring-media-border/20 bg-media-surface">
                <ImageWithFallback
                  src={fallbackCover}
                  className={cn(
                    "size-full object-cover transition-transform duration-1000",
                    isPlaying && "scale-105",
                  )}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Single clean scrim */}
      <div className="absolute inset-0 z-10 bg-gradient-to-b from-media-bg/40 via-transparent to-media-bg/90 pointer-events-none" />

      {/* Transition Overlay (only fires briefly during track switch) */}
      <MashupTransitionEffect
        transitionState={transitionState}
        transitionType={activeTransitionType}
        nextTrackTitle={nextShort?.track?.title}
        nextTrackArtist={nextShort?.track?.artist?.name}
      />

      {/* ── Center Loading / Pause Indicator ─────────────────────────── */}
      <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
        <AnimatePresence mode="wait">
          {isLoading && isActive ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.15 }}
              className="size-16 rounded-full bg-media-bg/60 backdrop-blur-md flex items-center justify-center border border-media-border/15"
            >
              <Loader2 className="size-7 text-media-fg animate-spin" />
            </motion.div>
          ) : !isPlaying && isActive && !isLoading && !autoplayBlocked ? (
            <motion.div
              key="paused"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.15 }}
              className="size-18 rounded-full bg-media-bg/55 backdrop-blur-md flex items-center justify-center border border-media-border/15 shadow-floating"
            >
              <Play className="size-8 text-media-fg fill-media-fg ml-1" />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* ── Right Action Rail (3 clean buttons, matching /shorts) ────── */}
      <div
        className="absolute right-3 bottom-20 z-30 flex flex-col items-center gap-3.5"
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={(e) => void handleLike(e)}
            aria-label={liked ? "Bỏ thích mashup" : "Thích mashup"}
            aria-pressed={liked}
            className={cn(
              "size-10 rounded-full media-control flex items-center justify-center transition-transform active:scale-90",
              liked && "text-destructive border-destructive/40 bg-destructive/15",
            )}
          >
            <Heart className={cn("size-5", liked && "fill-current")} />
          </button>
          <span className="text-[10px] font-mono tabular-nums text-media-fg/90 drop-shadow-sm">
            {likeCount}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => void handleShare(e)}
          aria-label="Chia sẻ mashup"
          className="size-10 rounded-full media-control flex items-center justify-center text-media-fg transition-transform active:scale-90"
        >
          <Share2 className="size-5" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsDrawerOpen(true);
          }}
          aria-label="Thêm tùy chọn"
          className="size-10 rounded-full media-control flex items-center justify-center text-media-fg transition-transform active:scale-90"
        >
          <MoreHorizontal className="size-5" />
        </button>
      </div>

      {/* ── Bottom Info & Tappable Segmented Progress ────────────────── */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pointer-events-none">
        <div className="pr-14 space-y-1.5 pointer-events-auto">
          {/* Compact current-track pill + inline segment counter */}
          <div className="flex items-center gap-2 min-w-0">
            <AnimatePresence mode="wait">
              <motion.button
                key={currentIndex}
                type="button"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (currentShort?.track?._id) {
                    navigate(CLIENT_PATHS.TRACK_DETAIL(currentShort.track._id));
                  }
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="flex items-center gap-2 max-w-full min-w-0 media-control px-2.5 py-1 rounded-full"
              >
                <span
                  className={cn(
                    "size-5 rounded-full overflow-hidden shrink-0",
                    isPlaying && "animate-spin",
                  )}
                  style={isPlaying ? { animationDuration: "4s" } : undefined}
                >
                  <ImageWithFallback
                    src={currentShort?.track?.coverImage || fallbackCover}
                    className="size-full object-cover"
                  />
                </span>
                <span className="text-xs font-semibold text-media-fg truncate">
                  {currentShort?.track?.title || "—"}
                </span>
                {currentShort?.track?.artist?.name && (
                  <span className="text-[11px] text-media-fg-muted truncate shrink-0 max-w-[90px]">
                    · {currentShort.track.artist.name}
                  </span>
                )}
              </motion.button>
            </AnimatePresence>

            <span className="text-[11px] font-mono tabular-nums text-media-fg-muted shrink-0">
              {currentIndex + 1}/{mashup.shorts.length}
            </span>
          </div>

          {/* Mashup title (tap to open detail) */}
          <button
            type="button"
            onClick={handleNavigateDetail}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="flex items-center gap-1 text-left group max-w-full"
          >
            <h2 className="text-lg font-bold font-display text-media-fg truncate drop-shadow-md group-hover:text-primary transition-colors">
              {mashup.title}
            </h2>
            <ChevronRight className="size-4 text-media-fg-muted shrink-0 group-hover:text-primary transition-colors" />
          </button>

          {/* Optional concise description */}
          {mashup.description && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (mashup.description && mashup.description.length > 70) {
                  setIsDescExpanded((v) => !v);
                }
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className={mashup.description.length > 70 ? "cursor-pointer" : ""}
            >
              <p
                className={cn(
                  "text-[13px] text-media-fg/80 leading-relaxed whitespace-pre-wrap",
                  isDescExpanded
                    ? "max-h-[30vh] overflow-y-auto pr-2"
                    : "line-clamp-2",
                )}
                style={isDescExpanded ? { overscrollBehavior: "contain" } : undefined}
              >
                {mashup.description}
              </p>
              {mashup.description.length > 70 && (
                <span className="text-[11px] font-semibold text-media-fg hover:underline">
                  {isDescExpanded ? "Thu gọn" : "Xem thêm"}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Tappable Segmented Progress Bar */}
        <div
          className="flex gap-1.5 mt-3 pointer-events-auto"
          role="group"
          aria-label="Tiến độ các đoạn trong Mashup"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {mashup.shorts.map((_, i) => {
            const fill =
              i < currentIndex
                ? 100
                : i === currentIndex
                  ? segmentProgress
                  : 0;
            return (
              <button
                key={i}
                type="button"
                aria-label={`Chuyển đến đoạn ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  skipTo(i, true);
                }}
                className="flex-1 py-1.5 group"
              >
                <span className="block h-1 w-full bg-media-border/25 rounded-full overflow-hidden group-hover:h-1.5 transition-all">
                  <span
                    className="block h-full bg-primary rounded-full transition-[width] duration-100"
                    style={{ width: `${fill}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Action Menu Sheet ─────────────────────────────────────────── */}
      {createPortal(
        <>
          <AnimatePresence>
            {isDrawerOpen && (
              <SheetBackdrop
                key="backdrop"
                onClick={() => setIsDrawerOpen(false)}
                zIndex={100}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isDrawerOpen && (
              <SheetWrapper
                key="wrapper"
                ariaLabel={`Tùy chọn cho mashup ${mashup.title}`}
                zIndex={101}
                onClose={() => setIsDrawerOpen(false)}
              >
                <HandleBar />
                <div className="flex items-center gap-3 px-5 py-3 border-b border-border">
                  <ImageWithFallback
                    src={fallbackCover}
                    className="size-14 rounded-xl object-cover ring-1 ring-border shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {mashup.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {mashup.shorts.length} đoạn nhạc
                    </p>
                  </div>
                </div>
                <div className="py-2">
                  {actions.map((action) => (
                    <ActionButton key={action.label} {...action} />
                  ))}
                </div>
                <CancelFooter onClose={() => setIsDrawerOpen(false)} />
              </SheetWrapper>
            )}
          </AnimatePresence>
        </>,
        document.body,
      )}
    </div>
  );
};
