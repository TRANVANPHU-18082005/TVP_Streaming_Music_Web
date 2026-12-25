import { memo } from "react";
import { Shapes, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import { HorizontalScroll } from "@/pages/client/home/HorizontalScroll";
import { GenreCard } from "@/features/genre/components/GenreCard";
import { cn } from "@/lib/utils";
import SectionAmbient from "../../../components/SectionAmbient";
import MusicResult from "../../../components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { APP_CONFIG } from "@/config/constants";
import { IGenre, useGenresByUserQuery } from "@/features/genre";

const EASE_EXPO = [0.22, 1, 0.36, 1] as const;

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.055, delayChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.94, y: 14 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.46, ease: EASE_EXPO },
  },
};

const mobileCardVariants = {
  hidden: { opacity: 0, x: 14 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.055, duration: 0.36, ease: EASE_EXPO },
  }),
};

const GenresHeader = memo(({ viewAllHref }: { viewAllHref: string }) => (
  <div className="flex items-start justify-between gap-4 mb-7 sm:mb-8">
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="flex items-center justify-center size-6 rounded-md bg-primary/12 text-primary border border-primary/20">
          <Shapes className="size-3.5" aria-hidden="true" />
        </div>
        <span className="text-overline text-primary">Khám phá</span>
      </div>

      <h2
        id="featured-genres-heading"
        className="text-section-title font-display text-foreground leading-tight"
      >
        Thể loại âm nhạc
      </h2>

      <p className="text-section-subtitle hidden sm:block">
        Khám phá thế giới âm nhạc qua từng thể loại.
      </p>
    </div>

    <Link
      to={viewAllHref}
      className="group inline-flex items-center gap-1.5 shrink-0 mt-1 rounded-full px-3 py-1.5 text-xs sm:text-sm font-semibold text-primary bg-primary/[0.06] border border-primary/15 hover:bg-primary/12 hover:border-primary/30 transition-colors"
      aria-label="Xem tất cả thể loại âm nhạc"
    >
      <span>Xem tất cả</span>
      <ChevronRight
        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  </div>
));
GenresHeader.displayName = "GenresHeader";

const SkeletonGrid = memo(() => (
  <>
    <div
      className="flex gap-4 overflow-hidden lg:hidden"
      aria-label="Đang tải thể loại"
      aria-busy="true"
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="w-[240px] sm:w-[280px] shrink-0 space-y-2.5">
          <div className="skeleton skeleton-cover w-full aspect-square rounded-2xl" />
          <div className="skeleton skeleton-text w-2/3" />
          <div className="skeleton skeleton-text w-1/2" />
        </div>
      ))}
    </div>

    <div
      className="hidden lg:grid lg:grid-cols-4 gap-5 xl:gap-6"
      aria-label="Đang tải thể loại"
      aria-busy="true"
    >
      {Array.from({ length: APP_CONFIG.HOME_PAGE_LIMIT }).map((_, i) => (
        <div key={i} className="space-y-2.5">
          <div className="skeleton skeleton-cover w-full aspect-square rounded-2xl" />
          <div className="skeleton skeleton-text w-2/3" />
          <div className="skeleton skeleton-text w-1/2" />
        </div>
      ))}
    </div>
  </>
));
SkeletonGrid.displayName = "SkeletonGrid";

const GenreGrid = memo(({ genres }: { genres: IGenre[] }) => (
  <motion.div
    variants={containerVariants}
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, margin: "-48px" }}
    className="hidden lg:grid lg:grid-cols-4 gap-5 xl:gap-6"
    role="list"
    aria-label="Danh sách thể loại âm nhạc"
  >
    {genres.map((genre) => (
      <motion.div key={genre._id} variants={cardVariants} role="listitem">
        <GenreCard genre={genre} />
      </motion.div>
    ))}
  </motion.div>
));
GenreGrid.displayName = "GenreGrid";

const GenreScroll = memo(({ genres }: { genres: IGenre[] }) => (
  <div
    className="lg:hidden scroll-overflow-mask -mx-4 px-4"
    role="list"
    aria-label="Danh sách thể loại âm nhạc"
  >
    <HorizontalScroll>
      {genres.map((genre, i) => (
        <motion.div
          key={genre._id}
          custom={i}
          variants={mobileCardVariants}
          initial="hidden"
          animate="visible"
          role="listitem"
          className={cn(
            "snap-start shrink-0",
            "w-[240px] sm:w-[280px]",
            "first:pl-0 last:pr-4",
          )}
        >
          <GenreCard genre={genre} size="lg" />
        </motion.div>
      ))}
    </HorizontalScroll>
  </div>
));
GenreScroll.displayName = "GenreScroll";

export function FeaturedGenres() {
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGenresByUserQuery({
      page: 1,
      limit: APP_CONFIG.HOME_PAGE_LIMIT,
      isTrending: true,
      sort: "priority",
    });

  const genres = data?.genres as IGenre[] | undefined;
  const hasResults = Boolean(genres && genres.length > 0);
  const isOffline = !useOnlineStatus();

  const renderContent = () => {
    if (isOffline) {
      return (
        <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
          <MusicResult variant="error-network" onRetry={refetch} />
        </div>
      );
    }

    if (isLoading && !hasResults) {
      return <SkeletonGrid />;
    }

    if (isError || !hasResults) {
      if (!isError && !hasResults) return null;
      return (
        <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
          <QueryErrorResult error={error} onRetry={refetch} />
        </div>
      );
    }

    return (
      <div
        className={cn(
          "relative transition-opacity duration-200",
          isFetching && "opacity-75",
        )}
      >
        <GenreScroll genres={genres!} />
        <GenreGrid genres={genres!} />
      </div>
    );
  };

  if (!isOffline && !isLoading && !hasResults && !isError) return null;

  return (
    <>
      <div
        className="h-px"
        style={{
          background:
            "linear-gradient(to right, transparent, hsl(var(--primary) / 0.25) 30%, hsl(var(--primary) / 0.22) 70%, transparent)",
        }}
      />
      <section
        className="section-block section-block--base"
        aria-labelledby="featured-genres-heading"
      >
        <SectionAmbient style="brand" />
        <div className="section-container">
          <GenresHeader viewAllHref="/genres" />
          {renderContent()}
        </div>
      </section>
    </>
  );
}

export default FeaturedGenres;
