"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  lazy,
  Suspense,
  memo,
} from "react";
import {
  Search,
  X,
  TrendingUp,
  FolderTree,
  Eye,
  SlidersHorizontal,
  ChevronDown,
  Trash2,
  LayoutGrid,
  ArrowUpDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebounce } from "@/hooks/useDebounce";
import { useGenreTreeQuery } from "@/features/genre/hooks/useGenresQuery";
import FilterDropdown from "@/components/ui/FilterDropdown";
import { useAppSelector } from "@/store/hooks";
import {
  GenreFilterParams,
  GenreAdminFilterParams,
} from "../schemas/genre.schema";
import { WaveformLoader } from "@/components/ui/MusicLoadingEffects";
import { APP_CONFIG } from "@/config/constants";

const GenreSelector = lazy(() =>
  import("./GenreSelector").then((m) => ({
    default: m.GenreSelector,
  })),
);

interface GenreFiltersProps {
  params: GenreAdminFilterParams;
  isAdmin?: boolean;
  onSearch: (keyword: string) => void;
  onFilterChange: (
    key: keyof GenreAdminFilterParams,
    value: GenreAdminFilterParams[keyof GenreAdminFilterParams] | null,
  ) => void;
  onReset: () => void;
}

const SORT_OPTIONS = [
  { label: "Ưu tiên (Mặc định)", value: "priority" },
  { label: "Phổ biến nhất", value: "popular" },
  { label: "Tên (A–Z)", value: "name" },
  { label: "Mới nhất", value: "newest" },
  { label: "Cũ nhất", value: "oldest" },
] as const;

const LIMIT_OPTIONS = [
  { label: "12", value: 12 },
  { label: "18", value: 18 },
  { label: "24", value: 24 },
] as const;

const EXPAND_PANEL_ID = "genre-filter-panel";

type ToneKey = "primary" | "info" | "success" | "warning" | "destructive";

const TONE_ICON_BG: Record<ToneKey, string> = {
  primary: "bg-primary/15 text-primary",
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/15 text-destructive",
};

const TONE_TEXT: Record<ToneKey, string> = {
  primary: "text-primary",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
};

const TAG_DEFS: Record<
  string,
  { label: string; icon: React.ElementType; tone: ToneKey }
> = {
  isActive: { label: "Trạng thái", icon: Eye, tone: "info" },
  isDeleted: { label: "Đã xóa", icon: Trash2, tone: "destructive" },
  parentId: { label: "Cấp bậc", icon: FolderTree, tone: "success" },
  isTrending: { label: "Xu hướng", icon: TrendingUp, tone: "warning" },
  limit: { label: "Số lượng", icon: LayoutGrid, tone: "primary" },
};

interface SegmentedProps<T extends string | number> {
  options: readonly { label: string; value: T }[];
  value: T;
  onChange: (val: T) => void;
}

const Segmented = memo(function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      className="flex gap-0.5 p-0.5 rounded-lg bg-surface-1 border border-border/60"
    >
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "flex-1 h-8 px-3 rounded-md text-xs font-medium transition-all duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === opt.value
              ? "bg-card text-foreground shadow-raised border border-border/60 font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-surface-2/60",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}) as unknown as <T extends string | number>(
  p: SegmentedProps<T>,
) => React.ReactElement;

const FilterField = memo(
  ({
    icon: Icon,
    label,
    tone,
    children,
    adminOnly,
  }: {
    icon: React.ElementType;
    label: string;
    tone?: ToneKey;
    children: React.ReactNode;
    adminOnly?: boolean;
  }) => (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <Icon
          className={cn(
            "size-3.5 shrink-0",
            tone ? TONE_TEXT[tone] : "text-muted-foreground",
          )}
          aria-hidden="true"
        />
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
        {adminOnly && (
          <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-info/10 text-info border border-info/20">
            ADMIN
          </span>
        )}
      </div>
      {children}
    </div>
  ),
);
FilterField.displayName = "FilterField";

const ActiveFilterTag = memo(
  ({
    label,
    value,
    tone,
    icon: Icon,
    onRemove,
  }: {
    label: string;
    value: string;
    tone: ToneKey;
    icon: React.ElementType;
    onRemove: () => void;
  }) => (
    <div className="inline-flex items-center gap-1.5 h-7 pl-1.5 pr-1 rounded-full border border-border/60 bg-card/80 backdrop-blur-sm animate-fade-in">
      <span
        className={cn(
          "flex items-center justify-center size-4 rounded-full shrink-0",
          TONE_ICON_BG[tone],
        )}
      >
        <Icon className="size-2.5" aria-hidden="true" />
      </span>
      <span className="text-[10px] text-muted-foreground">{label}:</span>
      <span className="text-[10px] font-semibold text-foreground max-w-[120px] truncate">
        {value}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Xóa bộ lọc ${label}`}
        className="ml-0.5 p-0.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-2.5" aria-hidden="true" />
      </button>
    </div>
  ),
);
ActiveFilterTag.displayName = "ActiveFilterTag";

export const GenreFilters = memo<GenreFiltersProps>(
  ({ params, isAdmin = false, onSearch, onFilterChange, onReset }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [panelOverflow, setPanelOverflow] = useState(false);
    const { user } = useAppSelector((s) => s.auth);
    const showAdminFields = isAdmin && user?.role === "admin";

    const { data: genres } = useGenreTreeQuery();

    const [localSearch, setLocalSearch] = useState(params.keyword || "");
    const debouncedSearch = useDebounce(localSearch, 400);
    const isClearingRef = useRef(false);

    useEffect(() => {
      if ((params.keyword || "") === localSearch) return;
      setLocalSearch(params.keyword || "");
    }, [params.keyword]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      if (isClearingRef.current) {
        isClearingRef.current = false;
        return;
      }
      if (debouncedSearch !== (params.keyword || "")) onSearch(debouncedSearch);
    }, [debouncedSearch, params.keyword, onSearch]);

    const handleClearSearch = useCallback(() => {
      isClearingRef.current = true;
      setLocalSearch("");
      onSearch("");
    }, [onSearch]);

    const gridRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const el = gridRef.current;
      if (!el) return;
      if (isExpanded) {
        const onEnd = (e: TransitionEvent) => {
          if (e.target === el && e.propertyName === "grid-template-rows")
            setPanelOverflow(true);
        };
        el.addEventListener("transitionend", onEnd);
        return () => el.removeEventListener("transitionend", onEnd);
      } else {
        setPanelOverflow(false);
      }
    }, [isExpanded]);

    const toggleExpanded = useCallback(() => setIsExpanded((v) => !v), []);

    const parentLabel = useMemo<string | null>(() => {
      if (!params.parentId) return null;
      if (params.parentId === "root") return "Chỉ thể loại gốc";
      const found = genres?.find((g) => g._id === params.parentId);
      return found ? `Con của: ${found.name}` : "Danh mục cụ thể";
    }, [params.parentId, genres]);

    const activeCount = useMemo(() => {
      let n = 0;
      if (params.isActive !== undefined) n++;
      if (params.isDeleted !== undefined) n++;
      if (params.parentId) n++;
      if (params.isTrending !== undefined) n++;
      if (params.limit && params.limit !== APP_CONFIG.GRID_LIMIT) n++;
      return n;
    }, [params]);

    const removeFilter = useCallback(
      (key: keyof (GenreFilterParams & GenreAdminFilterParams)) =>
        onFilterChange(key, null),
      [onFilterChange],
    );

    const handleSortChange = useCallback(
      (val: string) => onFilterChange("sort", val as GenreAdminFilterParams["sort"]),
      [onFilterChange],
    );

    const handleParentChange = useCallback(
      (val: string | null | undefined) =>
        onFilterChange("parentId", val ?? null),
      [onFilterChange],
    );

    const handleTrendingChange = useCallback(
      (val: string) =>
        onFilterChange("isTrending", val === "all" ? null : val === "true"),
      [onFilterChange],
    );

    const handleIsActiveChange = useCallback(
      (val: string) =>
        onFilterChange("isActive", val === "" ? null : val === "true"),
      [onFilterChange],
    );

    const handleIsDeletedChange = useCallback(
      (val: string) =>
        onFilterChange("isDeleted", val === "" ? null : val === "true"),
      [onFilterChange],
    );

    const handleLimitChange = useCallback(
      (val: number) => onFilterChange("limit", val),
      [onFilterChange],
    );

    const activeTags = useMemo(() => {
      const tags: {
        key: keyof (GenreFilterParams & GenreAdminFilterParams);
        displayValue: string;
      }[] = [];

      if (params.parentId) {
        tags.push({ key: "parentId", displayValue: parentLabel ?? "Đã lọc" });
      }
      if (params.isTrending !== undefined) {
        tags.push({
          key: "isTrending",
          displayValue: params.isTrending ? "Thịnh hành" : "Thường",
        });
      }
      if (params.isActive !== undefined) {
        tags.push({
          key: "isActive",
          displayValue: params.isActive ? "Đang hiện" : "Đang ẩn",
        });
      }
      if (params.isDeleted !== undefined) {
        tags.push({
          key: "isDeleted",
          displayValue: params.isDeleted ? "Đã xóa" : "Chưa xóa",
        });
      }
      if (params.limit && params.limit !== APP_CONFIG.GRID_LIMIT) {
        tags.push({ key: "limit", displayValue: `${params.limit} / trang` });
      }
      return tags;
    }, [params, parentLabel]);

    const boolAllOptions = [
      { label: "Tất cả", value: "" },
      { label: "Có", value: "true" },
      { label: "Không", value: "false" },
    ] as const;

    const isQuickAll =
      params.isTrending === undefined &&
      !params.parentId &&
      params.isActive === undefined &&
      params.isDeleted === undefined;

    return (
      <div className="w-full space-y-2.5">
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl",
            "bg-card/80 backdrop-blur-md",
            "border transition-all duration-200 shadow-raised",
            activeCount > 0
              ? "border-primary/35"
              : "border-border/60 hover:border-border",
          )}
        >
          {/* ── TOP ROW ── */}
          <div className="flex items-center gap-2.5 p-3">
            {/* Search */}
            <div className="relative flex-1 min-w-0 group">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10">
                <Search
                  className={cn(
                    "size-4 transition-colors duration-200",
                    localSearch
                      ? "text-primary"
                      : "text-muted-foreground group-focus-within:text-primary",
                  )}
                  aria-hidden="true"
                />
              </div>
              <Input
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Tìm kiếm thể loại, tâm trạng…"
                aria-label="Tìm kiếm thể loại"
                className={cn(
                  "h-10 pl-10 pr-9 text-sm rounded-xl",
                  "bg-surface-1/70 border-border/60",
                  "hover:border-border focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/25",
                )}
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <Separator
              orientation="vertical"
              className="h-5 opacity-50 hidden sm:block"
            />

            {/* Sort */}
            <Select
              value={params.sort || "priority"}
              onValueChange={handleSortChange}
            >
              <SelectTrigger
                aria-label="Sắp xếp thể loại"
                className="h-10 w-auto min-w-[46px] sm:min-w-[180px] rounded-xl bg-surface-1/70 border-border/60 text-sm hover:border-border"
              >
                <div className="flex items-center gap-2">
                  <ArrowUpDown
                    className="size-3.5 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:block">
                    <SelectValue />
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent align="end">
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Separator
              orientation="vertical"
              className="h-5 opacity-50 hidden sm:block"
            />

            {/* Filter toggle */}
            <button
              type="button"
              onClick={toggleExpanded}
              aria-expanded={isExpanded}
              aria-controls={EXPAND_PANEL_ID}
              className={cn(
                "h-10 px-3.5 gap-2 inline-flex items-center rounded-xl border text-sm font-medium shrink-0",
                "transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isExpanded
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/60 bg-surface-1/70 text-foreground hover:bg-surface-2 hover:border-border",
              )}
            >
              <SlidersHorizontal
                className="size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="hidden sm:block">Bộ lọc</span>
              {activeCount > 0 && (
                <span className="inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full text-[10px] font-mono font-bold text-primary-foreground bg-primary">
                  {activeCount}
                </span>
              )}
              <ChevronDown
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-200",
                  isExpanded && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* ── 1-CLICK QUICK FILTER PILLS ── */}
          <div className="px-3 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={onReset}
              className={cn(
                "h-7 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0",
                isQuickAll
                  ? "bg-primary text-primary-foreground border-primary shadow-raised"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
              )}
            >
              Tất cả
            </button>

            <button
              type="button"
              onClick={() =>
                onFilterChange(
                  "isTrending",
                  params.isTrending === true ? null : true,
                )
              }
              className={cn(
                "h-7 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1",
                params.isTrending === true
                  ? "bg-warning/15 text-warning border-warning/40"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
              )}
            >
              <TrendingUp className="size-3" aria-hidden="true" />
              Thịnh hành
            </button>

            <button
              type="button"
              onClick={() =>
                onFilterChange(
                  "parentId",
                  params.parentId === "root" ? null : "root",
                )
              }
              className={cn(
                "h-7 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1",
                params.parentId === "root"
                  ? "bg-success/15 text-success border-success/40"
                  : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
              )}
            >
              <FolderTree className="size-3" aria-hidden="true" />
              Thể loại gốc
            </button>

            {showAdminFields && (
              <>
                <span className="h-4 w-px bg-border/60 mx-0.5 shrink-0" />
                <button
                  type="button"
                  onClick={() =>
                    onFilterChange(
                      "isActive",
                      params.isActive === true ? null : true,
                    )
                  }
                  className={cn(
                    "h-7 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0",
                    params.isActive === true
                      ? "bg-info/15 text-info border-info/40"
                      : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
                  )}
                >
                  Đang hiện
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
                    "h-7 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0",
                    params.isActive === false
                      ? "bg-warning/15 text-warning border-warning/40"
                      : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
                  )}
                >
                  Đang ẩn
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onFilterChange(
                      "isDeleted",
                      params.isDeleted === true ? null : true,
                    )
                  }
                  className={cn(
                    "h-7 px-3 rounded-full text-xs font-semibold border transition-all whitespace-nowrap shrink-0",
                    params.isDeleted === true
                      ? "bg-destructive/15 text-destructive border-destructive/40"
                      : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:border-border",
                  )}
                >
                  Đã xóa
                </button>
              </>
            )}
          </div>

          {/* ── EXPANDABLE PANEL ── */}
          <div
            ref={gridRef}
            id={EXPAND_PANEL_ID}
            role="region"
            aria-label="Tùy chọn lọc thể loại"
            className={cn(
              "grid transition-[grid-template-rows] duration-300 ease-in-out",
              "border-t border-transparent",
              isExpanded
                ? "grid-rows-[1fr] border-border/50"
                : "grid-rows-[0fr]",
            )}
          >
            <div
              className={cn(
                "bg-surface-1/40",
                panelOverflow ? "overflow-visible" : "overflow-hidden",
              )}
            >
              <div
                className={cn(
                  "p-4 grid gap-4",
                  showAdminFields
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
                )}
              >
                <FilterField icon={TrendingUp} label="Xu hướng" tone="warning">
                  <Select
                    value={
                      params.isTrending === undefined
                        ? "all"
                        : String(params.isTrending)
                    }
                    onValueChange={handleTrendingChange}
                  >
                    <SelectTrigger className="h-9 w-full bg-background text-sm rounded-lg border-border/60 focus:ring-1 focus:ring-primary/30">
                      <SelectValue placeholder="Tất cả" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả</SelectItem>
                      <SelectItem value="true">Thịnh hành</SelectItem>
                      <SelectItem value="false">Thường</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField icon={FolderTree} label="Cấp bậc" tone="success">
                  <FilterDropdown
                    isActive={Boolean(params.parentId)}
                    onClear={() => onFilterChange("parentId", null)}
                    label={
                      <span className="truncate text-sm font-normal">
                        {params.parentId
                          ? (parentLabel ?? "Đã lọc")
                          : "Chọn thể loại cha"}
                      </span>
                    }
                    contentClassName="w-[280px] max-w-[90vw]"
                    className={cn(
                      "w-full h-9 text-sm font-normal px-3 justify-start rounded-lg border-border/60",
                      "bg-background shadow-raised transition-all",
                      "hover:border-border focus:ring-1 focus:ring-primary/30",
                      params.parentId && "border-success/40",
                    )}
                  >
                    <div className="p-1">
                      <Suspense
                        fallback={
                          <div className="p-3">
                            <WaveformLoader />
                          </div>
                        }
                      >
                        <GenreSelector
                          variant="filter"
                          singleSelect
                          value={params.parentId}
                          onChange={handleParentChange}
                          placeholder="Tìm kiếm thể loại…"
                        />
                      </Suspense>
                    </div>
                  </FilterDropdown>
                </FilterField>

                <FilterField icon={LayoutGrid} label="Kết quả / trang" tone="primary">
                  <Segmented
                    options={LIMIT_OPTIONS}
                    value={params.limit ?? APP_CONFIG.GRID_LIMIT}
                    onChange={handleLimitChange}
                  />
                </FilterField>

                {showAdminFields && (
                  <FilterField
                    icon={Eye}
                    label="Trạng thái"
                    tone="info"
                    adminOnly
                  >
                    <Segmented
                      options={[
                        { label: "Tất cả", value: "" },
                        { label: "Hiện", value: "true" },
                        { label: "Ẩn", value: "false" },
                      ]}
                      value={
                        params.isActive === undefined
                          ? ""
                          : String(params.isActive)
                      }
                      onChange={handleIsActiveChange}
                    />
                  </FilterField>
                )}

                {showAdminFields && (
                  <FilterField
                    icon={Trash2}
                    label="Đã xóa"
                    tone="destructive"
                    adminOnly
                  >
                    <Segmented
                      options={boolAllOptions}
                      value={
                        params.isDeleted === undefined
                          ? ""
                          : String(params.isDeleted)
                      }
                      onChange={handleIsDeletedChange}
                    />
                  </FilterField>
                )}
              </div>
            </div>
          </div>

          {/* ── ACTIVE TAGS BAR ── */}
          {activeCount > 0 && (
            <div className="relative flex flex-wrap items-center gap-2 px-4 py-2.5 border-t border-border/50 bg-surface-1/50">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0">
                Đang lọc:
              </span>

              {activeTags.map(({ key, displayValue }) => {
                const def = TAG_DEFS[key];
                if (!def) return null;
                return (
                  <ActiveFilterTag
                    key={key}
                    label={def.label}
                    value={displayValue}
                    tone={def.tone}
                    icon={def.icon}
                    onRemove={() => removeFilter(key)}
                  />
                );
              })}

              <button
                type="button"
                onClick={onReset}
                aria-label="Xóa tất cả bộ lọc"
                className="ml-auto h-7 px-3 gap-1.5 inline-flex items-center text-[11px] font-medium rounded-full border border-border/60 text-muted-foreground hover:text-destructive hover:border-destructive/30 hover:bg-destructive/5 transition-all"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>
    );
  },
);

GenreFilters.displayName = "GenreFilters";
export default GenreFilters;
