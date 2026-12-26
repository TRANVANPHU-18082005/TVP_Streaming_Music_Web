// src/features/onboarding/components/WelcomeIntroModal.tsx
import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Disc3, ArrowRight, X, Compass } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { acquireScrollLock } from "@/utils/scrollLock";
import { cn } from "@/lib/utils";

const TVP_BRAND_LOGO_URL =
  "https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png";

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
  useEffect(() => {
    if (!isOpen) return;
    const release = acquireScrollLock("welcome-intro-modal");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-overlay/72 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Chào mừng đến với TVP Music"
            className={cn(
              "relative z-10 w-[calc(100vw-2rem)] sm:w-full max-w-lg max-h-[90dvh] overflow-hidden",
              "rounded-3xl bg-card/96 dark:bg-card/92 backdrop-blur-xl",
              "border border-border/80 shadow-floating",
              "flex flex-col text-card-foreground",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top accent hairline */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-primary via-wave-2 to-transparent shrink-0"
            />

            <div className="flex flex-col gap-5 p-5 sm:p-6 overflow-y-auto custom-scrollbar">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-11 sm:size-12 shrink-0 rounded-2xl bg-primary/10 border border-primary/25 p-1 flex items-center justify-center shadow-sm">
                    <Avatar className="size-full rounded-xl">
                      <AvatarImage
                        src={TVP_BRAND_LOGO_URL}
                        alt="TVP Music"
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-transparent font-black text-primary text-xs">
                        TVP
                      </AvatarFallback>
                    </Avatar>
                  </div>

                  <div className="flex flex-col min-w-0">
                    <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-foreground leading-tight">
                      Chào mừng đến với TVP Music
                    </h2>
                    <p className="text-xs sm:text-[13px] text-muted-foreground mt-0.5 leading-relaxed">
                      Không gian nghe nhạc, karaoke &amp; phòng nhạc đồng bộ thời gian thực.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors shrink-0"
                  title="Đóng (Esc)"
                  aria-label="Đóng"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Choice Cards */}
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartWelcomeTour();
                  }}
                  className={cn(
                    "group w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4 transition-all duration-150",
                    "border border-primary/30 bg-primary/10 hover:border-primary/55 hover:bg-primary/14",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/25">
                      <Sparkles className="size-5" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm text-foreground">
                          Khám phá nền tảng
                        </span>
                        <span className="text-[10px] bg-primary/15 text-primary border border-primary/25 font-semibold px-2 py-0.5 rounded-full">
                          Khuyên dùng
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Dạo quanh Dành cho tôi, Shorts, Mashup, Phòng nhạc, Karaoke và Tìm kiếm AI.
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center justify-center shrink-0 rounded-full bg-primary text-primary-foreground font-semibold text-xs h-8 px-4 transition-transform group-hover:translate-x-0.5">
                    Bắt đầu
                    <ArrowRight className="size-3.5 ml-1" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!hasActivePlayer}
                  onClick={() => {
                    if (!hasActivePlayer) return;
                    onClose();
                    onStartPlayerTour();
                  }}
                  className={cn(
                    "group w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4 transition-all duration-150 border",
                    hasActivePlayer
                      ? "border-border bg-surface-1 hover:border-primary/40 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      : "border-border/60 bg-surface-1/50 opacity-70 cursor-not-allowed",
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl border",
                        hasActivePlayer
                          ? "bg-primary/10 text-primary border-primary/20"
                          : "bg-muted text-muted-foreground border-border",
                      )}
                    >
                      <Disc3 className="size-5" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm text-foreground">
                          Làm chủ trình phát 4 tab
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                            hasActivePlayer
                              ? "bg-success/12 text-success border-success/25"
                              : "bg-muted text-muted-foreground border-border",
                          )}
                        >
                          {hasActivePlayer ? "Sẵn sàng" : "Phát 1 bài để mở"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Video Mood, đĩa than xoay, lời bài hát đồng bộ và hẹn giờ ngủ.
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center justify-center shrink-0 rounded-full font-semibold text-xs h-8 px-4 border",
                      hasActivePlayer
                        ? "bg-card text-foreground border-border group-hover:border-primary/40"
                        : "bg-muted text-muted-foreground border-border",
                    )}
                  >
                    {hasActivePlayer ? "Khám phá" : "Chưa phát"}
                    <ArrowRight className="size-3.5 ml-1" />
                  </span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6 border-t border-border/60 bg-surface-1/70 text-xs text-muted-foreground shrink-0">
              <div className="flex items-center gap-1.5">
                <Compass className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>Mở lại bất kỳ lúc nào qua nút Khám phá</span>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-7 px-2.5 text-xs font-medium text-foreground/85 hover:text-foreground"
              >
                Để sau
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
