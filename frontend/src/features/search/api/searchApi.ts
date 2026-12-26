import api from "@/lib/axios";
import {
  SearchInput,
  SuggestInput,
  TrendingInput,
} from "@/features/search/schemas/search.schema";
import {
  SearchResponse,
  SearchData,
  SuggestResponse,
  TrendingResponse,
  SuggestItem,
} from "../types";

export const EMPTY_SEARCH_DATA: SearchData = {
  topResult: null,
  tracks: [],
  artists: [],
  albums: [],
  playlists: [],
  genres: [],
};

export const VALID_QUERY_REGEX = /[\p{L}\p{N}]/u;

export const searchApi = {
  /**
   * 1. FULL SEARCH
   * Để lỗi bubble lên React Query để QueryErrorResult & nút Thử lại hoạt động đúng.
   */
  search: async (params: SearchInput): Promise<SearchData> => {
    const trimmed = params.q?.trim() || "";
    if (!trimmed || !VALID_QUERY_REGEX.test(trimmed)) return EMPTY_SEARCH_DATA;

    const response = await api.get<SearchResponse>("/search", {
      params: {
        ...params,
        q: trimmed,
      },
    });

    return response.data.data || EMPTY_SEARCH_DATA;
  },

  /**
   * 2. SUGGEST (Autocomplete)
   */
  suggest: async (params: SuggestInput): Promise<SuggestItem[]> => {
    const trimmed = params.q?.trim() || "";
    if (trimmed.length < 2 || !VALID_QUERY_REGEX.test(trimmed)) return [];

    try {
      const response = await api.get<SuggestResponse>("/search/suggest", {
        params: {
          q: trimmed,
          limit: params.limit || 6,
        },
      });
      return response.data.data || [];
    } catch {
      // Im lặng khi lỗi suggest để không gián đoạn trải nghiệm gõ
      return [];
    }
  },

  /**
   * 3. TRENDING
   */
  getTrending: async (params?: TrendingInput): Promise<string[]> => {
    try {
      const response = await api.get<TrendingResponse>("/search/trending", {
        params: {
          top: params?.top || 10,
        },
      });
      return response.data.data || [];
    } catch {
      return [];
    }
  },
};
