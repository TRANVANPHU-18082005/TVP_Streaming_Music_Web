import {
  useState,
  useMemo,
  useCallback,
  memo,
  useEffect,
  useRef,
  lazy,
  Suspense,
} from "react";
import { motion } from "framer-motion";
import {
  Heart,
  Plus,
  Calendar,
  Camera,
  Music2,
  History,
  BarChart3,
  ListMusic,
  Disc,
  UserCircle2,
  Disc3,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Shield,
  Headphones,
  Users,
  Layers,
  TvMinimalPlay,
  FileUp,
  Pencil,
  Settings,
  Share2,
  BadgeCheck,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppSelector } from "@/store/hooks";
import { formatDate } from "@/utils/track-helper";
import { useProfileDashboard } from "@/features/profile/hooks/useProfileQuery";
import UserPlaylistModal from "@/features/playlist/components/UserPlaylistModal";
import { EditProfileModal } from "@/features/profile/components/EditProfileModal";
import { cn } from "@/lib/utils";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import PlaylistCardSkeleton from "@/features/playlist/components/PlaylistCardSkeleton";
import MusicResult from "@/components/ui/Result";
import { IPlaylist, useMyPlaylists } from "@/features/playlist";
import { IAlbum, PublicAlbumCard } from "@/features/album";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IArtist, useMyFollowedArtists } from "@/features/artist";
import CardSkeleton from "@/components/ui/CardSkeleton";
import { APP_CONFIG } from "@/config/constants";
import { TrackList } from "@/features/track";
import { AmbientBackground } from "@/components/AmbientBackground";
import { AUTH_PATHS, CLIENT_PATHS } from "@/config/paths";
import { buildShareUrl, shareOrCopy } from "@/utils/share";

// ─────────────────────────────────────────────────────────────────────────────
// MOTION & ROLE HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const EASE_EXPO = [0.22, 1, 0.36, 1] as const;

const ROLE_META: Record<string, { label: string; className: string }> = {
  admin: {
    label: "Quản trị viên",
    className: "bg-destructive/12 text-destructive border-destructive/25",
  },
  artist: {
    label: "Nghệ sĩ",
    className: "bg-primary/12 text-primary border-primary/25",
  },
  user: {
    label: "Thành viên",
    className: "bg-surface-2 text-muted-foreground border-border/70",
  },
};

const TONE_CLASSES = {
  primary: {
    box: "bg-primary/12 text-primary border-primary/20",
    text: "text-primary",
    dot: "bg-primary",
  },
  success: {
    box: "bg-success/12 text-success border-success/20",
    text: "text-success",
    dot: "bg-success",
  },
  info: {
    box: "bg-info/12 text-info border-info/20",
    text: "text-info",
    dot: "bg-info",
  },
  warning: {
    box: "bg-warning/12 text-warning border-warning/20",
    text: "text-warning",
    dot: "bg-warning",
  },
} as const;

type ToneKey = keyof typeof TONE_CLASSES;

const TAB_TRANSITION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.16, ease: EASE_EXPO } },
};

// Lazy-loaded subcomponents to keep initial bundle lean
const ProfileChart = lazy(() => import("./profile/ProfileChart"));
const RecentlyPlayedTrackList = lazy(
  () => import("./profile/RecentlyPlayedTrackList"),
);
const FavouriteTrackList = lazy(() => import("./profile/FavouriteTrackList"));
const PublicPlaylistCard = lazy(
  () => import("@/features/playlist/components/PublicPlaylistCard"),
);
const PublicArtistCard = lazy(
  () => import("@/features/artist/components/PublicArtistCard"),
);
const UserMashupsTab = lazy(() => import("./profile/UserMashupsTab"));
const UserShortsTab = lazy(() => import("./profile/UserShortsTab"));

// ─────────────────────────────────────────────────────────────────────────────
// HERO BACKDROP
// ─────────────────────────────────────────────────────────────────────────────
const HeroBackdrop = memo(({ src }: { src?: string }) => (
  <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
    {src && (
      <ImageWithFallback
        src={src}
        alt=""
        className="w-full h-full object-cover opacity-[0.16] blur-[64px] scale-110 saturate-[1.35]"
        loading="eager"
      />
    )}
    <div
      className="absolute inset-0"
      style={{
        background:
          "linear-gradient(180deg, transparent 0%, hsl(var(--background)/0.65) 55%, hsl(var(--background)) 100%)",
      }}
    />
  </div>
));
HeroBackdrop.displayName = "HeroBackdrop";

// ─────────────────────────────────────────────────────────────────────────────
// SECTION HEADER
// ─────────────────────────────────────────────────────────────────────────────
const SectionHeader = memo(
  ({
    icon: Icon,
    eyebrow,
    title,
    tone = "primary",
    action,
  }: {
    icon: React.ElementType;
    eyebrow: string;
    title: string;
    tone?: ToneKey;
    action?: React.ReactNode;
  }) => {
    const toneStyle = TONE_CLASSES[tone];
    return (
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "flex items-center justify-center size-6 rounded-md border shrink-0",
                toneStyle.box,
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
            </div>
            <span className={cn("text-overline", toneStyle.text)}>
              {eyebrow}
            </span>
          </div>
          <h2 className="text-section-title text-foreground leading-tight">
            {title}
          </h2>
        </div>
        {action}
      </div>
    );
  },
);
SectionHeader.displayName = "SectionHeader";

// ─────────────────────────────────────────────────────────────────────────────
// LOADING SKELETON
// ─────────────────────────────────────────────────────────────────────────────
const LoadingState = memo(() => (
  <div className="relative min-h-screen pb-28">
    <AmbientBackground />
    <div className="relative h-[38vh] min-h-[260px] flex items-end">
      <div className="section-container pb-8 w-full">
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6">
          <div className="skeleton skeleton-avatar size-32 sm:size-44 shrink-0" />
          <div className="flex-1 space-y-3 w-full">
            <div className="skeleton skeleton-pill w-24 h-5 mx-auto sm:mx-0" />
            <div className="skeleton w-56 h-10 rounded-lg mx-auto sm:mx-0" />
            <div className="skeleton w-48 h-4 rounded mx-auto sm:mx-0" />
            <div className="flex gap-2 justify-center sm:justify-start pt-1">
              <div className="skeleton w-32 h-9 rounded-full" />
              <div className="skeleton w-24 h-9 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="section-container mt-4">
      <div className="flex gap-6 border-b border-border/30 pb-3 mb-8">
        {[80, 72, 88, 96].map((w, i) => (
          <div
            key={i}
            className="skeleton skeleton-pill h-4"
            style={{ width: w }}
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-3">
          <div className="skeleton rounded-2xl h-64 w-full" />
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton rounded-lg h-14 w-full" />
          ))}
        </div>
        <div className="space-y-4">
          <div className="skeleton rounded-2xl h-48 w-full" />
          <div className="skeleton rounded-2xl h-36 w-full" />
        </div>
      </div>
    </div>
  </div>
));
LoadingState.displayName = "LoadingState";

// ─────────────────────────────────────────────────────────────────────────────
// GUEST STATE
// ─────────────────────────────────────────────────────────────────────────────
const GuestState = memo(() => (
  <div className="relative min-h-screen pb-28">
    <AmbientBackground />
    <div className="relative h-[34vh] min-h-[240px] bg-gradient-to-b from-surface-1/60 to-transparent flex items-end">
      <div className="section-container pb-8 w-full">
        <div className="flex items-end gap-6">
          <div className="size-28 sm:size-36 rounded-full bg-surface-2 border-4 border-background flex items-center justify-center shrink-0">
            <UserCircle2
              className="size-12 text-muted-foreground/50"
              aria-hidden="true"
            />
          </div>
          <div className="pb-2">
            <p className="text-overline text-muted-foreground/60 mb-1.5">
              Hồ sơ cá nhân
            </p>
            <p className="text-display-lg text-muted-foreground/70">
              Chưa đăng nhập
            </p>
          </div>
        </div>
      </div>
    </div>
    <div className="section-container mt-10">
      <div className="card-base p-8 max-w-md space-y-5 border-primary/20">
        <div className="space-y-2">
          <h2 className="text-display-lg text-primary">Đăng nhập ngay</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Đăng nhập để quản lý playlist, xem thống kê nghe nhạc và đồng bộ thư
            viện yêu thích của bạn trên mọi thiết bị.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button asChild className="rounded-xl font-bold shadow-brand gap-2">
            <Link to={AUTH_PATHS.LOGIN}>
              <Shield className="size-4" aria-hidden="true" />
              Đăng nhập
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-xl font-semibold gap-2">
            <Link to="/">
              <Headphones className="size-4" aria-hidden="true" />
              Khám phá nhạc
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </div>
));
GuestState.displayName = "GuestState";

// ─────────────────────────────────────────────────────────────────────────────
// STAT ROW (memoized)
// ─────────────────────────────────────────────────────────────────────────────
const StatProgressRow = memo(
  ({
    icon: Icon,
    label,
    value,
    tone,
    max,
    onClick,
  }: {
    icon: React.ElementType;
    label: string;
    value: number;
    tone: ToneKey;
    max: number;
    onClick?: () => void;
  }) => {
    const toneStyle = TONE_CLASSES[tone];
    const pct = Math.min((value / Math.max(max, 1)) * 100, 100);
    const inner = (
      <>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Icon className={cn("size-3.5 shrink-0", toneStyle.text)} aria-hidden="true" />
            <span>{label}</span>
          </div>
          <span className="text-counter font-mono tabular-nums font-bold text-foreground">
            {value.toLocaleString("vi-VN")}
          </span>
        </div>
        <div className="progress-track h-[3px]">
          <div
            className="progress-fill transition-all duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </>
    );

    if (onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          className="w-full text-left space-y-1.5 rounded-lg p-1.5 -m-1.5 hover:bg-surface-2/60 transition-colors"
        >
          {inner}
        </button>
      );
    }

    return <div className="space-y-1.5">{inner}</div>;
  },
);
StatProgressRow.displayName = "StatProgressRow";

// ─────────────────────────────────────────────────────────────────────────────
// PROFILE PAGE
// ─────────────────────────────────────────────────────────────────────────────
const ProfilePage = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [isCreatePlaylistOpen, setIsCreatePlaylistOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [libraryTab, setLibraryTab] = useState("liked_tracks");

  // Scroll target refs
  const heroRef = useRef<HTMLElement | null>(null);
  const overviewRef = useRef<HTMLDivElement | null>(null);
  const playlistsRef = useRef<HTMLDivElement | null>(null);
  const libraryRef = useRef<HTMLDivElement | null>(null);
  const artistsRef = useRef<HTMLDivElement | null>(null);

  const [searchParams] = useSearchParams();
  const location = useLocation();

  const { user } = useAppSelector((s) => s.auth);
  const isAuthenticated = !!user;

  // Performance: only fetch dashboard for logged-in users; lazy-fetch tab-specific lists
  const { data: dashboard, isLoading: isDashboardLoading } =
    useProfileDashboard("full", { enabled: isAuthenticated });
  const { data: myPlaylists, isLoading: isMyPlaylistsLoading } = useMyPlaylists({
    enabled: isAuthenticated && activeTab === "playlists",
  });
  const { data: followedArtists, isLoading: isFollowedArtistsLoading } =
    useMyFollowedArtists({}, {
      enabled: isAuthenticated && activeTab === "followed-artists",
    });

  const followedArtistsList = useMemo(
    () => followedArtists?.artists || [],
    [followedArtists],
  );

  const myPlaylistsNormalized = useMemo(() => {
    if (!myPlaylists) return [] as IPlaylist[];
    if (Array.isArray(myPlaylists)) {
      return myPlaylists.flat(Infinity).filter(Boolean) as IPlaylist[];
    }
    return [] as IPlaylist[];
  }, [myPlaylists]);

  const userInitials = useMemo(
    () =>
      (user?.fullName || user?.username || "U")
        .split(" ")
        .filter(Boolean)
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    [user?.fullName, user?.username],
  );

  const roleMeta = ROLE_META[user?.role || "user"] || ROLE_META.user;

  const openCreatePlaylist = useCallback(() => setIsCreatePlaylistOpen(true), []);
  const closeCreatePlaylist = useCallback(() => setIsCreatePlaylistOpen(false), []);
  const openEditProfile = useCallback(() => setIsEditProfileOpen(true), []);

  const handleShareProfile = useCallback(() => {
    if (!user) return;
    shareOrCopy({
      title: `${user.fullName || user.username} trên TVP Music`,
      text: `Xem hồ sơ âm nhạc của ${user.fullName || user.username}`,
      url: buildShareUrl(CLIENT_PATHS.PROFILE),
    });
  }, [user]);

  // Deep-link via ?tab=... or ?sub=... or location.state
  useEffect(() => {
    const tabParam =
      searchParams.get("tab") ||
      searchParams.get("section") ||
      location.state?.tab;
    const subParam = searchParams.get("sub") || location.state?.sub;
    const scrollTo = searchParams.get("scroll") || location.state?.scrollTo;

    if (tabParam) setActiveTab(tabParam);
    if (subParam) setLibraryTab(subParam);

    const id = setTimeout(() => {
      let el: HTMLElement | null = null;
      const t = tabParam || scrollTo;
      if (t === "playlists" || scrollTo === "myplaylist") {
        el = playlistsRef.current;
      } else if (t === "followed-artists") {
        el = artistsRef.current;
      } else if (
        t === "library" ||
        (scrollTo && ["liked_tracks", "liked_albums", "liked_playlists"].includes(scrollTo))
      ) {
        el = libraryRef.current;
      } else if (t === "overview" || scrollTo === "hero") {
        el = heroRef.current as unknown as HTMLElement | null;
      }

      if (el) {
        try {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          el.focus?.({ preventScroll: true });
        } catch {
          /* ignore */
        }
      }
    }, 120);

    return () => clearTimeout(id);
  }, [searchParams, location]);

  // Always accurate counts derived from dashboard (no misleading 0 for unfetched tabs)
  const tabCounts = useMemo(
    () => ({
      likedTracks: dashboard?.library?.tracks?.length ?? 0,
      likedAlbums: dashboard?.library?.albums?.length ?? 0,
      likedPlaylists: dashboard?.library?.playlists?.length ?? 0,
      topTracks: dashboard?.library?.topTracks?.meta?.totalItems ?? 0,
    }),
    [dashboard],
  );

  const statsMax = useMemo(
    () =>
      Math.max(
        tabCounts.likedTracks,
        tabCounts.likedAlbums,
        tabCounts.likedPlaylists,
        tabCounts.topTracks,
        1,
      ),
    [tabCounts],
  );

  const goToLibraryTab = useCallback((sub: string) => {
    setActiveTab("library");
    setLibraryTab(sub);
  }, []);

  if (isAuthenticated && isDashboardLoading) return <LoadingState />;
  if (!user) return <GuestState />;

  return (
    <div className="relative min-h-screen pb-28">
      <AmbientBackground />

      {/* ══ HERO ════════════════════════════════════════════════════════════ */}
      <section
        ref={heroRef}
        tabIndex={-1}
        className="relative w-full min-h-[36vh] sm:min-h-[42vh] flex items-end"
        aria-label="Hồ sơ cá nhân"
      >
        <HeroBackdrop src={user.avatar} />

        <div className="section-container w-full pt-14 pb-9 sm:pt-20 sm:pb-12">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8">
            {/* Clickable Avatar with Edit Affordance */}
            <motion.div
              className="relative group shrink-0"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: EASE_EXPO }}
            >
              <button
                type="button"
                onClick={openEditProfile}
                className="relative block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                aria-label="Thay đổi ảnh đại diện"
              >
                <div className="p-[3px] rounded-full avatar-gradient shadow-floating">
                  <Avatar className="size-32 sm:size-40 md:size-48 border-[3px] border-background">
                    <AvatarImage
                      src={user.avatar}
                      alt={user.fullName}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-4xl sm:text-5xl font-black text-primary-foreground avatar-fallback-gradient">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <span className="absolute inset-[3px] rounded-full bg-media-bg/55 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                  <Camera className="size-6 text-media-fg" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-media-fg">
                    Đổi ảnh
                  </span>
                </span>
              </button>
            </motion.div>

            {/* Identity + Quick Actions */}
            <div className="flex-1 text-center md:text-left min-w-0">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: EASE_EXPO, delay: 0.04 }}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border",
                      roleMeta.className,
                    )}
                  >
                    {user.isVerified && (
                      <BadgeCheck className="size-3.5" aria-hidden="true" />
                    )}
                    {roleMeta.label}
                  </span>
                  {user.username && (
                    <span className="text-xs font-mono text-muted-foreground">
                      @{user.username}
                    </span>
                  )}
                </div>

                <h1 className="font-display font-black leading-[0.98] tracking-[-0.03em] text-[clamp(2.2rem,6vw,4.5rem)] text-foreground truncate">
                  {user.fullName || user.username || "Người dùng"}
                </h1>

                {user.bio ? (
                  <p className="text-sm text-muted-foreground max-w-xl mx-auto md:mx-0 line-clamp-2 leading-relaxed">
                    {user.bio}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={openEditProfile}
                    className="text-xs text-muted-foreground/70 hover:text-primary italic transition-colors"
                  >
                    + Thêm tiểu sử cá nhân…
                  </button>
                )}

                {/* Hero Action Toolbar */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-2">
                  <Button
                    type="button"
                    onClick={openEditProfile}
                    className="rounded-full font-bold shadow-brand gap-2 px-5"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Chỉnh sửa hồ sơ
                  </Button>

                  <Button
                    asChild
                    variant="outline"
                    className="rounded-full font-semibold border-border/70 bg-card/60 backdrop-blur-sm gap-2"
                  >
                    <Link to={`/${CLIENT_PATHS.SETTINGS}`}>
                      <Settings className="size-3.5" aria-hidden="true" />
                      Cài đặt
                    </Link>
                  </Button>

                  {user.role === "user" && (
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-full font-semibold gap-2"
                    >
                      <Link to={`/${CLIENT_PATHS.BECOME_ARTIST}`}>
                        <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                        Đăng ký Nghệ sĩ
                      </Link>
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleShareProfile}
                    className="rounded-full border border-border/60 bg-card/50 hover:bg-surface-2"
                    aria-label="Chia sẻ hồ sơ"
                    title="Sao chép liên kết hồ sơ"
                  >
                    <Share2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <div className="section-container mt-0 mb-6">
        <div className="divider-fade" />
      </div>

      {/* ══ TABS ════════════════════════════════════════════════════════════ */}
      <div className="section-container mt-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Tab rail — smooth hidden scrollbar on mobile */}
          <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-2xl border-b border-border/40 overflow-x-auto no-scrollbar">
            <TabsList className="bg-transparent w-max min-w-full justify-start rounded-none h-auto p-0 gap-0">
              {(
                [
                  { value: "overview", label: "Tổng quan", icon: BarChart3 },
                  { value: "playlists", label: "Playlist", icon: ListMusic },
                  { value: "shorts", label: "Shorts", icon: TvMinimalPlay },
                  { value: "mashups", label: "Mashups", icon: Layers },
                  {
                    value: "followed-artists",
                    label: "Nghệ sĩ theo dõi",
                    icon: Users,
                  },
                  { value: "library", label: "Bộ sưu tập", icon: Disc3 },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className={cn(
                    "group relative px-4 sm:px-5 py-3.5 shrink-0",
                    "rounded-none bg-transparent border-0",
                    "text-sm font-semibold text-muted-foreground/80 whitespace-nowrap",
                    "transition-colors duration-200",
                    "data-[state=active]:text-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none",
                    "after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px]",
                    "after:bg-primary after:scale-x-0 data-[state=active]:after:scale-x-100",
                    "after:transition-transform after:duration-200 after:ease-out",
                    "hover:text-foreground hover:bg-surface-1/60",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "flex items-center gap-2",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="mt-7 sm:mt-9">
            {/* ══ OVERVIEW ══════════════════════════════════════════════ */}
            {activeTab === "overview" && (
              <motion.div
                ref={overviewRef}
                tabIndex={-1}
                key="overview"
                {...TAB_TRANSITION}
                className="grid grid-cols-1 lg:grid-cols-3 gap-8 xl:gap-10"
              >
                {/* Main column */}
                <div className="lg:col-span-2 space-y-10 min-w-0">
                  {/* Analytics chart */}
                  <section aria-label="Hoạt động nghe nhạc 7 ngày qua">
                    <SectionHeader
                      icon={BarChart3}
                      eyebrow="Phân tích"
                      title="Hoạt động tuần này"
                      tone="primary"
                      action={
                        <span className="badge badge-muted text-[10px] font-semibold shrink-0">
                          7 ngày qua
                        </span>
                      }
                    />
                    <div className="card-base overflow-hidden">
                      <div className="flex items-center justify-between px-5 pt-3.5 pb-3 border-b border-border/40 bg-surface-1/40">
                        <div className="flex items-center gap-2">
                          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                            Lượt nghe theo ngày
                          </span>
                        </div>
                        <TrendingUp
                          className="size-4 text-muted-foreground/50"
                          aria-hidden="true"
                        />
                      </div>
                      <Suspense
                        fallback={
                          <div className="h-56 p-4">
                            <div className="skeleton rounded-xl h-full" />
                          </div>
                        }
                      >
                        <ProfileChart data={dashboard?.analytics} />
                      </Suspense>
                    </div>
                  </section>

                  {/* Top played tracks */}
                  <section aria-label="Bài hát nghe nhiều nhất">
                    <SectionHeader
                      icon={TrendingUp}
                      eyebrow="Thống kê"
                      title="Bài hát bạn nghe nhiều nhất"
                      tone="info"
                    />
                    {dashboard?.library?.topTracks?.data?.length ? (
                      <TrackList
                        tracks={dashboard.library.topTracks.data}
                        allTrackIds={dashboard.library.topTracks.data.map((t) => t._id)}
                        totalItems={dashboard.library.topTracks.meta?.totalItems ?? 0}
                        isLoading={false}
                        moodColor="var(--primary)"
                        maxHeight={500}
                        skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
                        staggerAnimation
                        source={{
                          id: "top-tracks" + user._id,
                          type: "topTracks",
                          title: "Bài hát bạn nghe nhiều nhất",
                        }}
                      />
                    ) : (
                      <MusicResult
                        variant="empty-tracks"
                        title="Chưa có bảng xếp hạng cá nhân"
                        description="Nghe thêm vài bài hát để hệ thống tổng hợp những bản nhạc bạn yêu thích nhất."
                      />
                    )}
                  </section>

                  {/* Recently Played */}
                  <section aria-label="Lịch sử nghe gần đây">
                    <SectionHeader
                      icon={History}
                      eyebrow="Lịch sử"
                      title="Nghe gần đây"
                      tone="success"
                      action={
                        <Link
                          to={CLIENT_PATHS.TRACK_HISTORY}
                          className="group flex items-center gap-1 shrink-0 mt-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-200"
                        >
                          Xem tất cả
                          <ChevronRight
                            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                      }
                    />
                    <Suspense
                      fallback={
                        <div className="h-44">
                          <div className="skeleton rounded-xl h-full" />
                        </div>
                      }
                    >
                      <RecentlyPlayedTrackList />
                    </Suspense>
                  </section>
                </div>

                {/* Sidebar */}
                <aside className="space-y-5" aria-label="Thông tin hồ sơ">
                  {/* Bio card */}
                  <div className="card-base p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-11 border border-border/60 shrink-0">
                        <AvatarImage src={user.avatar} className="object-cover" />
                        <AvatarFallback className="text-sm font-black text-primary-foreground avatar-fallback-gradient">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-foreground leading-tight truncate">
                          {user.fullName}
                        </p>
                        <p className="text-overline text-primary mt-0.5">
                          {roleMeta.label}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={openEditProfile}
                        className="size-8 rounded-lg text-muted-foreground hover:text-primary shrink-0"
                        aria-label="Sửa hồ sơ"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="divider-fade" />
                    <div>
                      <p className="text-overline text-muted-foreground/60 mb-2">
                        Tiểu sử
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">
                        {user.bio || "Chưa có tiểu sử. Nhấn Chỉnh sửa hồ sơ để thêm nhé."}
                      </p>
                    </div>
                    <div className="divider-fade" />
                    <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                      <Calendar className="size-3.5 shrink-0" aria-hidden="true" />
                      Tham gia từ {formatDate(user.createdAt || "")}
                    </div>
                  </div>

                  {/* Stats card — accurate from dashboard without extra API calls */}
                  <div className="card-base p-5 space-y-4">
                    <p className="text-overline text-muted-foreground/60">
                      Tổng quan thư viện
                    </p>
                    <div className="space-y-3.5">
                      <StatProgressRow
                        icon={Heart}
                        label="Bài hát đã thích"
                        value={tabCounts.likedTracks}
                        tone="primary"
                        max={statsMax}
                        onClick={() => goToLibraryTab("liked_tracks")}
                      />
                      <StatProgressRow
                        icon={Disc}
                        label="Album đã lưu"
                        value={tabCounts.likedAlbums}
                        tone="success"
                        max={statsMax}
                        onClick={() => goToLibraryTab("liked_albums")}
                      />
                      <StatProgressRow
                        icon={ListMusic}
                        label="Playlist đã lưu"
                        value={tabCounts.likedPlaylists}
                        tone="info"
                        max={statsMax}
                        onClick={() => goToLibraryTab("liked_playlists")}
                      />
                      <StatProgressRow
                        icon={Music2}
                        label="Bài đã từng nghe"
                        value={tabCounts.topTracks}
                        tone="warning"
                        max={statsMax}
                      />
                    </div>
                  </div>

                  {/* Discovery CTA */}
                  <div className="card-base p-5 bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="size-4 text-primary" aria-hidden="true" />
                      <p className="text-sm font-bold text-foreground">
                        Khám phá thêm
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                      Xem bảng xếp hạng và những bản nhạc phù hợp với gu nghe của
                      bạn.
                    </p>
                    <div className="flex flex-col gap-2">
                      <Button asChild size="sm" className="w-full rounded-xl font-semibold gap-1.5">
                        <Link to={`/${CLIENT_PATHS.FOR_ME}`}>
                          <Sparkles className="size-3.5" aria-hidden="true" />
                          Dành cho bạn
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm" className="w-full rounded-xl font-semibold gap-1.5 border-border/70">
                        <Link to={`/${CLIENT_PATHS.CHART_TOP}`}>
                          <TrendingUp className="size-3.5" aria-hidden="true" />
                          Xem bảng xếp hạng
                        </Link>
                      </Button>
                    </div>
                  </div>
                </aside>
              </motion.div>
            )}

            {/* ══ PLAYLISTS ═══════════════════════════════════════════ */}
            {activeTab === "playlists" && (
              <motion.div
                ref={playlistsRef}
                tabIndex={-1}
                key="playlists"
                {...TAB_TRANSITION}
                className="space-y-7"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-overline text-muted-foreground/60 mb-1">
                      Bộ sưu tập
                    </p>
                    <h2 className="text-display-lg font-display text-foreground">
                      Playlist của tôi
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" className="rounded-xl font-semibold border-border/70 gap-2">
                      <Link to={CLIENT_PATHS.PLAYLIST_IMPORT}>
                        <FileUp className="size-4" aria-hidden="true" />
                        Nhập danh sách
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      onClick={openCreatePlaylist}
                      className="rounded-xl font-bold shadow-brand gap-2 shrink-0"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      Tạo playlist
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
                  {isMyPlaylistsLoading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <PlaylistCardSkeleton key={i} />
                    ))
                  ) : (
                    <Suspense
                      fallback={Array.from({ length: 6 }).map((_, i) => (
                        <PlaylistCardSkeleton key={i} />
                      ))}
                    >
                      {!myPlaylistsNormalized.length ? (
                        <div className="col-span-full">
                          <MusicResult
                            variant="empty-playlists"
                            title="Chưa có playlist nào"
                            description="Tạo playlist đầu tiên để lưu trữ và chia sẻ gu âm nhạc của bạn."
                          />
                        </div>
                      ) : (
                        myPlaylistsNormalized.map((p: IPlaylist, i: number) => (
                          <motion.div
                            key={p._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.24,
                              ease: EASE_EXPO,
                              delay: Math.min(i * 0.03, 0.25),
                            }}
                          >
                            <PublicPlaylistCard playlist={p} />
                          </motion.div>
                        ))
                      )}
                    </Suspense>
                  )}
                </div>
              </motion.div>
            )}

            {/* ══ SHORTS ══════════════════════════════════════════════ */}
            {activeTab === "shorts" && (
              <motion.div key="shorts" {...TAB_TRANSITION}>
                <Suspense
                  fallback={
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="skeleton h-20 rounded-2xl" />
                      ))}
                    </div>
                  }
                >
                  <UserShortsTab />
                </Suspense>
              </motion.div>
            )}

            {/* ══ MASHUPS ═════════════════════════════════════════════ */}
            {activeTab === "mashups" && (
              <motion.div tabIndex={-1} key="mashups" {...TAB_TRANSITION} className="space-y-7">
                <Suspense
                  fallback={
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <CardSkeleton key={i} />
                      ))}
                    </div>
                  }
                >
                  <UserMashupsTab />
                </Suspense>
              </motion.div>
            )}

            {/* ══ FOLLOWED ARTISTS ════════════════════════════════════ */}
            {activeTab === "followed-artists" && (
              <motion.div
                ref={artistsRef}
                tabIndex={-1}
                key="followed-artists"
                {...TAB_TRANSITION}
                className="space-y-7"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-overline text-muted-foreground/60 mb-1">
                      Bộ sưu tập
                    </p>
                    <h2 className="text-display-lg font-display text-foreground">
                      Nghệ sĩ theo dõi
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
                  {isFollowedArtistsLoading ? (
                    <CardSkeleton count={APP_CONFIG.GRID_LIMIT} />
                  ) : (
                    <Suspense fallback={<CardSkeleton count={APP_CONFIG.GRID_LIMIT} />}>
                      {!followedArtistsList.length ? (
                        <div className="col-span-full">
                          <MusicResult
                            variant="empty-artists"
                            title="Chưa theo dõi nghệ sĩ nào"
                            description="Theo dõi nghệ sĩ yêu thích để cập nhật sản phẩm mới nhất."
                          />
                        </div>
                      ) : (
                        followedArtistsList.map((artist: IArtist, i: number) => (
                          <motion.div
                            key={artist._id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.24,
                              ease: EASE_EXPO,
                              delay: Math.min(i * 0.03, 0.25),
                            }}
                          >
                            <PublicArtistCard artist={artist} />
                          </motion.div>
                        ))
                      )}
                    </Suspense>
                  )}
                </div>
              </motion.div>
            )}

            {/* ══ LIBRARY ═════════════════════════════════════════════ */}
            {activeTab === "library" && (
              <motion.div
                ref={libraryRef}
                tabIndex={-1}
                key="library"
                {...TAB_TRANSITION}
                className="space-y-7"
              >
                <div>
                  <p className="text-overline text-muted-foreground/60 mb-1">
                    Thư viện
                  </p>
                  <h2 className="text-display-lg font-display text-foreground">
                    Bộ sưu tập của tôi
                  </h2>
                </div>

                <Tabs value={libraryTab} onValueChange={setLibraryTab}>
                  <TabsList className="bg-surface-1/80 rounded-xl p-1 h-auto mb-7 border border-border/60 inline-flex flex-wrap gap-1">
                    {[
                      {
                        value: "liked_tracks",
                        label: "Bài hát",
                        icon: Heart,
                        count: tabCounts.likedTracks,
                      },
                      {
                        value: "liked_albums",
                        label: "Album",
                        icon: Disc,
                        count: tabCounts.likedAlbums,
                      },
                      {
                        value: "liked_playlists",
                        label: "Playlist",
                        icon: ListMusic,
                        count: tabCounts.likedPlaylists,
                      },
                    ].map(({ value, label, icon: Icon, count }) => (
                      <TabsTrigger
                        key={value}
                        value={value}
                        className={cn(
                          "rounded-lg flex items-center gap-1.5 px-4 py-2 text-xs font-semibold",
                          "transition-all duration-200",
                          "data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-raised",
                          "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                        {label}
                        {count > 0 && (
                          <span className="text-[10px] font-mono tabular-nums font-bold opacity-75">
                            ({count})
                          </span>
                        )}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  <TabsContent value="liked_tracks" className="mt-0">
                    <Suspense
                      fallback={
                        <div className="h-44">
                          <div className="skeleton rounded-xl h-full" />
                        </div>
                      }
                    >
                      <FavouriteTrackList />
                    </Suspense>
                  </TabsContent>

                  <TabsContent value="liked_albums" className="mt-0">
                    {!dashboard?.library?.albums?.length ? (
                      <MusicResult
                        variant="empty-albums"
                        title="Chưa có album đã lưu"
                        description="Album bạn lưu sẽ xuất hiện ở đây."
                      />
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {dashboard.library.albums.map((album: IAlbum) => (
                          <PublicAlbumCard key={album._id} album={album} />
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="liked_playlists" className="mt-0">
                    {!dashboard?.library?.playlists?.length ? (
                      <MusicResult
                        variant="empty-playlists"
                        title="Chưa có playlist đã lưu"
                        description="Playlist bạn lưu sẽ xuất hiện ở đây."
                      />
                    ) : (
                      <Suspense
                        fallback={
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {Array.from({
                              length: Math.min(dashboard.library.playlists.length, 6),
                            }).map((_, i) => (
                              <PlaylistCardSkeleton key={i} />
                            ))}
                          </div>
                        }
                      >
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                          {dashboard.library.playlists.map((playlist: IPlaylist) => (
                            <PublicPlaylistCard key={playlist._id} playlist={playlist} />
                          ))}
                        </div>
                      </Suspense>
                    )}
                  </TabsContent>
                </Tabs>
              </motion.div>
            )}
          </div>
        </Tabs>
      </div>

      <UserPlaylistModal
        isOpen={isCreatePlaylistOpen}
        onClose={closeCreatePlaylist}
      />
      <EditProfileModal
        open={isEditProfileOpen}
        onOpenChange={setIsEditProfileOpen}
      />
    </div>
  );
};

export default ProfilePage;
