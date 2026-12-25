import { useState, useEffect, useRef, memo, useCallback } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";
import { RoomFilterParams } from "../hooks/useRoomParams";

interface RoomFilterProps {
  params: RoomFilterParams;
  onSearch: (keyword: string) => void;
  onReset: () => void;
}

export const RoomFilter = memo<RoomFilterProps>(({ params, onSearch }) => {
  const [localSearch, setLocalSearch] = useState(params.q || "");
  const debouncedSearch = useDebounce(localSearch, 350);
  const isClearingRef = useRef(false);

  useEffect(() => {
    if ((params.q || "") === localSearch) return;
    setLocalSearch(params.q || "");
  }, [params.q]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isClearingRef.current) {
      isClearingRef.current = false;
      return;
    }
    if (debouncedSearch !== (params.q || "")) onSearch(debouncedSearch);
  }, [debouncedSearch, params.q, onSearch]);

  const handleClearSearch = useCallback(() => {
    isClearingRef.current = true;
    setLocalSearch("");
    onSearch("");
  }, [onSearch]);

  return (
    <div className="w-full max-w-md">
      <div className="relative group">
        <Search
          className={cn(
            "absolute left-3.5 top-1/2 -translate-y-1/2 size-4 pointer-events-none transition-colors",
            localSearch
              ? "text-primary"
              : "text-muted-foreground group-focus-within:text-primary",
          )}
          aria-hidden="true"
        />
        <Input
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Tìm phòng theo tên hoặc mã..."
          aria-label="Tìm kiếm phòng"
          className="h-11 pl-10 pr-9 text-sm rounded-full bg-surface-1/85 border-border/70 focus-visible:ring-ring"
        />
        {localSearch && (
          <button
            type="button"
            onClick={handleClearSearch}
            aria-label="Xóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
});

RoomFilter.displayName = "RoomFilter";
export default RoomFilter;
