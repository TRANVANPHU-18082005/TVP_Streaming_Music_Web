// src/layouts/client/components/MobileBottomNav.tsx
import React, { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home,
  ChartBar,
  AudioWaveform,
  TvMinimalPlay,
  Grid,
} from "lucide-react";
import { CLIENT_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";

export const MobileBottomNav = memo(() => {
  const location = useLocation();

  const handleOpenDrawer = (e: React.MouseEvent) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("tvp-open-mobile-menu"));
  };

  const isHome = location.pathname === CLIENT_PATHS.HOME || location.pathname === "/";
  const isChart = location.pathname.includes(CLIENT_PATHS.CHART_TOP);
  const isForMe = location.pathname.includes(CLIENT_PATHS.FOR_ME);
  const isShorts = location.pathname.includes(CLIENT_PATHS.SHORTS);

  const navItems = [
    {
      label: "Trang chủ",
      path: CLIENT_PATHS.HOME,
      icon: Home,
      active: isHome,
      tourId: "bottom-nav-home",
    },
    {
      label: "BXH",
      path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.CHART_TOP}`,
      icon: ChartBar,
      active: isChart,
      tourId: "bottom-nav-chart",
    },
    {
      label: "Cho bạn",
      path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.FOR_ME}`,
      icon: AudioWaveform,
      active: isForMe,
      tourId: "bottom-nav-for-me",
    },
    {
      label: "Shorts",
      path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.SHORTS}`,
      icon: TvMinimalPlay,
      active: isShorts,
      tourId: "bottom-nav-shorts",
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className={cn(
        "fixed bottom-0 inset-x-0 z-40 md:hidden",
        "h-16 bg-background/95 dark:bg-zinc-950/95 backdrop-blur-2xl",
        "border-t border-border/50 shadow-[0_-8px_24px_rgba(0,0,0,0.12)]",
        "flex items-center justify-around px-2",
        "pb-[env(safe-area-inset-bottom,0px)] select-none",
      )}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.path}
            to={item.path}
            data-tour={item.tourId}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center justify-center flex-1 h-full py-1",
              "transition-colors duration-200 active:scale-95 group",
              item.active
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <div className="relative flex items-center justify-center">
              <Icon
                className={cn(
                  "size-5 transition-transform duration-200",
                  item.active && "scale-110",
                )}
                aria-hidden="true"
              />
              {item.active && (
                <motion.span
                  layoutId="mobile-bottom-active-indicator"
                  className="absolute -bottom-1.5 size-1 rounded-full bg-primary shadow-sm shadow-primary"
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              )}
            </div>
            <span
              className={cn(
                "text-[10.5px] mt-1 transition-all leading-tight",
                item.active ? "font-bold text-primary" : "font-medium text-muted-foreground/80",
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}

      {/* Menu / Khám phá Drawer Button */}
      <button
        type="button"
        data-tour="bottom-nav-explore"
        onClick={handleOpenDrawer}
        aria-label="Mở tất cả tính năng"
        className={cn(
          "relative flex flex-col items-center justify-center flex-1 h-full py-1",
          "text-muted-foreground hover:text-foreground transition-colors duration-200 active:scale-95",
        )}
      >
        <div className="flex items-center justify-center size-5">
          <Grid className="size-5" aria-hidden="true" />
        </div>
        <span className="text-[10.5px] mt-1 font-medium text-muted-foreground/80 leading-tight">
          Khám phá
        </span>
      </button>
    </nav>
  );
});

MobileBottomNav.displayName = "MobileBottomNav";
