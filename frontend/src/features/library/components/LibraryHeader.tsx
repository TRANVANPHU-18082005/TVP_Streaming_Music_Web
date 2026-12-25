import { memo } from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "@/lib/utils";
import { EASE_EXPO, type LibraryTab, type TabConfig } from "../types/index";

const ChipTab = memo(
  ({
    tab,
    isActive,
    hasData,
    onClick,
  }: {
    tab: TabConfig;
    isActive: boolean;
    hasData: boolean;
    onClick: () => void;
  }) => {
    if (!hasData) return null;

    return (
      <button
        type="button"
        role="tab"
        aria-selected={isActive}
        aria-controls={`library-panel-${tab.id}`}
        id={`library-tab-${tab.id}`}
        onClick={onClick}
        className={cn(
          "relative flex items-center gap-1.5 h-8 px-3.5 rounded-xl shrink-0 whitespace-nowrap",
          "text-sm transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "select-none",
          isActive
            ? "text-foreground font-semibold"
            : "text-muted-foreground font-medium hover:text-foreground",
        )}
      >
        {isActive && (
          <motion.span
            layoutId="library-chip-active"
            className="absolute inset-0 rounded-xl bg-card border border-border/70 shadow-sm"
            transition={{ type: "spring", stiffness: 400, damping: 34 }}
          />
        )}

        <span className="relative z-10 flex items-center gap-1.5">
          <span className={cn("transition-colors", isActive ? "text-primary" : "text-muted-foreground")}>
            {tab.icon}
          </span>
          <span className="hidden md:inline">{tab.label}</span>
          <span className="md:hidden">{tab.shortLabel || tab.label}</span>
        </span>
      </button>
    );
  },
);
ChipTab.displayName = "ChipTab";

export const SwipeDots = memo(
  ({
    activeTab,
    tabs,
    hasDataMap,
    onDotClick,
  }: {
    activeTab: LibraryTab;
    tabs: TabConfig[];
    hasDataMap: Record<LibraryTab, boolean>;
    onDotClick: (tab: LibraryTab) => void;
  }) => {
    const visibleTabs = tabs.filter((t) => hasDataMap[t.id]);
    if (visibleTabs.length < 2) return null;

    return (
      <div
        className="flex items-center justify-center gap-2 mt-5 sm:hidden"
        role="presentation"
        aria-hidden="true"
      >
        {visibleTabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onDotClick(tab.id)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
              tabIndex={-1}
            >
              <motion.span
                className={cn(
                  "block rounded-full transition-colors",
                  isActive ? "bg-primary" : "bg-foreground/25",
                )}
                animate={{
                  width: isActive ? 20 : 6,
                  height: 6,
                  opacity: isActive ? 1 : 0.45,
                }}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            </button>
          );
        })}
      </div>
    );
  },
);
SwipeDots.displayName = "SwipeDots";

export const LibraryHeader = memo(
  ({
    activeTab,
    tabs,
    hasTracks,
    hasAlbums,
    hasPlaylists,
    onTabChange,
  }: {
    activeTab: LibraryTab;
    tabs: TabConfig[];
    hasTracks: boolean;
    hasAlbums: boolean;
    hasPlaylists: boolean;
    onTabChange: (tab: LibraryTab) => void;
  }) => {
    const activeConfig = tabs.find((t) => t.id === activeTab)!;
    const hasDataMap: Record<LibraryTab, boolean> = {
      tracks: hasTracks,
      albums: hasAlbums,
      playlists: hasPlaylists,
    };

    return (
      <div className="flex flex-col gap-4 mb-7 sm:mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center size-6 rounded-md bg-primary/12 text-primary border border-primary/20">
                {activeConfig.icon}
              </div>
              <span className="text-overline text-primary">Thư viện</span>
            </div>

            <h2
              className="text-section-title font-display text-foreground leading-tight"
              id="library-section-heading"
            >
              Yêu thích{" "}
              <motion.span
                key={activeTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_EXPO }}
                className="inline-block text-primary"
              >
                {activeConfig.label}
              </motion.span>
            </h2>
          </div>

          <Link
            to={activeConfig.viewAllHref}
            aria-label={activeConfig.viewAllLabel}
            className="group inline-flex items-center gap-1.5 shrink-0 mt-1 rounded-full px-3 py-1.5 text-xs sm:text-sm font-semibold text-primary bg-primary/[0.06] border border-primary/15 hover:bg-primary/12 hover:border-primary/30 transition-colors"
          >
            <span>Xem tất cả</span>
            <ChevronRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div
          role="tablist"
          aria-label="Loại nội dung trong thư viện"
          className="inline-flex items-center gap-1 p-1 rounded-2xl w-fit max-w-full overflow-x-auto no-scrollbar bg-surface-1/85 backdrop-blur-md border border-border/70 shadow-xs"
        >
          {tabs.map((tab) => (
            <ChipTab
              key={tab.id}
              tab={tab}
              isActive={activeTab === tab.id}
              hasData={hasDataMap[tab.id]}
              onClick={() => onTabChange(tab.id)}
            />
          ))}
        </div>
      </div>
    );
  },
);
LibraryHeader.displayName = "LibraryHeader";
export default LibraryHeader;
