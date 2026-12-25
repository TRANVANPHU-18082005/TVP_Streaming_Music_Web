"use client";

import React, { memo } from "react";
import { ChevronLeft, Music4, Hash, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const TRACK_ROW_COUNT_PAGE = 8;
const TRACK_ROW_COUNT_EMBEDDED = 5;
const SUBGENRE_COUNT_PAGE = 5;
const SUBGENRE_COUNT_EMBEDDED = 4;

const TRACK_TITLE_WIDTHS = [
  "65%",
  "80%",
  "52%",
  "72%",
  "48%",
  "85%",
  "60%",
  "68%",
] as const;

const TRACK_ARTIST_WIDTHS = [
  "42%",
  "55%",
  "36%",
  "50%",
  "44%",
  "58%",
  "38%",
  "48%",
] as const;

const ActionBarSkeleton = memo(({ compact = false }: { compact?: boolean }) => (
  <div
    className="flex items-center gap-2.5 sm:gap-3"
    aria-hidden="true"
    role="presentation"
  >
    <div
      className={cn(
        "skeleton rounded-full shrink-0",
        compact ? "size-12" : "size-14 sm:size-16",
      )}
    />
    <div className="skeleton size-10 sm:size-11 rounded-full" />
    <div className="flex-1" />
    <div className="skeleton size-10 rounded-full" />
  </div>
));
ActionBarSkeleton.displayName = "ActionBarSkeleton";

const TrackRowSkeleton = memo(({ index }: { index: number }) => {
  const titleW = TRACK_TITLE_WIDTHS[index % TRACK_TITLE_WIDTHS.length];
  const artistW = TRACK_ARTIST_WIDTHS[index % TRACK_ARTIST_WIDTHS.length];

  return (
    <div
      className="flex items-center gap-3 px-3 py-2"
      style={{ animationDelay: `${Math.min(index * 60, 480)}ms` }}
      aria-hidden="true"
    >
      <div className="skeleton size-9 rounded-lg shrink-0" />
      <div className="flex-1 space-y-1.5 min-w-0">
        <div className="skeleton h-3 rounded-full" style={{ width: titleW }} />
        <div
          className="skeleton h-2.5 rounded-full opacity-70"
          style={{ width: artistW }}
        />
      </div>
      <div className="skeleton h-3 w-10 rounded-full shrink-0" />
    </div>
  );
});
TrackRowSkeleton.displayName = "TrackRowSkeleton";

const TrackListSkeleton = memo(({ count }: { count: number }) => (
  <div
    className="rounded-2xl overflow-hidden border border-border/40 bg-card/40 backdrop-blur-sm"
    aria-hidden="true"
  >
    {Array.from({ length: count }, (_, i) => (
      <React.Fragment key={i}>
        <TrackRowSkeleton index={i} />
        {i < count - 1 && (
          <div className="mx-4 h-px bg-border/30" aria-hidden="true" />
        )}
      </React.Fragment>
    ))}
  </div>
));
TrackListSkeleton.displayName = "TrackListSkeleton";

const SubGenreGridSkeleton = memo(
  ({ count, compact = false }: { count: number; compact?: boolean }) => (
    <div
      className={cn(
        "grid gap-3",
        compact
          ? "grid-cols-2 gap-2"
          : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
      )}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="skeleton aspect-square rounded-2xl"
          style={{ animationDelay: `${i * 50}ms` }}
        />
      ))}
    </div>
  ),
);
SubGenreGridSkeleton.displayName = "SubGenreGridSkeleton";

const CoverSkeletonLg = memo(() => (
  <div className="group relative shrink-0" aria-hidden="true">
    <div
      className="absolute -inset-3 rounded-3xl blur-3xl opacity-20 pointer-events-none"
      style={{ background: "hsl(var(--primary) / 0.5)" }}
    />
    <div className="relative overflow-hidden rounded-2xl size-[180px] sm:size-[220px] md:size-[260px] lg:size-[300px] shadow-floating border border-border/40">
      <div className="skeleton absolute inset-0" />
      <div className="absolute inset-0 flex items-center justify-center opacity-10">
        <Music4 className="size-16 text-foreground" />
      </div>
      <div className="absolute inset-0 ring-1 ring-inset ring-border/30 pointer-events-none rounded-[inherit]" />
    </div>
  </div>
));
CoverSkeletonLg.displayName = "CoverSkeletonLg";

const CoverSkeletonSm = memo(() => (
  <div className="relative shrink-0" aria-hidden="true">
    <div className="skeleton rounded-xl overflow-hidden border border-border/40 size-16 sm:size-20 shadow-raised" />
  </div>
));
CoverSkeletonSm.displayName = "CoverSkeletonSm";

const HeroInfoSkeleton = memo(() => (
  <div
    className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
    aria-hidden="true"
  >
    <div className="inline-flex items-center gap-1.5">
      <Hash className="size-3 text-foreground/20 shrink-0" aria-hidden="true" />
      <div className="skeleton h-5 w-32 rounded-full" />
    </div>

    <div className="w-full space-y-3">
      <div className="skeleton rounded-lg h-12 sm:h-14 md:h-16 w-[80%] mx-auto md:mx-0" />
      <div className="skeleton rounded-lg h-10 sm:h-12 w-[56%] mx-auto md:mx-0" />
    </div>

    <div className="w-full space-y-2 mt-1">
      <div className="skeleton h-4 rounded-full w-[86%] mx-auto md:mx-0" />
      <div className="skeleton h-4 rounded-full w-[62%] mx-auto md:mx-0" />
    </div>

    <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1.5 mt-1.5">
      <div className="skeleton h-3.5 w-24 rounded-full" />
      <div className="skeleton size-1 rounded-full opacity-30 hidden sm:block" />
      <div className="skeleton h-3.5 w-20 rounded-full" />
    </div>
  </div>
));
HeroInfoSkeleton.displayName = "HeroInfoSkeleton";

const BackdropSkeleton = memo(() => (
  <>
    <div
      aria-hidden="true"
      className="absolute inset-0 h-[68vh] pointer-events-none"
      style={{
        background:
          "linear-gradient(180deg, hsl(var(--primary) / 0.35) 0%, hsl(var(--primary) / 0.1) 50%, transparent 100%)",
      }}
    />
    <div
      aria-hidden="true"
      className="absolute inset-0 h-[68vh] bg-gradient-to-b from-transparent via-background/55 to-background pointer-events-none"
    />
  </>
));
BackdropSkeleton.displayName = "BackdropSkeleton";

const PageVariantSkeleton = memo(() => (
  <main
    className="relative min-h-screen bg-background text-foreground overflow-x-hidden pb-32"
    role="status"
    aria-busy="true"
    aria-label="Đang tải thể loại"
  >
    <BackdropSkeleton />

    <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
      <div className="pt-5 pb-2">
        <div
          className="inline-flex items-center gap-1.5 text-muted-foreground/40"
          aria-hidden="true"
        >
          <ChevronLeft className="size-4" />
          <div className="skeleton h-3.5 w-14 rounded-full" />
        </div>
      </div>

      <section
        aria-hidden="true"
        className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 pt-8 pb-8 md:pt-12 md:pb-10"
      >
        <CoverSkeletonLg />
        <HeroInfoSkeleton />
      </section>

      <div className="py-3 mb-10" aria-hidden="true">
        <ActionBarSkeleton />
      </div>

      <div className="space-y-14">
        <section aria-hidden="true">
          <div className="flex items-center gap-2 mb-5">
            <div className="skeleton h-6 sm:h-7 w-48 rounded-lg" />
            <ChevronRight
              className="size-5 text-foreground/15 shrink-0"
              aria-hidden="true"
            />
          </div>
          <SubGenreGridSkeleton count={SUBGENRE_COUNT_PAGE} />
        </section>

        <section aria-hidden="true">
          <div className="flex items-center justify-between mb-5">
            <div className="skeleton h-6 sm:h-7 w-40 rounded-lg" />
            <div className="skeleton h-3.5 w-16 rounded-full" />
          </div>
          <TrackListSkeleton count={TRACK_ROW_COUNT_PAGE} />
        </section>
      </div>
    </div>

    <span className="sr-only">Đang tải thông tin thể loại, vui lòng chờ…</span>
  </main>
));
PageVariantSkeleton.displayName = "PageVariantSkeleton";

const EmbeddedVariantSkeleton = memo(() => (
  <div
    className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
    role="status"
    aria-busy="true"
    aria-label="Đang tải thể loại"
  >
    <div
      aria-hidden="true"
      className="sticky top-0 h-[160px] shrink-0 pointer-events-none z-0"
      style={{
        background:
          "linear-gradient(180deg, hsl(var(--primary) / 0.22) 0%, transparent 100%)",
      }}
    />

    <div className="relative z-10 -mt-[160px] px-4 pb-10">
      <div className="flex items-center pt-4 pb-3">
        <div
          className="inline-flex items-center gap-1.5 text-muted-foreground/40"
          aria-hidden="true"
        >
          <ChevronLeft className="size-4" />
          <div className="skeleton h-3.5 w-8 rounded-full" />
        </div>
      </div>

      <div className="flex items-center gap-4 pt-3 pb-5" aria-hidden="true">
        <CoverSkeletonSm />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="skeleton h-3 w-12 rounded-full opacity-70" />
          <div className="skeleton h-5 w-[75%] rounded-md" />
          <div className="flex items-center gap-2 mt-0.5">
            <div className="skeleton h-3 w-20 rounded-full" />
            <div className="skeleton size-1 rounded-full opacity-30" />
            <div className="skeleton h-3 w-16 rounded-full" />
          </div>
        </div>
      </div>

      <ActionBarSkeleton compact />

      <div className="mt-5 space-y-2" aria-hidden="true">
        <div className="skeleton h-3.5 rounded-full w-[92%]" />
        <div className="skeleton h-3.5 rounded-full w-[78%]" />
        <div className="skeleton h-3.5 rounded-full w-[55%]" />
      </div>

      <div className="mt-7" aria-hidden="true">
        <div className="flex items-center gap-1.5 mb-3">
          <div className="inline-block w-3 h-0.5 rounded-full bg-primary/40" />
          <div className="skeleton h-2.5 w-16 rounded-full" />
        </div>
        <SubGenreGridSkeleton count={SUBGENRE_COUNT_EMBEDDED} compact />
      </div>

      <div className="mt-7" aria-hidden="true">
        <div className="flex items-center gap-1.5 mb-3">
          <div className="inline-block w-3 h-0.5 rounded-full bg-primary/40" />
          <div className="skeleton h-2.5 w-24 rounded-full" />
        </div>
        <TrackListSkeleton count={TRACK_ROW_COUNT_EMBEDDED} />
      </div>
    </div>

    <span className="sr-only">Đang tải thông tin thể loại, vui lòng chờ…</span>
  </div>
));
EmbeddedVariantSkeleton.displayName = "EmbeddedVariantSkeleton";

export interface GenreDetailSkeletonProps {
  variant?: "page" | "embedded";
}

const GenreDetailSkeleton: React.FC<GenreDetailSkeletonProps> = memo(
  ({ variant = "page" }) =>
    variant === "embedded" ? (
      <EmbeddedVariantSkeleton />
    ) : (
      <PageVariantSkeleton />
    ),
);

GenreDetailSkeleton.displayName = "GenreDetailSkeleton";
export default GenreDetailSkeleton;
