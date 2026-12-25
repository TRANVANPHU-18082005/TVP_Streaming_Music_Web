import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Command,
  ExternalLink,
  Menu,
  Search,
  X,
  ArrowRight,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import UserDropdown from "@/features/user/components/UserDropdown";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { ADMIN_PATHS } from "@/config/paths";
import { ADMIN_NAV_GROUPS } from "./Sidebar";

interface HeaderProps {
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const ALL_ADMIN_PAGES = ADMIN_NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    groupTitle: group.title,
  })),
);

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

  const currentPage = useMemo(() => {
    const exact = ALL_ADMIN_PAGES.find((p) => p.path === location.pathname);
    if (exact) return exact;
    const matched = ALL_ADMIN_PAGES.find(
      (p) =>
        p.path !== ADMIN_PATHS.ADMIN && location.pathname.startsWith(p.path),
    );
    return matched ?? ALL_ADMIN_PAGES[0];
  }, [location.pathname]);

  const filteredPages = useMemo(() => {
    const q = searchValue.trim().toLowerCase();
    if (!q) return ALL_ADMIN_PAGES;
    return ALL_ADMIN_PAGES.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.groupTitle.toLowerCase().includes(q) ||
        p.keywords.includes(q),
    );
  }, [searchValue]);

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

  const goToPage = (path: string) => {
    navigate(path);
    setSearchOpen(false);
    setDesktopDropdownOpen(false);
    setSearchValue("");
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredPages.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredPages.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + filteredPages.length) % filteredPages.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredPages[activeIndex];
      if (target) goToPage(target.path);
    }
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3",
        "border-b border-border bg-background/85 backdrop-blur-xl",
        "px-4 lg:px-6 transition-all duration-300",
      )}
    >
      {/* ── LEFT: Menu + Breadcrumb + Quick Jump Search ── */}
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

        {/* Desktop Quick Jump Search */}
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
            <Search
              className="size-3.5 text-muted-foreground shrink-0"
              aria-hidden="true"
            />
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
              placeholder="Nhảy nhanh tới trang quản trị..."
              aria-label="Tìm nhanh trang quản trị"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none border-none min-w-0"
            />
            {searchValue ? (
              <button
                type="button"
                onClick={() => setSearchValue("")}
                aria-label="Xóa từ khóa"
                className="size-4 rounded-full bg-surface-2 hover:bg-accent flex items-center justify-center transition-colors"
              >
                <X className="size-2.5 text-muted-foreground" />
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
              <div className="max-h-72 overflow-y-auto p-1.5 custom-scrollbar">
                {filteredPages.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Không tìm thấy trang phù hợp
                  </p>
                ) : (
                  filteredPages.map((page, idx) => {
                    const Icon = page.icon;
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={page.path}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => goToPage(page.path)}
                        className={cn(
                          "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-sm transition-colors",
                          isSelected
                            ? "bg-primary/10 text-primary"
                            : "text-foreground hover:bg-surface-2",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="flex-1 truncate font-medium">
                          {page.label}
                        </span>
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider shrink-0">
                          {page.groupTitle}
                        </span>
                        <ArrowRight className="size-3.5 opacity-50 shrink-0" />
                      </button>
                    );
                  })
                )}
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

        <div className="h-5 w-px bg-border/60 mx-0.5 hidden sm:block" />

        <ModeToggle />

        {user && (
          <div className="ml-0.5">
            <UserDropdown user={user} />
          </div>
        )}
      </div>

      {/* ── Mobile Quick Jump Overlay ── */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-xl md:hidden animate-fade-in">
          <div className="flex items-center gap-3 h-16 px-4 border-b border-border">
            <Search
              className="size-4 text-muted-foreground shrink-0"
              aria-hidden="true"
            />
            <input
              autoFocus
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Nhảy nhanh tới trang quản trị..."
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

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {filteredPages.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 text-center py-16">
                <div className="size-12 rounded-2xl bg-surface-1 flex items-center justify-center border border-border/60">
                  <Search className="size-5 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Không tìm thấy trang phù hợp
                </p>
              </div>
            ) : (
              filteredPages.map((page) => {
                const Icon = page.icon;
                return (
                  <button
                    key={page.path}
                    type="button"
                    onClick={() => goToPage(page.path)}
                    className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border border-transparent hover:bg-surface-1 hover:border-border/60 text-left transition-colors"
                  >
                    <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {page.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {page.groupTitle}
                      </p>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
