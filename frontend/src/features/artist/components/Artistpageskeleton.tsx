import React, { memo } from "react";
import { Mic2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { GRID_LAYOUT } from "@/config/constants";

const SKELETON_CARD_COUNT = 18;

const CARD_NAME_WIDTHS = [
  "72%",
  "58%",
  "82%",
  "64%",
  "76%",
  "54%",
  "68%",
  "80%",
  "60%",
  "74%",
  "52%",
  "70%",
  "66%",
  "78%",
  "56%",
  "84%",
  "62%",
  "72%",
] as const;
const CARD_STAT_WIDTHS = [
  "48%",
  "38%",
  "55%",
  "42%",
  "50%",
  "36%",
  "45%",
  "52%",
  "40%",
  "48%",
  "34%",
  "46%",
  "44%",
  "54%",
  "38%",
  "50%",
  "42%",
  "48%",
] as const;
const CARD_BIO_WIDTHS_1 = [
  "90%",
  "85%",
  "95%",
  "88%",
  "92%",
  "80%",
  "87%",
  "93%",
  "82%",
  "90%",
  "78%",
  "86%",
  "89%",
  "94%",
  "83%",
  "91%",
  "84%",
  "90%",
] as const;
const CARD_BIO_WIDTHS_2 = [
  "65%",
  "55%",
  "72%",
  "60%",
  "68%",
  "52%",
  "62%",
  "70%",
  "57%",
  "65%",
  "50%",
  "60%",
  "63%",
  "71%",
  "58%",
  "67%",
  "61%",
  "65%",
] as const;

const staggerDelay = (i: number) => Math.min(i * 45, 700);

const HeroSkeleton = memo(() => (
  <header className="section-container pt-10 pb-5 sm:pt-14 sm:pb-8">
    <div className="flex items-center gap-2 mb-3">
      <div
        className="flex items-center justify-center size-7 rounded-lg shrink-0 bg-primary/10 border border-primary/20 text-primary/40"
        aria-hidden="true"
      >
        <Mic2 className="size-4" />
      </div>
      <div className="skeleton skeleton-text w-16 h-3.5" />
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
    <div className="skeleton h-10 w-12 sm:w-[175px] rounded-xl shrink-0" />
    <div className="skeleton h-10 w-12 sm:w-[108px] rounded-xl shrink-0" />
  </div>
));
FilterBarSkeleton.displayName = "FilterBarSkeleton";

const ArtistCardSkeleton = memo(({ index }: { index: number }) => (
  <div
    className="flex flex-col bg-card rounded-2xl overflow-hidden border border-border/60 shadow-raised"
    style={{ animationDelay: `${staggerDelay(index)}ms` }}
    aria-hidden="true"
  >
    <div className="skeleton skeleton-cover w-full aspect-square rounded-none" />
    <div className="p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 flex-1">
      <div
        className="skeleton h-5 rounded-full"
        style={{ width: CARD_NAME_WIDTHS[index % CARD_NAME_WIDTHS.length] }}
      />
      <div className="flex items-center gap-2">
        <div className="skeleton h-3.5 w-14 rounded-full" />
        <div className="hidden sm:block skeleton size-[4px] rounded-full" />
        <div
          className="hidden sm:block skeleton h-3.5 rounded-full"
          style={{ width: CARD_STAT_WIDTHS[index % CARD_STAT_WIDTHS.length] }}
        />
      </div>
      <div className="hidden md:flex flex-col gap-1.5">
        <div
          className="skeleton h-3 rounded-full"
          style={{ width: CARD_BIO_WIDTHS_1[index % CARD_BIO_WIDTHS_1.length] }}
        />
        <div
          className="skeleton h-3 rounded-full"
          style={{ width: CARD_BIO_WIDTHS_2[index % CARD_BIO_WIDTHS_2.length] }}
        />
      </div>
      <div className="skeleton skeleton-btn w-full mt-auto rounded-xl" />
    </div>
  </div>
));
ArtistCardSkeleton.displayName = "ArtistCardSkeleton";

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

interface ArtistPageSkeletonProps {
  cardCount?: number;
}

const ArtistPageSkeleton: React.FC<ArtistPageSkeletonProps> = memo(
  ({ cardCount = SKELETON_CARD_COUNT }) => (
    <div
      className="relative min-h-screen pb-28"
      role="status"
      aria-busy="true"
      aria-label="Đang tải danh sách nghệ sĩ"
    >
      <HeroSkeleton />
      <main className="section-container space-y-6 sm:space-y-8">
        <FilterBarSkeleton />
        <section className="min-h-[50vh]" aria-label="Đang tải nghệ sĩ">
          <div className={cn(GRID_LAYOUT)}>
            {Array.from({ length: cardCount }, (_, i) => (
              <ArtistCardSkeleton key={i} index={i} />
            ))}
          </div>
        </section>
        <PaginationSkeleton />
      </main>
      <span className="sr-only">Đang tải danh sách nghệ sĩ, vui lòng chờ…</span>
    </div>
  ),
);

ArtistPageSkeleton.displayName = "ArtistPageSkeleton";
export default ArtistPageSkeleton;
