import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { searchApi, VALID_QUERY_REGEX } from "../api/searchApi";
import { useDebounce } from "@/hooks/useDebounce";

/**
 * 1. HOOK FULL SEARCH
 * Không debounce lặp lại ở đây vì URL `query` đã được debounce ở useSearchPage;
 * nhờ vậy nhấn Enter / bấm chip thịnh hành / đi từ Header chạy tức thì (0ms delay).
 */
export const useSearch = (query: string) => {
  const trimmed = query.trim();
  const isValid = VALID_QUERY_REGEX.test(trimmed);

  return useQuery({
    queryKey: ["search", trimmed],
    queryFn: () => searchApi.search({ q: trimmed, limit: 12 }),
    enabled: isValid,
    placeholderData: keepPreviousData,
    staleTime: 2 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: false,
  });
};

/**
 * 2. HOOK SEARCH SUGGESTIONS (Autocomplete)
 * Debounce 200ms để phản hồi nhanh khi gõ.
 */
export const useSearchSuggestions = (query: string, enabled = true) => {
  const debouncedQuery = useDebounce(query.trim(), 200);
  const isValid =
    enabled &&
    debouncedQuery.length >= 2 &&
    VALID_QUERY_REGEX.test(debouncedQuery);

  return useQuery({
    queryKey: ["search-suggestions", debouncedQuery],
    queryFn: () => searchApi.suggest({ q: debouncedQuery, limit: 6 }),
    enabled: isValid,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
};

/**
 * 3. HOOK TRENDING SEARCHES
 */
export const useTrendingSearches = (top: number = 10) => {
  return useQuery({
    queryKey: ["search-trending", top],
    queryFn: () => searchApi.getTrending({ top }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
