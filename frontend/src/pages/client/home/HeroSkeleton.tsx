// ─────────────────────────────────────────────────────────────────────────────
// HERO SKELETON — mirrors exact Hero grid layout & design tokens
// ─────────────────────────────────────────────────────────────────────────────
export const HeroSkeleton = () => {
  return (
    <section
      className="relative min-h-[540px] sm:min-h-[580px] lg:min-h-[620px] flex items-center overflow-hidden bg-background"
      aria-label="Đang tải nội dung nổi bật"
      aria-busy="true"
    >
      {/* Subtle tokenized ambient glow */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 size-[420px] rounded-full bg-primary/[0.06] blur-3xl" />
      </div>

      <div className="relative z-10 section-container py-10 sm:py-12 lg:py-16 w-full">
        <div className="max-w-7xl mx-auto flex flex-col lg:grid lg:grid-cols-12 lg:gap-12 xl:gap-20 items-center">
          {/* Artwork skeleton */}
          <div className="lg:col-span-5 flex justify-center mb-10 lg:mb-0">
            <div className="skeleton skeleton-cover w-[220px] sm:w-[280px] md:w-[320px] lg:w-[360px] xl:w-[400px] aspect-square rounded-3xl" />
          </div>

          {/* Text skeleton */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start gap-4 w-full">
            <div className="flex gap-2.5 items-center">
              <div className="skeleton skeleton-text w-28" />
              <div className="skeleton skeleton-pill w-16 h-5" />
            </div>
            <div className="skeleton w-full max-w-[480px] h-16 sm:h-24 rounded-2xl" />
            <div className="skeleton skeleton-text w-44" />
            <div className="skeleton skeleton-text w-full max-w-[400px]" />
            <div className="skeleton skeleton-text w-3/4 max-w-[280px]" />
            <div className="flex items-center gap-3 pt-2">
              <div className="skeleton h-12 w-[152px] rounded-2xl" />
              <div className="skeleton size-12 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
