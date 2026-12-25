import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  memo,
} from "react";
import { Search, Check, X, Loader2, UserRound } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getInitialsTextAvartar } from "@/utils/genTextAvartar";
import { Label } from "@/components/ui/label";
import { APP_CONFIG } from "@/config/constants";
import { IArtist } from "../types";
import { useArtistsByUserQuery } from "../hooks/useArtistsQuery";

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const EMPTY_IDS: string[] = [];

interface ArtistSelectorProps {
  label?: string;
  required?: boolean;
  error?: string;
  value?: string[];
  onChange: (ids: string[]) => void;
  singleSelect?: boolean;
  disabledIds?: string[];
  className?: string;
}

interface ArtistRowProps {
  artist: IArtist;
  isSelected: boolean;
  isDisabled: boolean;
  isFocused: boolean;
  onToggle: (id: string) => void;
  rowRef?: (el: HTMLButtonElement | null) => void;
}

const ArtistRow = memo(
  ({
    artist,
    isSelected,
    isDisabled,
    isFocused,
    onToggle,
    rowRef,
  }: ArtistRowProps) => (
    <button
      ref={rowRef}
      type="button"
      role="option"
      aria-selected={isSelected}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      tabIndex={isFocused ? 0 : -1}
      onClick={() => onToggle(artist._id)}
      className={cn(
        "flex items-center gap-3 w-full text-left p-2 rounded-lg border transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        isDisabled
          ? "opacity-45 cursor-not-allowed bg-surface-1/40 border-transparent grayscale"
          : isSelected
            ? "bg-primary/10 border-primary/25 shadow-raised cursor-pointer"
            : "bg-transparent border-transparent hover:bg-surface-2 hover:border-border/60 cursor-pointer",
        isFocused &&
          !isSelected &&
          !isDisabled &&
          "bg-surface-2 border-border/60",
      )}
    >
      <Avatar
        className={cn(
          "size-8 border shadow-raised shrink-0",
          isSelected ? "border-primary/35" : "border-border/60",
        )}
      >
        <AvatarImage
          src={artist.avatar}
          alt={artist.name}
          className="object-cover"
          loading="lazy"
          decoding="async"
        />
        <AvatarFallback className="text-[10px] font-bold bg-surface-2 text-foreground">
          {getInitialsTextAvartar(artist.name)}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <p
          className={cn(
            "text-sm truncate leading-snug",
            isSelected
              ? "font-bold text-primary"
              : "font-semibold text-foreground",
          )}
        >
          {artist.name}
        </p>
        <p className="text-[10px] text-muted-foreground truncate leading-snug">
          Nghệ sĩ
        </p>
      </div>

      {isSelected && (
        <div
          className="bg-primary/15 p-0.5 rounded-full shrink-0"
          aria-hidden="true"
        >
          <Check className="size-3.5 stroke-[2.5] text-primary" />
        </div>
      )}
    </button>
  ),
);
ArtistRow.displayName = "ArtistRow";

interface SelectedChipProps {
  artist: IArtist;
  onRemove: () => void;
}

const SelectedChip = memo(({ artist, onRemove }: SelectedChipProps) => (
  <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-primary/25 bg-primary/10 shadow-raised">
    <Avatar className="size-6 border border-primary/25 shrink-0">
      <AvatarImage
        src={artist.avatar}
        alt={artist.name}
        className="object-cover"
      />
      <AvatarFallback className="text-[9px] font-bold bg-primary/15 text-primary">
        {getInitialsTextAvartar(artist.name)}
      </AvatarFallback>
    </Avatar>
    <span className="text-xs font-bold text-primary truncate max-w-[160px]">
      {artist.name}
    </span>
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Bỏ chọn ${artist.name}`}
      className="size-4 rounded-full hover:bg-destructive hover:text-destructive-foreground flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring shrink-0 ml-0.5"
    >
      <X className="size-2.5" aria-hidden="true" />
    </button>
  </div>
));
SelectedChip.displayName = "SelectedChip";

export const ArtistSelector: React.FC<ArtistSelectorProps> = ({
  label,
  required,
  error,
  value = EMPTY_IDS,
  onChange,
  singleSelect = false,
  disabledIds = EMPTY_IDS,
  className,
}) => {
  const [inputValue, setInputValue] = useState("");
  const debouncedSearch = useDebounce(inputValue, 350);

  const { data, isLoading } = useArtistsByUserQuery({
    limit: APP_CONFIG.SELECTOR_LIMIT,
    keyword: debouncedSearch || undefined,
  });

  const artists = useMemo<IArtist[]>(() => data?.artists ?? [], [data]);

  const selectedSet = useMemo(() => new Set(value), [value]);
  const disabledSet = useMemo(() => new Set(disabledIds), [disabledIds]);

  const selectedNamesRef = useRef<Map<string, IArtist>>(new Map());
  useEffect(() => {
    for (const artist of artists) {
      if (selectedSet.has(artist._id)) {
        selectedNamesRef.current.set(artist._id, artist);
      }
    }
  }, [artists, selectedSet]);

  const toggleArtist = useCallback(
    (id: string) => {
      if (disabledSet.has(id)) return;
      if (singleSelect) {
        onChange(selectedSet.has(id) ? [] : [id]);
        return;
      }
      onChange(
        selectedSet.has(id)
          ? value.filter((aId) => aId !== id)
          : [...value, id],
      );
    },
    [disabledSet, singleSelect, value, selectedSet, onChange],
  );

  const handleClearFilter = useCallback(() => setInputValue(""), []);

  const [focusedIndex, setFocusedIndex] = useState(-1);
  const rowRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  useEffect(() => {
    setFocusedIndex(-1);
  }, [debouncedSearch]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
      e.preventDefault();
      const total = artists.length;
      if (total === 0) return;

      if (e.key === "ArrowDown") {
        setFocusedIndex((prev) => {
          const next = prev < total - 1 ? prev + 1 : 0;
          rowRefs.current.get(next)?.focus();
          return next;
        });
      } else if (e.key === "ArrowUp") {
        setFocusedIndex((prev) => {
          const next = prev > 0 ? prev - 1 : total - 1;
          rowRefs.current.get(next)?.focus();
          return next;
        });
      } else if ((e.key === "Enter" || e.key === " ") && focusedIndex >= 0) {
        toggleArtist(artists[focusedIndex]._id);
      }
    },
    [artists, focusedIndex, toggleArtist],
  );

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: artists.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 5,
  });

  const selectedArtistsForChips = useMemo<IArtist[]>(() => {
    return value
      .map(
        (id) =>
          artists.find((a) => a._id === id) ?? selectedNamesRef.current.get(id),
      )
      .filter((a): a is IArtist => Boolean(a));
  }, [value, artists]);

  return (
    <div className={cn("space-y-2.5 w-full", className)}>
      {label && (
        <Label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider flex items-center gap-1.5 ml-0.5">
          {label}
          {required && (
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </Label>
      )}

      {selectedArtistsForChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {singleSelect ? (
            <SelectedChip
              artist={selectedArtistsForChips[0]}
              onRemove={() => onChange([])}
            />
          ) : (
            selectedArtistsForChips.map((artist) => (
              <Badge
                key={artist._id}
                variant="secondary"
                className="pl-1.5 pr-1 py-0.5 h-7 text-[11px] border border-border/60 bg-surface-1 hover:bg-surface-2 transition-colors flex items-center gap-1.5"
              >
                <Avatar className="size-4 shrink-0">
                  <AvatarImage
                    src={artist.avatar}
                    alt={artist.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="text-[8px] font-bold">
                    {getInitialsTextAvartar(artist.name)}
                  </AvatarFallback>
                </Avatar>
                {artist.name}
                <button
                  type="button"
                  onClick={() => toggleArtist(artist._id)}
                  aria-label={`Bỏ chọn ${artist.name}`}
                  className="size-4 rounded-full hover:bg-destructive hover:text-destructive-foreground flex items-center justify-center transition-colors ml-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <X className="size-2.5" aria-hidden="true" />
                </button>
              </Badge>
            ))
          )}
        </div>
      )}

      <div className="relative group">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground transition-colors group-focus-within:text-primary pointer-events-none"
          aria-hidden="true"
        />
        <Input
          placeholder="Tìm kiếm nghệ sĩ…"
          aria-label="Tìm kiếm nghệ sĩ"
          className={cn(
            "pl-9 pr-8 h-9 text-sm bg-surface-1/60 border-border/70 shadow-raised",
            "focus-visible:ring-1 focus-visible:ring-ring transition-all",
            error && "border-destructive focus-visible:ring-destructive/20",
          )}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />
        {isLoading && debouncedSearch ? (
          <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 animate-spin text-muted-foreground" />
        ) : inputValue ? (
          <button
            type="button"
            onClick={handleClearFilter}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div
        role="listbox"
        aria-multiselectable={!singleSelect}
        aria-label="Danh sách chọn nghệ sĩ"
        onKeyDown={handleKeyDown}
        className={cn(
          "border border-border/60 shadow-raised rounded-lg bg-card",
          error && "border-destructive",
        )}
      >
        {isLoading && !debouncedSearch ? (
          <div
            role="status"
            aria-live="polite"
            className="flex justify-center items-center py-8 text-xs text-muted-foreground gap-2"
          >
            <Loader2
              className="size-4 animate-spin text-primary"
              aria-hidden="true"
            />
            Đang tải nghệ sĩ…
          </div>
        ) : artists.length > 0 ? (
          <div
            ref={parentRef}
            className="max-h-52 overflow-y-auto scrollbar-thin p-1.5"
          >
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                position: "relative",
              }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const artist = artists[virtualRow.index];
                return (
                  <div
                    key={virtualRow.key}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <ArtistRow
                      artist={artist}
                      isSelected={selectedSet.has(artist._id)}
                      isDisabled={disabledSet.has(artist._id)}
                      isFocused={focusedIndex === virtualRow.index}
                      onToggle={toggleArtist}
                      rowRef={(el) => {
                        if (el) rowRefs.current.set(virtualRow.index, el);
                        else rowRefs.current.delete(virtualRow.index);
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div role="status" className="py-8 text-center">
            <UserRound
              className="size-6 mx-auto mb-2 text-muted-foreground/40"
              aria-hidden="true"
            />
            <p className="text-[11px] font-bold text-foreground/80">
              Không tìm thấy nghệ sĩ
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {debouncedSearch
                ? `Không có kết quả cho "${debouncedSearch}"`
                : "Thử từ khóa khác"}
            </p>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="text-[11px] font-bold text-destructive animate-in slide-in-from-left-1 duration-200"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default ArtistSelector;
