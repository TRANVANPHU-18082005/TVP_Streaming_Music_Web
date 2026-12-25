import React, { memo } from "react";
import { ChevronLeft, ListMusic } from "lucide-react";
import { cn } from "@/lib/utils";

const TRACK_ROW_COUNT_PAGE = 10;
const TRACK_ROW_COUNT_EMBEDDED = 6;

const TRACK_TITLE_WIDTHS = [
  "62%",
  "78%",
  "54%",
  "70%",
  "48%",
  "82%",
  "58%",
  "66%",
  "74%",
  "50%",
] as const;
const TRACK_ARTIST_WIDTHS = [
  "45%",
  "55%",
  "38%",
  "50%",
  "42%",
  "60%",
  "35%",
  "48%",
  "52%",
  "40%",
] as const;

const ActionBarSkeleton = memo(({ compact = false }: { compact?: boolean }) => (
  <div className="flex items-center gap-2.5 sm:gap-3 flex-1" aria-hidden="true">
    <div
      className={cn(
        "skeleton rounded-full shrink-0",
        compact ? "size-11" : "size-14 sm:size-16",
      )}
    />
    <div className="skeleton size-10 sm:size-11 rounded-full" />
    <div className="skeleton size-10 sm:size-11 rounded-full" />
    <div className="flex-1" />
    <div className="skeleton size-10 sm:size-11 rounded-full" />
  </div>
));
ActionBarSkeleton.displayName = "ActionBarSkeleton";

const TrackRowSkeleton = memo(({ index }: { index: number }) => (
  <div
    className="flex items-center gap-3 px-4 py-2.5"
    style={{ animationDelay: `${Math.min(index * 40, 400)}ms` }}
    aria-hidden="true"
  >
    <div className="skeleton w-5 h-3.5 rounded-sm shrink-0 opacity-50" />
    <div className="skeleton skeleton-cover w-11 h-11 sm:w-12 sm:h-12 shrink-0" />
    <div className="flex-1 space-y-2 min-w-0">
      <div
        className="skeleton h-3.5 rounded-full"
        style={{ width: TRACK_TITLE_WIDTHS[index % TRACK_TITLE_WIDTHS.length] }}
      />
      <div
        className="skeleton h-3 rounded-full"
        style={{
          width: TRACK_ARTIST_WIDTHS[index % TRACK_ARTIST_WIDTHS.length],
        }}
      />
    </div>
    <div className="skeleton h-3 w-24 rounded-full hidden lg:block opacity-50" />
    <div className="skeleton h-3 w-9 rounded-full hidden sm:block" />
    <div className="skeleton size-7 rounded-lg opacity-40" />
  </div>
));
TrackRowSkeleton.displayName = "TrackRowSkeleton";

const TrackListSkeleton = memo(({ count }: { count: number }) => (
  <div
    className="rounded-2xl overflow-hidden border border-border/50 bg-card/60 shadow-raised"
    aria-hidden="true"
  >
    {Array.from({ length: count }, (_, i) => (
      <React.Fragment key={i}>
        <TrackRowSkeleton index={i} />
        {i < count - 1 && (
          <div className="mx-4 h-px bg-border/40" aria-hidden="true" />
        )}
      </React.Fragment>
    ))}
  </div>
));
TrackListSkeleton.displayName = "TrackListSkeleton";

const CoverSkeletonLg = memo(() => (
  <div
    className={cn(
      "relative shrink-0",
      "size-[200px] sm:size-[240px] md:size-[290px]",
      "rounded-2xl overflow-hidden shadow-floating",
    )}
    aria-hidden="true"
  >
    <div className="skeleton absolute inset-0" />
    <div className="absolute inset-0 flex items-center justify-center opacity-15">
      <ListMusic className="size-14 text-foreground" />
    </div>
  </div>
));
CoverSkeletonLg.displayName = "CoverSkeletonLg";

const HeroInfoSkeleton = memo(() => (
  <div
    className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
    aria-hidden="true"
  >
    <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
      <div className="skeleton h-6 w-24 rounded-full" />
      <div className="skeleton h-5 w-16 rounded-full" />
    </div>
    <div className="w-full space-y-2.5">
      <div className="skeleton h-10 sm:h-12 md:h-14 w-[80%] rounded-xl mx-auto md:mx-0" />
      <div className="skeleton h-10 sm:h-12 md:h-14 w-[55%] rounded-xl mx-auto md:mx-0" />
    </div>
    <div className="w-full space-y-2 mt-1 max-w-xl">
      <div className="skeleton skeleton-text w-[90%] h-4" />
      <div className="skeleton skeleton-text w-[70%] h-4" />
    </div>
    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mt-1">
      <div className="skeleton h-9 w-36 rounded-full" />
      <div className="skeleton h-9 w-48 rounded-full" />
    </div>
  </div>
));
HeroInfoSkeleton.displayName = "HeroInfoSkeleton";

const PageVariantSkeleton = memo(() => (
  <main
    className="relative min-h-screen bg-background text-foreground overflow-x-hidden pb-32"
    role="status"
    aria-busy="true"
    aria-label="Đang tải playlist"
  >
    <div
      aria-hidden="true"
      className="absolute inset-0 h-[66vh] pointer-events-none"
      style={{
        background: `linear-gradient(180deg,
          hsl(var(--primary)/0.28) 0%,
          hsl(var(--primary)/0.10) 50%,
          transparent 100%)`,
      }}
    />
    <div
      aria-hidden="true"
      className="absolute inset-0 h-[66vh] bg-gradient-to-b from-transparent via-background/55 to-background pointer-events-none"
    />

    <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-32">
      <div className="pt-5 pb-2">
        <div
          className="inline-flex items-center gap-1.5 text-muted-foreground/40"
          aria-hidden="true"
        >
          <ChevronLeft className="size-4" />
          <div className="skeleton h-4 w-16 rounded-full" />
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 pt-8 pb-8 md:pt-12 md:pb-10">
        <div className="relative shrink-0">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-3xl blur-3xl opacity-20 pointer-events-none bg-primary/40"
          />
          <CoverSkeletonLg />
        </div>
        <HeroInfoSkeleton />
      </div>

      <div className="py-3 mb-8 flex items-center justify-between gap-4">
        <ActionBarSkeleton />
        <div
          className="hidden sm:flex items-center gap-2.5 opacity-40"
          aria-hidden="true"
        >
          <div className="skeleton h-4 w-32 rounded-full" />
          <div className="skeleton size-9 rounded-xl" />
        </div>
      </div>

      <TrackListSkeleton count={TRACK_ROW_COUNT_PAGE} />
    </div>

    <span className="sr-only">Đang tải playlist, vui lòng chờ…</span>
  </main>
));
PageVariantSkeleton.displayName = "PageVariantSkeleton";

const EmbeddedVariantSkeleton = memo(() => (
  <div
    className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
    role="status"
    aria-busy="true"
    aria-label="Đang tải playlist"
  >
    <div
      aria-hidden="true"
      className="sticky top-0 h-[160px] shrink-0 pointer-events-none z-0"
      style={{
        background: `linear-gradient(180deg, hsl(var(--primary)/0.22) 0%, transparent 100%)`,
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

      <div className="flex items-center gap-3.5 pt-3 pb-5" aria-hidden="true">
        <div className="skeleton size-[68px] sm:size-20 rounded-2xl overflow-hidden shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-1.5">
            <div className="skeleton h-4 w-16 rounded-full" />
            <div className="skeleton h-4 w-12 rounded-full" />
          </div>
          <div className="skeleton h-5 w-[75%] rounded-md" />
          <div className="skeleton h-3 w-[55%] rounded-full" />
        </div>
      </div>

      <ActionBarSkeleton compact />

      <div className="mt-4 space-y-1.5" aria-hidden="true">
        <div className="skeleton skeleton-text w-[90%] h-3.5" />
        <div className="skeleton skeleton-text w-[70%] h-3.5" />
      </div>

      <div className="mt-6">
        <TrackListSkeleton count={TRACK_ROW_COUNT_EMBEDDED} />
      </div>
    </div>

    <span className="sr-only">Đang tải playlist, vui lòng chờ…</span>
  </div>
));
EmbeddedVariantSkeleton.displayName = "EmbeddedVariantSkeleton";

interface PlaylistDetailSkeletonProps {
  variant?: "page" | "embedded";
}

const PlaylistDetailSkeleton: React.FC<PlaylistDetailSkeletonProps> = memo(
  ({ variant = "page" }) =>
    variant === "embedded" ? (
      <EmbeddedVariantSkeleton />
    ) : (
      <PageVariantSkeleton />
    ),
);

PlaylistDetailSkeleton.displayName = "PlaylistDetailSkeleton";
export default PlaylistDetailSkeleton;
