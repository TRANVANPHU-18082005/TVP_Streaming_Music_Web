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
  ShieldCheck,
  Globe,
  SlidersHorizontal,
  ChevronDown,
  Trash2,
  UserCheck,
  UserX,
  ArrowUpDown,
  User,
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
import { useAppSelector } from "@/store/hooks";
import { ArtistAdminFilterParams } from "../schemas/artist.schema";

const NationalitySelector = lazy(() =>
  import("@/components/ui/NationalitySelector").then((m) => ({
    default: m.NationalitySelector,
  })),
);

interface ArtistFiltersProps {
  params: ArtistAdminFilterParams;
  isAdmin?: boolean;
  onSearch: (keyword: string) => void;
  onFilterChange: (
    key: keyof ArtistAdminFilterParams,
    value: ArtistAdminFilterParams[keyof ArtistAdminFilterParams] | null,
  ) => void;
  onReset: () => void;
}

const SORT_OPTIONS = [
  { label: "Phổ biến", value: "popular" },
  { label: "Mới nhất", value: "newest" },
  { label: "Cũ nhất", value: "oldest" },
  { label: "Tên (A–Z)", value: "name" },
  { label: "Người nghe hàng tháng", value: "monthlyListeners" },
] as const;

const EXPAND_PANEL_ID = "artist-filter-panel";

type Tone = "info" | "success" | "destructive" | "warning";

const TONE_ICON_TEXT: Record<Tone, string> = {
  info: "text-info",
  success: "text-success",
  destructive: "text-destructive",
  warning: "text-warning",
};

const TONE_BADGE_BG: Record<Tone, string> = {
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  destructive: "bg-destructive/15 text-destructive",
  warning: "bg-warning/15 text-warning",
};

const TAG_DEFS: Record<
  "nationality" | "isVerified" | "isActive" | "isDeleted",
  { label: string; icon: React.ElementType; tone: Tone }
> = {
  nationality: { label: "Quốc gia", icon: Globe, tone: "info" },
  isVerified: { label: "Xác minh", icon: ShieldCheck, tone: "success" },
  isActive: { label: "Trạng thái", icon: UserCheck, tone: "success" },
  isDeleted: { label: "Đã xóa", icon: Trash2, tone: "destructive" },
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
            "flex-1 h-8 px-2.5 rounded-md text-xs font-medium transition-all duration-150 whitespace-nowrap",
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
          className={cn("size-3.5 shrink-0", tone ? TONE_ICON_TEXT[tone] : "text-muted-foreground")}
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

export const ArtistFilters = memo<ArtistFiltersProps>(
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
      if (params.nationality) n++;
      if (params.isVerified !== undefined) n++;
      if (params.isActive !== undefined) n++;
      if (params.isDeleted !== undefined) n++;
      return n;
    }, [
      params.nationality,
      params.isVerified,
      params.isActive,
      params.isDeleted,
    ]);

    const removeFilter = useCallback(
      (key: keyof ArtistAdminFilterParams) => onFilterChange(key, null),
      [onFilterChange],
    );

    const handleSortChange = useCallback(
      (val: string) => onFilterChange("sort", val),
      [onFilterChange],
    );

    const handleNationalityChange = useCallback(
      (val: string) => onFilterChange("nationality", val || null),
      [onFilterChange],
    );

    const handleIsActiveChange = useCallback(
      (val: string) =>
        onFilterChange("isActive", val === "" ? null : val === "true"),
      [onFilterChange],
    );

    const handleIsVerifiedChange = useCallback(
      (val: string) =>
        onFilterChange("isVerified", val === "" ? null : val === "true"),
      [onFilterChange],
    );

    const handleIsDeletedChange = useCallback(
      (val: string) =>
        onFilterChange("isDeleted", val === "" ? null : val === "true"),
      [onFilterChange],
    );

    const activeTags = useMemo(() => {
      const tags: {
        key: "nationality" | "isVerified" | "isActive" | "isDeleted";
        displayValue: string;
        iconOverride?: React.ElementType;
        toneOverride?: Tone;
      }[] = [];

      if (params.nationality) {
        tags.push({ key: "nationality", displayValue: params.nationality });
      }
      if (params.isVerified !== undefined) {
        tags.push({
          key: "isVerified",
          displayValue: params.isVerified ? "Đã xác minh" : "Chưa xác minh",
          toneOverride: params.isVerified ? "info" : "warning",
        });
      }
      if (params.isActive !== undefined) {
        tags.push({
          key: "isActive",
          displayValue: params.isActive ? "Hoạt động" : "Đang ẩn",
          iconOverride: params.isActive ? UserCheck : UserX,
          toneOverride: params.isActive ? "success" : "warning",
        });
      }
      if (params.isDeleted !== undefined) {
        tags.push({
          key: "isDeleted",
          displayValue: params.isDeleted ? "Đã xóa" : "Chưa xóa",
          iconOverride: params.isDeleted ? Trash2 : User,
          toneOverride: params.isDeleted ? "destructive" : "success",
        });
      }
      return tags;
    }, [params]);

    const verifiedOptions = [
      { label: "Tất cả", value: "" },
      { label: "Đã xác minh", value: "true" },
      { label: "Chưa xác minh", value: "false" },
    ] as const;
    const deletedOptions = [
      { label: "Tất cả", value: "" },
      { label: "Đã xóa", value: "true" },
      { label: "Chưa xóa", value: "false" },
    ] as const;
    const activeOptions = [
      { label: "Tất cả", value: "" },
      { label: "Hoạt động", value: "true" },
      { label: "Đang ẩn", value: "false" },
    ] as const;

    // Admin 1-click quick preset states
    const isAllQuick =
      params.isVerified === undefined &&
      params.isActive === undefined &&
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
                placeholder="Tìm kiếm nghệ sĩ…"
                aria-label="Tìm kiếm nghệ sĩ"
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
              value={(params.sort || "popular").toLowerCase()}
              onValueChange={handleSortChange}
            >
              <SelectTrigger
                aria-label="Sắp xếp danh sách nghệ sĩ"
                className={cn(
                  "h-10 w-auto min-w-[46px] sm:min-w-[175px] rounded-xl px-3.5 gap-2 inline-flex items-center",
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
                  onFilterChange("isVerified", null);
                  onFilterChange("isActive", null);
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
                    "isVerified",
                    params.isVerified === true ? null : true,
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                  params.isVerified === true
                    ? "bg-info/15 text-info border-info/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                )}
              >
                <ShieldCheck className="size-3" aria-hidden="true" />
                Đã xác minh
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
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors shrink-0",
                  params.isActive === false
                    ? "bg-warning/15 text-warning border-warning/40"
                    : "bg-surface-1 text-muted-foreground border-border/60 hover:text-foreground hover:bg-surface-2",
                )}
              >
                <UserX className="size-3" aria-hidden="true" />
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
            aria-label="Tùy chọn bộ lọc nghệ sĩ"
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
                    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                    : "grid-cols-1 sm:grid-cols-2",
                )}
              >
                <FilterField icon={Globe} label="Quốc gia" tone="info">
                  <FilterDropdown
                    isActive={!!params.nationality}
                    onClear={() => onFilterChange("nationality", null)}
                    label={
                      <span className="truncate text-sm font-normal">
                        {params.nationality ?? "Tất cả quốc gia"}
                      </span>
                    }
                    contentClassName="w-[280px] max-w-[90vw]"
                    className={cn(
                      "w-full h-9 text-sm font-normal px-3 justify-start rounded-lg border-border/60",
                      "bg-card shadow-raised transition-all",
                      "hover:border-border-strong focus:ring-1 focus:ring-ring",
                      params.nationality && "border-info/45",
                    )}
                  >
                    <div className="p-1">
                      <Suspense fallback={<div className="p-3 text-xs text-muted-foreground">Đang tải…</div>}>
                        <NationalitySelector
                          value={params.nationality}
                          onChange={handleNationalityChange}
                          clearable
                        />
                      </Suspense>
                    </div>
                  </FilterDropdown>
                </FilterField>

                {showAdminFields && (
                  <FilterField
                    icon={ShieldCheck}
                    label="Xác minh"
                    tone="info"
                    adminOnly
                  >
                    <Segmented
                      options={verifiedOptions}
                      value={
                        params.isVerified === undefined
                          ? ""
                          : String(params.isVerified)
                      }
                      onChange={handleIsVerifiedChange}
                    />
                  </FilterField>
                )}

                {showAdminFields && (
                  <FilterField
                    icon={UserCheck}
                    label="Trạng thái"
                    tone="success"
                    adminOnly
                  >
                    <Segmented
                      options={activeOptions}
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
                      options={deletedOptions}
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

          {/* Active Tags Bar */}
          {activeCount > 0 && (
            <div className="relative flex flex-wrap items-center gap-2 px-4 py-2.5 border-t border-border/50 bg-surface-1/50 backdrop-blur-sm">
              <div className="absolute top-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent" />

              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0">
                Đang lọc:
              </span>

              {activeTags.map(
                ({ key, displayValue, iconOverride, toneOverride }) => {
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

ArtistFilters.displayName = "ArtistFilters";
export default ArtistFilters;
