import { memo } from "react";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";
import { EASE_EXPO, type TrackTab, type TabConfig } from "../types/index";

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
        aria-controls={`track-panel-${tab.id}`}
        id={`track-tab-${tab.id}`}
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
            layoutId="track-chip-active"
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
    activeTab: TrackTab;
    tabs: TabConfig[];
    hasDataMap: Record<TrackTab, boolean>;
    onDotClick: (tab: TrackTab) => void;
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

export const TrackSectionHeader = memo(
  ({
    activeTab,
    tabs,
    hasDataMap,
    onTabChange,
  }: {
    activeTab: TrackTab;
    tabs: TabConfig[];
    hasDataMap: Record<TrackTab, boolean>;
    onTabChange: (tab: TrackTab) => void;
  }) => {
    const activeConfig = tabs.find((t) => t.id === activeTab)!;

    return (
      <div className="flex flex-col gap-4 mb-7 sm:mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center size-6 rounded-md bg-primary/12 text-primary border border-primary/20">
                {activeConfig.icon}
              </div>
              <span className="text-overline text-primary">Khám phá</span>
            </div>

            <h2
              className="text-section-title font-display text-foreground leading-tight"
              id="track-section-heading"
            >
              Bài hát{" "}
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
        </div>

        <div
          role="tablist"
          aria-label="Loại danh sách bài hát"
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
TrackSectionHeader.displayName = "TrackSectionHeader";
export default TrackSectionHeader;
