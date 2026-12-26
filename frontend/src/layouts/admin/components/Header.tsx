import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Command,
  ExternalLink,
  Menu,
  Search,
  X,
  ArrowRight,
  Music2,
  Mic2,
  Disc3,
  Upload,
  ShieldCheck,
  Activity,
  LayoutDashboard,
  Loader2,
  Zap,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import UserDropdown from "@/features/user/components/UserDropdown";
import { CompassTourButton } from "@/features/onboarding";
import { useSearchSuggestions } from "@/features/search/hooks/useSearch";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { ADMIN_PATHS } from "@/config/paths";
import { ADMIN_NAV_GROUPS } from "./Sidebar";

interface HeaderProps {
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

interface PaletteItem {
  key: string;
  label: string;
  subtitle: string;
  path: string;
  icon: React.ElementType;
  section: "quick" | "page" | "catalog";
  badge?: string;
}

/** Accent-insensitive Vietnamese string normalization for smart search */
function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

const ALL_ADMIN_PAGES = ADMIN_NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    groupTitle: group.title,
    searchBlob: normalizeVi(`${item.label} ${group.title} ${item.keywords}`),
  })),
);

const QUICK_ACTIONS: PaletteItem[] = [
  {
    key: "qa-upload",
    label: "Tải bài hát mới",
    subtitle: "Quản lý nhạc",
    path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.UPLOAD}`,
    icon: Upload,
    section: "quick",
    badge: "Nhanh",
  },
  {
    key: "qa-verify",
    label: "Duyệt xác minh Nghệ sĩ",
    subtitle: "Phê duyệt KYC",
    path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.VERIFY_ARTIST}`,
    icon: ShieldCheck,
    section: "quick",
  },
  {
    key: "qa-analytics",
    label: "Phân tích trực tiếp",
    subtitle: "Biểu đồ & lưu lượng",
    path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ANALYTICS}`,
    icon: Activity,
    section: "quick",
  },
  {
    key: "qa-dashboard",
    label: "Tổng quan hệ thống",
    subtitle: "Dashboard",
    path: ADMIN_PATHS.ADMIN,
    icon: LayoutDashboard,
    section: "quick",
  },
];

const CATALOG_META: Record<
  string,
  { label: string; icon: React.ElementType; pathPrefix: string }
> = {
  track: {
    label: "Bài hát",
    icon: Music2,
    pathPrefix: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.SONGS}`,
  },
  artist: {
    label: "Nghệ sĩ",
    icon: Mic2,
    pathPrefix: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ARTISTS}`,
  },
  album: {
    label: "Album",
    icon: Disc3,
    pathPrefix: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ALBUMS}`,
  },
};

const Header: React.FC<HeaderProps> = ({ setIsSidebarOpen }) => {
  const { user } = useAppSelector((state) => state.auth);
  const location = useLocation();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);

  const isPaletteOpen = searchOpen || desktopDropdownOpen;
  const trimmedQuery = searchValue.trim();

  // Live catalog search in admin palette (200ms debounced, Redis-cached)
  const { data: suggestions = [], isFetching: isCatalogFetching } =
    useSearchSuggestions(trimmedQuery, isPaletteOpen && trimmedQuery.length >= 2);

  const currentPage = useMemo(() => {
    const exact = ALL_ADMIN_PAGES.find((p) => p.path === location.pathname);
    if (exact) return exact;
    const matched = ALL_ADMIN_PAGES.find(
      (p) =>
        p.path !== ADMIN_PATHS.ADMIN && location.pathname.startsWith(p.path),
    );
    return matched ?? ALL_ADMIN_PAGES[0];
  }, [location.pathname]);

  const filteredPages = useMemo<PaletteItem[]>(() => {
    const q = normalizeVi(trimmedQuery);
    const list = q
      ? ALL_ADMIN_PAGES.filter((p) => p.searchBlob.includes(q))
      : ALL_ADMIN_PAGES;
    return list.map((p) => ({
      key: `page-${p.path}`,
      label: p.label,
      subtitle: p.groupTitle,
      path: p.path,
      icon: p.icon,
      section: "page",
    }));
  }, [trimmedQuery]);

  const catalogItems = useMemo<PaletteItem[]>(() => {
    if (trimmedQuery.length < 2) return [];
    return suggestions
      .filter((item) => item.type in CATALOG_META)
      .map((item) => {
        const meta = CATALOG_META[item.type];
        return {
          key: `cat-${item.type}-${item.id}`,
          label: item.label,
          subtitle: `Tìm trong ${meta.label}`,
          path: `${meta.pathPrefix}?keyword=${encodeURIComponent(item.label)}`,
          icon: meta.icon,
          section: "catalog" as const,
          badge: meta.label,
        };
      });
  }, [suggestions, trimmedQuery]);

  const visibleQuickActions = useMemo<PaletteItem[]>(
    () => (trimmedQuery.length === 0 ? QUICK_ACTIONS : []),
    [trimmedQuery],
  );

  // Unified flat list for ↑/↓/Enter navigation
  const allResults = useMemo<PaletteItem[]>(
    () => [...visibleQuickActions, ...filteredPages, ...catalogItems],
    [visibleQuickActions, filteredPages, catalogItems],
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [searchValue]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.innerWidth >= 768) {
          setDesktopDropdownOpen(true);
          inputRef.current?.focus();
        } else {
          setSearchOpen((v) => !v);
        }
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setDesktopDropdownOpen(false);
        setSearchValue("");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    if (!desktopDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        desktopSearchRef.current &&
        !desktopSearchRef.current.contains(e.target as Node)
      ) {
        setDesktopDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [desktopDropdownOpen]);

  const goToPage = useCallback(
    (path: string) => {
      navigate(path);
      setSearchOpen(false);
      setDesktopDropdownOpen(false);
      setSearchValue("");
    },
    [navigate],
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (allResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % allResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + allResults.length) % allResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = allResults[activeIndex];
      if (target) goToPage(target.path);
    }
  };

  const renderPaletteContent = () => {
    let runningIdx = 0;
    const renderSection = (
      title: string,
      items: PaletteItem[],
      headerIcon?: React.ReactNode,
    ) => {
      if (items.length === 0) return null;
      return (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {headerIcon}
            <span>{title}</span>
          </div>
          {items.map((item) => {
            const idx = runningIdx++;
            const Icon = item.icon;
            const isSelected = idx === activeIndex;
            return (
              <button
                key={item.key}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => goToPage(item.path)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-sm transition-colors",
                  isSelected
                    ? "bg-primary/12 text-primary"
                    : "text-foreground hover:bg-surface-2",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate font-medium">{item.label}</span>
                {item.badge ? (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/12 text-primary shrink-0">
                    {item.badge}
                  </span>
                ) : (
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider shrink-0">
                    {item.subtitle}
                  </span>
                )}
                <ArrowRight className="size-3.5 opacity-50 shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      );
    };

    if (allResults.length === 0 && !isCatalogFetching) {
      return (
        <p className="py-8 text-center text-xs text-muted-foreground">
          Không tìm thấy trang hoặc dữ liệu phù hợp với «{trimmedQuery}»
        </p>
      );
    }

    return (
      <div className="space-y-1">
        {renderSection(
          "Hành động nhanh",
          visibleQuickActions,
          <Zap className="size-3 text-primary" aria-hidden="true" />,
        )}
        {renderSection("Trang quản trị", filteredPages)}
        {trimmedQuery.length >= 2 && (
          <>
            {isCatalogFetching && catalogItems.length === 0 ? (
              <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                <span>Đang tìm trong kho nhạc…</span>
              </div>
            ) : (
              renderSection("Kết quả từ kho nhạc", catalogItems)
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3",
        "border-b border-border bg-background/85 backdrop-blur-xl",
        "px-4 lg:px-6 transition-all duration-300",
      )}
    >
      {/* ── LEFT: Menu + Breadcrumb + Smart Command Palette ── */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => setIsSidebarOpen(true)}
          className="lg:hidden flex items-center justify-center size-9 rounded-xl shrink-0 text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-all duration-150 active:scale-95"
          aria-label="Mở menu quản trị"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>

        {/* Active section breadcrumb */}
        <div className="hidden sm:flex items-center gap-1.5 text-sm shrink-0 min-w-0">
          <span className="text-muted-foreground text-xs font-medium hidden xl:inline">
            {currentPage.groupTitle}
          </span>
          <span className="text-muted-foreground/50 hidden xl:inline">/</span>
          <span className="font-display font-bold text-foreground truncate max-w-[160px] lg:max-w-[200px]">
            {currentPage.label}
          </span>
        </div>

        {/* Desktop Command Palette */}
        <div
          ref={desktopSearchRef}
          className="hidden md:block relative w-full max-w-xs lg:max-w-sm ml-auto lg:ml-4"
        >
          <div
            className={cn(
              "flex items-center w-full gap-2 px-3 rounded-xl cursor-text h-9",
              "bg-surface-1 border border-border/60",
              "hover:border-border",
              "focus-within:bg-background focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/20",
              "transition-all duration-200",
            )}
            onClick={() => {
              setDesktopDropdownOpen(true);
              inputRef.current?.focus();
            }}
          >
            {isCatalogFetching && trimmedQuery.length >= 2 ? (
              <Loader2
                className="size-3.5 text-primary animate-spin shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Search
                className="size-3.5 text-muted-foreground shrink-0"
                aria-hidden="true"
              />
            )}
            <input
              ref={inputRef}
              type="text"
              value={searchValue}
              onFocus={() => setDesktopDropdownOpen(true)}
              onChange={(e) => {
                setSearchValue(e.target.value);
                setDesktopDropdownOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Tìm trang hoặc bài hát, nghệ sĩ…"
              aria-label="Tìm nhanh trang quản trị và kho nhạc"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none border-none min-w-0"
            />
            {searchValue ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchValue("");
                }}
                aria-label="Xóa từ khóa"
                className="size-4 rounded-full bg-surface-2 hover:bg-accent flex items-center justify-center transition-colors"
              >
                <X className="size-2.5 text-muted-foreground" aria-hidden="true" />
              </button>
            ) : (
              <div className="flex items-center gap-0.5 shrink-0">
                <kbd className="inline-flex items-center justify-center size-5 rounded text-[10px] font-medium bg-card text-muted-foreground border border-border/60">
                  <Command className="size-2.5" aria-hidden="true" />
                </kbd>
                <kbd className="inline-flex items-center justify-center px-1.5 h-5 rounded text-[10px] font-mono font-medium bg-card text-muted-foreground border border-border/60">
                  K
                </kbd>
              </div>
            )}
          </div>

          {desktopDropdownOpen && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl border border-border bg-popover text-popover-foreground shadow-floating overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="max-h-96 overflow-y-auto p-1.5 custom-scrollbar">
                {renderPaletteContent()}
              </div>
            </div>
          )}
        </div>

        {/* Mobile search trigger */}
        <button
          type="button"
          className="md:hidden flex items-center justify-center size-9 rounded-xl shrink-0 text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-all duration-150 active:scale-95"
          onClick={() => setSearchOpen(true)}
          aria-label="Tìm nhanh trang quản trị"
        >
          <Search className="size-4" aria-hidden="true" />
        </button>
      </div>

      {/* ── RIGHT: Return to Client + Theme + User ── */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <Link
          to="/"
          className={cn(
            "inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold",
            "border border-border/60 bg-surface-1 text-foreground hover:bg-surface-2 hover:border-border transition-colors",
          )}
        >
          <ExternalLink className="size-3.5 text-primary" aria-hidden="true" />
          <span className="hidden sm:inline">Trang nghe nhạc</span>
        </Link>

        <CompassTourButton variant="header" />

        <div className="h-5 w-px bg-border/60 mx-0.5 hidden sm:block" />

        <ModeToggle />

        {user && (
          <div className="ml-0.5">
            <UserDropdown user={user} />
          </div>
        )}
      </div>

      {/* ── Mobile Command Palette Overlay ── */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-xl md:hidden animate-fade-in">
          <div className="flex items-center gap-3 h-16 px-4 border-b border-border">
            <Search
              className="size-4 text-primary shrink-0"
              aria-hidden="true"
            />
            <input
              autoFocus
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Tìm trang hoặc bài hát, nghệ sĩ…"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none border-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchValue("");
              }}
              aria-label="Đóng tìm kiếm"
              className="flex items-center justify-center size-8 rounded-lg shrink-0 text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-all duration-150"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {renderPaletteContent()}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
