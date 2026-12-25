import { useState, useEffect } from "react";
import { Search, Loader2, Check, Send, X } from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { useDebounce } from "@/hooks/useDebounce";
import { searchApi } from "@/features/search";
import type { SearchTrack } from "@/features/search/types";
import { APP_CONFIG } from "@/config/constants";
import { cn } from "@/lib/utils";
import { formatRoomTrackArtist } from "../types/room.types";

interface Props {
  roomCode: string;
  onRequestTrack: (trackId: string) => void;
  compact?: boolean;
}

export const RoomRequestTrack = ({ onRequestTrack, compact = false }: Props) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<SearchTrack[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [requestedTracks, setRequestedTracks] = useState<Set<string>>(
    new Set(),
  );

  const debouncedSearch = useDebounce(searchTerm, 400);

  useEffect(() => {
    if (!debouncedSearch.trim()) {
      setResults([]);
      return;
    }

    const fetchResults = async () => {
      setIsLoading(true);
      try {
        const data = await searchApi.search({
          q: debouncedSearch,
          limit: APP_CONFIG.PAGINATION_LIMIT,
        });
        setResults(data.tracks ?? []);
      } catch {
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    };
    void fetchResults();
  }, [debouncedSearch]);

  const handleRequest = (trackId: string) => {
    onRequestTrack(trackId);
    setRequestedTracks((prev) => new Set(prev).add(trackId));
  };

  return (
    <div className="w-full flex flex-1 min-h-0 flex-col bg-transparent gap-2">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          placeholder="Tìm tên bài hát hoặc nghệ sĩ..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 bg-surface-1/90 border border-border/70 rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/35 focus:border-primary/55 transition-all"
        />
        {isLoading ? (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-primary" />
        ) : searchTerm ? (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setResults([]);
            }}
            aria-label="Xóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      <div
        className={cn(
          "overflow-y-auto space-y-1.5 scrollbar-glass pb-2",
          compact ? "max-h-44" : "flex-1 min-h-[100px]",
        )}
      >
        {!isLoading && results.length === 0 && searchTerm.trim() !== "" && (
          <div className="text-center text-xs text-muted-foreground py-8 bg-surface-1/60 rounded-2xl border border-dashed border-border/65">
            Không tìm thấy bài hát nào.
          </div>
        )}

        {results.map((track) => {
          const isRequested = requestedTracks.has(track._id);
          return (
            <div
              key={track._id}
              className="flex items-center gap-2.5 p-2 bg-surface-1/80 hover:bg-accent/50 rounded-2xl transition-colors border border-border/60"
            >
              <ImageWithFallback
                src={track.coverImage}
                alt={track.title}
                className="size-10 rounded-xl object-cover shrink-0 bg-media-surface"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                  {track.title}
                </p>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {formatRoomTrackArtist(track)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRequest(track._id)}
                disabled={isRequested}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 inline-flex items-center gap-1 border",
                  isRequested
                    ? "bg-success/12 text-success border-success/25 cursor-not-allowed"
                    : "bg-primary text-primary-foreground border-primary hover:brightness-105 shadow-sm",
                )}
              >
                {isRequested ? (
                  <>
                    <Check className="size-3.5" /> Đã gửi
                  </>
                ) : (
                  <>
                    <Send className="size-3.5" /> Yêu cầu
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
