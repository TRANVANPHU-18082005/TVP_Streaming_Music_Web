import { Search, Plus, Loader2, X } from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { useRoomAddTrack } from "../hooks/useRoomAddTrack";
import { formatRoomTrackArtist } from "../types/room.types";
import { cn } from "@/lib/utils";

export const RoomAddTrack = ({
  roomCode,
  isListener,
  onRequest,
  inline = false,
}: {
  roomCode: string;
  isListener?: boolean;
  onRequest?: (trackId: string) => void;
  inline?: boolean;
}) => {
  const {
    query,
    setQuery,
    results,
    isSearching,
    isOpen,
    setIsOpen,
    containerRef,
    handleAdd,
  } = useRoomAddTrack(roomCode);

  return (
    <div
      className={cn("relative", inline && "flex flex-1 min-h-0 flex-col")}
      ref={containerRef}
    >
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          placeholder="Tìm bài hát để thêm..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          className="w-full bg-surface-1/90 border border-border/70 focus:border-primary/55 focus:ring-2 focus:ring-ring/35 rounded-xl pl-9 pr-9 py-2 text-sm outline-none transition-all text-foreground placeholder:text-muted-foreground"
        />
        {isSearching ? (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-primary" />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
            }}
            aria-label="Xóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      {isOpen && (query || results.length > 0) && (
        <div
          className={cn(
            "w-full rounded-2xl border border-border/75 bg-popover/95 text-popover-foreground backdrop-blur-xl shadow-floating overflow-hidden",
            inline ? "mt-2 flex-1 min-h-0 flex flex-col" : "absolute z-50 mt-2",
          )}
        >
          <div
            className={cn(
              "overflow-y-auto p-1.5 scrollbar-glass space-y-0.5",
              inline ? "flex-1 min-h-[120px]" : "max-h-64",
            )}
          >
            {!isSearching && results.length === 0 && query && (
              <div className="p-4 text-center text-xs text-muted-foreground">
                Không tìm thấy bài hát nào
              </div>
            )}
            {results.map((track) => (
              <div
                key={track._id}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-accent/60 group cursor-pointer transition-colors"
                onClick={() => void handleAdd(track._id, isListener, onRequest)}
              >
                <ImageWithFallback
                  src={track.coverImage}
                  alt={track.title}
                  className="size-10 rounded-lg object-cover shrink-0 bg-media-surface"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold truncate text-foreground group-hover:text-primary transition-colors">
                    {track.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {formatRoomTrackArtist(track)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleAdd(track._id, isListener, onRequest);
                  }}
                  className="shrink-0 size-8 flex items-center justify-center rounded-full bg-primary/12 text-primary border border-primary/25 hover:bg-primary hover:text-primary-foreground transition-colors"
                  aria-label="Thêm bài hát"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
