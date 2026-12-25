import { memo } from "react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const TRACK_COUNT = 10;

const SKELETON_WIDTHS = [
  { title: "42%", artist: "26%" },
  { title: "55%", artist: "32%" },
  { title: "38%", artist: "20%" },
  { title: "48%", artist: "28%" },
  { title: "61%", artist: "35%" },
  { title: "44%", artist: "24%" },
  { title: "52%", artist: "30%" },
  { title: "39%", artist: "22%" },
  { title: "58%", artist: "34%" },
  { title: "46%", artist: "27%" },
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────

interface SkProps {
  className?: string;
  style?: React.CSSProperties;
}

/** Base shimmer block — inherits shape from className */
const Sk = memo(({ className, style }: SkProps) => (
  <div aria-hidden="true" className={cn("skeleton", className)} style={style} />
));
Sk.displayName = "Sk";

// ─────────────────────────────────────────────────────────────────────────────
// HERO SKELETON
// Live badge  →  #Charts title  →  subtitle
// ─────────────────────────────────────────────────────────────────────────────

const HeroSkeleton = memo(() => (
  <section
    aria-hidden="true"
    className="relative pt-8 pb-8 md:pt-12 md:pb-12 overflow-hidden"
  >
    {/* Ambient blob — same markup as real HeroSection, no shimmer needed */}
    <div
      className="absolute inset-0 pointer-events-none -z-10"
      style={{ contain: "strict" }}
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[min(1000px,100%)] h-80 blur-[100px] rounded-full bg-primary/10" />
    </div>

    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
      {/* Live badge pill */}
      <div className="flex justify-center mb-5">
        <Sk className="skeleton-pill h-7 w-36" />
      </div>

      {/* Title + subtitle block */}
      <div className="flex flex-col items-center gap-3 mb-8 md:mb-10">
        <Sk
          className="rounded-2xl"
          style={{
            width: "clamp(190px, 40vw, 340px)",
            height: "clamp(46px, 9vw, 76px)",
          }}
        />
        <Sk className="skeleton-pill h-4 w-64 max-w-full" />
      </div>

      {/* Chart card — single crisp surface matching HeroSection */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-border/70 bg-card/90 glass-frosted shadow-card">
        <div className="h-[2px] w-full bg-primary/20" />
        {/* Card header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border/50 bg-muted/20 dark:bg-muted/10">
          {/* Left: icon + labels */}
          <div className="flex items-center gap-3">
            <Sk className="w-9 h-9 rounded-xl shrink-0" />
            <div className="flex flex-col gap-1.5">
              <Sk className="skeleton-pill h-4 w-32" />
              <Sk className="skeleton-pill h-3 w-40" />
            </div>
          </div>
          {/* Right: leader avatars */}
          <div className="flex items-center gap-3">
            <Sk className="skeleton-pill h-2.5 w-9 hidden sm:block" />
            <div className="flex -space-x-2.5">
              {[0, 1, 2].map((i) => (
                <Sk
                  key={i}
                  className="skeleton-avatar w-8 h-8 border-[2.5px] border-background"
                  style={{ zIndex: 3 - i }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ChartLine area: 3-card legend + 220/288px chart + 3 peak stat cards */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-surface-1/75 dark:bg-surface-2/45 px-3 py-2.5"
              >
                <Sk className="w-[22px] h-[22px] rounded-md shrink-0" />
                <Sk className="w-9 h-9 rounded-lg shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <Sk className="skeleton-pill h-3 w-3/4" />
                  <Sk className="skeleton-pill h-2.5 w-1/2" />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border/60 bg-surface-1/65 dark:bg-surface-2/40 overflow-hidden p-4 h-[220px] sm:h-[288px] flex items-center">
            <ChartLineSkeleton />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-xl border border-border/60 bg-surface-1/75 dark:bg-surface-2/45 px-3.5 py-2.5 flex flex-col gap-1.5"
              >
                <Sk className="skeleton-pill h-2.5 w-10" />
                <Sk className="skeleton-pill h-4 w-14" />
                <Sk className="skeleton-pill h-3 w-3/4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
));
HeroSkeleton.displayName = "HeroSkeleton";

// ─────────────────────────────────────────────────────────────────────────────
// CHART LINE SKELETON
// Three faint polylines that mimic real trend lines, plus a shimmer overlay.
// ─────────────────────────────────────────────────────────────────────────────

const ChartLineSkeleton = memo(() => (
  <div className="w-full h-full flex items-end">
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 820 180"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="0,135 60,108 120,90 200,66 280,82 360,55 440,74 520,42 600,62 680,40 760,56 820,50"
        opacity="0.7"
      />
      <polyline
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="0,150 60,132 120,120 200,105 280,117 360,96 440,108 520,86 600,102 680,82 760,92 820,86"
        opacity="0.45"
      />
      <polyline
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="0,162 60,148 120,138 200,128 280,135 360,120 440,129 520,112 600,123 680,105 760,114 820,108"
        opacity="0.28"
      />
    </svg>
  </div>
));
ChartLineSkeleton.displayName = "ChartLineSkeleton";

// ─────────────────────────────────────────────────────────────────────────────
// SINGLE TRACK ROW SKELETON
// rank column  →  cover  →  title + artist  →  [hidden cols]  →  duration
// ─────────────────────────────────────────────────────────────────────────────

const TrackRowSkeleton = memo(({ index }: { index: number }) => {
  const w = SKELETON_WIDTHS[index % SKELETON_WIDTHS.length];
  return (
    <div
      className="flex items-center gap-2 md:gap-3 px-3 py-3 rounded-xl"
      style={{ animationDelay: `${index * 52}ms` }}
      aria-hidden="true"
    >
      {/* Rank column */}
      <div className="w-[52px] shrink-0 flex flex-col items-center gap-1.5">
        <Sk className="skeleton-pill h-[17px] w-5" />
        <Sk className="skeleton-pill h-3 w-6" />
      </div>

      {/* Cover */}
      <Sk className="skeleton-cover size-11 sm:size-12 rounded-lg shrink-0" />

      {/* Title + artist */}
      <div className="flex-1 space-y-2 min-w-0">
        <Sk className="skeleton-pill h-[13px]" style={{ width: w.title }} />
        <Sk className="skeleton-pill h-3" style={{ width: w.artist }} />
      </div>

      {/* Album / genre — hidden on small screens */}
      <Sk className="skeleton-pill h-3 w-[172px] xl:w-[208px] hidden lg:block" />

      {/* Duration */}
      <Sk className="skeleton-pill h-3 w-10 hidden sm:block" />
    </div>
  );
});
TrackRowSkeleton.displayName = "TrackRowSkeleton";

// ─────────────────────────────────────────────────────────────────────────────
// TRACK LIST SKELETON
// Section header  →  N track rows  →  show-more button
// ─────────────────────────────────────────────────────────────────────────────

const TrackListSkeleton = memo(() => (
  <section
    aria-label="Đang tải danh sách bài hát"
    className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl mt-2 pb-4"
  >
    {/* Static header: flame icon + "Top N" + Vietnam badge + rules button */}
    <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
      <div className="flex items-center gap-2.5 flex-wrap min-w-0">
        <Sk className="skeleton-avatar w-[18px] h-[18px] shrink-0" />
        <Sk className="rounded-lg h-6 w-20" />
        <Sk className="rounded-lg h-6 w-20" />
      </div>
      <Sk className="skeleton-pill h-8 w-32" />
    </div>

    {/* Track rows */}
    <div
      className="flex flex-col gap-0.5"
      role="status"
      aria-label="Đang tải danh sách bài hát"
      aria-live="polite"
    >
      {Array.from({ length: TRACK_COUNT }, (_, i) => (
        <TrackRowSkeleton key={i} index={i} />
      ))}
    </div>

    {/* Show-more button */}
    <div className="mt-10 flex justify-center">
      <Sk className="skeleton-pill h-10 w-44" />
    </div>
  </section>
));
TrackListSkeleton.displayName = "TrackListSkeleton";

// ─────────────────────────────────────────────────────────────────────────────
// TOP CHART PAGE SKELETON — default export
// Drop-in replacement for <PageLoader /> while data is fetching.
// Matches the exact layout of <TopChartPage /> so there is zero layout shift
// when real content arrives.
// ─────────────────────────────────────────────────────────────────────────────

export const TopChartPageSkeleton = memo(() => (
  <main
    aria-busy="true"
    aria-label="Đang tải bảng xếp hạng"
    className="min-h-screen bg-background overflow-x-clip pb-[calc(7rem+env(safe-area-inset-bottom,0px))]"
  >
    <HeroSkeleton />
    <TrackListSkeleton />
  </main>
));
TopChartPageSkeleton.displayName = "TopChartPageSkeleton";

export default TopChartPageSkeleton;
