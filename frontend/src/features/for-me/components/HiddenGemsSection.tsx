import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Compass, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import SectionAmbient from "@/components/SectionAmbient";
import { HorizontalScroll } from "@/pages/client/home/HorizontalScroll";
import { useSyncInteractions } from "@/features/interaction";
import type { ITrack } from "@/features/track/types";
import { useHiddenGems } from "../hooks/useForMeFeed";
import { ForYouTrackCard } from "./ForYouTrackCard";

const LIMIT = 12;
const MAX_EXCLUDE_HISTORY = 60;
const EMPTY_TRACKS: ITrack[] = [];

const EASE_EXPO = [0.22, 1, 0.36, 1] as const;

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.05, delayChildren: 0.05 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.38, ease: EASE_EXPO },
  },
};

const GemSkeletonCard = memo(() => (
  <div className="space-y-2.5">
    <div className="skeleton aspect-square w-full rounded-2xl" />
    <div className="space-y-1.5 px-0.5">
      <div className="skeleton h-3.5 w-4/5 rounded-full" />
      <div className="skeleton h-3 w-3/5 rounded-full opacity-70" />
    </div>
  </div>
));
GemSkeletonCard.displayName = "GemSkeletonCard";

export function HiddenGemsSection() {
  const [excludeIds, setExcludeIds] = useState<string[]>([]);
  const query = useHiddenGems(LIMIT, excludeIds);
  const tracks = query.data ?? EMPTY_TRACKS;

  const trackIds = useMemo(() => tracks.map((t) => t._id), [tracks]);
  useSyncInteractions(trackIds, "like", "track", trackIds.length > 0);

  // Tự động xoay lại vòng mới nếu đã hết bài chưa xuất hiện trong batch excludeIds
  useEffect(() => {
    if (!query.isFetching && !query.isError && excludeIds.length > 0 && tracks.length === 0) {
      setExcludeIds([]);
    }
  }, [query.isFetching, query.isError, excludeIds.length, tracks.length]);

  const handleShuffleBatch = useCallback(() => {
    if (tracks.length === 0) {
      setExcludeIds([]);
      void query.refetch();
      return;
    }
    setExcludeIds((prev) => {
      const merged = [...new Set([...prev, ...trackIds])];
      return merged.length > MAX_EXCLUDE_HISTORY
        ? merged.slice(-MAX_EXCLUDE_HISTORY)
        : merged;
    });
  }, [tracks.length, trackIds, query]);

  if (!query.isLoading && !query.isError && tracks.length === 0 && excludeIds.length === 0) {
    return null;
  }

  return (
    <>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      <section
        className="section-block section-block--base relative overflow-hidden"
        aria-labelledby="hidden-gems-heading"
      >
        <SectionAmbient style="wave-2" />
        <div className="section-container relative z-[1]">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 sm:mb-8">
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center size-6 rounded-md bg-primary/15 text-primary border border-primary/25">
                  <Compass className="size-3.5" aria-hidden="true" />
                </div>
                <span className="text-overline text-primary">
                  Khám phá lại
                </span>
              </div>

              <h2
                id="hidden-gems-heading"
                className="font-display text-section-title text-foreground leading-tight"
              >
                Kho báu từ thư viện
              </h2>

              <p className="text-section-subtitle">
                Những bài hát ít người biết hoặc đã lâu chưa xuất hiện nhưng hợp gu nghe của bạn.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={query.isFetching}
              onClick={handleShuffleBatch}
              className="rounded-full h-9 px-4 gap-2 shrink-0 self-start sm:self-auto border-primary/30 text-primary hover:bg-primary/10 hover:text-primary font-semibold"
            >
              <RefreshCw
                className={cn("size-3.5", query.isFetching && "animate-spin")}
                aria-hidden="true"
              />
              Đổi gợi ý khác
            </Button>
          </div>

          {/* Content */}
          {query.isLoading ? (
            <>
              <div className="flex gap-4 overflow-hidden lg:hidden">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-[168px] sm:w-[200px] shrink-0">
                    <GemSkeletonCard />
                  </div>
                ))}
              </div>
              <div className="hidden lg:grid grid-cols-3 xl:grid-cols-6 gap-5 xl:gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <GemSkeletonCard key={i} />
                ))}
              </div>
            </>
          ) : query.isError ? (
            <div className="rounded-2xl border border-border/60 bg-card p-6 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span>Không tải được gợi ý từ thư viện.</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => void query.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "transition-opacity duration-200",
                query.isFetching && "opacity-75",
              )}
            >
              <div className="lg:hidden scroll-overflow-mask -mx-4 px-4">
                <HorizontalScroll>
                  {tracks.map((track, i) => (
                    <div
                      key={track._id}
                      className="snap-start shrink-0 w-[168px] sm:w-[200px] first:pl-0 last:pr-4"
                    >
                      <ForYouTrackCard
                        track={track}
                        index={i}
                        tracks={tracks}
                        reason={track.reason}
                        reasonCode={track.reasonCode}
                      />
                    </div>
                  ))}
                </HorizontalScroll>
              </div>

              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-48px" }}
                className="hidden lg:grid grid-cols-3 xl:grid-cols-6 gap-5 xl:gap-6"
              >
                {tracks.map((track, i) => (
                  <motion.div key={track._id} variants={cardVariants}>
                    <ForYouTrackCard
                      track={track}
                      index={i}
                      tracks={tracks}
                      reason={track.reason}
                      reasonCode={track.reasonCode}
                    />
                  </motion.div>
                ))}
              </motion.div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default HiddenGemsSection;
