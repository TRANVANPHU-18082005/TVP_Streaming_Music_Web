import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  memo,
} from "react";
import { Search, Disc, Check, X, Loader2, Music } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { IAlbum } from "../types";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { APP_CONFIG } from "@/config/constants";
import { useAlbumsByUserQuery } from "../hooks/useAlbumsQuery";

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface AlbumItemProps {
  album: IAlbum;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

const AlbumItem = memo(({ album, isSelected, onToggle }: AlbumItemProps) => {
  const artistName =
    typeof album.artist === "object" && album.artist?.name
      ? album.artist.name
      : "Nghệ sĩ ẩn danh";

  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(album._id);
      }}
      className={cn(
        "w-full text-left flex items-center gap-3 p-2 rounded-xl cursor-pointer border transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        isSelected
          ? "bg-primary/10 border-primary/25 text-foreground shadow-raised"
          : "bg-transparent border-transparent hover:bg-surface-2 hover:border-border/60",
      )}
    >
      <div
        className={cn(
          "size-10 rounded-lg overflow-hidden shrink-0 border bg-surface-2",
          isSelected ? "border-primary/35" : "border-border/60",
        )}
      >
        {album.coverImage ? (
          <ImageWithFallback
            src={album.coverImage}
            alt={album.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Music className="size-4 text-muted-foreground" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <p
          className={cn(
            "text-xs font-bold truncate leading-tight",
            isSelected ? "text-primary" : "text-foreground",
          )}
        >
          {album.title}
        </p>
        <p className="text-[11px] text-muted-foreground truncate mt-0.5 font-medium">
          {artistName}
        </p>
      </div>

      {isSelected && (
        <div className="bg-primary/15 p-1 rounded-full shrink-0" aria-hidden="true">
          <Check className="size-3.5 text-primary stroke-[3]" />
        </div>
      )}
    </button>
  );
});
AlbumItem.displayName = "AlbumItem";

interface AlbumSelectorProps {
  value: string;
  onChange: (id: string) => void;
  label?: string;
  error?: string;
  required?: boolean;
}

export const AlbumSelector: React.FC<AlbumSelectorProps> = ({
  value,
  onChange,
  label,
  error,
  required,
}) => {
  const [inputValue, setInputValue] = useState("");
  const debouncedFilter = useDebounce(inputValue, 350);

  const { data, isLoading } = useAlbumsByUserQuery({
    limit: APP_CONFIG.SELECTOR_LIMIT,
    keyword: debouncedFilter || undefined,
  });

  const albums: IAlbum[] = useMemo(() => data?.albums || [], [data?.albums]);

  const selectedAlbumInList = useMemo(
    () => albums.find((a) => a._id === value),
    [albums, value],
  );

  const selectedTitleRef = useRef<string>("");
  useEffect(() => {
    if (selectedAlbumInList) {
      selectedTitleRef.current = selectedAlbumInList.title;
    }
  }, [selectedAlbumInList]);

  const handleToggle = useCallback(
    (id: string) => {
      onChange(value === id ? "" : id);
    },
    [value, onChange],
  );

  const handleClearFilter = useCallback(() => setInputValue(""), []);
  const handleClearValue = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange("");
    },
    [onChange],
  );

  const displayTitle =
    selectedAlbumInList?.title ||
    (selectedTitleRef.current
      ? selectedTitleRef.current
      : value
        ? `ID: …${value.slice(-4)}`
        : "");

  return (
    <div className="space-y-3 w-full">
      <div className="flex justify-between items-end gap-2">
        {label && (
          <label
            className={cn(
              "text-xs font-bold uppercase flex gap-1.5 items-center tracking-wider text-muted-foreground",
              error && "text-destructive",
            )}
          >
            <Disc className="size-4 text-primary" aria-hidden="true" />
            {label}
            {required && <span className="text-destructive text-sm">*</span>}
          </label>
        )}

        {value && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearValue}
            className="h-7 px-3 text-[11px] font-semibold bg-card border-border/60 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/35 gap-1.5 transition-all shadow-raised rounded-full"
          >
            <span className="truncate max-w-[150px]">{displayTitle}</span>
            <X className="size-3 shrink-0" aria-hidden="true" />
          </Button>
        )}
      </div>

      <div
        className={cn(
          "p-3 border border-border/70 rounded-xl bg-surface-1/60 shadow-raised space-y-3 transition-all duration-200",
          "focus-within:border-primary/45 focus-within:ring-2 focus-within:ring-primary/15",
          error &&
            "border-destructive ring-1 ring-destructive/20 bg-destructive/5",
        )}
      >
        <div className="relative group">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none"
            aria-hidden="true"
          />
          <Input
            placeholder="Tìm kiếm đĩa nhạc…"
            aria-label="Tìm kiếm đĩa nhạc"
            className="pl-9 pr-8 h-9 text-sm bg-card border-border/60 focus-visible:ring-1 focus-visible:ring-ring"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
          {isLoading && debouncedFilter ? (
            <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 animate-spin text-muted-foreground" />
          ) : inputValue ? (
            <button
              type="button"
              onClick={handleClearFilter}
              aria-label="Xóa từ khóa"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-md hover:bg-surface-2 transition-all"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div
          role="listbox"
          aria-label="Danh sách chọn đĩa nhạc"
          className="max-h-52 overflow-y-auto custom-scrollbar pr-1 -mr-1"
        >
          {isLoading && !debouncedFilter ? (
            <div className="py-8 flex justify-center items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
              Đang tải đĩa nhạc…
            </div>
          ) : albums.length > 0 ? (
            <div className="space-y-1.5">
              {albums.map((album) => (
                <AlbumItem
                  key={album._id}
                  album={album}
                  isSelected={value === album._id}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-xs font-bold text-foreground">
                Không tìm thấy đĩa nhạc
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {debouncedFilter
                  ? `Không có kết quả cho "${debouncedFilter}"`
                  : "Thử từ khóa khác"}
              </p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="text-[11px] font-semibold text-destructive animate-in slide-in-from-left-1">
          {error}
        </p>
      )}
    </div>
  );
};

export default AlbumSelector;
