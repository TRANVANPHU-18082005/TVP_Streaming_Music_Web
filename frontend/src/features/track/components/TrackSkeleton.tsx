// ─────────────────────────────────────────────────────────────────────────────
// SKELETON — Matches 60px TrackList grid row rhythm
// ─────────────────────────────────────────────────────────────────────────────

import { memo } from "react";
import { cn } from "@/lib/utils";
import { TRACK_LIST_GRID_CLS } from "./TrackRowShell";

export const TrackSkeleton = memo(({ length = 5 }: { length?: number }) => (
  <div
    className="flex flex-col rounded-2xl border border-border/50 bg-card/60 overflow-hidden"
    role="status"
    aria-busy="true"
    aria-label="Đang tải danh sách bài hát"
  >
    {Array.from({ length }, (_, i) => {
      const i10 = i % 10;
      const titleW = 42 + (i % 4) * 12;
      const artistW = 26 + (i % 3) * 10;
      const albumW = 40 + (i % 4) * 12;
      return (
        <div
          key={i}
          className={cn(
            TRACK_LIST_GRID_CLS,
            "h-[60px] border-b border-border/30 last:border-b-0",
          )}
          style={{ opacity: Math.max(0.35, 1 - i10 * 0.06) }}
          aria-hidden="true"
        >
          <div className="flex items-center justify-center">
            <div className="skeleton size-3.5 rounded-sm bg-surface-3" />
          </div>

          <div className="flex items-center gap-3 min-w-0">
            <div className="skeleton size-10 shrink-0 rounded-lg bg-surface-3" />
            <div className="flex-1 space-y-2 min-w-0">
              <div
                className="skeleton h-3 rounded-full bg-surface-3"
                style={{ width: `${titleW}%` }}
              />
              <div
                className="skeleton h-2.5 rounded-full bg-surface-2"
                style={{ width: `${artistW}%` }}
              />
            </div>
          </div>

          <div className="hidden md:flex items-center min-w-0">
            <div
              className="skeleton h-2.5 rounded-full bg-surface-2"
              style={{ width: `${albumW}%` }}
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <div className="skeleton size-4 rounded-full bg-surface-2" />
            <div className="skeleton h-2.5 w-9 rounded-full bg-surface-3" />
          </div>

          <div className="flex items-center justify-center">
            <div className="skeleton size-6 rounded-full bg-surface-2" />
          </div>
        </div>
      );
    })}
  </div>
));
TrackSkeleton.displayName = "TrackSkeleton";
export default TrackSkeleton;
