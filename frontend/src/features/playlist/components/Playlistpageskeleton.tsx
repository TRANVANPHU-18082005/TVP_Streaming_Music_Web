import React, { memo } from "react";
import { ListMusic } from "lucide-react";
import { cn } from "@/lib/utils";
import { GRID_LAYOUT } from "@/config/constants";

const SKELETON_CARD_COUNT = 18;

const CARD_TITLE_WIDTHS = [
  "68%",
  "52%",
  "78%",
  "60%",
  "72%",
  "48%",
  "65%",
  "80%",
  "56%",
  "70%",
  "46%",
  "74%",
  "62%",
  "76%",
  "54%",
  "82%",
  "58%",
  "68%",
] as const;

const CARD_META_WIDTHS = [
  "55%",
  "42%",
  "62%",
  "48%",
  "58%",
  "38%",
  "52%",
  "60%",
  "44%",
  "56%",
  "36%",
  "50%",
  "46%",
  "64%",
  "40%",
  "54%",
  "44%",
  "55%",
] as const;

const staggerDelay = (i: number) => Math.min(i * 45, 700);

const HeroSkeleton = memo(() => (
  <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
    <div className="flex items-center gap-2 mb-3">
      <div
        className="flex items-center justify-center size-7 rounded-lg shrink-0 bg-primary/10 border border-primary/20 text-primary/40"
        aria-hidden="true"
      >
        <ListMusic className="size-4" />
      </div>
      <div className="skeleton skeleton-text w-24 h-3.5" />
    </div>
    <div className="skeleton h-10 sm:h-12 w-56 sm:w-72 rounded-xl mb-2" />
    <div className="skeleton skeleton-text w-80 sm:w-[28rem] h-4 mb-5" />
    <div
      className="divider-glow mb-5 opacity-25"
      style={{ maxWidth: "32rem" }}
      aria-hidden="true"
    />
  </header>
));
HeroSkeleton.displayName = "HeroSkeleton";

const FilterBarSkeleton = memo(() => (
  <div
    className="rounded-2xl border border-border/60 bg-card/80 shadow-raised p-3 flex items-center gap-2.5"
    aria-hidden="true"
  >
    <div className="skeleton h-10 flex-1 rounded-xl" />
    <div className="skeleton h-10 w-12 sm:w-[168px] rounded-xl shrink-0" />
    <div className="skeleton h-10 w-12 sm:w-[108px] rounded-xl shrink-0" />
  </div>
));
FilterBarSkeleton.displayName = "FilterBarSkeleton";

const PlaylistCardSkeleton = memo(({ index }: { index: number }) => (
  <div
    className="flex flex-col gap-3 p-2"
    style={{ animationDelay: `${staggerDelay(index)}ms` }}
    aria-hidden="true"
  >
    <div className="relative aspect-square overflow-hidden rounded-2xl shadow-raised">
      <div className="skeleton absolute inset-0 rounded-2xl" />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-media-bg/45 to-transparent" />
    </div>
    <div className="flex flex-col gap-1.5 px-1">
      <div
        className="skeleton h-4 rounded-full"
        style={{ width: CARD_TITLE_WIDTHS[index % CARD_TITLE_WIDTHS.length] }}
      />
      <div
        className="skeleton h-3 rounded-full"
        style={{ width: CARD_META_WIDTHS[index % CARD_META_WIDTHS.length] }}
      />
    </div>
  </div>
));
PlaylistCardSkeleton.displayName = "PlaylistCardSkeleton";

const PaginationSkeleton = memo(() => (
  <div
    className="rounded-2xl border border-border/60 bg-card/80 shadow-raised p-4"
    aria-hidden="true"
  >
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div className="skeleton skeleton-text w-32 h-3.5" />
      <div className="flex items-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton size-9 rounded-lg" />
        ))}
      </div>
      <div className="hidden sm:block skeleton skeleton-text w-24 h-3.5" />
    </div>
  </div>
));
PaginationSkeleton.displayName = "PaginationSkeleton";

interface PlaylistPageSkeletonProps {
  cardCount?: number;
}

const PlaylistPageSkeleton: React.FC<PlaylistPageSkeletonProps> = memo(
  ({ cardCount = SKELETON_CARD_COUNT }) => (
    <div
      className="relative min-h-screen pb-28"
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách phát"
    >
      <HeroSkeleton />
      <main className="section-container space-y-6 sm:space-y-8">
        <FilterBarSkeleton />
        <section className="min-h-[50vh]" aria-label="Đang tải playlist">
          <div className={cn(GRID_LAYOUT)}>
            {Array.from({ length: cardCount }, (_, i) => (
              <PlaylistCardSkeleton key={i} index={i} />
            ))}
          </div>
        </section>
        <PaginationSkeleton />
      </main>
      <span className="sr-only">Đang tải danh sách phát, vui lòng chờ…</span>
    </div>
  ),
);

PlaylistPageSkeleton.displayName = "PlaylistPageSkeleton";
export default PlaylistPageSkeleton;
