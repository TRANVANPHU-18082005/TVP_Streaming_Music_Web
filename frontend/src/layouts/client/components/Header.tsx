import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  memo,
  useRef,
  type FC,
  type RefCallback,
} from "react";
import {
  Search,
  Menu,
  X,
  Home,
  Users,
  Disc3,
  ListMusic,
  LogIn,
  Sparkles,
  LayoutDashboard,
  KeyboardMusic,
  ChartBar,
  Mic2,
  AudioWaveform,
  type LucideIcon,
  Settings,
  TvMinimalPlay,
  Layers,
  Radio,
  Compass,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  TrendingUp,
  History,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
} from "framer-motion";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CLIENT_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import { ModeToggle } from "@/components/mode-toggle";
import UserDropdown from "@/features/user/components/UserDropdown";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAppSelector } from "@/store/hooks";
import { UserProfile } from "@/features/user";
import AiHubButton from "@/features/ai/components/AiHubButton";
import {
  useSearchSuggestions,
  useTrendingSearches,
} from "@/features/search/hooks/useSearch";
import { useSearchHistory } from "@/features/search/hooks/useSearchHistory";
import { TRENDING_FALLBACK, type SuggestItem } from "@/features/search/types";
import SuggestionDropdown from "@/features/search/components/SuggestionDropdown";
import {
  useTour,
  PLAYER_TOUR_ID,
  WELCOME_TOUR_ID,
  CompassTourButton,
} from "@/features/onboarding";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const HEADER_HEIGHT = 64; // px — syncs CSS var --navbar-height
const DRAWER_TOP_GAP = 8; // px — space between header bottom and drawer
const NAV_FULL_THRESHOLD = 520; // px — nav width below this → icon-only tier

// ─────────────────────────────────────────────────────────────────────────────
// NAV ITEMS
// Extended with shortLabel for future compact tier if needed.
// ─────────────────────────────────────────────────────────────────────────────

interface NavItemDef {
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  path: string;
  description?: string;
}

const PRIMARY_NAV_ITEMS: readonly NavItemDef[] = [
  {
    label: "Trang chủ",
    shortLabel: "Home",
    icon: Home,
    path: CLIENT_PATHS.HOME,
  },
  {
    label: "Bảng xếp hạng",
    shortLabel: "BXH",
    icon: ChartBar,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.CHART_TOP}`,
  },
  {
    label: "Dành cho tôi",
    shortLabel: "FM",
    icon: AudioWaveform,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.FOR_ME}`,
  },
  {
    label: "Shorts",
    shortLabel: "Shorts",
    icon: TvMinimalPlay,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.SHORTS}`,
  },
  {
    label: "Mashup",
    shortLabel: "Mix",
    icon: Layers,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.MASHUPS_FEED}`,
  },
  {
    label: "Phòng nhạc",
    shortLabel: "Phòng",
    icon: Radio,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.ROOMS}`,
  },
  {
    label: "Karaoke",
    shortLabel: "Kara",
    icon: Mic2,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.KARAOKE_STUDIO}`,
  },
] as const;

const CATALOG_NAV_ITEMS: readonly NavItemDef[] = [
  {
    label: "Nghệ sĩ",
    shortLabel: "NS",
    icon: Users,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.ARTISTS}`,
    description: "Khám phá các thần tượng âm nhạc",
  },
  {
    label: "Đĩa nhạc (Album)",
    shortLabel: "Đĩa",
    icon: Disc3,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.ALBUMS}`,
    description: "Tuyển tập album đặc sắc",
  },
  {
    label: "Playlist",
    shortLabel: "PL",
    icon: ListMusic,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.PLAYLISTS}`,
    description: "Danh sách bài hát chọn lọc",
  },
  {
    label: "Thể loại",
    shortLabel: "TL",
    icon: KeyboardMusic,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.GENRES}`,
    description: "Giai điệu theo chủ đề & tâm trạng",
  },
  {
    label: "Cài đặt",
    shortLabel: "ST",
    icon: Settings,
    path: `${CLIENT_PATHS.CLIENT}${CLIENT_PATHS.SETTINGS}`,
    description: "Tùy chỉnh hệ thống & âm thanh",
  },
] as const;

const NAV_ITEMS: readonly NavItemDef[] = [
  ...PRIMARY_NAV_ITEMS,
  ...CATALOG_NAV_ITEMS,
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// SPRING PRESETS — module scope, zero allocation per render
// ─────────────────────────────────────────────────────────────────────────────

const SP_NAV = { type: "spring", bounce: 0.18, duration: 0.52 } as const;
const SP_DRAWER = { type: "spring", stiffness: 380, damping: 34 } as const;
const SP_ICON = { type: "spring", stiffness: 440, damping: 28 } as const;
const SP_LABEL = { type: "spring", stiffness: 300, damping: 26 } as const;

// ─────────────────────────────────────────────────────────────────────────────
// SCROLL LOCK — compensates scrollbar width to prevent layout shift
// ─────────────────────────────────────────────────────────────────────────────

function lockScroll(lock: boolean) {
  if (typeof window === "undefined") return;
  if (lock) {
    const sw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty("--scrollbar-width", `${sw}px`);
    document.documentElement.classList.add("scroll-locked");
  } else {
    document.documentElement.classList.remove("scroll-locked");
    document.documentElement.style.removeProperty("--scrollbar-width");
  }
}

if (typeof document !== "undefined") {
  const id = "__header-scroll-lock-style__";
  if (!document.getElementById(id)) {
    const s = document.createElement("style");
    s.id = id;
    s.textContent = `.scroll-locked { overflow: hidden; padding-right: var(--scrollbar-width, 0px); }`;
    document.head.appendChild(s);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HOOKS
// ─────────────────────────────────────────────────────────────────────────────

/** Focus input immediately on mount via rAF (no setTimeout jank). */
function useFocusOnMount<T extends HTMLElement>(): RefCallback<T> {
  return useCallback((node: T | null) => {
    if (node) requestAnimationFrame(() => node.focus());
  }, []);
}

/** Calls handler on Escape key, only when `active`. */
function useEscapeKey(handler: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handler();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, handler]);
}

// ─────────────────────────────────────────────────────────────────────────────
// NAV TIER TYPE
// FULL  → icon + full label (≥ NAV_FULL_THRESHOLD px)
// ICON  → icon only + title tooltip (< NAV_FULL_THRESHOLD px)
// ─────────────────────────────────────────────────────────────────────────────

type NavTier = "full" | "icon";

// ─────────────────────────────────────────────────────────────────────────────
// LOGO
// ─────────────────────────────────────────────────────────────────────────────

const Logo = memo(() => (
  <Link
    to="/"
    className="group flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    aria-label="Music — Go to home"
  >
    <div
      className={cn(
        "relative flex size-9 items-center justify-center rounded-xl shrink-0",
        "bg-gradient-to-br from-primary/25 via-primary/10 to-transparent",
        "border border-primary/20 shadow-sm transition-all duration-300",
        "group-hover:scale-105 group-hover:shadow-md group-hover:shadow-primary/25",
      )}
    >
      <Avatar className="size-full rounded-xl">
        <AvatarImage
          src="https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png"
          alt=""
          aria-hidden="true"
          className="object-cover p-0.5"
        />
        <AvatarFallback className="bg-transparent font-black text-primary text-xs">
          TVP
        </AvatarFallback>
      </Avatar>
    </div>
    <span className="hidden sm:block text-[15px] font-black tracking-tight text-brand leading-none select-none">
      Music<span className="text-primary">.</span>
    </span>
  </Link>
));
Logo.displayName = "Logo";

// ─────────────────────────────────────────────────────────────────────────────
// NAV ITEM — tier-aware, animated label
//
// Two visual states:
//   FULL: [icon] [label] — standard pill item
//   ICON: [icon] only    — icon sized up slightly, native title tooltip
//
// Active pill uses Framer layoutId="nav-pill" for smooth slide animation
// across items. This works correctly in both tiers since the pill is
// positioned absolute and fills the link's bounds.
// ─────────────────────────────────────────────────────────────────────────────

const getTourAttr = (path: string) => {
  if (path.includes(CLIENT_PATHS.FOR_ME)) return "nav-for-me";
  if (path.includes(CLIENT_PATHS.SHORTS)) return "nav-shorts";
  if (path.includes(CLIENT_PATHS.MASHUPS_FEED)) return "nav-mashup";
  if (path.includes(CLIENT_PATHS.ROOMS)) return "nav-rooms";
  if (path.includes(CLIENT_PATHS.KARAOKE_STUDIO)) return "nav-karaoke";
  if (path.includes(CLIENT_PATHS.CHART_TOP)) return "nav-chart";
  if (path.includes(CLIENT_PATHS.ARTISTS)) return "nav-artists";
  if (path.includes(CLIENT_PATHS.ALBUMS)) return "nav-albums";
  if (path.includes(CLIENT_PATHS.PLAYLISTS)) return "nav-playlists";
  if (path.includes(CLIENT_PATHS.GENRES)) return "nav-genres";
  if (path.includes(CLIENT_PATHS.SETTINGS)) return "nav-settings";
  return undefined;
};

const NavItem = memo<{
  item: NavItemDef;
  active: boolean;
  tier: NavTier;
  onLinkClick?: (e: React.MouseEvent) => void;
}>(({ item, active, tier, onLinkClick }) => {
  const Icon = item.icon;
  const isIconOnly = tier === "icon";

  return (
    <Link
      to={item.path}
      data-tour={getTourAttr(item.path)}
      aria-current={active ? "page" : undefined}
      aria-label={item.label}
      title={isIconOnly ? item.label : undefined}
      onClick={onLinkClick}
      onDragStart={(e) => e.preventDefault()}
      className={cn(
        "relative flex items-center justify-center gap-1.5 rounded-full select-none shrink-0",
        "transition-colors duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        active
          ? "text-primary-foreground font-bold"
          : "text-muted-foreground hover:text-foreground",
        isIconOnly ? "size-8" : "px-3.5 py-1.5",
      )}
    >
      {/* Active pill background */}
      {active && (
        <motion.div
          layoutId="nav-pill"
          className="absolute inset-0 rounded-full bg-primary shadow-sm shadow-primary/30 z-0"
          transition={SP_NAV}
        />
      )}

      <span className="relative z-10 flex items-center gap-1.5 overflow-hidden pointer-events-none">
        {/* Icon — always present, size adapts */}
        <Icon
          className={cn(
            "shrink-0 transition-[width,height] duration-200",
            isIconOnly ? "size-[15px]" : "size-3.5",
          )}
          aria-hidden="true"
        />

        {/* Label */}
        <span className="text-[13px] font-semibold whitespace-nowrap overflow-hidden block select-none">
          {item.label}
        </span>
      </span>
    </Link>
  );
});
NavItem.displayName = "NavItem";

// ─────────────────────────────────────────────────────────────────────────────
// DESKTOP NAV — Flexible, Horizontally Draggable & Scrollable Navigation
//
// Features:
//   - flex-1 min-w-0: Adapts smoothly to available width between Logo and SearchBar.
//   - Never overflows or squishes the SearchBar, AI Hub, or Auth controls.
//   - Mouse click-and-drag horizontal panning ("kéo ngang").
//   - Smooth scroll buttons (ChevronLeft / ChevronRight) with edge gradient masks.
//   - Mouse wheel and trackpad swipe horizontal scroll translation.
//   - Auto-scrolls the active route pill into center view.
//   - Accidental clicks while dragging are safely prevented.
// ─────────────────────────────────────────────────────────────────────────────

const DesktopNav = memo<{
  items: readonly NavItemDef[];
  catalogItems: readonly NavItemDef[];
  isActive: (p: string) => boolean;
}>(({ items, catalogItems, isActive }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDraggingState, setIsDraggingState] = useState(false);
  const location = useLocation();

  const isDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const hasScroll = el.scrollWidth > el.clientWidth;
    setCanScrollLeft(hasScroll && el.scrollLeft > 4);
    setCanScrollRight(
      hasScroll && el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    checkScroll();

    const ro = new ResizeObserver(() => checkScroll());
    ro.observe(el);

    const onScroll = () => checkScroll();
    el.addEventListener("scroll", onScroll, { passive: true });

    // Enable horizontal scroll with mouse wheel
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
    };
  }, [checkScroll]);

  // Auto-scroll active item into view on route change
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const timer = setTimeout(() => {
      const activeEl = el.querySelector<HTMLElement>('[aria-current="page"]');
      if (activeEl) {
        activeEl.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    isDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDownRef.current || !scrollRef.current) return;
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = x - startXRef.current;
    if (Math.abs(walk) > 4) {
      if (!hasDraggedRef.current) {
        hasDraggedRef.current = true;
        setIsDraggingState(true);
      }
      scrollRef.current.scrollLeft = scrollLeftRef.current - walk;
    }
  };

  const handleMouseUpOrLeave = () => {
    if (isDownRef.current) {
      isDownRef.current = false;
      setIsDraggingState(false);
      setTimeout(() => {
        hasDraggedRef.current = false;
      }, 80);
    }
  };

  const handleLinkClick = useCallback((e: React.MouseEvent) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const handleScrollLeft = () => {
    scrollRef.current?.scrollBy({ left: -220, behavior: "smooth" });
  };

  const handleScrollRight = () => {
    scrollRef.current?.scrollBy({ left: 220, behavior: "smooth" });
  };

  return (
    <div
      className={cn(
        "relative flex items-center w-full min-w-0 max-w-full",
        "bg-muted/50 border border-border/40 rounded-full p-1",
      )}
    >
      {/* Left Chevron Button */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={handleScrollLeft}
          aria-label="Cuộn sang trái"
          className="absolute left-1 z-30 flex size-6 items-center justify-center rounded-full bg-card/95 text-foreground shadow-md border border-border/60 hover:scale-110 active:scale-95 transition-transform"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        </button>
      )}

      {/* Left edge fade mask */}
      {canScrollLeft && (
        <div
          className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-muted/95 to-transparent pointer-events-none z-20 rounded-l-full"
          aria-hidden="true"
        />
      )}

      {/* Draggable & Scrollable Items Track */}
      <nav
        ref={scrollRef}
        aria-label="Main navigation"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        className={cn(
          "flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth",
          "w-full px-1 py-0.5 select-none",
          isDraggingState ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {/* Primary Interactive Items */}
        {items.map((item) => (
          <NavItem
            key={item.path}
            item={item}
            active={isActive(item.path)}
            tier="full"
            onLinkClick={handleLinkClick}
          />
        ))}

        {/* Divider separating primary features from catalog/library */}
        <div
          className="w-px h-4 bg-border/60 shrink-0 mx-1"
          aria-hidden="true"
        />

        {/* Catalog Items */}
        {catalogItems.map((item) => (
          <NavItem
            key={item.path}
            item={item}
            active={isActive(item.path)}
            tier="full"
            onLinkClick={handleLinkClick}
          />
        ))}
      </nav>

      {/* Right edge fade mask */}
      {canScrollRight && (
        <div
          className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-muted/95 to-transparent pointer-events-none z-20 rounded-r-full"
          aria-hidden="true"
        />
      )}

      {/* Right Chevron Button */}
      {canScrollRight && (
        <button
          type="button"
          onClick={handleScrollRight}
          aria-label="Cuộn sang phải"
          className="absolute right-1 z-30 flex size-6 items-center justify-center rounded-full bg-card/95 text-foreground shadow-md border border-border/60 hover:scale-110 active:scale-95 transition-transform"
        >
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
DesktopNav.displayName = "DesktopNav";

// ─────────────────────────────────────────────────────────────────────────────
// DESKTOP SEARCH BAR — lg+ only (FIX 3)
// At md, SearchIconButton replaces this to save ~180px.
// ─────────────────────────────────────────────────────────────────────────────

const DesktopSearchBar = memo<{
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}>(({ value, onChange, onSubmit }) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const navigate = useNavigate();

  const { data: suggestionsData, isFetching: isSuggesting } = useSearchSuggestions(
    value,
    showSuggestions,
  );
  const suggestions = suggestionsData ?? [];
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        dropdownRef.current && !dropdownRef.current.contains(target) &&
        formRef.current && !formRef.current.contains(target)
      ) {
        setShowSuggestions(false);
        setSuggestionIndex(-1);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSuggestionSelect = useCallback(
    (item: SuggestItem) => {
      onChange(item.label);
      setShowSuggestions(false);
      setSuggestionIndex(-1);
      if (item.type === "artist") {
        navigate(`/artists/${item.slug}`);
      } else if (item.type === "album") {
        navigate(`/albums/${item.slug}`);
      } else if (item.type === "genre") {
        navigate(`/genres/${item.slug}`);
      } else if (item.type === "track" && item.id) {
        navigate(`/tracks/${item.id}`);
      } else {
        navigate(`/search?q=${encodeURIComponent(item.label)}`);
      }
    },
    [onChange, navigate],
  );

  const handleSearchAll = useCallback(
    (term: string) => {
      onChange(term);
      setShowSuggestions(false);
      setSuggestionIndex(-1);
      navigate(`/search?q=${encodeURIComponent(term)}`);
    },
    [onChange, navigate],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSuggestionIndex((i) => Math.min(i + 1, suggestions.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSuggestionIndex((i) => Math.max(i - 1, -1));
        return;
      }
      if (e.key === "Enter" && suggestionIndex >= 0) {
        e.preventDefault();
        handleSuggestionSelect(suggestions[suggestionIndex]);
        return;
      }
      if (e.key === "Escape") {
        setShowSuggestions(false);
        setSuggestionIndex(-1);
        return;
      }
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        onSubmit(e);
        setShowSuggestions(false);
      }}
      role="search"
      aria-label="Tìm kiếm âm nhạc"
      data-tour="nav-search"
      className="relative hidden lg:flex items-center group w-[220px] xl:w-[280px]"
    >
      <Search
        className="absolute left-3.5 size-4 text-muted-foreground/70 group-focus-within:text-primary transition-colors z-10 pointer-events-none"
        aria-hidden="true"
      />
      <Input
        type="text"
        placeholder="Tìm kiếm nhạc..."
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setSuggestionIndex(-1);
          setShowSuggestions(e.target.value.trim().length >= 2);
        }}
        onFocus={() => {
          if (value.trim().length >= 2) setShowSuggestions(true);
        }}
        onKeyDown={handleKeyDown}
        aria-label="Tìm kiếm bài hát, nghệ sĩ, album"
        className={cn(
          "pl-10 pr-9 h-9 rounded-full w-full",
          "bg-surface-1 border-border/60 text-foreground",
          "text-[13px] font-medium placeholder:text-muted-foreground/60",
          "focus-visible:bg-background focus-visible:border-primary/50",
          "focus-visible:ring-2 focus-visible:ring-primary/20",
          "transition-all duration-200",
        )}
      />

      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            setShowSuggestions(false);
            setSuggestionIndex(-1);
          }}
          aria-label="Xóa từ khóa"
          className="absolute right-2.5 size-5 rounded-full flex items-center justify-center text-muted-foreground hover:bg-surface-2 hover:text-foreground transition-colors z-10"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}

      {/* Autocomplete dropdown (positioned once — no double absolute offset) */}
      <AnimatePresence>
        {showSuggestions && value.trim().length >= 2 && (
          <div ref={dropdownRef}>
            <SuggestionDropdown
              suggestions={suggestions}
              isLoading={isSuggesting && suggestions.length === 0}
              query={value}
              onSelect={handleSuggestionSelect}
              onSearchAll={handleSearchAll}
              activeIndex={suggestionIndex}
              className="w-[130%] xl:w-[115%] left-auto right-0"
            />
          </div>
        )}
      </AnimatePresence>
    </form>
  );
});
DesktopSearchBar.displayName = "DesktopSearchBar";

// ─────────────────────────────────────────────────────────────────────────────
// SEARCH ICON BUTTON — md only, opens MobileSearchOverlay (FIX 3)
// md:flex lg:hidden — appears between sm and lg, replaced by SearchBar at lg+
// ─────────────────────────────────────────────────────────────────────────────

const SearchIconButton = memo<{ onClick: () => void }>(({ onClick }) => (
  <button
    type="button"
    data-tour="nav-search"
    onClick={onClick}
    aria-label="Search"
    className={cn(
      "hidden md:flex lg:hidden items-center justify-center size-9 rounded-full",
      "text-muted-foreground hover:text-foreground hover:bg-accent",
      "transition-all duration-150",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
    )}
  >
    <Search className="size-[18px]" aria-hidden="true" />
  </button>
));
SearchIconButton.displayName = "SearchIconButton";

// ─────────────────────────────────────────────────────────────────────────────
// HAMBURGER — mobile only (md:hidden)
// ─────────────────────────────────────────────────────────────────────────────

const Hamburger = memo<{ open: boolean; onToggle: () => void }>(
  ({ open, onToggle }) => (
    <motion.button
      type="button"
      data-tour="nav-mobile-menu"
      aria-label={open ? "Đóng menu" : "Mở menu"}
      aria-expanded={open}
      aria-controls="mobile-drawer"
      onClick={onToggle}
      className={cn(
        "md:hidden flex items-center justify-center size-9 rounded-full",
        "text-foreground hover:bg-accent",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        "transition-colors duration-150",
      )}
      whileTap={{ scale: 0.88 }}
      transition={SP_ICON}
    >
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.span
            key="x"
            initial={{ rotate: -90, opacity: 0, scale: 0.7 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 90, opacity: 0, scale: 0.7 }}
            transition={SP_ICON}
          >
            <X className="size-5" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="menu"
            initial={{ rotate: 90, opacity: 0, scale: 0.7 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: -90, opacity: 0, scale: 0.7 }}
            transition={SP_ICON}
          >
            <Menu className="size-5" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  ),
);
Hamburger.displayName = "Hamburger";

// ─────────────────────────────────────────────────────────────────────────────
// MOBILE SEARCH OVERLAY (FIX 3)
//
// Changed md:hidden → lg:hidden so this overlay serves TWO triggers:
//   1. Mobile search icon (< md)
//   2. SearchIconButton at md (768–1023px)
//
// At lg+, the full DesktopSearchBar renders inline — this overlay is hidden.
// ─────────────────────────────────────────────────────────────────────────────

const MobileSearchOverlay = memo<{
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}>(({ value, onChange, onSubmit, onClose }) => {
  const focusRef = useFocusOnMount<HTMLInputElement>();
  useEscapeKey(onClose, true);
  const navigate = useNavigate();
  const { data: suggestionsData, isFetching: isSuggesting } = useSearchSuggestions(value);
  const suggestions = suggestionsData ?? [];
  const { recentSearches, saveToHistory, removeHistoryItem, clearAllHistory } =
    useSearchHistory();
  const { data: trendingData } = useTrendingSearches(8);
  const trending = trendingData?.length ? trendingData : TRENDING_FALLBACK;

  const handleQuickTerm = useCallback(
    (term: string) => {
      onChange(term);
      saveToHistory(term);
      navigate(`/search?q=${encodeURIComponent(term)}`);
      onClose();
    },
    [onChange, saveToHistory, navigate, onClose],
  );

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[60] bg-background/96 backdrop-blur-2xl flex flex-col lg:hidden"
    >
      <div className="flex items-center gap-3 px-4 pt-4 pb-3 border-b border-border/50">
        <form
          onSubmit={onSubmit}
          role="search"
          aria-label="Tìm kiếm"
          className="flex-1 relative"
        >
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 size-[18px] text-primary pointer-events-none z-10"
            aria-hidden="true"
          />
          <Input
            ref={focusRef}
            type="text"
            placeholder="Tìm nhạc, nghệ sĩ, album..."
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Tìm kiếm bài hát, nghệ sĩ, album"
            className={cn(
              "pl-11 pr-12 h-12 rounded-2xl w-full",
              "bg-surface-1 border-border/60 text-base font-medium text-foreground",
              "placeholder:text-muted-foreground/60",
              "focus-visible:bg-background focus-visible:border-primary/50",
              "focus-visible:ring-2 focus-visible:ring-primary/20",
            )}
          />
          <AnimatePresence>
            {value && (
              <motion.button
                type="button"
                onClick={() => onChange("")}
                aria-label="Xóa từ khóa"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={SP_ICON}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors"
              >
                <X className="size-4" aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {value.trim().length >= 2 && (
              <SuggestionDropdown
                suggestions={suggestions}
                isLoading={isSuggesting && suggestions.length === 0}
                query={value}
                onSearchAll={handleQuickTerm}
                onSelect={(item) => {
                  onChange(item.label);
                  saveToHistory(item.label);
                  if (item.type === "artist") {
                    navigate(`/artists/${item.slug}`);
                  } else if (item.type === "album") {
                    navigate(`/albums/${item.slug}`);
                  } else if (item.type === "genre") {
                    navigate(`/genres/${item.slug}`);
                  } else if (item.type === "track" && item.id) {
                    navigate(`/tracks/${item.id}`);
                  } else {
                    navigate(`/search?q=${encodeURIComponent(item.label)}`);
                  }
                  onClose();
                }}
                activeIndex={-1}
              />
            )}
          </AnimatePresence>
        </form>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors px-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40 rounded"
        >
          Huỷ
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
        {recentSearches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-overline text-muted-foreground">
                <Clock className="size-3.5 text-primary" aria-hidden="true" />
                Gần đây
              </span>
              <button
                type="button"
                onClick={clearAllHistory}
                className="text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors"
              >
                Xóa tất cả
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <div
                  key={term}
                  onClick={() => handleQuickTerm(term)}
                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-card border border-border/70 text-sm font-medium text-foreground cursor-pointer"
                >
                  <History className="size-3 text-muted-foreground" aria-hidden="true" />
                  <span>{term}</span>
                  <button
                    type="button"
                    aria-label={`Xóa "${term}"`}
                    onClick={(e) => removeHistoryItem(e, term)}
                    className="size-5 rounded-full flex items-center justify-center text-muted-foreground hover:bg-surface-2"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 text-overline text-muted-foreground">
            <Flame className="size-3.5 text-primary" aria-hidden="true" />
            Đang thịnh hành
          </span>
          <div className="flex flex-wrap gap-2">
            {trending.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleQuickTerm(term)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-card border border-border/70 text-sm font-semibold text-foreground hover:border-primary/45 hover:text-primary transition-colors"
              >
                <TrendingUp className="size-3.5 text-primary" aria-hidden="true" />
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
});
MobileSearchOverlay.displayName = "MobileSearchOverlay";

// ─────────────────────────────────────────────────────────────────────────────
// DRAWER NAV LINK — single item inside MobileDrawer
// ─────────────────────────────────────────────────────────────────────────────

const DrawerNavLink = memo<{
  item: NavItemDef;
  active: boolean;
  onClose: () => void;
}>(({ item, active, onClose }) => (
  <Link
    to={item.path}
    data-tour={getTourAttr(item.path)}
    onClick={onClose}
    aria-current={active ? "page" : undefined}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-150",
      "text-[13.5px] font-semibold",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
      active
        ? "bg-primary/10 text-primary border border-primary/15"
        : "text-foreground/75 hover:bg-muted hover:text-foreground",
    )}
  >
    <div
      className={cn(
        "flex items-center justify-center size-8 rounded-lg shrink-0 transition-colors",
        active ? "bg-primary/15" : "bg-muted",
      )}
      aria-hidden="true"
    >
      <item.icon
        className={cn(
          "size-4",
          active ? "text-primary" : "text-muted-foreground",
        )}
      />
    </div>
    {item.label}
  </Link>
));
DrawerNavLink.displayName = "DrawerNavLink";

// ─────────────────────────────────────────────────────────────────────────────
// MOBILE DRAWER — slides down from header
// md:hidden — only present in mobile mode (< 768px)
// ─────────────────────────────────────────────────────────────────────────────

interface MobileDrawerProps {
  primaryItems: readonly NavItemDef[];
  catalogItems: readonly NavItemDef[];
  isActive: (path: string) => boolean;
  user: UserProfile | null;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onOpenTour?: () => void;
}

const MobileDrawer: FC<MobileDrawerProps> = memo(
  ({ primaryItems, catalogItems, isActive, user, onClose, onNavigate, onOpenTour }) => {
    useEscapeKey(onClose, true);

    return (
      <>
        {/* Backdrop */}
        <motion.div
          key="backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-40 bg-overlay/50 backdrop-blur-sm md:hidden"
          aria-hidden="true"
        />

        {/* Panel */}
        <motion.div
          id="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          key="drawer"
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.99 }}
          transition={SP_DRAWER}
          className={cn(
            "fixed left-3 right-3 z-50 md:hidden",
            "rounded-2xl bg-background/98 backdrop-blur-2xl",
            "border border-border/50 shadow-2xl shadow-black/20 overflow-hidden",
          )}
          style={{ top: HEADER_HEIGHT + DRAWER_TOP_GAP }}
        >
          <div
            className="flex flex-col overflow-y-auto overscroll-contain scrollbar-thin"
            style={{
              maxHeight: `calc(100dvh - ${HEADER_HEIGHT + DRAWER_TOP_GAP * 2}px)`,
            }}
          >
            {/* 1. Tính năng nổi bật */}
            <div className="p-3">
              <p className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-[0.15em] px-3 py-1.5">
                Tính năng nổi bật
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {primaryItems.map((item, i) => (
                  <motion.div
                    key={item.path}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02, ...SP_DRAWER }}
                  >
                    <DrawerNavLink
                      item={item}
                      active={isActive(item.path)}
                      onClose={onClose}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="h-px bg-border/40 mx-3" aria-hidden="true" />

            {/* 2. Thư viện & Bộ sưu tập */}
            <div className="p-3">
              <p className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-[0.15em] px-3 py-1.5">
                Khám phá & Bộ sưu tập
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {catalogItems.map((item, i) => (
                  <motion.div
                    key={item.path}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: (primaryItems.length + i) * 0.02, ...SP_DRAWER }}
                  >
                    <DrawerNavLink
                      item={item}
                      active={isActive(item.path)}
                      onClose={onClose}
                    />
                  </motion.div>
                ))}

                {user?.role === "admin" && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: (primaryItems.length + catalogItems.length) * 0.02, ...SP_DRAWER }}
                  >
                    <Link
                      to="/admin"
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-150",
                        "text-[13.5px] font-semibold text-foreground/75",
                        "hover:bg-muted hover:text-foreground",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      )}
                    >
                      <div className="flex items-center justify-center size-8 rounded-lg bg-muted shrink-0">
                        <LayoutDashboard
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </div>
                      Admin
                    </Link>
                  </motion.div>
                )}
              </div>
            </div>

            <div className="h-px bg-border/40 mx-3" aria-hidden="true" />

            <div className="p-3 space-y-2">
              {/* Tour trigger in drawer */}
              <CompassTourButton
                variant="drawer"
                onClick={() => {
                  onClose();
                  onOpenTour?.();
                }}
              />

              {/* Theme toggle */}
              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-muted/50">
                <span className="text-[13px] font-semibold text-foreground/70">
                  Giao diện
                </span>
                <ModeToggle />
              </div>

              {/* Auth */}
              {!user ? (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onClose();
                      onNavigate("/login");
                    }}
                    className="h-10 rounded-xl font-semibold border-border/60 bg-transparent"
                  >
                    <LogIn className="size-3.5 mr-1.5" aria-hidden="true" />
                    Đăng nhập
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onClose();
                      onNavigate("/register");
                    }}
                    className="h-10 rounded-xl font-bold shadow-md shadow-primary/20"
                  >
                    <Sparkles
                      className="size-3.5 mr-1.5 fill-current"
                      aria-hidden="true"
                    />
                    Đăng ký
                  </Button>
                </div>
              ) : (
                <motion.div
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/50"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.12 }}
                >
                  <Avatar className="size-9 shrink-0">
                    <AvatarImage
                      src={user.avatar}
                      alt={user.fullName}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-xs font-black bg-primary/20 text-primary">
                      {user.fullName?.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-foreground truncate">
                      {user.fullName}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                </motion.div>
              )}
            </div>
            <div className="pb-2" />
          </div>
        </motion.div>
      </>
    );
  },
);
MobileDrawer.displayName = "MobileDrawer";

// ─────────────────────────────────────────────────────────────────────────────
// HEADER — main component
// ─────────────────────────────────────────────────────────────────────────────

export function Header() {
  const { user } = useAppSelector((s) => s.auth);
  const navigate = useNavigate();
  const location = useLocation();
  const { openTourCenter, hasSeenTour, hasActivePlayer } = useTour();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  // Scroll-driven glass opacity — MotionValue pipeline, zero React setState
  const { scrollY } = useScroll();
  const headerGlassOpacity = useTransform(scrollY, [0, 72], [0, 1]);

  // Close overlays on route change
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // Listen to mobile bottom nav event to open drawer
  useEffect(() => {
    const handleOpen = () => setMenuOpen(true);
    const handleToggle = () => setMenuOpen((prev) => !prev);
    window.addEventListener("tvp-open-mobile-menu", handleOpen);
    window.addEventListener("tvp-toggle-mobile-menu", handleToggle);
    return () => {
      window.removeEventListener("tvp-open-mobile-menu", handleOpen);
      window.removeEventListener("tvp-toggle-mobile-menu", handleToggle);
    };
  }, []);

  // Body scroll lock
  useEffect(() => {
    lockScroll(menuOpen || searchOpen);
    return () => lockScroll(false);
  }, [menuOpen, searchOpen]);

  // Active path check — memoised per pathname
  const isActive = useCallback(
    (path: string) =>
      path === CLIENT_PATHS.HOME
        ? location.pathname === path
        : location.pathname.startsWith(path),
    [location.pathname],
  );

  // Stable handler refs
  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const q = query.trim();
      if (!q) return;
      navigate(`/search?q=${encodeURIComponent(q)}`);
      setQuery("");
      setMenuOpen(false);
      setSearchOpen(false);
    },
    [query, navigate],
  );

  const handleCloseMenu = useCallback(() => setMenuOpen(false), []);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);
  const handleToggleMenu = useCallback(() => setMenuOpen((p) => !p), []);
  const handleOpenSearch = useCallback(() => setSearchOpen(true), []);

  return (
    <>
      {/* ════════════════════════════════════════════════════════════════════
          HEADER BAR
      ════════════════════════════════════════════════════════════════════ */}
      <motion.header
        initial={{ y: -72 }}
        animate={{ y: 0 }}
        transition={{
          type: "spring",
          stiffness: 340,
          damping: 30,
          delay: 0.05,
        }}
        className="sticky top-0 z-50 w-full"
        style={{ height: HEADER_HEIGHT }}
      >
        {/* Scroll-driven glass — opacity driven by MotionValue, no setState */}
        <motion.div
          className="absolute inset-0 bg-background/82 backdrop-blur-xl border-b border-border/50 pointer-events-none"
          style={{ opacity: headerGlassOpacity }}
        />
        {/* Baseline bg visible at page top */}
        <div className="absolute inset-0 bg-background/55 pointer-events-none" />

        <div className="relative container mx-auto flex h-full items-center gap-2 sm:gap-4 px-3 sm:px-6">
          {/*
           * 1. LEFT — Logo (fixed, shrink-0)
           */}
          <div className="shrink-0 flex items-center">
            <Logo />
          </div>

          {/*
           * 2. CENTER — DesktopNav (Flexible, horizontally scrollable / draggable)
           */}
          <div className="hidden md:flex flex-1 min-w-0 items-center overflow-hidden">
            <DesktopNav
              items={PRIMARY_NAV_ITEMS}
              catalogItems={CATALOG_NAV_ITEMS}
              isActive={isActive}
            />
          </div>

          {/* Spacer on mobile when DesktopNav is hidden */}
          <div className="flex-1 md:hidden" />

          {/*
           * 3. RIGHT — Desktop Search + Tools + Auth + Mobile Controls (fixed, shrink-0)
           */}
          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            {/* Full search bar — lg+ only */}
            <DesktopSearchBar
              value={query}
              onChange={setQuery}
              onSubmit={handleSearch}
            />

            {/* Search icon — md only, opens overlay */}
            <SearchIconButton onClick={handleOpenSearch} />

            {/* Mobile search trigger — < md only */}
            <button
              type="button"
              data-tour="nav-search-mobile"
              onClick={handleOpenSearch}
              aria-label="Mở tìm kiếm"
              className={cn(
                "md:hidden flex items-center justify-center size-9 rounded-full",
                "text-muted-foreground hover:text-foreground hover:bg-accent",
                "transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
              )}
            >
              <Search className="size-5" aria-hidden="true" />
            </button>

            {/* AI Hub Button */}
            <AiHubButton />

            {/* Quick Tour / Help Discovery Trigger (Responsive Compass) */}
            <CompassTourButton variant="header" />

            {/* Separator + ModeToggle */}
            <div
              className="hidden md:block w-px h-5 bg-border/60 mx-0.5"
              aria-hidden="true"
            />
            <ModeToggle />

            {/* Auth — md+ only */}
            {user ? (
              <UserDropdown user={user} />
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/login")}
                  className="hidden md:flex font-semibold text-[13px] text-muted-foreground hover:text-foreground h-9 px-3 rounded-full"
                >
                  Đăng nhập
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate("/register")}
                  className={cn(
                    "hidden md:flex items-center gap-1.5 rounded-full h-9 px-4",
                    "font-bold text-[13px]",
                    "shadow-md shadow-primary/20 hover:shadow-primary/30",
                    "hover:scale-[1.02] active:scale-[0.98] transition-all duration-150",
                  )}
                >
                  <Sparkles
                    className="size-3.5 fill-current"
                    aria-hidden="true"
                  />
                  Đăng ký
                </Button>
              </>
            )}

            {/* Hamburger — < md only */}
            <Hamburger open={menuOpen} onToggle={handleToggleMenu} />
          </div>
        </div>
      </motion.header>

      {/* ════════════════════════════════════════════════════════════════════
          SEARCH OVERLAY — serves mobile + md SearchIconButton
      ════════════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {searchOpen && (
          <MobileSearchOverlay
            value={query}
            onChange={setQuery}
            onSubmit={handleSearch}
            onClose={handleCloseSearch}
          />
        )}
      </AnimatePresence>

      {/* ════════════════════════════════════════════════════════════════════
          MOBILE DRAWER — < md only
      ════════════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {menuOpen && (
          <MobileDrawer
            primaryItems={PRIMARY_NAV_ITEMS}
            catalogItems={CATALOG_NAV_ITEMS}
            isActive={isActive}
            user={user}
            onClose={handleCloseMenu}
            onNavigate={navigate}
            onOpenTour={openTourCenter}
          />
        )}
      </AnimatePresence>
    </>
  );
}

export default Header;
