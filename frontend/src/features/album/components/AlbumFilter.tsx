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
  Calendar,
  Mic2,
  LayoutGrid,
  Eye,
  EyeOff,
  SlidersHorizontal,
  ChevronDown,
  Trash2,
  ArrowUpDown,
  Disc3,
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
import FilterDropdown from "@/components/ui/FilterDropdown";
import { YearPicker } from "@/components/ui/YearPicker";
import { useAppSelector } from "@/store/hooks";
import { APP_CONFIG } from "@/config/constants";
import { AlbumAdminFilterParams } from "../schemas/album.schema";

const ArtistSelector = lazy(() =>
  import("@/features/artist/components/ArtistSelector").then((m) => ({
    default: m.ArtistSelector,
  })),
);

interface AlbumFilterProps {
  params: AlbumAdminFilterParams;
  isAdmin?: boolean;
  onSearch: (keyword: string) => void;
  onFilterChange: (
    key: keyof AlbumAdminFilterParams,
    value: AlbumAdminFilterParams[keyof AlbumAdminFilterParams] | null,
  ) => void;
  onReset: () => void;
}

const SORT_OPTIONS = [
  { label: "Mới nhất", value: "newest" },
  { label: "Cũ nhất", value: "oldest" },
  { label: "Phổ biến", value: "popular" },
  { label: "Tên (A–Z)", value: "name" },
] as const;

const LIMIT_OPTIONS = [
  { label: "6", value: 6 },
  { label: "12", value: 12 },
  { label: "18", value: 18 },
] as const;

const TYPE_LABELS: Record<string, string> = {
  album: "Album",
  single: "Single",
  ep: "EP",
  compilation: "Tuyển tập",
};

const EXPAND_PANEL_ID = "album-filter-panel";

type Tone = "info" | "success" | "destructive" | "warning" | "primary";

const TONE_ICON_TEXT: Record<Tone, string> = {
  info: "text-info",
  success: "text-success",
  destructive: "text-destructive",
  warning: "text-warning",
  primary: "text-primary",
};

const TONE_BADGE_BG: Record<Tone, string> = {
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  destructive: "bg-destructive/15 text-destructive",
  warning: "bg-warning/15 text-warning",
  primary: "bg-primary/15 text-primary",
};

const TAG_DEFS: Record<
  "type" | "year" | "isPublic" | "isDeleted" | "artistId" | "limit",
  { label: string; icon: React.ElementType; tone: Tone }
> = {
  type: { label: "Loại", icon: Disc3, tone: "info" },
  year: { label: "Năm", icon: Calendar, tone: "success" },
  isPublic: { label: "Hiển thị", icon: Eye, tone: "info" },
  isDeleted: { label: "Đã xóa", icon: Trash2, tone: "destructive" },
  artistId: { label: "Nghệ sĩ", icon: Mic2, tone: "warning" },
  limit: { label: "Hiển thị/trang", icon: LayoutGrid, tone: "primary" },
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
      className="flex gap-0.5 p-0.5 rounded-lg bg-surface-2 border border-border/60"
    >
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "flex-1 h-8 px-2.5 rounded-md text-xs font-medium transition-all duration-150 font-mono tabular-nums",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            value === opt.value
              ? "bg-card text-foreground shadow-raised border border-border/60"
              : "text-muted-foreground hover:text-foreground hover:bg-surface-1",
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
    tone?: Tone;
    children: React.ReactNode;
    adminOnly?: boolean;
  }) => (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <Icon
          className={cn(
            "size-3.5 shrink-0",
            tone ? TONE_ICON_TEXT[tone] : "text-muted-foreground",
          )}
          aria-hidden="true"
        />
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
        {adminOnly && (
          <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-info/10 text-info border border-info/25">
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
    tone: Tone;
    icon: React.ElementType;
    onRemove: () => void;
  }) => (
    <div className="inline-flex items-center gap-1.5 h-7 pl-2 pr-1 rounded-full border border-border/60 bg-card shadow-raised animate-fade-in">
      <span
        className={cn(
          "flex items-center justify-center size-4 rounded-full shrink-0",
          TONE_BADGE_BG[tone],
        )}
      >
        <Icon className="size-2.5" aria-hidden="true" />
      </span>
      <span className="text-[10px] text-muted-foreground">{label}:</span>
      <span className="text-[10px] font-semibold text-foreground max-w-[110px] truncate">
        {value}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Xóa bộ lọc ${label}`}
        className="ml-0.5 p-0.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <X className="size-2.5" aria-hidden="true" />
      </button>
    </div>
  ),
);
ActiveFilterTag.displayName = "ActiveFilterTag";

export const AlbumFilter = memo<AlbumFilterProps>(
  ({ params, isAdmin = false, onSearch, onFilterChange, onReset }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [panelOverflow, setPanelOverflow] = useState(false);
    const { user } = useAppSelector((s) => s.auth);
    const showAdminFields = isAdmin && user?.role === "admin";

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

    const activeCount = useMemo(() => {
      let n = 0;
      if (params.artistId) n++;
      if (params.year) n++;
      if (params.type && params.type !== "all") n++;
      if (params.isPublic !== undefined) n++;
      if (params.isDeleted !== undefined) n++;
      if (params.limit && params.limit !== APP_CONFIG.GRID_LIMIT) n++;
      return n;
    }, [
      params.artistId,
      params.year,
      params.type,
      params.isPublic,
      params.isDeleted,
      params.limit,
    ]);

    const removeFilter = useCallback(
      (key: keyof AlbumAdminFilterParams) => onFilterChange(key, null),
      [onFilterChange],
    );

    const handleSortChange = useCallback(
      (val: string) => onFilterChange("sort", val),
      [onFilterChange],
    );

    const handleTypeChange = useCallback(
      (val: string) => onFilterChange("type", val === "all" ? null : val),
      [onFilterChange],
    );

    const handleIsPublicChange = useCallback(
      (val: string) =>
        onFilterChange("isPublic", val === "all" ? null : val === "true"),
      [onFilterChange],
    );

    const handleIsDeletedChange = useCallback(
      (val: string) =>
        onFilterChange("isDeleted", val === "all" ? null : val === "true"),
      [onFilterChange],
    );

    const handleArtistChange = useCallback(
      (ids: string[]) => onFilterChange("artistId", ids[0] ?? null),
      [onFilterChange],
    );

    const handleYearChange = useCallback(
      (val: number | undefined) => onFilterChange("year", val ?? null),
      [onFilterChange],
    );

    const handleLimitChange = useCallback(
      (val: number) => onFilterChange("limit", val),
      [onFilterChange],
    );

    const activeTags = useMemo(() => {
      const tags: {
        key: "type" | "year" | "isPublic" | "isDeleted" | "artistId" | "limit";
        displayValue: string;
        toneOverride?: Tone;
        iconOverride?: React.ElementType;
      }[] = [];

      if (params.type && params.type !== "all") {
        tags.push({
          key: "type",
          displayValue: TYPE_LABELS[params.type] || params.type,
        });
      }
      if (params.year) {
        tags.push({ key: "year", displayValue: String(params.year) });
      }
      if (params.isPublic !== undefined) {
        tags.push({
          key: "isPublic",
          displayValue: params.isPublic ? "Công khai" : "Riêng tư",
          iconOverride: params.isPublic ? Eye : EyeOff,
          toneOverride: params.isPublic ? "success" : "warning",
        });
      }
      if (params.isDeleted !== undefined) {
        tags.push({
          key: "isDeleted",
          displayValue: params.isDeleted ? "Đã xóa" : "Chưa xóa",
          toneOverride: params.isDeleted ? "destructive" : "success",
        });
      }
      if (params.artistId) {
        tags.push({ key: "artistId", displayValue: "Đã chọn" });
      }
      if (params.limit && params.limit !== APP_CONFIG.GRID_LIMIT) {
        tags.push({ key: "limit", displayValue: `${params.limit} / trang` });
      }
      return tags;
    }, [params]);

    const isAllQuick =
      (!params.type || params.type === "all") &&
      params.isPublic === undefined &&
      params.isDeleted === undefined;

    return (
      <div className="w-full">
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl",
            "bg-card/85 dark:bg-surface-1/80 backdrop-blur-md",
            "border transition-all duration-300",
            activeCount > 0
              ? "border-primary/35 shadow-brand"
              : "border-border/60 hover:border-border-strong",
          )}
        >
          {/* Top Row */}
          <div className="flex items-center gap-2.5 p-3">
            <div className="relative flex-1 min-w-0 group">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10">
                <Search
                  className={cn(
                    "size-3.5 transition-colors duration-200",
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
                placeholder="Tìm kiếm đĩa nhạc…"
                aria-label="Tìm kiếm đĩa nhạc"
                className={cn(
                  "h-10 pl-9 pr-9 text-sm rounded-xl",
                  "bg-surface-1/80 border-border/60",
                  "hover:border-border-strong focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-ring",
                  "transition-all duration-200",
                )}
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-all"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <Separator
              orientation="vertical"
              className="h-5 opacity-50 hidden sm:block"
            />

            <Select
              value={(params.sort || "newest").toLowerCase()}
              onValueChange={handleSortChange}
            >
              <SelectTrigger
                aria-label="Sắp xếp đĩa nhạc"
                className={cn(
                  "h-10 w-auto min-w-[46px] sm:min-w-[160px] rounded-xl",
                  "bg-surface-1/80 border-border/60 text-sm",
                  "hover:border-border-strong transition-all",
                )}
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
                  : "border-border/60 bg-surface-1/80 text-foreground hover:bg-surface-2 hover:border-border-strong",
              )}
            >
              <SlidersHorizontal
                className="size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="hidden sm:block">Bộ lọc</span>
              {activeCount > 0 && (
                <span className="inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full text-[10px] font-mono tabular-nums font-bold bg-primary text-primary-foreground">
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

          {/* Admin 1-Click Quick Filter Pills */}
          {showAdminFields && (
            <div className="flex items-center gap-1.5 px-3 pb-3 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  onFilterChange("type", null);
                  onFilterChange("isPublic", null);
                  onFilterChange("isDeleted", null);
                }}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                  isAllQuick
                    ? "bg-primary text-primary-foreground border-primary shadow-raised"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                )}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() =>
                  onFilterChange(
                    "isPublic",
                    params.isPublic === true ? null : true,
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                  params.isPublic === true
                    ? "bg-success/15 text-success border-success/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                )}
              >
                <Eye className="size-3" aria-hidden="true" />
                Công khai
              </button>
              <button
                type="button"
                onClick={() =>
                  onFilterChange(
                    "isPublic",
                    params.isPublic === false ? null : false,
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                  params.isPublic === false
                    ? "bg-warning/15 text-warning border-warning/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                )}
              >
                <EyeOff className="size-3" aria-hidden="true" />
                Riêng tư
              </button>
              {(["album", "single", "ep"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    onFilterChange("type", params.type === t ? null : t)
                  }
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                    params.type === t
                      ? "bg-info/15 text-info border-info/40"
                      : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                  )}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  onFilterChange(
                    "isDeleted",
                    params.isDeleted === true ? null : true,
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                  params.isDeleted === true
                    ? "bg-destructive/15 text-destructive border-destructive/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                )}
              >
                <Trash2 className="size-3" aria-hidden="true" />
                Đã xóa
              </button>
            </div>
          )}

          {/* Expandable Panel */}
          <div
            ref={gridRef}
            id={EXPAND_PANEL_ID}
            role="region"
            aria-label="Tùy chọn bộ lọc đĩa nhạc"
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
                  "p-4 grid gap-4 grid-cols-1 sm:grid-cols-2",
                  showAdminFields ? "lg:grid-cols-3" : "lg:grid-cols-4",
                )}
              >
                <FilterField icon={Disc3} label="Loại đĩa nhạc" tone="info">
                  <Select
                    value={params.type || "all"}
                    onValueChange={handleTypeChange}
                  >
                    <SelectTrigger className="h-9 w-full bg-card text-sm rounded-lg border-border/60 focus:ring-1 focus:ring-ring">
                      <SelectValue placeholder="Tất cả loại" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả loại</SelectItem>
                      <SelectItem value="album">Album</SelectItem>
                      <SelectItem value="single">Đĩa đơn (Single)</SelectItem>
                      <SelectItem value="ep">EP</SelectItem>
                      <SelectItem value="compilation">Tuyển tập</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>

                <FilterField icon={Mic2} label="Nghệ sĩ" tone="warning">
                  <FilterDropdown
                    isActive={!!params.artistId}
                    onClear={() => onFilterChange("artistId", null)}
                    label={
                      <span className="truncate text-sm font-normal">
                        {params.artistId ? "Đã chọn nghệ sĩ" : "Chọn nghệ sĩ"}
                      </span>
                    }
                    contentClassName="w-[280px] max-w-[90vw]"
                    className={cn(
                      "w-full h-9 text-sm font-normal px-3 justify-start rounded-lg border-border/60",
                      "bg-card shadow-raised transition-all",
                      "hover:border-border-strong focus:ring-1 focus:ring-ring",
                      params.artistId && "border-warning/45",
                    )}
                  >
                    <div className="p-1">
                      <Suspense
                        fallback={
                          <div className="p-3 text-xs text-muted-foreground">
                            Đang tải…
                          </div>
                        }
                      >
                        <ArtistSelector
                          singleSelect
                          value={params.artistId ? [params.artistId] : []}
                          onChange={handleArtistChange}
                        />
                      </Suspense>
                    </div>
                  </FilterDropdown>
                </FilterField>

                <FilterField icon={Calendar} label="Năm phát hành" tone="success">
                  <FilterDropdown
                    isActive={!!params.year}
                    onClear={() => onFilterChange("year", null)}
                    label={
                      <span className="truncate text-sm font-normal font-mono tabular-nums">
                        {params.year ? `Năm ${params.year}` : "Chọn năm"}
                      </span>
                    }
                    contentClassName="w-[260px] p-0 max-w-[90vw]"
                    className={cn(
                      "w-full h-9 text-sm font-normal px-3 justify-start rounded-lg border-border/60",
                      "bg-card shadow-raised transition-all",
                      "hover:border-border-strong focus:ring-1 focus:ring-ring",
                      params.year && "border-success/45",
                    )}
                  >
                    <div className="max-h-[320px] overflow-hidden">
                      <YearPicker
                        variant="form"
                        value={params.year}
                        onChange={handleYearChange}
                        className="border-none shadow-none"
                      />
                    </div>
                  </FilterDropdown>
                </FilterField>

                <FilterField icon={LayoutGrid} label="Số mục / trang" tone="primary">
                  <Segmented
                    options={LIMIT_OPTIONS}
                    value={params.limit ?? APP_CONFIG.GRID_LIMIT}
                    onChange={handleLimitChange}
                  />
                </FilterField>

                {showAdminFields && (
                  <FilterField icon={Eye} label="Hiển thị" tone="info" adminOnly>
                    <Select
                      value={
                        params.isPublic === undefined
                          ? "all"
                          : String(params.isPublic)
                      }
                      onValueChange={handleIsPublicChange}
                    >
                      <SelectTrigger className="h-9 w-full bg-card text-sm rounded-lg border-border/60 focus:ring-1 focus:ring-ring">
                        <SelectValue placeholder="Tất cả" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value="true">Công khai</SelectItem>
                        <SelectItem value="false">Riêng tư</SelectItem>
                      </SelectContent>
                    </Select>
                  </FilterField>
                )}

                {showAdminFields && (
                  <FilterField
                    icon={Trash2}
                    label="Đã xóa"
                    tone="destructive"
                    adminOnly
                  >
                    <Select
                      value={
                        params.isDeleted === undefined
                          ? "all"
                          : String(params.isDeleted)
                      }
                      onValueChange={handleIsDeletedChange}
                    >
                      <SelectTrigger className="h-9 w-full bg-card text-sm rounded-lg border-border/60 focus:ring-1 focus:ring-ring">
                        <SelectValue placeholder="Tất cả" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value="true">Đã xóa</SelectItem>
                        <SelectItem value="false">Chưa xóa</SelectItem>
                      </SelectContent>
                    </Select>
                  </FilterField>
                )}
              </div>
            </div>
          </div>

          {/* Active Tags Bar */}
          {activeCount > 0 && (
            <div className="relative flex flex-wrap items-center gap-2 px-4 py-2.5 border-t border-border/50 bg-surface-1/50 backdrop-blur-sm">
              <div className="absolute top-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent" />

              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0">
                Đang lọc:
              </span>

              {activeTags.map(
                ({ key, displayValue, toneOverride, iconOverride }) => {
                  const def = TAG_DEFS[key];
                  return (
                    <ActiveFilterTag
                      key={key}
                      label={def.label}
                      value={displayValue}
                      tone={toneOverride ?? def.tone}
                      icon={iconOverride ?? def.icon}
                      onRemove={() => removeFilter(key)}
                    />
                  );
                },
              )}

              <button
                type="button"
                onClick={onReset}
                aria-label="Xóa toàn bộ bộ lọc"
                className="ml-auto h-7 px-3 gap-1.5 inline-flex items-center text-[11px] font-semibold rounded-full border border-border/60 text-muted-foreground hover:text-destructive hover:border-destructive/35 hover:bg-destructive/10 transition-all"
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

AlbumFilter.displayName = "AlbumFilter";
export default AlbumFilter;
