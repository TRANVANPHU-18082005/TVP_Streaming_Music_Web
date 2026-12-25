import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Clock,
  Disc3,
  Edit2,
  ExternalLink,
  Heart,
  Layers,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Plus,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { PremiumMusicVisualizer } from "@/components/MusicVisualizer";
import { VideoMoodEngine } from "@/features/player/components/VideoMoodEngine";
import { selectPlayer, setIsPlaying } from "@/features/player/slice/playerSlice";
import { useAppSelector } from "@/store/hooks";
import { CLIENT_PATHS } from "@/config/paths";
import { buildShareUrl, shareOrCopy } from "@/utils/share";
import { cn } from "@/lib/utils";
import { mashupApi } from "../api/mashupApi";
import { useMashupDetail } from "../hooks/useMashups";
import { useMashupPlayer } from "../hooks/useMashupPlayer";
import { MashupWaveformBar } from "../components/MashupWaveformBar";
import { MashupTransitionEffect } from "../components/MashupTransitionEffect";
import {
  TRANSITION_META,
  calcMashupDuration,
  formatMashupDuration,
  getMashupCreatorName,
  getShortTrackArtistName,
  type IMashup,
} from "../types";

export const MashupDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const player = useSelector(selectPlayer);
  const currentUser = useAppSelector((s) => s.auth.user);

  useEffect(() => {
    if (player.isPlaying) dispatch(setIsPlaying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data, isLoading, isError, error, refetch } = useMashupDetail(id || "");
  const mashup = data?.data;

  // Stable memoized mashup object so useMashupPlayer never rebuilds on state changes
  const validShorts = useMemo(
    () => (mashup?.shorts ?? []).filter((s) => Boolean(s?.short)),
    [mashup?.shorts],
  );

  const playableMashup = useMemo<IMashup | null>(() => {
    if (!mashup || validShorts.length === 0) return null;
    return { ...mashup, shorts: validShorts };
  }, [mashup, validShorts]);

  const {
    isPlaying,
    isLoading: isAudioLoading,
    progress,
    segmentProgress,
    currentIndex,
    transitionState,
    activeTransitionType,
    analyserNode,
    autoplayBlocked,
    togglePlay,
    skipTo,
  } = useMashupPlayer(playableMashup, false);

  const activeRowRef = useRef<HTMLDivElement | null>(null);
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);

  useEffect(() => {
    if (mashup) {
      setLikeCount(mashup.likeCount || 0);
    }
  }, [mashup]);

  useEffect(() => {
    if (isPlaying && activeRowRef.current) {
      activeRowRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [currentIndex, isPlaying]);

  const handleLike = useCallback(async () => {
    if (!mashup) return;
    try {
      const result = await mashupApi.likeMashup(mashup._id);
      setLiked(Boolean(result.data?.liked));
      if (typeof result.data?.likeCount === "number") {
        setLikeCount(result.data.likeCount);
      }
    } catch {
      toast.error("Đăng nhập để thả tim Mashup");
    }
  }, [mashup]);

  const handleShare = useCallback(async () => {
    if (!mashup) return;
    try {
      const result = await shareOrCopy({
        title: mashup.title,
        url: buildShareUrl(`/mashups/${mashup._id}`),
      });
      if (result !== "dismissed") {
        await mashupApi.shareMashup(mashup._id);
      }
    } catch {
      /* ignore */
    }
  }, [mashup]);

  if (isLoading) {
    return (
      <div className="w-full min-h-[70vh] bg-background flex flex-col items-center justify-center gap-4">
        <PremiumMusicVisualizer active={true} />
        <p className="text-muted-foreground font-display text-sm tracking-wide animate-pulse">
          Đang tải Mashup...
        </p>
      </div>
    );
  }

  if (isError || !mashup) {
    return (
      <div className="w-full min-h-[70vh] bg-background flex flex-col items-center justify-center gap-4 px-6">
        <QueryErrorResult
          error={error}
          missing={!mashup}
          onRetry={() => void refetch()}
          onBack={() => navigate(`/${CLIENT_PATHS.MASHUPS_FEED}`)}
          notFound={{
            title: "Không tìm thấy Mashup.",
            description: "Mashup này không tồn tại hoặc đã bị xóa.",
          }}
        />
      </div>
    );
  }

  const ownerId =
    typeof mashup.createdBy === "object"
      ? mashup.createdBy?._id
      : mashup.createdBy;
  const canEdit = Boolean(
    currentUser &&
      (currentUser.role === "admin" ||
        (ownerId && String(ownerId) === String(currentUser._id))),
  );

  const currentShort = validShorts[currentIndex]?.short;
  const nextShort = validShorts[currentIndex + 1]?.short;
  const coverUrl =
    mashup.coverImage || validShorts[0]?.short?.track?.coverImage;
  const activeCover = currentShort?.track?.coverImage || coverUrl;
  const totalDurationStr = formatMashupDuration(calcMashupDuration(validShorts));
  const transitionMeta = activeTransitionType
    ? TRANSITION_META[activeTransitionType]
    : null;

  return (
    <div className="w-full min-h-screen bg-background text-foreground relative overflow-x-clip">
      {/* Subtle Ambient Backdrop */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] overflow-hidden -z-0 opacity-20 dark:opacity-25"
        aria-hidden="true"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCover || "bg"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
            className="size-full"
          >
            <ImageWithFallback
              src={activeCover}
              className="size-full object-cover blur-[110px] scale-110 saturate-150"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/75 to-background" />
      </div>

      <div className="section-container max-w-6xl py-6 md:py-10 pb-28 lg:pb-16 relative z-10 space-y-8">
        {/* ── TOP NAV BAR ───────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground bg-surface-1/85 border border-border/70 hover:border-primary/35 transition-colors backdrop-blur-md"
          >
            <ArrowLeft className="size-4" />
            Quay lại
          </button>

          <div className="flex items-center gap-2">
            {canEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`, {
                    state: { editMashupId: mashup._id },
                  })
                }
                className="rounded-full gap-1.5 bg-surface-1/85 border-border/70"
              >
                <Edit2 className="size-3.5" />
                <span className="hidden sm:inline">Chỉnh sửa</span>
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`)}
              className="rounded-full gap-1.5"
            >
              <Plus className="size-3.5" />
              <span>Tạo Mashup</span>
            </Button>
          </div>
        </div>

        {/* ── EDITORIAL HERO ────────────────────────────────────────── */}
        <section className="flex flex-col sm:flex-row gap-6 md:gap-8 items-center sm:items-end">
          {/* Square Rounded Cover Art */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Tạm dừng Mashup" : "Phát Mashup"}
            className="relative size-44 sm:size-48 lg:size-56 rounded-3xl overflow-hidden shrink-0 bg-media-surface border border-border/70 shadow-floating group"
          >
            <ImageWithFallback
              src={coverUrl}
              className={cn(
                "size-full object-cover transition-transform duration-700",
                isPlaying ? "scale-105" : "group-hover:scale-105",
              )}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-media-bg/65 via-transparent to-transparent" />
            <div
              className={cn(
                "absolute inset-0 flex items-center justify-center transition-opacity",
                isPlaying || isAudioLoading
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100",
              )}
            >
              <span className="size-14 rounded-full bg-primary text-primary-foreground shadow-brand flex items-center justify-center">
                {isAudioLoading ? (
                  <Loader2 className="size-6 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="size-6 fill-current" />
                ) : (
                  <Play className="size-6 fill-current ml-0.5" />
                )}
              </span>
            </div>
            {isPlaying && (
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-media-bg/75 backdrop-blur-md border border-media-border/20 px-2.5 py-1 text-[10px] font-semibold text-media-fg font-mono tabular-nums">
                <span className="size-1.5 rounded-full bg-success animate-pulse" />
                {currentIndex + 1}/{validShorts.length}
              </span>
            )}
          </button>

          {/* Info Column */}
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-3.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 border border-primary/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                <Layers className="size-3.5" /> Mashup
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-1/85 border border-border/70 px-3 py-1 text-xs font-mono tabular-nums text-muted-foreground">
                {validShorts.length} đoạn · {totalDurationStr}
              </span>
              {mashup.compatibilityScore > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/12 border border-success/25 px-3 py-1 text-xs font-mono tabular-nums font-semibold text-success">
                  <Sparkles className="size-3" />
                  {mashup.compatibilityScore}% Match
                </span>
              )}
              {!mashup.isPublished && (
                <span className="inline-flex items-center rounded-full bg-warning/12 border border-warning/25 px-3 py-1 text-xs font-semibold text-warning">
                  Bản nháp
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-display tracking-tight text-foreground leading-tight">
              {mashup.title}
            </h1>

            <p className="text-xs sm:text-sm text-muted-foreground">
              Bởi{" "}
              <strong className="text-foreground font-semibold">
                {getMashupCreatorName(mashup.createdBy)}
              </strong>{" "}
              · {new Date(mashup.createdAt).toLocaleDateString("vi-VN")} ·{" "}
              <span className="font-mono tabular-nums">
                {(mashup.playCount || 0).toLocaleString()}
              </span>{" "}
              lượt nghe
            </p>

            {mashup.description && (
              <div className="max-w-2xl">
                <p
                  className={cn(
                    "text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap",
                    !isDescExpanded && "line-clamp-2",
                  )}
                >
                  {mashup.description}
                </p>
                {mashup.description.length > 120 && (
                  <button
                    type="button"
                    onClick={() => setIsDescExpanded((v) => !v)}
                    className="text-xs font-semibold text-primary hover:underline mt-1"
                  >
                    {isDescExpanded ? "Thu gọn" : "Xem thêm"}
                  </button>
                )}
              </div>
            )}

            {mashup.dominantMoods?.length > 0 && (
              <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
                {mashup.dominantMoods.map((mood) => (
                  <span
                    key={mood}
                    className="rounded-full bg-surface-1/80 border border-border/65 px-3 py-0.5 text-xs font-medium text-muted-foreground"
                  >
                    #{mood}
                  </span>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
              <Button
                type="button"
                size="lg"
                disabled={validShorts.length === 0}
                onClick={togglePlay}
                className="rounded-full gap-2 px-7 shadow-brand"
              >
                {isAudioLoading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Đang tải...
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="size-4 fill-current" />
                    Tạm dừng
                  </>
                ) : (
                  <>
                    <Play className="size-4 fill-current" />
                    Phát Mashup
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => void handleLike()}
                className={cn(
                  "rounded-full gap-2 px-5 bg-card/85 border-border/70",
                  liked && "border-destructive/40 text-destructive bg-destructive/10",
                )}
              >
                <Heart className={cn("size-4", liked && "fill-current")} />
                <span className="font-mono tabular-nums">{likeCount}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => void handleShare()}
                className="rounded-full gap-2 px-5 bg-card/85 border-border/70"
              >
                <Share2 className="size-4" />
                <span>Chia sẻ</span>
              </Button>
            </div>

            {autoplayBlocked && (
              <p className="text-xs text-warning">
                Trình duyệt đang chặn tự động phát — hãy nhấn nút Phát một lần nữa.
              </p>
            )}
          </div>
        </section>

        {/* ── 2-COLUMN WORKSPACE: TRACKLIST + LIVE MIX CONSOLE ──────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
          {/* LEFT: Clean Interactive Tracklist */}
          <section className="rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 sm:p-5 shadow-raised space-y-4 order-2 lg:order-1">
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2">
                <ListMusic className="size-4 text-primary" />
                <h2 className="text-base font-display font-bold text-foreground">
                  Trình tự bản phối
                </h2>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  ({validShorts.length})
                </span>
              </div>

              {validShorts.length > 0 && (
                <button
                  type="button"
                  onClick={() => skipTo(0, true)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Nghe từ đầu
                </button>
              )}
            </div>

            {validShorts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/70 bg-surface-1/60 py-10 text-center text-sm text-muted-foreground">
                Mashup này chưa có đoạn nhạc khả dụng.
              </div>
            ) : (
              <div className="space-y-0">
                {validShorts.map((item, index) => {
                  const track = item.short?.track;
                  const isActive = index === currentIndex;
                  const isPast = index < currentIndex;
                  const startSec = item.trimStart ?? item.short?.startTime ?? 0;
                  const endSec = item.trimEnd ?? item.short?.endTime ?? 0;
                  const transInfo =
                    index < validShorts.length - 1
                      ? TRANSITION_META[item.transitionType]
                      : null;

                  return (
                    <div
                      key={`${item.short._id}-${index}`}
                      ref={isActive ? activeRowRef : null}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => skipTo(index, true)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            skipTo(index, true);
                          }
                        }}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border p-2.5 sm:p-3 transition-all cursor-pointer group",
                          isActive
                            ? "border-primary/45 bg-primary/[0.08] ring-1 ring-primary/25 shadow-sm"
                            : "border-border/55 bg-surface-1/65 hover:bg-accent/50 hover:border-primary/30",
                        )}
                      >
                        {/* Index / Equalizer / Loader */}
                        <div className="w-7 flex items-center justify-center shrink-0">
                          {isActive && isAudioLoading ? (
                            <Loader2 className="size-4 text-primary animate-spin" />
                          ) : isActive && isPlaying ? (
                            <div
                              className="eq-bars eq-bars--thin h-4"
                              aria-hidden="true"
                            >
                              {[1, 2, 3].map((i) => (
                                <span key={i} className="eq-bar" />
                              ))}
                            </div>
                          ) : isPast ? (
                            <Check className="size-4 text-success" />
                          ) : (
                            <span
                              className={cn(
                                "text-xs font-mono tabular-nums font-bold",
                                isActive
                                  ? "text-primary"
                                  : "text-muted-foreground",
                              )}
                            >
                              {index + 1}
                            </span>
                          )}
                        </div>

                        {/* Cover Art */}
                        <div className="relative size-12 rounded-xl overflow-hidden bg-media-surface border border-border/60 shrink-0">
                          <ImageWithFallback
                            src={
                              track?.coverImage ||
                              item.short?.moodVideo?.thumbnailUrl
                            }
                            className="size-full object-cover"
                          />
                          <div
                            className={cn(
                              "absolute inset-0 bg-media-bg/45 flex items-center justify-center transition-opacity",
                              isActive
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100",
                            )}
                          >
                            {isActive && isPlaying ? (
                              <Pause className="size-4 text-media-fg fill-current" />
                            ) : (
                              <Play className="size-4 text-media-fg fill-current ml-0.5" />
                            )}
                          </div>
                        </div>

                        {/* Title / Artist */}
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "text-sm font-semibold truncate transition-colors",
                              isActive
                                ? "text-primary"
                                : "text-foreground group-hover:text-primary",
                            )}
                          >
                            {track?.title || "Bài hát không rõ"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {getShortTrackArtistName(track)}
                          </p>
                        </div>

                        {/* Window Time + Original Link */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-mono tabular-nums text-muted-foreground">
                            <Clock className="size-3" />
                            {formatMashupDuration(startSec)}–
                            {formatMashupDuration(endSec)}
                          </span>

                          {track?._id && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(CLIENT_PATHS.TRACK_DETAIL(track._id));
                              }}
                              aria-label="Mở bài hát gốc"
                              title="Mở bài hát gốc"
                              className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/12 transition-colors"
                            >
                              <ExternalLink className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Transition Connector */}
                      {transInfo && (
                        <div className="flex items-center gap-2 pl-9 py-1.5">
                          <div className="h-3.5 w-px bg-border/80" />
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                              transInfo.badgeClass,
                            )}
                          >
                            <span>{transInfo.icon}</span>
                            <span>{transInfo.label}</span>
                            {item.transitionType !== "cut" && (
                              <span className="font-mono tabular-nums opacity-80">
                                · {((item.transitionDuration ?? 2000) / 1000).toFixed(1)}s
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* RIGHT: Sticky Live Mix Console */}
          <aside className="lg:sticky lg:top-24 rounded-3xl border border-border/70 bg-card/90 backdrop-blur-xl p-4 sm:p-5 shadow-floating space-y-4 order-1 lg:order-2">
            {/* Scoped Visual Stage */}
            <div className="relative aspect-[16/10] rounded-2xl media-stage overflow-hidden border border-media-border/15">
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
                    isPlaying={isPlaying}
                    blur={0}
                  />
                </>
              ) : (
                <>
                  <ImageWithFallback
                    src={activeCover}
                    className="absolute inset-0 size-full object-cover scale-125 blur-2xl opacity-65"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="size-24 rounded-2xl overflow-hidden shadow-floating ring-1 ring-media-border/20 bg-media-surface">
                      <ImageWithFallback
                        src={activeCover}
                        className={cn(
                          "size-full object-cover transition-transform duration-700",
                          isPlaying && "scale-105",
                        )}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-media-bg/85 via-transparent to-media-bg/35 pointer-events-none" />

              {/* Scoped Transition Overlay */}
              <MashupTransitionEffect
                transitionState={transitionState}
                transitionType={activeTransitionType}
                nextTrackTitle={nextShort?.track?.title}
                nextTrackArtist={nextShort?.track?.artist?.name}
              />

              {/* Top-left Status */}
              <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 rounded-full bg-media-bg/75 border border-media-border/15 backdrop-blur-md px-2.5 py-1 text-[10px] font-semibold text-media-fg">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    isPlaying
                      ? "bg-success animate-pulse"
                      : isAudioLoading
                        ? "bg-warning animate-pulse"
                        : "bg-media-fg-muted",
                  )}
                />
                {isAudioLoading
                  ? "Đang tải"
                  : isPlaying
                    ? "LIVE MIX"
                    : "Sẵn sàng"}
              </div>

              {/* Top-right Transition Badge */}
              <AnimatePresence mode="wait">
                {transitionMeta && (
                  <motion.span
                    key={activeTransitionType}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className={cn(
                      "absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full border backdrop-blur-md px-2 py-0.5 text-[10px] font-bold",
                      transitionMeta.badgeClass,
                    )}
                  >
                    {transitionMeta.icon} {transitionMeta.label}
                  </motion.span>
                )}
              </AnimatePresence>

              {/* Center Click-to-play */}
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                className="absolute inset-0 z-10 flex items-center justify-center group"
              >
                <span
                  className={cn(
                    "size-12 rounded-full bg-media-surface/75 backdrop-blur-md border border-media-border/20 flex items-center justify-center text-media-fg transition-opacity",
                    isPlaying && !isAudioLoading
                      ? "opacity-0 group-hover:opacity-100"
                      : "opacity-100",
                  )}
                >
                  {isAudioLoading ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="size-5 fill-current" />
                  ) : (
                    <Play className="size-5 fill-current ml-0.5" />
                  )}
                </span>
              </button>
            </div>

            {/* Now Playing Title + Live Waveform */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-display font-bold text-foreground truncate">
                    {currentShort?.track?.title || mashup.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {getShortTrackArtistName(currentShort?.track)}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums font-semibold text-muted-foreground bg-surface-1 border border-border/65 rounded-full px-2.5 py-0.5 shrink-0">
                  {currentIndex + 1}/{validShorts.length}
                </span>
              </div>

              <div className="rounded-2xl bg-surface-1/85 border border-border/60 px-3 py-2">
                <MashupWaveformBar
                  analyserNode={analyserNode}
                  isPlaying={isPlaying}
                  bars={44}
                  height={40}
                />
              </div>
            </div>

            {/* Interactive Segmented Progress */}
            <div className="flex gap-1.5" role="group" aria-label="Tiến độ các đoạn">
              {validShorts.map((_, i) => {
                const fill =
                  i < currentIndex ? 100 : i === currentIndex ? segmentProgress : 0;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => skipTo(i, true)}
                    aria-label={`Chuyển đến đoạn ${i + 1}`}
                    className="flex-1 py-1.5 group"
                  >
                    <span className="block h-1.5 w-full rounded-full bg-muted overflow-hidden group-hover:h-2 transition-all">
                      <span
                        className="block h-full bg-primary rounded-full transition-[width] duration-100"
                        style={{ width: `${fill}%` }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Transport Controls */}
            <div className="flex items-center justify-center gap-4">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={currentIndex === 0}
                onClick={() => skipTo(currentIndex - 1, true)}
                aria-label="Đoạn trước"
                className="size-10 rounded-full"
              >
                <SkipBack className="size-5 fill-current" />
              </Button>

              <Button
                type="button"
                size="icon"
                disabled={validShorts.length === 0}
                onClick={togglePlay}
                aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                className="size-13 rounded-full shadow-brand"
              >
                {isAudioLoading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="size-5 fill-current" />
                ) : (
                  <Play className="size-5 fill-current ml-0.5" />
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={currentIndex >= validShorts.length - 1}
                onClick={() => skipTo(currentIndex + 1, true)}
                aria-label="Đoạn tiếp theo"
                className="size-10 rounded-full"
              >
                <SkipForward className="size-5 fill-current" />
              </Button>
            </div>

            {/* Compact Mix Stats */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60">
              <div className="rounded-2xl bg-surface-1/80 border border-border/55 p-2.5 text-center">
                <p className="text-xs font-bold font-mono tabular-nums text-foreground">
                  {mashup.avgTempo ? `${mashup.avgTempo}` : "—"}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  BPM TB
                </p>
              </div>
              <div className="rounded-2xl bg-surface-1/80 border border-border/55 p-2.5 text-center">
                <p className="text-xs font-bold font-mono tabular-nums text-success">
                  {mashup.compatibilityScore || 0}%
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Độ khớp
                </p>
              </div>
              <div className="rounded-2xl bg-surface-1/80 border border-border/55 p-2.5 text-center">
                <p className="text-xs font-bold font-mono tabular-nums text-foreground">
                  {(mashup.playCount || 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Lượt nghe
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* ── MOBILE STICKY MINI-BAR ──────────────────────────────────── */}
      {(isPlaying || progress > 0) && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-40 rounded-2xl bg-card/95 backdrop-blur-2xl border border-border/75 shadow-floating overflow-hidden">
          <div className="h-0.5 w-full bg-muted">
            <div
              className="h-full bg-primary transition-[width] duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center gap-3 px-3 py-2.5">
            <ImageWithFallback
              src={activeCover}
              className="size-10 rounded-xl object-cover border border-border/60 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-foreground truncate">
                {currentShort?.track?.title || mashup.title}
              </p>
              <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                {isPlaying && (
                  <Disc3
                    className="size-3 text-primary animate-spin shrink-0"
                    style={{ animationDuration: "3s" }}
                  />
                )}
                <span className="font-mono tabular-nums">
                  {currentIndex + 1}/{validShorts.length}
                </span>
                <span>· {getShortTrackArtistName(currentShort?.track)}</span>
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={currentIndex === 0}
                onClick={() => skipTo(currentIndex - 1, true)}
                aria-label="Đoạn trước"
                className="size-8 rounded-full"
              >
                <SkipBack className="size-4 fill-current" />
              </Button>
              <Button
                type="button"
                size="icon"
                onClick={togglePlay}
                aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                className="size-9 rounded-full shadow-brand"
              >
                {isAudioLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 fill-current ml-0.5" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={currentIndex >= validShorts.length - 1}
                onClick={() => skipTo(currentIndex + 1, true)}
                aria-label="Đoạn tiếp theo"
                className="size-8 rounded-full"
              >
                <SkipForward className="size-4 fill-current" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
