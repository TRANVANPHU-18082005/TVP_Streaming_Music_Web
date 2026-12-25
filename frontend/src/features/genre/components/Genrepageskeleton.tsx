import React, { memo } from "react";
import { KeyboardMusic } from "lucide-react";
import { GRID_LAYOUT } from "@/config/constants";
import { cn } from "@/lib/utils";

const SKELETON_CARD_COUNT = 12;

const CARD_NAME_WIDTHS = [
  "68%",
  "52%",
  "76%",
  "60%",
  "72%",
  "48%",
  "64%",
  "78%",
  "55%",
  "70%",
  "50%",
  "66%",
] as const;

const CARD_META_WIDTHS = [
  "44%",
  "34%",
  "50%",
  "38%",
  "46%",
  "30%",
  "42%",
  "48%",
  "36%",
  "44%",
  "32%",
  "40%",
] as const;

const staggerDelay = (i: number) => Math.min(i * 40, 600);

const HeroSkeleton = memo(() => (
  <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
    <div className="flex items-center gap-2 mb-3">
      <div
        className="flex items-center justify-center size-7 rounded-lg shrink-0 bg-primary/10 border border-primary/20 text-primary/40"
        aria-hidden="true"
      >
        <KeyboardMusic className="size-4" />
      </div>
      <div className="skeleton skeleton-text w-16 h-3.5" />
    </div>

    <div className="skeleton h-10 sm:h-12 w-56 sm:w-[22rem] rounded-lg mb-2" />
    <div className="skeleton skeleton-text w-72 sm:w-[26rem] h-4 mb-5" />
    <div
      className="divider-glow opacity-25"
      style={{ maxWidth: "32rem" }}
      aria-hidden="true"
    />
  </header>
));
HeroSkeleton.displayName = "HeroSkeleton";

const FilterBarSkeleton = memo(() => (
  <div
    className="rounded-2xl border border-border/60 bg-card/80 shadow-raised p-3 space-y-2.5"
    aria-hidden="true"
  >
    <div className="flex items-center gap-2.5">
      <div className="skeleton h-10 flex-1 rounded-xl" />
      <div className="skeleton h-10 w-12 sm:w-[180px] rounded-xl" />
      <div className="skeleton h-10 w-12 sm:w-[100px] rounded-xl" />
    </div>
    <div className="flex items-center gap-1.5">
      <div className="skeleton h-7 w-16 rounded-full" />
      <div className="skeleton h-7 w-24 rounded-full" />
      <div className="skeleton h-7 w-24 rounded-full" />
    </div>
  </div>
));
FilterBarSkeleton.displayName = "FilterBarSkeleton";

const GenreCardSkeleton = memo(({ index }: { index: number }) => {
  const nameWidth = CARD_NAME_WIDTHS[index % CARD_NAME_WIDTHS.length];
  const metaWidth = CARD_META_WIDTHS[index % CARD_META_WIDTHS.length];

  return (
    <div
      className="flex flex-col gap-3 p-2"
      style={{ animationDelay: `${staggerDelay(index)}ms` }}
      aria-hidden="true"
    >
      <div className="skeleton aspect-square rounded-2xl w-full shadow-raised" />
      <div className="px-1 space-y-1.5">
        <div
          className="skeleton h-4 rounded-md"
          style={{ width: nameWidth }}
        />
        <div
          className="skeleton h-3 rounded-full opacity-70"
          style={{ width: metaWidth }}
        />
      </div>
    </div>
  );
});
GenreCardSkeleton.displayName = "GenreCardSkeleton";

const PaginationSkeleton = memo(() => (
  <div
    className="rounded-2xl border border-border/60 bg-card shadow-raised p-4"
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

const GenrePageSkeleton: React.FC<{ cardCount?: number }> = memo(
  ({ cardCount = SKELETON_CARD_COUNT }) => (
    <div
      className="relative min-h-screen pb-28"
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách thể loại"
    >
      <HeroSkeleton />

      <main className="section-container space-y-6 sm:space-y-8">
        <FilterBarSkeleton />

        <section className="min-h-[50vh]" aria-label="Đang tải thể loại">
          <div className={cn(GRID_LAYOUT)}>
            {Array.from({ length: cardCount }, (_, i) => (
              <GenreCardSkeleton key={i} index={i} />
            ))}
          </div>
        </section>

        <PaginationSkeleton />
      </main>

      <span className="sr-only">Đang tải danh mục thể loại, vui lòng chờ…</span>
    </div>
  ),
);

GenrePageSkeleton.displayName = "GenrePageSkeleton";
export default GenrePageSkeleton;
