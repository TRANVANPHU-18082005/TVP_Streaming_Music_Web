import React, { memo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Clock, Flame, History, Tag, TrendingUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTrendingGenres } from "@/features/genre/hooks/useGenresQuery";
import { SPRING_FAST, SPRING_MEDIUM } from "../types";
import { SearchGenreCard } from "./SearchCards";

const TrendingTagSkeleton = () => (
  <div className="flex flex-wrap gap-2">
    {Array.from({ length: 8 }).map((_, i) => (
      <div
        key={i}
        className="h-9 rounded-full skeleton"
        style={{ width: `${72 + (i % 3) * 28}px` }}
      />
    ))}
  </div>
);

interface Props {
  recentSearches: string[];
  trendingSearches: string[];
  trendingData: string[] | null | undefined;
  isTrendingLoading: boolean;
  onTagClick: (term: string) => void;
  onRemoveHistory: (e: React.MouseEvent, term: string) => void;
  onClearAllHistory: () => void;
}

const SearchHomeState = memo(
  ({
    recentSearches,
    trendingSearches,
    trendingData,
    isTrendingLoading,
    onTagClick,
    onRemoveHistory,
    onClearAllHistory,
  }: Props) => {
    const navigate = useNavigate();
    const { data: genres = [], isLoading: isGenresLoading } = useTrendingGenres(10);

    return (
      <motion.div
        key="home"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={SPRING_MEDIUM}
        className="w-full space-y-10 mt-2"
      >
        {/* Recent searches */}
        {recentSearches.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="size-4 text-primary" aria-hidden="true" />
                <span className="text-overline">Tìm kiếm gần đây</span>
              </div>
              <button
                type="button"
                onClick={onClearAllHistory}
                className="text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors"
              >
                Xóa tất cả
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term, i) => (
                <motion.div
                  key={term}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...SPRING_FAST, delay: Math.min(i * 0.025, 0.2) }}
                  className={cn(
                    "group inline-flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 rounded-full cursor-pointer",
                    "bg-card border border-border/70 hover:border-primary/40",
                    "transition-colors duration-200 text-sm text-foreground font-medium shadow-xs",
                  )}
                  onClick={() => onTagClick(term)}
                >
                  <History className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>{term}</span>
                  <button
                    type="button"
                    aria-label={`Xóa "${term}" khỏi lịch sử`}
                    onClick={(e) => onRemoveHistory(e, term)}
                    className="size-5 rounded-full flex items-center justify-center text-muted-foreground hover:bg-surface-2 hover:text-foreground transition-colors"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Trending */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Flame className="size-4 text-primary" aria-hidden="true" />
            <span className="text-overline">Đang thịnh hành</span>
            {!!trendingData?.length && !isTrendingLoading && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/12 text-primary border border-primary/25">
                Trực tiếp
              </span>
            )}
          </div>

          {isTrendingLoading ? (
            <TrendingTagSkeleton />
          ) : (
            <div className="flex flex-wrap gap-2">
              {trendingSearches.map((term, i) => (
                <motion.button
                  key={term}
                  type="button"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING_MEDIUM, delay: Math.min(i * 0.03, 0.24) }}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onTagClick(term)}
                  className={cn(
                    "group inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold",
                    "bg-card border border-border/70 text-foreground",
                    "hover:border-primary/45 hover:bg-primary/5 hover:text-primary",
                    "transition-colors duration-200 shadow-xs",
                  )}
                >
                  <TrendingUp className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                  {term}
                </motion.button>
              ))}
            </div>
          )}
        </section>

        {/* Browse Genres */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Tag className="size-4 text-primary" aria-hidden="true" />
            <span className="text-overline">Khám phá theo thể loại</span>
          </div>

          {isGenresLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="skeleton aspect-[4/3] rounded-2xl" />
              ))}
            </div>
          ) : genres.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {genres.map((genre) => (
                <SearchGenreCard
                  key={genre._id}
                  genre={genre}
                  onClick={() => navigate(`/genres/${genre.slug}`)}
                />
              ))}
            </div>
          ) : null}
        </section>
      </motion.div>
    );
  },
);

SearchHomeState.displayName = "SearchHomeState";
export default SearchHomeState;
