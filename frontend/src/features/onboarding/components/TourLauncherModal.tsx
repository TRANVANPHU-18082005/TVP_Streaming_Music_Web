// src/features/onboarding/components/TourLauncherModal.tsx
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Compass,
  Disc3,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Radio,
  Mic2,
  TvMinimalPlay,
  Wand2,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TourConfig } from "../types/tour.types";
import { cn } from "@/lib/utils";

const getTourIcon = (iconName?: string): LucideIcon => {
  switch (iconName) {
    case "Radio":
      return Radio;
    case "Mic2":
      return Mic2;
    case "TvMinimalPlay":
      return TvMinimalPlay;
    case "Wand2":
      return Wand2;
    case "BarChart3":
      return BarChart3;
    case "Disc3":
      return Disc3;
    case "Compass":
      return Compass;
    default:
      return Sparkles;
  }
};

const getCategoryMeta = (category?: string) => {
  switch (category) {
    case "core":
      return {
        label: "Hệ sinh thái",
        badge: "bg-primary/12 text-primary border-primary/25",
        iconBg: "bg-primary/12 text-primary border-primary/20",
      };
    case "player":
      return {
        label: "Trình phát",
        badge: "bg-wave-4/12 text-wave-4 border-wave-4/25",
        iconBg: "bg-wave-4/12 text-wave-4 border-wave-4/20",
      };
    case "social":
      return {
        label: "Phòng nhạc",
        badge: "bg-wave-1/12 text-wave-1 border-wave-1/25",
        iconBg: "bg-wave-1/12 text-wave-1 border-wave-1/20",
      };
    case "studio":
      return {
        label: "Studio",
        badge: "bg-wave-2/12 text-wave-2 border-wave-2/25",
        iconBg: "bg-wave-2/12 text-wave-2 border-wave-2/20",
      };
    case "discovery":
      return {
        label: "Khám phá",
        badge: "bg-wave-3/12 text-wave-3 border-wave-3/25",
        iconBg: "bg-wave-3/12 text-wave-3 border-wave-3/20",
      };
    case "admin":
      return {
        label: "Quản trị",
        badge: "bg-success/12 text-success border-success/25",
        iconBg: "bg-success/12 text-success border-success/20",
      };
    default:
      return {
        label: "Tính năng",
        badge: "bg-muted text-muted-foreground border-border",
        iconBg: "bg-muted text-muted-foreground border-border",
      };
  }
};

interface TourLauncherModalProps {
  isOpen: boolean;
  onClose: () => void;
  tours: TourConfig[];
  hasSeenTour: (tourId: string) => boolean;
  onStartTour: (tourId: string) => void;
  onResetTours: () => void;
  hasActivePlayer: boolean;
}

export const TourLauncherModal: React.FC<TourLauncherModalProps> = ({
  isOpen,
  onClose,
  tours,
  hasSeenTour,
  onStartTour,
  onResetTours,
  hasActivePlayer,
}) => {
  const completedCount = tours.filter((t) => hasSeenTour(t.id)).length;
  const progressPercent =
    tours.length > 0 ? Math.round((completedCount / tours.length) * 100) : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-overlay/70 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Modal Window */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            role="dialog"
            aria-modal="true"
            aria-label="Khám phá TVP Music"
            className={cn(
              "relative z-10 w-[calc(100vw-2rem)] sm:w-full max-w-xl max-h-[88vh] overflow-hidden",
              "rounded-2xl sm:rounded-3xl",
              "bg-popover/95 backdrop-blur-2xl",
              "border border-border/80 shadow-floating",
              "flex flex-col text-foreground",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Subtle top accent hairline */}
            <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-primary/60 to-transparent shrink-0" />

            {/* Header */}
            <div className="px-5 pt-5 pb-4 sm:px-6 sm:pt-6 border-b border-border/50 shrink-0 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary border border-primary/20">
                    <Compass className="size-5 sm:size-5.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                      Khám phá TVP Music
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      Chọn hành trình hướng dẫn để làm chủ mọi tính năng đỉnh cao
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

              {/* Compact progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Tiến độ khám phá</span>
                  <span className="font-mono tabular-nums font-medium text-foreground/85">
                    {completedCount}/{tours.length}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${progressPercent}%` }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="h-full rounded-full bg-primary"
                  />
                </div>
              </div>
            </div>

            {/* Tour Cards List */}
            <div className="px-5 py-4 sm:px-6 flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2.5">
              {tours.map((tour) => {
                const isCompleted = hasSeenTour(tour.id);
                const isRestricted = tour.requiresActivePlayer && !hasActivePlayer;
                const TourIcon = getTourIcon(tour.iconName);
                const catMeta = getCategoryMeta(tour.category);

                return (
                  <div
                    key={tour.id}
                    className={cn(
                      "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 transition-all duration-200 border",
                      isRestricted
                        ? "border-border/40 bg-muted/30 opacity-70"
                        : isCompleted
                          ? "border-border/60 bg-surface-1/60 hover:bg-surface-1 hover:border-border-strong"
                          : "border-border/80 bg-surface-1 hover:border-primary/45 hover:bg-surface-2/70 shadow-card",
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={cn(
                          "mt-0.5 flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl border",
                          isRestricted
                            ? "bg-muted text-muted-foreground border-border"
                            : catMeta.iconBg,
                        )}
                      >
                        <TourIcon className="size-4.5 sm:size-5" />
                      </div>

                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border text-[10px] font-semibold px-2 py-0.5",
                              catMeta.badge,
                            )}
                          >
                            {catMeta.label}
                          </span>
                          {isRestricted ? (
                            <span className="inline-flex items-center gap-1 rounded-full border bg-warning/12 text-warning border-warning/25 text-[10px] font-semibold px-2 py-0.5">
                              Cần phát nhạc trước
                            </span>
                          ) : isCompleted ? (
                            <span className="inline-flex items-center gap-1 rounded-full border bg-success/12 text-success border-success/25 text-[10px] font-semibold px-2 py-0.5">
                              <CheckCircle2 className="size-3" />
                              Đã xem
                            </span>
                          ) : null}
                        </div>
                        <span className="font-semibold text-sm text-foreground leading-snug">
                          {tour.name}
                        </span>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {tour.description}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={isCompleted || isRestricted ? "outline" : "default"}
                      disabled={isRestricted}
                      className={cn(
                        "w-full sm:w-auto shrink-0 rounded-full text-xs font-semibold h-8 px-4 transition-all",
                        isRestricted && "opacity-60 cursor-not-allowed",
                      )}
                      onClick={() => {
                        if (!isRestricted) {
                          onClose();
                          onStartTour(tour.id);
                        }
                      }}
                    >
                      <span>
                        {isRestricted
                          ? "Chưa phát nhạc"
                          : isCompleted
                            ? "Xem lại"
                            : "Bắt đầu"}
                      </span>
                      <ArrowRight className="size-3.5 ml-1" />
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Footer Reset Action */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-5 py-3.5 sm:px-6 border-t border-border/50 bg-surface-1/50 text-[11px] sm:text-xs text-muted-foreground shrink-0">
              <span>{tours.length} bài hướng dẫn tương tác</span>
              <button
                type="button"
                onClick={onResetTours}
                className="flex items-center gap-1.5 hover:text-foreground transition-colors"
              >
                <RotateCcw className="size-3.5" />
                <span>Đặt lại trạng thái hướng dẫn</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
