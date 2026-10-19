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

const getCategoryBadge = (category?: string) => {
  switch (category) {
    case "core":
      return { label: "Hệ sinh thái", color: "bg-primary/10 text-primary border-primary/20" };
    case "player":
      return { label: "Trình phát", color: "bg-amber-500/10 text-amber-500 border-amber-500/20" };
    case "social":
      return { label: "Phòng nhạc", color: "bg-purple-500/10 text-purple-400 border-purple-500/20" };
    case "studio":
      return { label: "Studio", color: "bg-rose-500/10 text-rose-400 border-rose-500/20" };
    case "discovery":
      return { label: "Khám phá", color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" };
    case "admin":
      return { label: "Quản trị", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" };
    default:
      return { label: "Tính năng", color: "bg-muted text-muted-foreground border-border" };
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
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/75 backdrop-blur-md"
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className={cn(
            "relative z-10 w-[calc(100vw-2rem)] sm:w-full max-w-xl max-h-[90vh] overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8",
            "bg-background/95 dark:bg-zinc-950/95 backdrop-blur-2xl",
            "border border-primary/20 shadow-2xl flex flex-col gap-4 sm:gap-6 font-sans text-foreground"
          )}
        >
          {/* Header */}
          <div className="flex items-start sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="flex size-9 sm:size-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-primary/15 text-primary shadow-inner">
                <Compass className="size-5 sm:size-6" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                  Khám phá TVP Music
                </h2>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                  Chọn hành trình hướng dẫn để làm chủ mọi tính năng đỉnh cao
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="rounded-full p-1.5 sm:p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
              title="Đóng"
              aria-label="Đóng"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Tour Cards List */}
          <div className="flex flex-col gap-2.5 sm:gap-3 flex-1 min-h-0 overflow-y-auto pr-1">
            {tours.map((tour) => {
              const isCompleted = hasSeenTour(tour.id);
              const isPlayer = tour.category === "player";
              const isRestricted = tour.requiresActivePlayer && !hasActivePlayer;
              const TourIcon = getTourIcon(tour.iconName);
              const catBadge = getCategoryBadge(tour.category);

              return (
                <div
                  key={tour.id}
                  className={cn(
                    "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 transition-all duration-200 border",
                    isRestricted
                      ? "border-border/40 bg-muted/20 opacity-75"
                      : "hover:border-primary/50 hover:bg-muted/40",
                    !isRestricted && isCompleted && "border-border/50 bg-card/40",
                    !isRestricted && !isCompleted && "border-primary/30 bg-primary/5 shadow-sm"
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        "mt-0.5 flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl",
                        isRestricted
                          ? "bg-muted text-muted-foreground"
                          : isPlayer
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-primary/15 text-primary"
                      )}
                    >
                      <TourIcon className="size-4.5 sm:size-5" />
                    </div>

                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-xs sm:text-sm text-foreground">
                          {tour.name}
                        </span>
                        <span className={cn("inline-flex items-center rounded-full border text-[10px] font-medium px-2 py-0.2", catBadge.color)}>
                          {catBadge.label}
                        </span>
                        {isRestricted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-500 text-[10px] font-medium px-2 py-0.5">
                            Cần phát nhạc trước
                          </span>
                        ) : isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-medium px-2 py-0.5">
                            <CheckCircle2 className="size-3" />
                            Đã xem
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed">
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
                      !isRestricted && !isCompleted && "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm",
                      isRestricted && "border-border/50 text-muted-foreground cursor-not-allowed opacity-60"
                    )}
                    onClick={() => {
                      if (!isRestricted) {
                        onClose();
                        onStartTour(tour.id);
                      }
                    }}
                  >
                    <span>{isRestricted ? "Chưa phát nhạc" : isCompleted ? "Xem lại" : "Bắt đầu"}</span>
                    <ArrowRight className="size-3.5 ml-1" />
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Footer Reset Action */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-border/40 text-[11px] sm:text-xs text-muted-foreground">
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
    </AnimatePresence>
  );
};
