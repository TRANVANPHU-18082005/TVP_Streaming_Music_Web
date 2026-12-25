import React, { memo } from "react";
import { Disc3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { GRID_LAYOUT } from "@/config/constants";

const SKELETON_CARD_COUNT = 18;

const CARD_TITLE_WIDTHS = [
  "70%",
  "55%",
  "80%",
  "65%",
  "75%",
  "58%",
  "72%",
  "62%",
  "78%",
  "54%",
  "68%",
  "60%",
  "74%",
  "52%",
  "66%",
  "82%",
  "56%",
  "70%",
] as const;
const CARD_ARTIST_WIDTHS = [
  "50%",
  "42%",
  "58%",
  "45%",
  "52%",
  "38%",
  "48%",
  "44%",
  "55%",
  "40%",
  "50%",
  "36%",
  "46%",
  "42%",
  "54%",
  "38%",
  "48%",
  "50%",
] as const;

const staggerDelay = (i: number) => Math.min(i * 45, 700);

const HeroSkeleton = memo(() => (
  <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
    <div className="flex items-center gap-2 mb-3">
      <div
        className="flex items-center justify-center size-7 rounded-lg shrink-0 bg-primary/10 border border-primary/20 text-primary/40"
        aria-hidden="true"
      >
        <Disc3 className="size-4" />
      </div>
      <div className="skeleton skeleton-text w-20 h-3.5" />
    </div>
    <div className="skeleton h-10 sm:h-12 w-64 sm:w-80 rounded-xl mb-2" />
    <div className="skeleton skeleton-text w-72 sm:w-96 h-4 mb-5" />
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
    <div className="skeleton h-10 w-12 sm:w-[160px] rounded-xl shrink-0" />
    <div className="skeleton h-10 w-12 sm:w-[108px] rounded-xl shrink-0" />
  </div>
));
FilterBarSkeleton.displayName = "FilterBarSkeleton";

const AlbumCardSkeleton = memo(({ index }: { index: number }) => (
  <div
    className="flex flex-col gap-3 p-2"
    style={{ animationDelay: `${staggerDelay(index)}ms` }}
    aria-hidden="true"
  >
    <div className="skeleton skeleton-cover w-full aspect-square rounded-2xl" />
    <div className="space-y-2 px-1">
      <div
        className="skeleton skeleton-text h-4 rounded-full"
        style={{ width: CARD_TITLE_WIDTHS[index % CARD_TITLE_WIDTHS.length] }}
      />
      <div
        className="skeleton skeleton-text h-3 rounded-full"
        style={{ width: CARD_ARTIST_WIDTHS[index % CARD_ARTIST_WIDTHS.length] }}
      />
    </div>
  </div>
));
AlbumCardSkeleton.displayName = "AlbumCardSkeleton";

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

const AlbumPageSkeleton: React.FC<{ cardCount?: number }> = memo(
  ({ cardCount = SKELETON_CARD_COUNT }) => (
    <div
      className="relative min-h-screen pb-28"
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách đĩa nhạc"
    >
      <HeroSkeleton />
      <main className="section-container space-y-6 sm:space-y-8">
        <FilterBarSkeleton />
        <section className="min-h-[50vh]" aria-label="Đang tải đĩa nhạc">
          <div className={cn(GRID_LAYOUT)}>
            {Array.from({ length: cardCount }, (_, i) => (
              <AlbumCardSkeleton key={i} index={i} />
            ))}
          </div>
        </section>
        <PaginationSkeleton />
      </main>
      <span className="sr-only">Đang tải danh sách đĩa nhạc, vui lòng chờ…</span>
    </div>
  ),
);

AlbumPageSkeleton.displayName = "AlbumPageSkeleton";
export default AlbumPageSkeleton;
