import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronsUpDown,
  Search,
  Music,
  X,
  Loader2,
  Disc,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { formatDuration } from "@/utils/track-helper";
import { ITrack } from "@/features/track/types";
import { useAdminTracks } from "@/features/track/hooks/useTracksQuery";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";

interface TrackSelectorProps {
  value?: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
  className?: string;
}

export const TrackSelector: React.FC<TrackSelectorProps> = ({
  value,
  onChange,
  multiple = false,
  disabled = false,
  placeholder = "Chọn bài hát...",
  error,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Cache track metadata by ID so titles & covers persist across searches
  const [selectedMap, setSelectedMap] = useState<Map<string, ITrack>>(
    () => new Map(),
  );

  const { data, isLoading } = useAdminTracks({
    page: 1,
    limit: 20,
    keyword: debouncedSearch,
    status: "ready",
  });

  const tracks = useMemo<ITrack[]>(() => data?.tracks || [], [data?.tracks]);

  useEffect(() => {
    if (tracks.length === 0) return;
    setSelectedMap((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const t of tracks) {
        if (next.get(t._id) !== t) {
          next.set(t._id, t);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [tracks]);

  const isSelected = (trackId: string) => {
    if (Array.isArray(value)) return value.includes(trackId);
    return value === trackId;
  };

  const handleSelect = (track: ITrack) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      next.set(track._id, track);
      return next;
    });

    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      const newValues = currentValues.includes(track._id)
        ? currentValues.filter((id) => id !== track._id)
        : [...currentValues, track._id];
      onChange(newValues);
    } else {
      onChange(track._id);
      setOpen(false);
    }
  };

  const handleRemoveTag = (e: React.MouseEvent, idToRemove: string) => {
    e.stopPropagation();
    if (Array.isArray(value)) {
      onChange(value.filter((id) => id !== idToRemove));
    }
  };

  const singleSelectedTrack =
    !multiple && typeof value === "string" && value
      ? selectedMap.get(value) ?? tracks.find((t) => t._id === value) ?? null
      : null;

  const hasValue = Array.isArray(value) ? value.length > 0 : Boolean(value);

  return (
    <div className={cn("space-y-2", className)}>
      <Popover open={open} onOpenChange={setOpen} modal={true}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              "w-full justify-between min-h-[44px] h-auto px-3 py-2 text-left font-normal rounded-xl bg-surface-1/60 border-border/70 hover:bg-background",
              !hasValue ? "text-muted-foreground" : "text-foreground",
              error && "border-destructive ring-destructive/20",
            )}
          >
            <div className="flex flex-wrap gap-2 items-center w-full overflow-hidden">
              {!hasValue ? (
                <span className="flex items-center gap-2">
                  <Search className="size-4 opacity-50" />
                  {placeholder}
                </span>
              ) : multiple && Array.isArray(value) ? (
                <Badge
                  variant="secondary"
                  className="rounded-full px-2.5 h-6 bg-primary/12 text-primary border border-primary/25 font-semibold"
                >
                  {value.length} đã chọn
                </Badge>
              ) : (
                <div className="flex items-center gap-2.5 min-w-0">
                  {singleSelectedTrack?.coverImage ? (
                    <ImageWithFallback
                      src={singleSelectedTrack.coverImage}
                      alt={singleSelectedTrack.title}
                      className="size-6 rounded object-cover shrink-0 border border-border/60"
                    />
                  ) : (
                    <Music className="size-4 text-primary shrink-0" />
                  )}
                  <span className="truncate font-semibold text-sm">
                    {singleSelectedTrack?.title || "Bài hát đã chọn"}
                  </span>
                </div>
              )}
            </div>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="z-[140] p-0 w-[var(--radix-popover-trigger-width)] min-w-[300px] sm:min-w-[420px] max-w-[92vw] bg-popover border-border shadow-floating rounded-2xl overflow-hidden"
          align="start"
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          <Command shouldFilter={false}>
            <div className="flex items-center border-b border-border/60 px-3">
              <CommandInput
                placeholder="Tìm tên bài hát, nghệ sĩ..."
                value={searchTerm}
                onValueChange={setSearchTerm}
                className="h-11"
              />
              {isLoading && (
                <Loader2 className="ml-2 size-4 animate-spin text-muted-foreground" />
              )}
            </div>

            <CommandList className="scrollbar-thin max-h-[320px]">
              {!isLoading && tracks.length === 0 && (
                <CommandEmpty className="py-8 text-center text-muted-foreground text-sm">
                  Không tìm thấy bài hát nào.
                </CommandEmpty>
              )}

              <CommandGroup>
                {tracks.map((track) => {
                  const active = isSelected(track._id);
                  return (
                    <CommandItem
                      key={track._id}
                      value={track._id}
                      onSelect={() => handleSelect(track)}
                      className="cursor-pointer aria-selected:bg-primary/10 px-3 py-2"
                    >
                      <div className="flex items-center gap-3 w-full min-w-0">
                        <div
                          className={cn(
                            "flex items-center justify-center size-4 border rounded shrink-0 transition-all",
                            active
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-border",
                          )}
                        >
                          {active && <Check className="size-3" />}
                        </div>

                        <div className="relative size-10 rounded-lg overflow-hidden bg-surface-2 shrink-0 border border-border/60">
                          {track.coverImage ? (
                            <ImageWithFallback
                              src={track.coverImage}
                              alt={track.title}
                              className="size-full object-cover"
                            />
                          ) : (
                            <div className="size-full flex items-center justify-center">
                              <Music className="size-4 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="font-semibold text-sm text-foreground truncate">
                            {track.title}
                          </span>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                            <span className="truncate">
                              {track.artist?.name || "Không rõ nghệ sĩ"}
                            </span>
                            <span>•</span>
                            <span className="font-mono tabular-nums">
                              {formatDuration(track.duration)}
                            </span>
                          </div>
                        </div>

                        {track.album && (
                          <Badge
                            variant="outline"
                            className="hidden sm:flex text-[10px] h-5 px-1.5 max-w-[120px] truncate text-muted-foreground shrink-0"
                          >
                            <Disc className="size-3 mr-1 shrink-0" />
                            <span className="truncate">{track.album.title}</span>
                          </Badge>
                        )}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}

      {multiple && Array.isArray(value) && value.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {value.map((id, idx) => {
            const cached = selectedMap.get(id);
            return (
              <div
                key={id}
                className="flex items-center gap-2 bg-card border border-border/70 rounded-full pl-1 pr-2.5 py-1 text-xs animate-in fade-in zoom-in-95"
              >
                {cached?.coverImage ? (
                  <ImageWithFallback
                    src={cached.coverImage}
                    alt={cached.title}
                    className="size-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="size-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                    {idx + 1}
                  </div>
                )}
                <span className="max-w-[160px] truncate font-semibold text-foreground">
                  {cached?.title || `Bài hát #${id.slice(-6)}`}
                </span>
                <button
                  type="button"
                  aria-label="Bỏ chọn bài hát"
                  onClick={(e) => handleRemoveTag(e, id)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            );
          })}
          {value.length > 1 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors px-1.5 py-1"
            >
              Xóa tất cả
            </button>
          )}
        </div>
      )}
    </div>
  );
};
export default TrackSelector;
