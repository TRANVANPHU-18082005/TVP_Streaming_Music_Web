import React, { memo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "@/hooks/useTheme";
import { ADMIN_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Disc,
  Film,
  KeyboardMusic,
  Layers,
  LayoutDashboard,
  ListMusic,
  Mic2,
  Moon,
  Music,
  Radio,
  Settings,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Avatar, { AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const ADMIN_NAV_GROUPS = [
  {
    title: "Tổng quan",
    items: [
      {
        label: "Tổng quan",
        path: `${ADMIN_PATHS.ADMIN}`,
        icon: LayoutDashboard,
        keywords: "dashboard home trang chu tong quan",
      },
      {
        label: "Phân tích trực tiếp",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ANALYTICS}`,
        icon: BarChart3,
        keywords: "analytics realtime live phan tich truc tiep",
      },
    ],
  },
  {
    title: "Nội dung",
    items: [
      {
        label: "Bài hát",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.SONGS}`,
        icon: Music,
        keywords: "songs tracks music bai hat nhac",
      },
      {
        label: "Album",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ALBUMS}`,
        icon: Disc,
        keywords: "albums disc dia nhac",
      },
      {
        label: "Playlist",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.PLAYLISTS}`,
        icon: ListMusic,
        keywords: "playlists danh sach phat",
      },
      {
        label: "Nghệ sĩ",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ARTISTS}`,
        icon: Mic2,
        keywords: "artists singers nghe si ca si",
      },
      {
        label: "Thể loại",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.GENRES}`,
        icon: KeyboardMusic,
        keywords: "genres moods the loai",
      },
      {
        label: "Mood Video",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.VIDEO_MOOD}`,
        icon: Film,
        keywords: "mood video canvas nen",
      },
      {
        label: "Shorts",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.SHORTS}`,
        icon: Clapperboard,
        keywords: "shorts video ngan clip",
      },
      {
        label: "Mashup",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.MASHUPS}`,
        icon: Layers,
        keywords: "mashup remix mix",
      },
      {
        label: "Karaoke",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.KARAOKE}`,
        icon: Radio,
        keywords: "karaoke hat thu am",
      },
    ],
  },
  {
    title: "Quản lý",
    items: [
      {
        label: "Người dùng",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.USERS}`,
        icon: Users,
        keywords: "users members tai khoan nguoi dung",
      },
      {
        label: "Xác minh nghệ sĩ",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.VERIFY_ARTIST}`,
        icon: UserCheck,
        keywords: "verify artist tich xanh xac minh nghe si",
      },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      {
        label: "Cài đặt",
        path: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.SETTINGS}`,
        icon: Settings,
        keywords: "settings config cai dat he thong",
      },
    ],
  },
] as const;

const Logo = memo(({ collapsed }: { collapsed: boolean }) => (
  <Link
    to="/"
    className={cn(
      "group flex items-center gap-2.5 shrink-0 rounded-xl",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      collapsed && "justify-center",
    )}
    aria-label="TVP Music — Về trang nghe nhạc"
  >
    <div
      className={cn(
        "relative flex items-center justify-center rounded-xl shrink-0",
        "size-9 transition-all duration-300",
        "bg-primary/10 border border-primary/20",
        "group-hover:bg-primary/15 group-hover:scale-105 group-hover:shadow-brand",
      )}
    >
      <Avatar className="size-full rounded-xl">
        <AvatarImage
          src="https://res.cloudinary.com/dc5rfjnn5/image/upload/v1770807338/LOGO_o4n02n.png"
          alt=""
          aria-hidden="true"
          className="object-cover p-0.5"
        />
        <AvatarFallback className="bg-transparent font-display font-black text-primary text-xs">
          TVP
        </AvatarFallback>
      </Avatar>
      <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-primary border-2 border-sidebar" />
    </div>

    {!collapsed && (
      <div className="flex flex-col leading-none select-none">
        <span className="font-display text-[15px] font-black tracking-tight text-foreground">
          TVP Music<span className="text-primary">.</span>
        </span>
        <span className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground mt-0.5">
          Quản trị
        </span>
      </div>
    )}
  </Link>
));
Logo.displayName = "Logo";

interface NavItemProps {
  label: string;
  icon: React.ElementType;
  isActive: boolean;
  isCollapsed: boolean;
  onClick: () => void;
}

const NavItem = memo(
  ({ label, icon: Icon, isActive, isCollapsed, onClick }: NavItemProps) => (
    <button
      type="button"
      onClick={onClick}
      title={isCollapsed ? label : undefined}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex w-full items-center gap-3 rounded-xl text-sm font-medium",
        "outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        "transition-all duration-200 ease-out",
        isCollapsed ? "justify-center w-10 h-10 mx-auto px-0" : "px-3 py-2.5",
        isActive
          ? "bg-primary/10 text-primary shadow-raised"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      {isActive && !isCollapsed && (
        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gradient-to-b from-wave-1 to-wave-2" />
      )}

      {isActive && isCollapsed && (
        <span className="absolute inset-0 rounded-xl ring-1 ring-primary/35 bg-primary/10" />
      )}

      <Icon
        className={cn(
          "size-[18px] shrink-0 transition-all duration-200",
          isActive
            ? "text-primary"
            : "text-sidebar-foreground/55 group-hover:text-primary group-hover:scale-105",
        )}
        aria-hidden="true"
      />

      {!isCollapsed && <span className="truncate tracking-tight">{label}</span>}

      {isCollapsed && (
        <span
          className={cn(
            "absolute left-full ml-3 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap pointer-events-none",
            "bg-popover border border-border text-popover-foreground shadow-floating",
            "opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0",
            "transition-all duration-150 z-50",
          )}
        >
          {label}
        </span>
      )}
    </button>
  ),
);
NavItem.displayName = "NavItem";

interface SidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (value: boolean) => void;
  isCollapsed: boolean;
  toggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isSidebarOpen,
  setIsSidebarOpen,
  isCollapsed,
  toggleSidebar,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 h-screen lg:static lg:z-auto",
        "flex flex-col",
        "bg-sidebar border-r border-sidebar-border",
        "transition-all duration-300 ease-out",
        isSidebarOpen
          ? "w-64 translate-x-0 shadow-floating lg:shadow-none"
          : "-translate-x-full lg:translate-x-0",
        isCollapsed ? "lg:w-[70px]" : "lg:w-64",
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "relative flex h-16 items-center shrink-0 border-b border-sidebar-border",
          isCollapsed ? "justify-center" : "justify-between px-4",
        )}
      >
        <Logo collapsed={isCollapsed} />

        {!isCollapsed && (
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Đóng thanh điều hướng"
            className="lg:hidden flex items-center justify-center size-8 rounded-lg text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all duration-150"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}

        <div className="absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      {/* Nav List */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 no-scrollbar"
        aria-label="Điều hướng quản trị"
      >
        <div className="flex flex-col gap-6">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-0.5">
              {!isCollapsed ? (
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground select-none">
                  {group.title}
                </p>
              ) : (
                <div className="w-5 mx-auto mb-2 h-px bg-sidebar-border/60" />
              )}

              {group.items.map((item) => {
                const isActive =
                  item.path === ADMIN_PATHS.ADMIN
                    ? location.pathname === item.path
                    : location.pathname.startsWith(item.path);

                return (
                  <NavItem
                    key={item.path}
                    label={item.label}
                    icon={item.icon}
                    isActive={isActive}
                    isCollapsed={isCollapsed}
                    onClick={() => {
                      navigate(item.path);
                      setIsSidebarOpen(false);
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div
        className={cn(
          "border-t border-sidebar-border shrink-0 bg-sidebar",
          isCollapsed
            ? "p-2 flex flex-col items-center gap-1"
            : "p-3 space-y-1",
        )}
      >
        <button
          type="button"
          onClick={toggleSidebar}
          title={isCollapsed ? "Mở rộng" : "Thu gọn"}
          aria-label={isCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
          className={cn(
            "hidden lg:flex items-center rounded-xl text-sm font-medium",
            "text-sidebar-foreground/65 hover:text-sidebar-accent-foreground",
            "hover:bg-sidebar-accent transition-all duration-200",
            isCollapsed
              ? "justify-center w-10 h-10"
              : "gap-3 w-full px-3 py-2.5",
          )}
        >
          {isCollapsed ? (
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <>
              <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>Thu gọn</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          title={resolvedTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
          aria-label={resolvedTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
          className={cn(
            "flex items-center rounded-xl text-sm font-medium",
            "text-sidebar-foreground/65 hover:text-sidebar-accent-foreground",
            "hover:bg-sidebar-accent transition-all duration-200",
            isCollapsed
              ? "justify-center w-10 h-10"
              : "gap-3 w-full px-3 py-2.5",
          )}
        >
          <div className="relative size-4 shrink-0">
            <Sun className="absolute inset-0 rotate-0 scale-100 transition-all duration-300 dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute inset-0 rotate-90 scale-0 transition-all duration-300 dark:rotate-0 dark:scale-100" />
          </div>
          {!isCollapsed && (
            <span>
              {resolvedTheme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
