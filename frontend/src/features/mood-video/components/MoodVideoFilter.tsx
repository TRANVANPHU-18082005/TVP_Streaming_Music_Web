"use client";

import React, { useState, useEffect, useMemo, useCallback, memo } from "react";
import {
  X,
  Search,
  Trash2,
  ListFilter,
  CheckCircle2,
  XCircle,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MoodVideoFilterParams } from "@/features/mood-video/types";
import { useDebounce } from "@/hooks/useDebounce";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface MoodVideoFilterProps {
  params: MoodVideoFilterParams;
  onSearch: (keyword: string) => void;
  onFilterChange: (
    key: keyof MoodVideoFilterParams,
    value: MoodVideoFilterParams[keyof MoodVideoFilterParams] | null,
  ) => void;
  onReset: () => void;
}

const MOOD_QUICK_TAGS = [
  "lofi",
  "chill",
  "rain",
  "night",
  "sad",
  "focus",
] as const;

const MoodVideoFilter = memo<MoodVideoFilterProps>(
  ({ params, onSearch, onFilterChange, onReset }) => {
    const [localSearch, setLocalSearch] = useState(params.keyword || "");
    const debouncedSearch = useDebounce(localSearch, 400);

    useEffect(() => {
      if ((params.keyword || "") === localSearch) return;
      setLocalSearch(params.keyword || "");
    }, [params.keyword]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      if (debouncedSearch !== (params.keyword || "")) {
        onSearch(debouncedSearch);
      }
    }, [debouncedSearch, params.keyword, onSearch]);

    const handleClearSearch = useCallback(() => {
      setLocalSearch("");
      onSearch("");
    }, [onSearch]);

    const handleTagSearch = useCallback(
      (tag: string) => {
        setLocalSearch(tag);
        onSearch(tag);
      },
      [onSearch],
    );

    const activeCount = useMemo(() => {
      let n = 0;
      if (params.isActive !== undefined) n++;
      if (params.keyword) n++;
      return n;
    }, [params.isActive, params.keyword]);

    return (
      <div className="w-full">
        <div
          className={cn(
            "rounded-2xl border bg-card/85 backdrop-blur-md shadow-raised p-3 sm:p-4 space-y-3 transition-colors",
            activeCount > 0 ? "border-primary/35" : "border-border/60",
          )}
        >
          {/* Top row */}
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <div className="relative flex-1 min-w-0 group">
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
                placeholder="Tìm theo tiêu đề hoặc #tag cảm xúc..."
                aria-label="Tìm kiếm Mood Video"
                className="h-10 pl-10 pr-9 text-sm bg-surface-1/70 border-border/60 rounded-xl focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/25"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <Select
              value={(params.sort || "newest").toLowerCase()}
              onValueChange={(val) => onFilterChange("sort", val)}
            >
              <SelectTrigger
                aria-label="Sắp xếp Mood Video"
                className="h-10 w-full sm:w-[190px] bg-surface-1/70 border-border/60 rounded-xl text-sm"
              >
                <div className="flex items-center gap-2 truncate">
                  <ListFilter
                    className="size-3.5 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="newest">Mới tải lên</SelectItem>
                <SelectItem value="popular">Dùng nhiều nhất</SelectItem>
                <SelectItem value="name">Tên A – Z</SelectItem>
                <SelectItem value="oldest">Cũ nhất</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quick Status Pills + Quick Mood Tags */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onFilterChange("isActive", null)}
              className={cn(
                "h-7 px-3 rounded-full text-xs font-semibold border transition-colors",
                params.isActive === undefined
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
              )}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() =>
                onFilterChange(
                  "isActive",
                  params.isActive === true ? null : true,
                )
              }
              className={cn(
                "h-7 px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1 transition-colors",
                params.isActive === true
                  ? "bg-success/15 text-success border-success/40"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
              )}
            >
              <CheckCircle2 className="size-3" aria-hidden="true" />
              Đang bật
            </button>
            <button
              type="button"
              onClick={() =>
                onFilterChange(
                  "isActive",
                  params.isActive === false ? null : false,
                )
              }
              className={cn(
                "h-7 px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1 transition-colors",
                params.isActive === false
                  ? "bg-warning/15 text-warning border-warning/40"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
              )}
            >
              <XCircle className="size-3" aria-hidden="true" />
              Đang ẩn
            </button>

            <span className="h-4 w-px bg-border/60 mx-1 hidden sm:inline-block" />

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground mr-0.5">
              <Hash className="size-3" aria-hidden="true" />
            </span>
            {MOOD_QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleTagSearch(tag)}
                className={cn(
                  "h-7 px-2.5 rounded-full text-[11px] font-semibold border transition-colors",
                  localSearch.toLowerCase() === tag
                    ? "bg-info/15 text-info border-info/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-primary/30",
                )}
              >
                #{tag}
              </button>
            ))}

            {activeCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="ml-auto h-7 px-3 rounded-full text-[11px] font-semibold border border-border/60 text-muted-foreground hover:text-destructive hover:border-destructive/35 hover:bg-destructive/10 inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                Xóa lọc
              </button>
            )}
          </div>
        </div>
      </div>
    );
  },
);

MoodVideoFilter.displayName = "MoodVideoFilter";
export default MoodVideoFilter;
