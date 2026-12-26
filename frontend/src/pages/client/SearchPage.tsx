import { lazy, Suspense, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search as SearchIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useSearchPage } from "@/features/search/hooks/useSearchPage";
import {
  SEARCH_TABS,
  SearchSkeleton,
  SearchTab,
  SPRING_FAST,
  SPRING_MEDIUM,
} from "@/features/search";

const SearchResults = lazy(
  () => import("@/features/search/components/SearchResults"),
);
const SearchHomeState = lazy(
  () => import("@/features/search/components/SearchHomeState"),
);
const SuggestionDropdown = lazy(
  () => import("@/features/search/components/SuggestionDropdown"),
);

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────
const EMPTY_MSGS: Record<SearchTab, (q: string) => string> = {
  all: (q) => `Không tìm thấy kết quả cho "${q}"`,
  track: (q) => `Không có bài hát nào khớp với "${q}"`,
  artist: (q) => `Không tìm thấy nghệ sĩ "${q}"`,
  album: (q) => `Không tìm thấy album "${q}"`,
  playlist: (q) => `Không có danh sách phát nào cho "${q}"`,
  genre: (q) => `Không tìm thấy thể loại "${q}"`,
};

const EmptyState = ({
  query,
  tab,
  onReset,
}: {
  query: string;
  tab: SearchTab;
  onReset: () => void;
}) => (
  <div className="flex flex-col items-center gap-4 py-8">
    <MusicResult
      title={EMPTY_MSGS[tab](query)}
      description="Thử từ khóa ngắn hơn, không dấu hoặc kiểm tra lại chính tả."
      variant="empty-search"
    />
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onReset}
      className="rounded-full font-semibold"
    >
      Đặt lại tìm kiếm
    </Button>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// SEARCH PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function SearchPage() {
  const {
    inputRef,
    dropdownRef,
    query,
    localInput,
    activeTab,
    tabDir,
    switchTab,
    suggestions,
    isSuggesting,
    showSuggestions,
    suggestionIndex,
    trendingSearches,
    trendingData,
    isTrendingLoading,
    recentSearches,
    removeHistoryItem,
    clearAllHistory,
    searchResult,
    isLoading,
    isFetching,
    isError,
    searchError,
    refetchSearch,
    isNoResults,
    loadingId,
    currentTrackId,
    isGlobalPlaying,
    handleInputChange,
    handleInputFocus,
    handleKeyDown,
    handleSuggestionSelect,
    handleTagClick,
    clearSearch,
    handleResultClick,
    handlePlayTrack,
  } = useSearchPage();

  const tabCounts = useMemo<Record<SearchTab, number>>(() => {
    const tracks = searchResult?.tracks?.length ?? 0;
    const artists = searchResult?.artists?.length ?? 0;
    const albums = searchResult?.albums?.length ?? 0;
    const playlists = searchResult?.playlists?.length ?? 0;
    const genres = searchResult?.genres?.length ?? 0;
    return {
      all: tracks + artists + albums + playlists + genres,
      track: tracks,
      artist: artists,
      album: albums,
      playlist: playlists,
      genre: genres,
    };
  }, [searchResult]);

  return (
    <div className="relative min-h-screen bg-background pb-36">
      {/* ── STICKY HEADER ─────────────────────────────────────────────── */}
      <div
        className={cn(
          "sticky top-[56px] lg:top-[64px] z-40",
          "bg-background/90 backdrop-blur-2xl",
          "border-b border-border/60",
        )}
      >
        <div className="section-container pt-3.5 sm:pt-4 pb-3">
          {/* Search input */}
          <div className="relative group w-full max-w-2xl mx-auto lg:mx-0">
            {isFetching && query ? (
              <Loader2
                className="absolute left-4 top-1/2 -translate-y-1/2 size-4 sm:size-5 z-10 text-primary animate-spin pointer-events-none"
                aria-hidden="true"
              />
            ) : (
              <SearchIcon
                className={cn(
                  "absolute left-4 top-1/2 -translate-y-1/2 size-4 sm:size-5 z-10 transition-colors duration-200 pointer-events-none",
                  localInput
                    ? "text-primary"
                    : "text-muted-foreground group-focus-within:text-primary",
                )}
                aria-hidden="true"
              />
            )}

            <Input
              ref={inputRef}
              value={localInput}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={handleInputFocus}
              placeholder="Tìm bài hát, nghệ sĩ, album, thể loại..."
              aria-label="Tìm kiếm âm nhạc"
              autoFocus
              className={cn(
                "pl-11 pr-12 h-11 sm:h-12 text-sm sm:text-base font-medium w-full",
                "rounded-2xl bg-card text-foreground shadow-xs",
                "border border-border/70",
                "placeholder:text-muted-foreground/70",
                "focus-visible:ring-ring/30 focus-visible:ring-2",
                "focus-visible:border-primary/50",
                "transition-all",
              )}
            />

            {localInput ? (
              <motion.button
                key="clear-search-btn"
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={SPRING_FAST}
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center size-7 rounded-full bg-surface-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                <X className="size-3.5" aria-hidden="true" />
              </motion.button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center absolute right-3.5 top-1/2 -translate-y-1/2 size-6 rounded-md bg-surface-1 border border-border/70 text-[11px] font-mono text-muted-foreground pointer-events-none">
                /
              </kbd>
            )}

            {/* Autocomplete dropdown */}
            <AnimatePresence>
              {showSuggestions && localInput.trim().length >= 2 && (
                <div ref={dropdownRef}>
                  <Suspense
                    fallback={
                      <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-[60] rounded-2xl bg-popover border border-border/70 shadow-floating p-3.5">
                        <div className="skeleton h-4 w-1/2 rounded" />
                      </div>
                    }
                  >
                    <SuggestionDropdown
                      suggestions={suggestions}
                      isLoading={isSuggesting && suggestions.length === 0}
                      query={localInput}
                      onSelect={handleSuggestionSelect}
                      onSearchAll={handleTagClick}
                      activeIndex={suggestionIndex}
                    />
                  </Suspense>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Tab bar — stays mounted while refetching to prevent layout jump */}
          {query && !isError && (
            <div className="flex gap-1.5 mt-3 overflow-x-auto no-scrollbar pb-0.5">
              {SEARCH_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const count = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchTab(tab.id)}
                    className={cn(
                      "relative shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-colors duration-200 whitespace-nowrap",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-surface-1/70",
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="search-tab-pill"
                        className="absolute inset-0 rounded-full bg-primary/12 border border-primary/25"
                        transition={SPRING_FAST}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    {!isLoading && count > 0 && (
                      <span
                        className={cn(
                          "relative z-10 text-[10px] font-mono tabular-nums",
                          isActive ? "text-primary/80" : "text-muted-foreground/70",
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── CONTENT ─────────────────────────────────────────────────────── */}
      <div className="section-container py-7 lg:py-9">
        <AnimatePresence mode="wait">
          {!query && (
            <motion.div
              key="home-state-wrapper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Suspense fallback={<SearchSkeleton />}>
                <SearchHomeState
                  recentSearches={recentSearches}
                  trendingSearches={trendingSearches}
                  trendingData={trendingData}
                  isTrendingLoading={isTrendingLoading}
                  onTagClick={handleTagClick}
                  onRemoveHistory={removeHistoryItem}
                  onClearAllHistory={clearAllHistory}
                />
              </Suspense>
            </motion.div>
          )}

          {query && isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <SearchSkeleton />
            </motion.div>
          )}

          {query && isError && !isLoading && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={SPRING_MEDIUM}
              className="py-12"
            >
              <QueryErrorResult
                error={searchError}
                onRetry={() => void refetchSearch()}
                size="lg"
              />
            </motion.div>
          )}

          {query && !isLoading && !isError && isNoResults && (
            <motion.div
              key={`empty-state-${activeTab}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.15 }}
            >
              <EmptyState query={query} tab={activeTab} onReset={clearSearch} />
            </motion.div>
          )}

          {query && !isLoading && !isError && !isNoResults && searchResult && (
            <motion.div
              key="search-results-wrapper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Suspense fallback={<SearchSkeleton />}>
                <SearchResults
                  searchResult={searchResult}
                  activeTab={activeTab}
                  tabDir={tabDir}
                  isGlobalPlaying={isGlobalPlaying}
                  currentTrackId={currentTrackId}
                  loadingId={loadingId}
                  handlePlayTrack={handlePlayTrack}
                  handleResultClick={handleResultClick}
                  switchTab={switchTab}
                />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
