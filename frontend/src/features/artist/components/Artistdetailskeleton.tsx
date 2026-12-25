import React, { memo } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const TRACK_ROWS_PAGE = 8;
const TRACK_ROWS_EMBEDDED = 5;
const ALBUM_COLS_PAGE = 4;
const ALBUM_COLS_EMBEDDED = 4;

const TRACK_TITLE_WIDTHS = [
  "64%",
  "80%",
  "54%",
  "72%",
  "46%",
  "82%",
  "60%",
  "70%",
] as const;
const TRACK_ARTIST_WIDTHS = [
  "44%",
  "58%",
  "36%",
  "50%",
  "40%",
  "62%",
  "34%",
  "48%",
] as const;
const ALBUM_TITLE_WIDTHS = [
  "72%",
  "58%",
  "80%",
  "64%",
  "70%",
  "55%",
  "75%",
  "60%",
] as const;
const ALBUM_ARTIST_WIDTHS = [
  "52%",
  "42%",
  "60%",
  "48%",
  "55%",
  "38%",
  "58%",
  "44%",
] as const;

const stagger = (i: number) => Math.min(i * 40, 400);

const ActionBarSkeleton = memo(({ compact = false }: { compact?: boolean }) => (
  <div className="flex items-center gap-2.5 sm:gap-3" aria-hidden="true">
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
    <div className="hidden sm:block skeleton h-9 w-32 rounded-xl" />
    <div className="sm:hidden skeleton size-10 rounded-full" />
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
        style={{ width: TRACK_TITLE_WIDTHS[index % TRACK_TITLE_WIDTHS.length] }}
      />
      <div
        className="skeleton h-3 rounded-full"
        style={{
          width: TRACK_ARTIST_WIDTHS[index % TRACK_ARTIST_WIDTHS.length],
        }}
      />
    </div>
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

const AlbumCardSkeleton = memo(({ index }: { index: number }) => (
  <div
    className="flex flex-col gap-2.5"
    style={{ animationDelay: `${stagger(index)}ms` }}
    aria-hidden="true"
  >
    <div className="skeleton aspect-square w-full rounded-2xl" />
    <div className="space-y-1.5 px-0.5">
      <div
        className="skeleton h-3.5 rounded-full"
        style={{ width: ALBUM_TITLE_WIDTHS[index % ALBUM_TITLE_WIDTHS.length] }}
      />
      <div
        className="skeleton h-3 rounded-full"
        style={{
          width: ALBUM_ARTIST_WIDTHS[index % ALBUM_ARTIST_WIDTHS.length],
        }}
      />
    </div>
  </div>
));
AlbumCardSkeleton.displayName = "AlbumCardSkeleton";

const GalleryStripSkeleton = memo(() => (
  <div
    className="flex gap-4 overflow-x-hidden -mx-4 px-4 sm:-mx-0 sm:px-0 no-scrollbar"
    aria-hidden="true"
  >
    {[0, 1, 2].map((i) => (
      <div
        key={i}
        className="skeleton shrink-0 rounded-2xl aspect-[16/10] w-[82vw] sm:w-[360px] md:w-[440px]"
        style={{ animationDelay: `${i * 80}ms` }}
      />
    ))}
  </div>
));
GalleryStripSkeleton.displayName = "GalleryStripSkeleton";

const SectionHeaderSkeleton = memo(
  ({ withAction = false }: { withAction?: boolean }) => (
    <div
      className="flex items-center justify-between px-0.5"
      aria-hidden="true"
    >
      <div className="flex items-center gap-2.5">
        <div className="skeleton size-[18px] rounded-md opacity-60" />
        <div className="skeleton h-6 w-28 rounded-md" />
      </div>
      {withAction && (
        <div className="skeleton h-6 w-24 rounded-full opacity-50" />
      )}
    </div>
  ),
);
SectionHeaderSkeleton.displayName = "SectionHeaderSkeleton";

const BioCardSkeleton = memo(() => (
  <div
    className="rounded-2xl p-6 border border-border/60 bg-card/80 shadow-raised"
    aria-hidden="true"
  >
    <div className="flex items-center gap-2.5 mb-5">
      <div className="skeleton size-4 rounded-sm opacity-60" />
      <div className="skeleton h-4 w-16 rounded-full" />
    </div>

    <div className="flex items-center gap-3 mb-5 pb-5 border-b border-border/50">
      <div className="skeleton size-14 rounded-2xl shrink-0" />
      <div className="space-y-2">
        <div className="skeleton h-4 w-28 rounded-full" />
        <div className="skeleton h-4 w-20 rounded-full" />
      </div>
    </div>

    <div className="space-y-2 border-l-2 border-primary/20 pl-3.5">
      {["90%", "82%", "88%", "75%", "92%", "80%", "70%", "85%"].map((w, i) => (
        <div
          key={i}
          className="skeleton h-3 rounded-full"
          style={{ width: w }}
        />
      ))}
    </div>

    <div className="flex flex-wrap gap-1.5 pt-5 mt-5 border-t border-border/50">
      {["w-16", "w-20", "w-14", "w-24"].map((w, i) => (
        <div key={i} className={cn("skeleton h-6 rounded-full", w)} />
      ))}
    </div>
  </div>
));
BioCardSkeleton.displayName = "BioCardSkeleton";

const SocialLinksSkeleton = memo(() => (
  <div className="space-y-3" aria-hidden="true">
    <div className="flex items-center gap-2 px-1">
      <div className="skeleton w-4 h-0.5 rounded-full opacity-50" />
      <div className="skeleton h-3 w-24 rounded-full" />
    </div>
    <div className="grid grid-cols-2 gap-2">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="skeleton h-11 rounded-2xl"
          style={{ animationDelay: `${i * 55}ms` }}
        />
      ))}
    </div>
  </div>
));
SocialLinksSkeleton.displayName = "SocialLinksSkeleton";

const HeroSkeleton = memo(() => (
  <div
    className="relative w-full flex flex-col justify-end overflow-hidden shrink-0 min-h-[440px] sm:min-h-[500px] md:min-h-[580px]"
    aria-hidden="true"
  >
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: `linear-gradient(160deg,
          hsl(var(--primary)/0.22) 0%,
          hsl(var(--primary)/0.08) 55%,
          transparent 100%)`,
      }}
    />
    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent pointer-events-none" />

    <div className="absolute top-5 left-4 sm:left-6 lg:left-8 z-20">
      <div className="inline-flex items-center gap-1.5 text-muted-foreground/40">
        <ChevronLeft className="size-4" />
        <div className="skeleton h-4 w-16 rounded-full" />
      </div>
    </div>

    <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14 mt-20">
      <div className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 text-center md:text-left">
        <div className="relative shrink-0">
          <div className="absolute inset-0 bg-primary/15 blur-[40px] rounded-full scale-125 opacity-30 pointer-events-none" />
          <div
            className={cn(
              "relative skeleton rounded-full",
              "border-[5px] sm:border-[7px] border-background",
              "shadow-floating",
              "size-[160px] sm:size-[210px] md:size-[260px]",
            )}
          />
        </div>

        <div className="flex flex-col items-center md:items-start gap-3 sm:gap-4 flex-1 min-w-0 pb-1">
          <div className="skeleton h-6 w-32 rounded-full" />
          <div className="w-full space-y-2.5">
            <div className="skeleton h-12 sm:h-16 md:h-20 w-[75%] rounded-2xl mx-auto md:mx-0" />
            <div className="skeleton h-12 sm:h-16 md:h-20 w-[50%] rounded-2xl mx-auto md:mx-0" />
          </div>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mt-1">
            <div className="skeleton h-8 w-44 rounded-full" />
            <div className="skeleton h-8 w-28 rounded-full" />
            <div className="skeleton h-8 w-20 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  </div>
));
HeroSkeleton.displayName = "HeroSkeleton";

const StickyBarSkeleton = memo(() => (
  <div
    className="bg-background/40 border-b border-border/40"
    aria-hidden="true"
  >
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
      <ActionBarSkeleton />
      <div className="hidden sm:flex items-center gap-2.5 opacity-40">
        <div className="skeleton h-4 w-28 rounded-full" />
        <div className="skeleton size-9 sm:size-10 rounded-full" />
      </div>
    </div>
  </div>
));
StickyBarSkeleton.displayName = "StickyBarSkeleton";

const LeftColumnSkeleton = memo(() => (
  <div className="lg:col-span-8 space-y-16" aria-hidden="true">
    <section>
      <SectionHeaderSkeleton />
      <div className="mt-5">
        <TrackListSkeleton count={TRACK_ROWS_PAGE} />
      </div>
    </section>

    <section>
      <SectionHeaderSkeleton />
      <div className="mt-5">
        <GalleryStripSkeleton />
      </div>
    </section>

    <section>
      <SectionHeaderSkeleton withAction />
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-9">
        {Array.from({ length: ALBUM_COLS_PAGE }, (_, i) => (
          <AlbumCardSkeleton key={i} index={i} />
        ))}
      </div>
    </section>
  </div>
));
LeftColumnSkeleton.displayName = "LeftColumnSkeleton";

const RightColumnSkeleton = memo(() => (
  <aside className="lg:col-span-4" aria-hidden="true">
    <div className="sticky top-[calc(var(--navbar-height,64px)+4.5rem)] space-y-8">
      <BioCardSkeleton />
      <SocialLinksSkeleton />
    </div>
  </aside>
));
RightColumnSkeleton.displayName = "RightColumnSkeleton";

const PageVariantSkeleton = memo(() => (
  <main
    className="relative min-h-screen bg-background text-foreground overflow-x-hidden pb-32"
    role="status"
    aria-busy="true"
    aria-label="Đang tải hồ sơ nghệ sĩ"
  >
    <HeroSkeleton />
    <StickyBarSkeleton />
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 mt-8 md:mt-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-14 xl:gap-20">
        <LeftColumnSkeleton />
        <RightColumnSkeleton />
      </div>
    </div>
    <span className="sr-only">Đang tải hồ sơ nghệ sĩ, vui lòng chờ…</span>
  </main>
));
PageVariantSkeleton.displayName = "PageVariantSkeleton";

const EmbeddedVariantSkeleton = memo(() => (
  <div
    className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
    role="status"
    aria-busy="true"
    aria-label="Đang tải hồ sơ nghệ sĩ"
  >
    <div
      aria-hidden="true"
      className="sticky top-0 h-[180px] shrink-0 pointer-events-none z-0"
      style={{
        background: `linear-gradient(180deg, hsl(var(--primary)/0.22) 0%, transparent 100%)`,
      }}
    />

    <div className="relative z-10 -mt-[180px] px-4 pb-10">
      <div className="flex items-center pt-4 pb-3" aria-hidden="true">
        <div className="inline-flex items-center gap-1.5 text-muted-foreground/40">
          <ChevronLeft className="size-4" />
          <div className="skeleton h-3.5 w-10 rounded-full" />
        </div>
      </div>

      <div className="flex items-end gap-4 pt-4 pb-5" aria-hidden="true">
        <div className="relative shrink-0">
          <div className="relative skeleton size-20 rounded-2xl border-2 border-background shadow-raised" />
        </div>

        <div className="flex-1 min-w-0 pb-1 space-y-2">
          <div className="skeleton h-4 w-20 rounded-full" />
          <div className="skeleton h-7 w-[70%] rounded-md" />
          <div className="skeleton h-3 w-[55%] rounded-full" />
        </div>
      </div>

      <ActionBarSkeleton compact />

      <div className="mt-7 space-y-3">
        <div className="flex items-center gap-2" aria-hidden="true">
          <div className="skeleton size-3.5 rounded-sm opacity-60" />
          <div className="skeleton h-4 w-20 rounded-full" />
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

      <div className="mt-8 space-y-3">
        <div className="flex items-center gap-2" aria-hidden="true">
          <div className="skeleton size-3.5 rounded-sm opacity-60" />
          <div className="skeleton h-4 w-18 rounded-full" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: ALBUM_COLS_EMBEDDED }, (_, i) => (
            <AlbumCardSkeleton key={i} index={i} />
          ))}
        </div>
      </div>

      <div
        className="mt-7 p-4 rounded-2xl bg-card/70 border border-border/50"
        aria-hidden="true"
      >
        <div className="flex items-center gap-1.5 mb-3">
          <div className="skeleton size-3.5 rounded-sm opacity-60" />
          <div className="skeleton h-3 w-12 rounded-full" />
        </div>
        <div className="space-y-2">
          {["90%", "82%", "70%", "60%"].map((w, i) => (
            <div
              key={i}
              className="skeleton h-3 rounded-full"
              style={{ width: w }}
            />
          ))}
        </div>
      </div>
    </div>

    <span className="sr-only">Đang tải hồ sơ nghệ sĩ, vui lòng chờ…</span>
  </div>
));
EmbeddedVariantSkeleton.displayName = "EmbeddedVariantSkeleton";

interface ArtistDetailSkeletonProps {
  variant?: "page" | "embedded";
}

const ArtistDetailSkeleton: React.FC<ArtistDetailSkeletonProps> = memo(
  ({ variant = "page" }) =>
    variant === "embedded" ? (
      <EmbeddedVariantSkeleton />
    ) : (
      <PageVariantSkeleton />
    ),
);

ArtistDetailSkeleton.displayName = "ArtistDetailSkeleton";
export default ArtistDetailSkeleton;
