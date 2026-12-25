import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search as SearchIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { useSearchPage } from "@/features/search/hooks/useSearchPage";
import {
  SEARCH_TABS,
  SearchSkeleton,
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

const EMPTY_MSGS: Record<string, string> = {
  all: (q: string) => `Không tìm thấy kết quả cho "${q}"`,
  track: (q: string) => `Không có bài hát nào khớp với "${q}"`,
  artist: (q: string) => `Không tìm thấy nghệ sĩ "${q}"`,
  album: (q: string) => `Không tìm thấy đĩa nhạc "${q}"`,
  playlist: (q: string) => `Không có playlist nào cho "${q}"`,
  genre: (q: string) => `Không tìm thấy thể loại "${q}"`,
} as any;

const EmptyState = ({ query, tab }: { query: string; tab: string }) => (
  <MusicResult
    title={(EMPTY_MSGS[tab] as any)(query)}
    description="Thử từ khóa khác hoặc kiểm tra chính tả"
    variant="empty-search"
  />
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

  return (
    <div className="relative min-h-screen bg-background pb-36">
      {/* ── STICKY HEADER ─────────────────────────────────────────────── */}
      <div
        className={cn(
          "sticky top-[56px] lg:top-[64px] z-50",
          "bg-background/90 backdrop-blur-2xl",
          "border-b border-border/60",
        )}
      >
        <div className="container mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-3 sm:pb-4">
          {/* Search input */}
          <div className="relative group w-full max-w-2xl mx-auto lg:mx-0">
            <SearchIcon
              className={cn(
                "absolute left-4 top-1/2 -translate-y-1/2 size-4 sm:size-5 z-10 transition-colors duration-200 pointer-events-none",
                localInput
                  ? "text-foreground/70"
                  : "text-muted-foreground/60 group-focus-within:text-primary",
              )}
            />
            <Input
              ref={inputRef}
              value={localInput}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={handleInputFocus}
              placeholder="Tìm bài hát, nghệ sĩ, album..."
              autoFocus
              className={cn(
                "pl-10 sm:pl-11 pr-10 h-11 sm:h-12 text-sm sm:text-base font-medium w-full",
                "rounded-xl bg-card text-foreground",
                "border-border border",
                "placeholder:text-muted-foreground/70",
                "focus-visible:ring-ring/30 focus-visible:ring-2",
                "focus-visible:border-ring",
                "transition-all",
              )}
            />

            <AnimatePresence>
              {localInput && (
                <motion.button
                  key="clear-search-btn"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={SPRING_FAST}
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center size-6 rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  <X className="size-3.5" />
                </motion.button>
              )}
            </AnimatePresence>

            {/* Autocomplete dropdown */}
            <AnimatePresence>
              {showSuggestions && localInput.trim().length >= 2 && (
                <motion.div
                  ref={dropdownRef}
                  key="autocomplete-dropdown"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={SPRING_FAST}
                >
                  <Suspense
                    fallback={
                      <div className="mt-6">
                        <SearchSkeleton />
                      </div>
                    }
                  >
                    <SuggestionDropdown
                      suggestions={suggestions}
                      isLoading={isSuggesting && suggestions.length === 0}
                      query={localInput}
                      onSelect={handleSuggestionSelect}
                      activeIndex={suggestionIndex}
                    />
                  </Suspense>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Tab bar */}
          <AnimatePresence>
            {query && !isLoading && !isError && (
              <motion.div
                key="search-tabs-bar"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div
                  className="flex gap-1.5 mt-3 pb-3 overflow-x-auto no-scrollbar"
                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                  {SEARCH_TABS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <motion.button
                        key={tab.id}
                        onClick={() => switchTab(tab.id)}
                        whileTap={{ scale: 0.95 }}
                        transition={SPRING_FAST}
                        className={cn(
                          "relative shrink-0 px-4 py-1.5 rounded-full text-[13px] font-bold transition-colors duration-200 whitespace-nowrap",
                          isActive
                            ? "text-primary"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="tab-pill"
                            className="absolute inset-0 rounded-full bg-primary/12 border border-primary/20"
                            transition={SPRING_FAST}
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── CONTENT ─────────────────────────────────────────────────────── */}
      <div className="container mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <AnimatePresence mode="wait">
          {/* STATE 1: no query */}
          {!query && (
            <motion.div
              key="home-state-wrapper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Suspense
                fallback={
                  <div className="mt-6">
                    <SearchSkeleton />
                  </div>
                }
              >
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

          {/* STATE 2: loading */}
          {query && isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-6"
            >
              <SearchSkeleton />
            </motion.div>
          )}

          {/* STATE 3: error */}
          {query && isError && !isLoading && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={SPRING_MEDIUM}
              className="py-16"
            >
              <QueryErrorResult
                error={searchError}
                onRetry={() => void refetchSearch()}
                size="lg"
              />
            </motion.div>
          )}

          {/* STATE 4: no results */}
          {query && !isLoading && !isError && isNoResults && (
            <motion.div
              key={`empty-state-${activeTab}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.15 }}
            >
              <EmptyState query={query} tab={activeTab} />
            </motion.div>
          )}

          {/* STATE 5: results */}
          {query && !isLoading && !isError && !isNoResults && searchResult && (
            <motion.div
              key="search-results-wrapper" // 🚀 FIX 6: Bọc toàn bộ khối Suspense/Lazy lại để nhận diện DOM chuẩn xác
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Suspense
                fallback={
                  <div className="mt-6">
                    <SearchSkeleton />
                  </div>
                }
              >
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
