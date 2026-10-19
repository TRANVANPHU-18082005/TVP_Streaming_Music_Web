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
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-md"
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className={cn(
            "relative z-10 w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8",
            "bg-background/95 dark:bg-zinc-950/95 backdrop-blur-2xl",
            "border border-primary/25 shadow-2xl shadow-primary/10 flex flex-col gap-4 sm:gap-6 font-sans text-foreground"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
              <div className="relative flex size-10 sm:size-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/25 to-primary/5 text-primary border border-primary/20 shadow-sm">
                <Music2 className="size-5 sm:size-6" />
                <span className="absolute -top-1 -right-1 size-2.5 sm:size-3 rounded-full bg-primary animate-ping" />
              </div>

              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight text-foreground truncate">
                    Chào mừng đến với TVP Music!
                  </h2>
                </div>
                <p className="text-[11px] sm:text-xs md:text-sm text-muted-foreground mt-0.5 truncate">
                  Không gian âm nhạc thế hệ mới với những trải nghiệm độc bản
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="rounded-full p-1.5 sm:p-2 text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors shrink-0"
              title="Đóng"
              aria-label="Đóng"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Guide Choice Cards */}
          <div className="flex flex-col gap-2.5 sm:gap-3.5">
            {/* Option 1: Welcome Platform Tour */}
            <div
              className={cn(
                "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl sm:rounded-2xl p-3.5 sm:p-4.5 transition-all duration-200",
                "border border-primary/30 bg-primary/5 hover:border-primary/60 hover:bg-primary/10 shadow-sm cursor-pointer"
              )}
              onClick={() => {
                onClose();
                onStartWelcomeTour();
              }}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
                  <Sparkles className="size-4.5 sm:size-5" />
                </div>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-xs sm:text-sm text-foreground">
                      Khám phá Toàn diện Nền tảng
                    </span>
                    <span className="text-[10px] bg-primary/20 text-primary font-semibold px-2 py-0.5 rounded-full">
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
                className="w-full sm:w-auto shrink-0 rounded-full font-bold text-xs h-8 px-4 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm group-hover:scale-105 transition-transform"
              >
                <span>Bắt đầu</span>
                <ArrowRight className="size-3.5 ml-1" />
              </Button>
            </div>

            {/* Option 2: Player Tour */}
            <div
              className={cn(
                "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl sm:rounded-2xl p-3.5 sm:p-4.5 transition-all duration-200 border",
                hasActivePlayer
                  ? "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/60 hover:bg-amber-500/10 cursor-pointer shadow-sm"
                  : "border-border/40 bg-muted/20 opacity-80"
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
                    "flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl",
                    hasActivePlayer
                      ? "bg-amber-500/20 text-amber-500"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Disc3 className="size-4.5 sm:size-5" />
                </div>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-xs sm:text-sm text-foreground">
                      Làm chủ Trình phát nhạc 4 Tab
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-semibold px-2 py-0.5 rounded-full",
                        hasActivePlayer
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-muted text-muted-foreground"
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
                variant={hasActivePlayer ? "default" : "outline"}
                disabled={!hasActivePlayer}
                className={cn(
                  "w-full sm:w-auto shrink-0 rounded-full font-bold text-xs h-8 px-4 transition-all",
                  hasActivePlayer
                    ? "bg-amber-500 hover:bg-amber-600 text-black shadow-sm group-hover:scale-105"
                    : "border-border/60 text-muted-foreground opacity-60"
                )}
              >
                <span>{hasActivePlayer ? "Khám phá" : "Chưa phát nhạc"}</span>
                <ArrowRight className="size-3.5 ml-1" />
              </Button>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pt-2 border-t border-border/40 text-[11px] sm:text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5 text-muted-foreground/80">
              <Compass className="size-3.5 text-primary shrink-0" />
              <span>Xem lại bất kỳ lúc nào qua nút La bàn</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="font-medium text-foreground/80 hover:text-foreground transition-colors hover:underline"
            >
              Tự do trải nghiệm (Để sau)
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
