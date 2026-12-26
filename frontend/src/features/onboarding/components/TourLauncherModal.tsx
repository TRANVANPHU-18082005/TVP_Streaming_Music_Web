// src/features/onboarding/components/TourLauncherModal.tsx
import React, { useEffect, useMemo, useState } from "react";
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
  Navigation,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { acquireScrollLock } from "@/utils/scrollLock";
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

type CategoryFilter = "all" | "core" | "discovery" | "studio" | "social" | "admin";

const getCategoryMeta = (category?: string) => {
  switch (category) {
    case "core":
      return {
        label: "Cốt lõi",
        badge: "bg-primary/12 text-primary border-primary/25",
        iconBg: "bg-primary/12 text-primary border-primary/20",
      };
    case "player":
      return {
        label: "Trình phát",
        badge: "bg-primary/12 text-primary border-primary/25",
        iconBg: "bg-primary/12 text-primary border-primary/20",
      };
    case "social":
      return {
        label: "Phòng nhạc",
        badge: "bg-info/12 text-info border-info/25",
        iconBg: "bg-info/12 text-info border-info/20",
      };
    case "studio":
      return {
        label: "Sáng tạo",
        badge: "bg-warning/12 text-warning border-warning/25",
        iconBg: "bg-warning/12 text-warning border-warning/20",
      };
    case "discovery":
      return {
        label: "Khám phá",
        badge: "bg-primary/12 text-primary border-primary/25",
        iconBg: "bg-primary/12 text-primary border-primary/20",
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
  currentPath?: string;
  isAdmin?: boolean;
  isAuthenticated?: boolean;
}

export const TourLauncherModal: React.FC<TourLauncherModalProps> = ({
  isOpen,
  onClose,
  tours,
  hasSeenTour,
  onStartTour,
  onResetTours,
  hasActivePlayer,
  currentPath = "/",
  isAdmin = false,
  isAuthenticated = true,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>("all");

  useEffect(() => {
    if (!isOpen) return;
    const release = acquireScrollLock("tour-launcher-modal");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [isOpen, onClose]);

  const visibleTours = useMemo(
    () => tours.filter((t) => t.category !== "admin" || isAdmin),
    [tours, isAdmin],
  );

  const isOnTourRoute = (tour: TourConfig): boolean => {
    if (!tour.requiresRoute) return currentPath === "/";
    return currentPath.startsWith(tour.requiresRoute);
  };

  const filteredTours = useMemo(() => {
    const matched = visibleTours.filter((t) => {
      if (filter === "all") return true;
      if (filter === "core") return t.category === "core" || t.category === "player";
      return t.category === filter;
    });
    return [...matched].sort((a, b) => {
      const aMatch = isOnTourRoute(a) ? 0 : 1;
      const bMatch = isOnTourRoute(b) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [visibleTours, filter, currentPath]);

  const completedCount = visibleTours.filter((t) => hasSeenTour(t.id)).length;
  const progressPercent =
    visibleTours.length > 0
      ? Math.round((completedCount / visibleTours.length) * 100)
      : 0;

  const filterTabs: { id: CategoryFilter; label: string }[] = [
    { id: "all", label: "Tất cả" },
    { id: "core", label: "Cốt lõi" },
    { id: "discovery", label: "Khám phá" },
    { id: "studio", label: "Sáng tạo" },
    { id: "social", label: "Phòng nhạc" },
    ...(isAdmin ? [{ id: "admin" as const, label: "Quản trị" }] : []),
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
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

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Khám phá TVP Music"
            className={cn(
              "relative z-10 w-[calc(100vw-2rem)] sm:w-full max-w-xl max-h-[88dvh] overflow-hidden",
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

            {/* Header */}
            <div className="px-5 pt-5 pb-4 sm:px-6 sm:pt-6 border-b border-border/60 shrink-0 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary border border-primary/20">
                    <Compass className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                      Khám phá TVP Music
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      Chọn hướng dẫn tương tác — tự động mở đúng trang và làm nổi bật từng nút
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

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Tiến độ hoàn thành</span>
                  <span className="font-mono tabular-nums font-semibold text-foreground/85">
                    {completedCount}/{visibleTours.length} ({progressPercent}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Category filter pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
                {filterTabs.map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={cn(
                        "shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-colors",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-surface-1 text-muted-foreground border-border/70 hover:text-foreground hover:bg-surface-2",
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tour List */}
            <div className="px-5 py-4 sm:px-6 flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-2.5">
              {filteredTours.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  Chưa có hướng dẫn trong mục này.
                </p>
              ) : (
                filteredTours.map((tour) => {
                  const isCompleted = hasSeenTour(tour.id);
                  const isRestricted = tour.requiresActivePlayer && !hasActivePlayer;
                  const needsAuth = Boolean(tour.requiresAuth && !isAuthenticated);
                  const onRoute = isOnTourRoute(tour);
                  const TourIcon = getTourIcon(tour.iconName);
                  const catMeta = getCategoryMeta(tour.category);

                  const handleActivate = () => {
                    if (isRestricted) {
                      onStartTour(tour.id);
                      return;
                    }
                    onClose();
                    onStartTour(tour.id);
                  };

                  return (
                    <div
                      key={tour.id}
                      role="button"
                      tabIndex={0}
                      aria-disabled={isRestricted || undefined}
                      onClick={handleActivate}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleActivate();
                        }
                      }}
                      className={cn(
                        "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4 transition-colors duration-150 border",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isRestricted
                          ? "border-border/50 bg-surface-1/40 opacity-75 cursor-not-allowed"
                          : onRoute
                            ? "border-primary/35 bg-primary/[0.06] hover:border-primary/55 hover:bg-primary/[0.1] cursor-pointer"
                            : isCompleted
                              ? "border-border/60 bg-surface-1/60 hover:bg-surface-1 hover:border-border-strong cursor-pointer"
                              : "border-border/80 bg-surface-1 hover:border-primary/40 hover:bg-surface-2/80 cursor-pointer",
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
                          <TourIcon className="size-4.5 sm:size-5" aria-hidden="true" />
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
                            <span className="inline-flex items-center rounded-full border border-border/70 bg-surface-2 text-[10px] font-mono tabular-nums text-muted-foreground px-2 py-0.5">
                              {tour.steps.length} bước
                            </span>
                            {onRoute && (
                              <span className="inline-flex items-center rounded-full border bg-primary/12 text-primary border-primary/25 text-[10px] font-semibold px-2 py-0.5">
                                Trang hiện tại
                              </span>
                            )}
                            {isRestricted ? (
                              <span className="inline-flex items-center gap-1 rounded-full border bg-warning/12 text-warning border-warning/25 text-[10px] font-semibold px-2 py-0.5">
                                Cần phát nhạc
                              </span>
                            ) : needsAuth ? (
                              <span className="inline-flex items-center gap-1 rounded-full border bg-warning/12 text-warning border-warning/25 text-[10px] font-semibold px-2 py-0.5">
                                Cần đăng nhập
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
                          {!onRoute && tour.requiresRoute && !isRestricted && !needsAuth && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary/90 mt-0.5">
                              <Navigation className="size-3 shrink-0" aria-hidden="true" />
                              Tự động mở trang tương ứng
                            </span>
                          )}
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant={
                          isRestricted
                            ? "outline"
                            : needsAuth
                              ? "secondary"
                              : isCompleted
                                ? "secondary"
                                : "brand"
                        }
                        disabled={isRestricted}
                        className="w-full sm:w-auto shrink-0 rounded-full text-xs font-semibold h-8 px-4"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleActivate();
                        }}
                      >
                        <span>
                          {isRestricted
                            ? "Chưa phát"
                            : needsAuth
                              ? "Đăng nhập"
                              : isCompleted
                                ? "Xem lại"
                                : "Bắt đầu"}
                        </span>
                        <ArrowRight className="size-3.5 ml-1" />
                      </Button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6 border-t border-border/60 bg-surface-1/70 text-xs text-muted-foreground shrink-0">
              <span>{visibleTours.length} hành trình khả dụng</span>
              <button
                type="button"
                onClick={onResetTours}
                className="inline-flex items-center gap-1.5 font-medium hover:text-foreground transition-colors"
              >
                <RotateCcw className="size-3.5" />
                <span>Đặt lại tiến độ</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
