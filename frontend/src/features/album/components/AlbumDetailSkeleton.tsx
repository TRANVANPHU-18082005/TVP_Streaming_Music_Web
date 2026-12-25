import React, { memo } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const TRACK_ROWS_PAGE = 10;
const TRACK_ROWS_EMBEDDED = 6;

const TITLE_WIDTHS = [
  "64%",
  "80%",
  "56%",
  "72%",
  "50%",
  "84%",
  "60%",
  "68%",
  "76%",
  "52%",
] as const;
const ARTIST_WIDTHS = [
  "46%",
  "58%",
  "38%",
  "52%",
  "44%",
  "62%",
  "36%",
  "50%",
  "54%",
  "42%",
] as const;
const ALBUM_WIDTHS = [
  "55%",
  "70%",
  "48%",
  "62%",
  "44%",
  "72%",
  "50%",
  "60%",
  "66%",
  "46%",
] as const;

const stagger = (i: number) => Math.min(i * 38, 380);

const ActionBarSkeleton = memo(({ compact = false }: { compact?: boolean }) => (
  <div className="flex items-center gap-3 flex-1" aria-hidden="true">
    <div
      className={cn(
        "skeleton rounded-full shrink-0",
        compact ? "size-11" : "size-14 sm:size-16",
      )}
    />
    <div
      className={cn(
        "skeleton rounded-full",
        compact ? "size-9" : "size-10 sm:size-11",
      )}
    />
    <div
      className={cn(
        "skeleton rounded-full",
        compact ? "size-9" : "size-10 sm:size-11",
      )}
    />
    <div className="flex-1" />
    <div
      className={cn(
        "skeleton rounded-full",
        compact ? "size-9" : "size-10 sm:size-11",
      )}
    />
  </div>
));
ActionBarSkeleton.displayName = "ActionBarSkeleton";

const TrackRowSkeleton = memo(({ index }: { index: number }) => (
  <div
    className="flex items-center gap-3 px-4 py-2.5"
    style={{ animationDelay: `${stagger(index)}ms` }}
    aria-hidden="true"
  >
    <div className="skeleton w-5 h-3 rounded-sm shrink-0 opacity-50" />
    <div className="skeleton skeleton-cover w-11 h-11 sm:w-12 sm:h-12 shrink-0" />
    <div className="flex-1 space-y-2 min-w-0">
      <div
        className="skeleton h-3.5 rounded-full"
        style={{ width: TITLE_WIDTHS[index % TITLE_WIDTHS.length] }}
      />
      <div
        className="skeleton h-3 rounded-full"
        style={{ width: ARTIST_WIDTHS[index % ARTIST_WIDTHS.length] }}
      />
    </div>
    <div
      className="skeleton h-3 rounded-full hidden lg:block"
      style={{ width: ALBUM_WIDTHS[index % ALBUM_WIDTHS.length] }}
    />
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
        {i < count - 1 && <div className="mx-4 h-px bg-border/40" />}
      </React.Fragment>
    ))}
  </div>
));
TrackListSkeleton.displayName = "TrackListSkeleton";

const CoverSkeletonLg = memo(() => (
  <div
    className="relative shrink-0 self-center md:self-auto"
    aria-hidden="true"
  >
    <div className="absolute -inset-3 rounded-2xl bg-primary/15 blur-3xl opacity-20 pointer-events-none" />
    <div
      className={cn(
        "relative skeleton skeleton-cover",
        "size-[200px] sm:size-[240px] md:size-[280px] lg:size-[300px]",
        "rounded-2xl shadow-floating",
      )}
    />
  </div>
));
CoverSkeletonLg.displayName = "CoverSkeletonLg";

const HeroInfoSkeleton = memo(() => (
  <div
    className="flex flex-col items-center md:items-start text-center md:text-left gap-3 w-full min-w-0 pb-1"
    aria-hidden="true"
  >
    <div className="skeleton h-6 w-20 rounded-full" />
    <div className="w-full space-y-2.5">
      <div className="skeleton h-10 sm:h-12 md:h-14 w-[80%] rounded-xl mx-auto md:mx-0" />
      <div className="skeleton h-10 sm:h-12 md:h-14 w-[55%] rounded-xl mx-auto md:mx-0" />
    </div>
    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mt-1">
      <div className="skeleton h-9 w-44 rounded-full" />
      <div className="skeleton h-9 w-40 rounded-full" />
    </div>
    <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-1">
      {["w-14", "w-20", "w-16"].map((w, i) => (
        <div key={i} className={cn("skeleton h-5 rounded-full", w)} />
      ))}
    </div>
  </div>
));
HeroInfoSkeleton.displayName = "HeroInfoSkeleton";

const PageVariantSkeleton = memo(() => (
  <main
    className="relative min-h-screen bg-background text-foreground overflow-x-hidden pb-32"
    role="status"
    aria-busy="true"
    aria-label="Đang tải đĩa nhạc"
  >
    <div
      aria-hidden="true"
      className="absolute inset-0 h-[66vh] pointer-events-none"
      style={{
        background: `linear-gradient(180deg,
          hsl(var(--primary)/0.28) 0%,
          hsl(var(--primary)/0.1) 45%,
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
        <CoverSkeletonLg />
        <HeroInfoSkeleton />
      </div>

      <div className="py-3 mb-8 flex items-center justify-between gap-4">
        <ActionBarSkeleton />
        <div
          className="hidden sm:flex items-center gap-2.5 opacity-40"
          aria-hidden="true"
        >
          <div className="skeleton h-4 w-36 rounded-full" />
          <div className="skeleton size-9 sm:size-10 rounded-lg" />
        </div>
      </div>

      <TrackListSkeleton count={TRACK_ROWS_PAGE} />

      <div
        className="mt-14 pt-6 border-t border-border/40 space-y-2 pb-8"
        aria-hidden="true"
      >
        <div className="skeleton h-3 w-48 rounded-full" />
        <div className="skeleton h-3 w-64 rounded-full opacity-60" />
      </div>
    </div>

    <span className="sr-only">Đang tải đĩa nhạc, vui lòng chờ…</span>
  </main>
));
PageVariantSkeleton.displayName = "PageVariantSkeleton";

const EmbeddedVariantSkeleton = memo(() => (
  <div
    className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
    role="status"
    aria-busy="true"
    aria-label="Đang tải đĩa nhạc"
  >
    <div
      aria-hidden="true"
      className="sticky top-0 h-[200px] pointer-events-none shrink-0 z-0"
      style={{
        background: `linear-gradient(180deg,
          hsl(var(--primary)/0.24) 0%,
          transparent 100%)`,
      }}
    />

    <div className="relative z-10 -mt-[200px] px-4 pb-10">
      <div className="pt-4 pb-3">
        <div
          className="inline-flex items-center gap-1.5 text-muted-foreground/40"
          aria-hidden="true"
        >
          <ChevronLeft className="size-4" />
          <div className="skeleton h-3.5 w-10 rounded-full" />
        </div>
      </div>

      <div className="flex items-center gap-4 pt-2 pb-5" aria-hidden="true">
        <div className="relative shrink-0">
          <div className="relative skeleton skeleton-cover size-20 rounded-2xl shadow-raised" />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="skeleton h-5 w-14 rounded-full" />
          <div className="skeleton h-6 w-[75%] rounded-md" />
          <div className="flex items-center gap-2 mt-1">
            <div className="skeleton size-5 rounded-full" />
            <div className="skeleton h-3.5 w-24 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mb-5">
        <ActionBarSkeleton compact />
      </div>

      <div className="flex items-center gap-1.5 mb-5" aria-hidden="true">
        <div className="skeleton size-3.5 rounded-sm opacity-50" />
        <div className="skeleton h-3.5 w-32 rounded-full" />
      </div>

      <div className="rounded-2xl overflow-hidden border border-border/50 bg-card/60">
        {Array.from({ length: TRACK_ROWS_EMBEDDED }, (_, i) => (
          <React.Fragment key={i}>
            <TrackRowSkeleton index={i} />
            {i < TRACK_ROWS_EMBEDDED - 1 && (
              <div className="mx-4 h-px bg-border/40" />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>

    <span className="sr-only">Đang tải đĩa nhạc, vui lòng chờ…</span>
  </div>
));
EmbeddedVariantSkeleton.displayName = "EmbeddedVariantSkeleton";

interface AlbumDetailSkeletonProps {
  variant?: "page" | "embedded";
}

const AlbumDetailSkeleton: React.FC<AlbumDetailSkeletonProps> = memo(
  ({ variant = "page" }) =>
    variant === "embedded" ? (
      <EmbeddedVariantSkeleton />
    ) : (
      <PageVariantSkeleton />
    ),
);

AlbumDetailSkeleton.displayName = "AlbumDetailSkeleton";
export default AlbumDetailSkeleton;
