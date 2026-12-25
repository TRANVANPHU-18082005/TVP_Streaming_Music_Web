// src/features/onboarding/components/WelcomeIntroModal.tsx
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Disc3, ArrowRight, X, Music2, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WelcomeIntroModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartWelcomeTour: () => void;
  onStartPlayerTour: () => void;
  hasActivePlayer: boolean;
}

export const WelcomeIntroModal: React.FC<WelcomeIntroModalProps> = ({
  isOpen,
  onClose,
  onStartWelcomeTour,
  onStartPlayerTour,
  hasActivePlayer,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-overlay/75 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Modal Window */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            role="dialog"
            aria-modal="true"
            aria-label="Chào mừng đến với TVP Music"
            className={cn(
              "relative z-10 w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[90vh] overflow-hidden",
              "rounded-2xl sm:rounded-3xl",
              "bg-popover/95 backdrop-blur-2xl",
              "border border-border/80 shadow-floating",
              "flex flex-col text-foreground",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top accent hairline */}
            <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/70 to-transparent shrink-0" />

            <div className="flex flex-col gap-5 p-5 sm:p-6 md:p-7 overflow-y-auto no-scrollbar">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 sm:size-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-primary/12 text-primary border border-primary/20">
                    <Music2 className="size-5 sm:size-6" />
                  </div>

                  <div className="flex flex-col min-w-0">
                    <h2 className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-foreground truncate">
                      Chào mừng đến với TVP Music!
                    </h2>
                    <p className="text-xs sm:text-[13px] text-muted-foreground mt-0.5">
                      Không gian âm nhạc thế hệ mới với những trải nghiệm độc bản
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                  title="Đóng"
                  aria-label="Đóng"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Guide Choice Cards */}
              <div className="flex flex-col gap-3">
                {/* Option 1: Welcome Platform Tour */}
                <div
                  className={cn(
                    "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl sm:rounded-2xl p-4 transition-all duration-200",
                    "border border-primary/30 bg-primary/8 hover:border-primary/55 hover:bg-primary/12 shadow-card cursor-pointer",
                  )}
                  onClick={() => {
                    onClose();
                    onStartWelcomeTour();
                  }}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/25">
                      <Sparkles className="size-4.5 sm:size-5" />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-xs sm:text-sm text-foreground">
                          Khám phá Toàn diện Nền tảng
                        </span>
                        <span className="text-[10px] bg-primary/15 text-primary border border-primary/25 font-semibold px-2 py-0.5 rounded-full">
                          Khuyên dùng
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                        Dạo quanh Dành cho tôi, Shorts, Mashup, Phòng nhạc, Karaoke Studio và Trợ lý AI.
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="default"
                    className="w-full sm:w-auto shrink-0 rounded-full font-semibold text-xs h-8 px-4 transition-transform group-hover:scale-[1.03]"
                  >
                    <span>Bắt đầu</span>
                    <ArrowRight className="size-3.5 ml-1" />
                  </Button>
                </div>

                {/* Option 2: Player Tour */}
                <div
                  className={cn(
                    "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl sm:rounded-2xl p-4 transition-all duration-200 border",
                    hasActivePlayer
                      ? "border-wave-4/30 bg-wave-4/8 hover:border-wave-4/55 hover:bg-wave-4/12 cursor-pointer shadow-card"
                      : "border-border/50 bg-muted/30 opacity-80",
                  )}
                  onClick={() => {
                    if (hasActivePlayer) {
                      onClose();
                      onStartPlayerTour();
                    }
                  }}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        "flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl border",
                        hasActivePlayer
                          ? "bg-wave-4/15 text-wave-4 border-wave-4/25"
                          : "bg-muted text-muted-foreground border-border",
                      )}
                    >
                      <Disc3 className="size-4.5 sm:size-5" />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-xs sm:text-sm text-foreground">
                          Làm chủ Trình phát nhạc 4 Tab
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                            hasActivePlayer
                              ? "bg-success/12 text-success border-success/25"
                              : "bg-muted text-muted-foreground border-border",
                          )}
                        >
                          {hasActivePlayer ? "Sẵn sàng" : "Cần phát nhạc trước"}
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
                        Khám phá video Mood, đĩa than xoay, hát karaoke đồng bộ lời và hẹn giờ ngủ.
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={hasActivePlayer ? "secondary" : "outline"}
                    disabled={!hasActivePlayer}
                    className={cn(
                      "w-full sm:w-auto shrink-0 rounded-full font-semibold text-xs h-8 px-4 transition-all",
                      hasActivePlayer
                        ? "hover:bg-primary hover:text-primary-foreground"
                        : "opacity-60",
                    )}
                  >
                    <span>{hasActivePlayer ? "Khám phá" : "Chưa phát nhạc"}</span>
                    <ArrowRight className="size-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-5 py-3.5 sm:px-6 border-t border-border/50 bg-surface-1/50 text-[11px] sm:text-xs text-muted-foreground shrink-0">
              <div className="flex items-center gap-1.5">
                <Compass className="size-3.5 text-primary shrink-0" />
                <span>Xem lại bất kỳ lúc nào qua nút La bàn</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="font-medium text-foreground/85 hover:text-foreground transition-colors hover:underline"
              >
                Tự do trải nghiệm (Để sau)
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
