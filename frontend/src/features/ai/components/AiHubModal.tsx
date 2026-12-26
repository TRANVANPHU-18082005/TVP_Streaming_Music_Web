import { memo, useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Sparkles,
  ListMusic,
  AudioWaveform,
  Shuffle,
  Wand2,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import type { ITrack } from "@/features/track";

interface AiHubModalProps {
  isOpen: boolean;
  currentTrack?: ITrack | null;
  onClose: () => void;
  onOpenPlaylist: () => void;
  onOpenAnalysis: () => void;
  onPlayRandomTrack: () => void;
  onOpenAiMashup: () => void;
}

const TONE_STYLES = {
  primary: {
    iconWrap: "bg-primary/12 text-primary border-primary/20",
    hoverBorder: "hover:border-primary/40",
    badge: "bg-primary/12 text-primary border-primary/25",
  },
  info: {
    iconWrap: "bg-info/12 text-info border-info/20",
    hoverBorder: "hover:border-info/40",
    badge: "bg-info/12 text-info border-info/25",
  },
  success: {
    iconWrap: "bg-success/12 text-success border-success/20",
    hoverBorder: "hover:border-success/40",
    badge: "bg-success/12 text-success border-success/25",
  },
  warning: {
    iconWrap: "bg-warning/12 text-warning border-warning/20",
    hoverBorder: "hover:border-warning/40",
    badge: "bg-warning/12 text-warning border-warning/25",
  },
} as const;

const AiHubModal = memo(
  ({
    isOpen,
    currentTrack,
    onClose,
    onOpenPlaylist,
    onOpenAnalysis,
    onPlayRandomTrack,
    onOpenAiMashup,
  }: AiHubModalProps) => {
    useEffect(() => {
      if (!isOpen) return;
      const release = acquireScrollLock("AiHubModal");
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        window.removeEventListener("keydown", onKeyDown);
        release();
      };
    }, [isOpen, onClose]);

    const actions = [
      {
        id: "playlist",
        title: "Tạo Playlist AI",
        desc: "Mô tả cảm xúc hoặc bối cảnh, AI tự chọn bài hát và tạo ảnh bìa riêng cho bạn.",
        icon: ListMusic,
        tone: "primary" as const,
        badge: "Gemini",
        onClick: onOpenPlaylist,
      },
      {
        id: "analysis",
        title: "Phân tích bài hát",
        desc: currentTrack
          ? `Khám phá ý nghĩa, cảm xúc và bài tương tự của "${currentTrack.title}".`
          : "Phân tích lời bài hát, nhịp điệu và đề xuất ca khúc đồng điệu khi đang phát nhạc.",
        icon: AudioWaveform,
        tone: "info" as const,
        badge: currentTrack ? "Sẵn sàng" : "Chờ phát nhạc",
        onClick: onOpenAnalysis,
      },
      {
        id: "random",
        title: "Phát nhạc ngẫu nhiên",
        desc: "Mở ngay một bài hát bất ngờ trong kho nhạc để làm mới cảm hứng nghe.",
        icon: Shuffle,
        tone: "success" as const,
        badge: "1 chạm",
        onClick: onPlayRandomTrack,
      },
      {
        id: "mashup",
        title: "Auto DJ: AI Mashup",
        desc: "Tự động ghép nối các đoạn highlight tương thích thành bản phối liền mạch.",
        icon: Wand2,
        tone: "warning" as const,
        badge: "Studio",
        onClick: onOpenAiMashup,
      },
    ];

    if (typeof document === "undefined") return null;

    return createPortal(
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-overlay/70 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-hub-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-2xl max-h-[85dvh] bg-card text-card-foreground border border-border/70 rounded-3xl shadow-floating overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border/60 bg-surface-1/75 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-9 rounded-xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                    <Sparkles className="size-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="ai-hub-modal-title"
                      className="font-display text-base sm:text-lg font-bold text-foreground leading-tight"
                    >
                      AI Copilot Hub
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      Trợ lý âm nhạc thông minh trên TVP Music
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng AI Copilot Hub"
                  className="p-2 rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground transition-colors shrink-0"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              {/* Bento Grid: compact horizontal rows on mobile, 2-col cards on sm+ */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
                {actions.map((action) => {
                  const Icon = action.icon;
                  const tone = TONE_STYLES[action.tone];
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={action.onClick}
                      className={cn(
                        "group relative flex flex-row items-center gap-3 p-3.5 sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 sm:p-5 rounded-2xl text-left",
                        "bg-surface-1/60 border border-border/60 hover:bg-card transition-all duration-200",
                        "shadow-xs hover:shadow-raised active:scale-[0.99]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        tone.hoverBorder,
                      )}
                    >
                      <div className="flex items-start justify-between gap-3 shrink-0 sm:w-full">
                        <div
                          className={cn(
                            "size-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105",
                            tone.iconWrap,
                          )}
                        >
                          <Icon className="size-5" aria-hidden="true" />
                        </div>
                        <span
                          className={cn(
                            "hidden sm:inline-flex text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                            tone.badge,
                          )}
                        >
                          {action.badge}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 space-y-0.5 sm:space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-sm sm:text-[15px] text-foreground group-hover:text-primary transition-colors truncate">
                            {action.title}
                          </h3>
                          <span
                            className={cn(
                              "sm:hidden text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full border shrink-0",
                              tone.badge,
                            )}
                          >
                            {action.badge}
                          </span>
                          <ArrowUpRight
                            className="hidden sm:block size-4 text-muted-foreground/60 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {action.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body,
    );
  },
);

AiHubModal.displayName = "AiHubModal";
export default AiHubModal;
