import { memo, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Sparkles,
  AudioWaveform,
  Heart,
  Music2,
  Info,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiTrackAnalysis } from "../hooks/useAiTrackAnalysis";
import { ITrack } from "@/features/track";
import { formatDuration } from "@/utils/track-helper";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { usePlayCollection } from "@/features/player/hooks/usePlayCollection";
import { useAppSelector } from "@/store/hooks";
import { acquireScrollLock } from "@/utils/scrollLock";

interface AiTrackAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  track: ITrack | null;
}

const AiTrackAnalysisModal = memo(
  ({ isOpen, onClose, track }: AiTrackAnalysisModalProps) => {
    const { mutate: analyzeTrack, isPending, data, reset } = useAiTrackAnalysis();
    const { play } = usePlayCollection();
    const currentTrackId = useAppSelector((state) => state.player.currentTrackId);

    const handleClose = useCallback(() => {
      onClose();
      setTimeout(() => reset(), 250);
    }, [onClose, reset]);

    useEffect(() => {
      if (isOpen) reset();
    }, [isOpen, track?._id, reset]);

    useEffect(() => {
      if (!isOpen) return;
      const release = acquireScrollLock("AiTrackAnalysisModal");
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") handleClose();
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        window.removeEventListener("keydown", onKeyDown);
        release();
      };
    }, [isOpen, handleClose]);

    // Auto-close when user switches track while analyzing
    useEffect(() => {
      if (isOpen && track && currentTrackId && currentTrackId !== track._id) {
        handleClose();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentTrackId]);

    const handleAnalyze = () => {
      if (track?._id) analyzeTrack(track._id);
    };

    const handlePlayFromIndex = (startIndex: number) => {
      const list = data?.similarTracks ?? [];
      if (list.length === 0) return;
      play({
        queryKey: ["ai-similar", track?._id ?? "default"],
        fetchFn: async () => ({
          tracks: list,
          trackIds: list.map((t) => t._id),
          total: list.length,
        }),
        sourceType: "similar",
        startIndex: Math.max(0, startIndex),
        collectionName: `Tương tự ${track?.title || ""}`,
        shuffle: false,
      });
    };

    if (!track || typeof document === "undefined") return null;

    const artistName =
      typeof track.artist === "object"
        ? track.artist?.name || "Nghệ sĩ ẩn danh"
        : "Nghệ sĩ ẩn danh";
    const hasExistingAi = Boolean(
      track.aiMetadata?.meaning ||
        track.aiMetadata?.emotion ||
        track.aiMetadata?.musicalStyle,
    );

    return createPortal(
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="absolute inset-0 bg-overlay/70 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-track-analysis-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-4xl bg-card text-card-foreground border border-border/70 rounded-3xl shadow-floating overflow-hidden flex flex-col max-h-[88dvh]"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/60 bg-surface-1/75 shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-11 rounded-xl overflow-hidden shrink-0 bg-surface-2 ring-1 ring-border/60">
                    <ImageWithFallback
                      src={track.coverImage}
                      alt={track.title}
                      className="object-cover size-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="ai-track-analysis-title"
                      className="font-display text-sm sm:text-base font-bold text-foreground flex items-center gap-1.5"
                    >
                      <AudioWaveform className="size-4 text-primary shrink-0" aria-hidden="true" />
                      Phân tích bài hát bằng AI
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      {track.title} · {artistName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {data && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={handleAnalyze}
                      className="rounded-full text-xs font-semibold gap-1.5 hidden sm:inline-flex"
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Phân tích lại
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Đóng"
                    className="p-2 rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground transition-colors"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-6 gap-5 sm:gap-6 overflow-y-auto overscroll-contain custom-scrollbar">
                {!data && !isPending && (
                  <div className="flex flex-col items-center justify-center py-10 sm:py-14 gap-5 text-center">
                    <div className="flex items-center justify-center size-20 rounded-2xl bg-primary/12 border border-primary/20 text-primary">
                      <Sparkles className="size-9" aria-hidden="true" />
                    </div>
                    <div className="space-y-2 max-w-md">
                      <p className="font-display text-lg font-bold text-foreground">
                        Khám phá «{track.title}» cùng AI
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Hệ thống phân tích giai điệu, cảm xúc, ý nghĩa lời bài hát và đề xuất những ca khúc tương đồng nhất.
                      </p>
                      {hasExistingAi && (
                        <p className="text-xs text-primary font-medium pt-1">
                          Bài hát này đã có dữ liệu phân tích trước đó — nhấn để xem chi tiết & bài hát tương tự.
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      onClick={handleAnalyze}
                      className="rounded-full gap-2 shadow-brand px-8"
                      size="lg"
                    >
                      <Sparkles className="size-4" aria-hidden="true" />
                      {hasExistingAi ? "Xem phân tích AI" : "Bắt đầu phân tích"}
                    </Button>
                  </div>
                )}

                {isPending && !data && (
                  <div className="flex flex-col items-center justify-center py-16 gap-6">
                    <div className="relative flex items-center justify-center size-24">
                      <span className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping" />
                      <span
                        className="absolute inset-3 rounded-full border-2 border-primary/50 animate-ping"
                        style={{ animationDelay: "0.2s" }}
                      />
                      <Sparkles className="size-8 text-primary animate-pulse relative z-10" aria-hidden="true" />
                    </div>
                    <div className="text-center space-y-1.5">
                      <p className="text-sm sm:text-base font-semibold text-foreground">
                        Gemini đang lắng nghe và phân tích «{track.title}»…
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Đang tìm hiểu ý nghĩa lời bài hát và phong cách âm nhạc.
                      </p>
                    </div>
                  </div>
                )}

                {data && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col lg:flex-row gap-6"
                  >
                    {/* Analysis column */}
                    <div className="flex-1 flex flex-col gap-4 min-w-0">
                      <div className="p-4 sm:p-5 rounded-2xl bg-primary/8 border border-primary/20 space-y-2.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                          <Info className="size-3.5" aria-hidden="true" />
                          Ý nghĩa & Thông điệp
                        </h3>
                        <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                          {data.analysis.meaning}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-info/10 border border-info/25 space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-info flex items-center gap-1.5">
                            <Heart className="size-3.5" aria-hidden="true" />
                            Cảm xúc chủ đạo
                          </h3>
                          <p className="text-sm font-semibold text-foreground">
                            {data.analysis.emotion}
                          </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-warning/10 border border-warning/25 space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-warning flex items-center gap-1.5">
                            <Music2 className="size-3.5" aria-hidden="true" />
                            Phong cách & Nhịp điệu
                          </h3>
                          <p className="text-sm font-semibold text-foreground">
                            {data.analysis.musicalStyle}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Similar tracks column */}
                    <div className="w-full lg:w-[320px] flex flex-col gap-3 shrink-0">
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <h3 className="text-sm font-display font-bold text-foreground flex items-center gap-1.5">
                          <Sparkles className="size-4 text-primary" aria-hidden="true" />
                          Có thể bạn sẽ thích
                        </h3>
                        {data.similarTracks.length > 0 && (
                          <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                            {data.similarTracks.length}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5 max-h-[38vh] lg:max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
                        {data.similarTracks.length > 0 ? (
                          data.similarTracks.map((t, idx) => (
                            <div
                              key={t._id}
                              className="group flex items-center gap-3 p-2 rounded-xl hover:bg-surface-2/80 transition-colors"
                            >
                              <div className="relative size-11 rounded-lg overflow-hidden shrink-0 bg-surface-2 ring-1 ring-border/50">
                                <ImageWithFallback
                                  src={t.coverImage}
                                  alt={t.title}
                                  className="object-cover size-full"
                                />
                                <button
                                  type="button"
                                  aria-label={`Phát ${t.title}`}
                                  onClick={() => handlePlayFromIndex(idx)}
                                  className="absolute inset-0 bg-media-bg/55 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Play className="size-4 text-media-fg fill-current ml-0.5" aria-hidden="true" />
                                </button>
                              </div>
                              <div className="flex-1 min-w-0">
                                <Link
                                  to={`/tracks/${t._id}`}
                                  onClick={handleClose}
                                  className="block text-sm font-semibold text-foreground truncate hover:text-primary hover:underline transition-colors"
                                >
                                  {t.title}
                                </Link>
                                <p className="text-xs text-muted-foreground truncate">
                                  {typeof t.artist === "object"
                                    ? t.artist?.name || "Nghệ sĩ ẩn danh"
                                    : "Nghệ sĩ ẩn danh"}
                                </p>
                              </div>
                              {t.duration > 0 && (
                                <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                                  {formatDuration(t.duration)}
                                </span>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground italic p-3 text-center rounded-xl border border-dashed border-border/60">
                            Chưa tìm thấy bài hát tương tự trong lúc này.
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body,
    );
  },
);

AiTrackAnalysisModal.displayName = "AiTrackAnalysisModal";
export default AiTrackAnalysisModal;
