import React, {
  useMemo,
  useCallback,
  useRef,
  useEffect,
  memo,
  lazy,
  Suspense,
  useState,
  type FC,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BadgeCheck,
  Globe,
  Instagram,
  Youtube,
  Twitter,
  Music2,
  Disc3,
  TrendingUp,
  MapPin,
  ChevronRight,
  Info,
  Facebook,
  Mic2,
  Camera,
  ChevronLeft,
  Users,
  X,
  Maximize2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArtistAvatar } from "./components/ArtistAvatar";
import {
  ArtistActionBar,
  type ArtistActionBarProps,
} from "./components/ArtistActionBar";
import PublicAlbumCard from "@/features/album/components/PublicAlbumCard";

// ─── Lazy imports ─────────────────────────────────────────────────────────────

const TrackList = lazy(() =>
  import("@/features/track/components/TrackList").then((m) => ({
    default: m.TrackList,
  })),
);

import {
  useArtistDetail,
  useArtistTracksInfinite,
} from "@/features/artist/hooks/useArtistsQuery";

import { useSyncInteractions } from "@/features/interaction/hooks/useSyncInteractions";
import { useArtistPlayback } from "@/features/player/hooks/useArtistPlayback";
import { buildPalette, calibrateAccentForSurface } from "@/utils/color";
import { useScrollY } from "@/hooks/useScrollY";
import { useTheme } from "@/hooks/useTheme";
import MusicResult from "@/components/ui/Result";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { formatListeners } from "@/utils/track-helper";
import { WaveformLoader } from "@/components/ui/MusicLoadingEffects";
import { APP_CONFIG, SP_GENTLE, SP_HERO, SP_SNAPPY } from "@/config/constants";
import { useContextSheet } from "@/app/provider/SheetProvider";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { WaveformBars } from "@/components/MusicVisualizer";
import { useTitleStyle } from "@/hooks/useTitleStyle";
import { useSmartBack } from "@/hooks/useSmartBack";
import type { QueueSourceType } from "@/features/player/slice/playerSlice";
import {
  Artistdetailskeleton,
  IArtist,
  IArtistDetail,
} from "@/features/artist";
import { ITrack } from "@/features/track";
import { IAlbum } from "@/features/album";
import { acquireScrollLock } from "@/utils/scrollLock";

// ─── Constants ─────────────────────────────────────────────────────────────────

const FADE_UP = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface ArtistDetailPageProps {
  variant?: "page" | "embedded";
  slugOverride?: string;
  onClose?: () => void;
}

type PaletteType = ReturnType<typeof buildPalette>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isUnusableThemeColor(color?: string): boolean {
  const c = color?.trim().toLowerCase();
  return !c || c === "#fff" || c === "#ffffff";
}

function getCSSVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

// ─── SectionHeader ─────────────────────────────────────────────────────────────

const SectionHeader = memo<{
  label: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
}>(({ label, icon, action, compact }) => (
  <div className="flex items-center justify-between px-0.5 mb-4">
    <h2
      className={cn(
        "font-display font-black tracking-tight flex items-center gap-2.5 uppercase text-foreground",
        compact ? "text-sm" : "text-xl sm:text-2xl",
      )}
    >
      {icon}
      {label}
    </h2>
    {action && <div className="shrink-0">{action}</div>}
  </div>
));
SectionHeader.displayName = "SectionHeader";

// ─── Gallery Lightbox ──────────────────────────────────────────────────────────

const GalleryLightbox: FC<{
  images: string[];
  index: number;
  artistName: string;
  onClose: () => void;
  onSelect: (index: number) => void;
}> = ({ images, index, artistName, onClose, onSelect }) => {
  const total = images.length;

  useEffect(() => {
    const release = acquireScrollLock("artist-gallery-lightbox", {
      compensateScrollbar: true,
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") onSelect((index - 1 + total) % total);
      else if (e.key === "ArrowRight") onSelect((index + 1) % total);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      release();
      document.removeEventListener("keydown", onKey);
    };
  }, [index, total, onClose, onSelect]);

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Xem ảnh ${index + 1} của ${artistName}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-media-bg/92 backdrop-blur-md p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="absolute top-4 left-4 right-4 flex items-center justify-between text-media-fg"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-xs font-mono tabular-nums font-bold px-3 py-1.5 rounded-full bg-media-surface/80 border border-media-border/20">
          {index + 1} / {total}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng trình xem ảnh"
          className="size-10 rounded-full flex items-center justify-center bg-media-surface/80 border border-media-border/20 text-media-fg hover:bg-media-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {total > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect((index - 1 + total) % total);
          }}
          aria-label="Ảnh trước"
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 size-11 rounded-full flex items-center justify-center bg-media-surface/80 border border-media-border/20 text-media-fg hover:bg-media-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
      )}

      <motion.img
        key={images[index] + index}
        src={images[index]}
        alt={`${artistName} ảnh ${index + 1}`}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="max-h-[82vh] max-w-[90vw] rounded-2xl object-contain shadow-floating select-none"
        onClick={(e) => e.stopPropagation()}
      />

      {total > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect((index + 1) % total);
          }}
          aria-label="Ảnh tiếp theo"
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 size-11 rounded-full flex items-center justify-center bg-media-surface/80 border border-media-border/20 text-media-fg hover:bg-media-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      )}
    </motion.div>,
    document.body,
  );
};

// ─── DraggableImageGallery ──────────────────────────────────────────────────────

const DraggableImageGallery = memo<{ images: string[]; artistName: string }>(
  ({ images, artistName }) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef({
      active: false,
      moved: false,
      startX: 0,
      scrollLeft: 0,
    });
    const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

    const onMouseDown = useCallback((e: React.MouseEvent) => {
      const el = scrollRef.current;
      if (!el) return;
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.pageX - el.offsetLeft,
        scrollLeft: el.scrollLeft,
      };
    }, []);

    const onMouseMove = useCallback((e: React.MouseEvent) => {
      const { active, startX, scrollLeft } = dragRef.current;
      if (!active || !scrollRef.current) return;
      const delta = e.pageX - scrollRef.current.offsetLeft - startX;
      if (Math.abs(delta) > 6) dragRef.current.moved = true;
      e.preventDefault();
      scrollRef.current.scrollLeft = scrollLeft - delta * 1.6;
    }, []);

    const stopDrag = useCallback(() => {
      dragRef.current.active = false;
    }, []);

    const scrollByDir = useCallback((dir: -1 | 1) => {
      const el = scrollRef.current;
      if (!el) return;
      el.scrollBy({
        left: dir * Math.max(320, el.clientWidth * 0.72),
        behavior: "smooth",
      });
    }, []);

    return (
      <div className="relative group/gallery">
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollByDir(-1)}
              aria-label="Cuộn thư viện sang trái"
              className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 size-9 rounded-full items-center justify-center bg-card/90 backdrop-blur-md border border-border/60 shadow-floating text-foreground opacity-0 group-hover/gallery:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDir(1)}
              aria-label="Cuộn thư viện sang phải"
              className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 size-9 rounded-full items-center justify-center bg-card/90 backdrop-blur-md border border-border/60 shadow-floating text-foreground opacity-0 group-hover/gallery:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </>
        )}

        <div
          ref={scrollRef}
          role="list"
          aria-label={`Thư viện ảnh của ${artistName}`}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={stopDrag}
          onMouseLeave={stopDrag}
          className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:-mx-0 sm:px-0 no-scrollbar cursor-grab snap-x snap-mandatory scroll-smooth active:cursor-grabbing"
        >
          {images.map((img, idx) => (
            <button
              key={img + idx}
              type="button"
              role="listitem"
              onClick={() => {
                if (!dragRef.current.moved) setLightboxIdx(idx);
              }}
              aria-label={`Mở ảnh ${idx + 1} của ${artistName}`}
              className="shrink-0 snap-center rounded-2xl overflow-hidden aspect-[16/10] w-[82vw] sm:w-[360px] md:w-[440px] border border-border/60 bg-surface-2 shadow-raised group select-none relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <img
                src={img}
                alt={`${artistName} ảnh ${idx + 1}`}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04] pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-media-bg/0 group-hover:bg-media-bg/20 transition-colors duration-300 pointer-events-none flex items-center justify-center"
              >
                <span className="size-10 rounded-full bg-media-bg/65 border border-media-border/25 text-media-fg flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200">
                  <Maximize2 className="size-4" />
                </span>
              </div>
            </button>
          ))}
          <div className="shrink-0 w-4 sm:hidden" aria-hidden="true" />
        </div>

        <AnimatePresence>
          {lightboxIdx !== null && (
            <GalleryLightbox
              images={images}
              index={lightboxIdx}
              artistName={artistName}
              onClose={() => setLightboxIdx(null)}
              onSelect={setLightboxIdx}
            />
          )}
        </AnimatePresence>
      </div>
    );
  },
);
DraggableImageGallery.displayName = "DraggableImageGallery";

// ─── SocialLink ────────────────────────────────────────────────────────────────

const SocialLink = memo<{
  icon: React.ReactNode;
  label: string;
  href?: string;
  iconClassName?: string;
  iconColor?: string;
}>(({ icon, label, href, iconClassName, iconColor }) => {
  if (!href?.trim()) return null;
  const safeHref = /^https?:\/\//i.test(href.trim())
    ? href.trim()
    : `https://${href.trim()}`;
  return (
    <a
      href={safeHref}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-center sm:justify-start gap-3 h-11 rounded-2xl bg-card border border-border/60 px-4 shadow-raised hover:border-primary/35 hover:bg-surface-1 hover:-translate-y-0.5 hover:shadow-floating transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Mở ${label}`}
    >
      <span
        className={cn(
          "shrink-0 transition-transform duration-150 group-hover:scale-110",
          iconClassName,
        )}
        style={iconColor ? { color: iconColor } : undefined}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground group-hover:text-foreground transition-colors truncate">
        {label}
      </span>
    </a>
  );
});
SocialLink.displayName = "SocialLink";

// ─── PlayingPill ───────────────────────────────────────────────────────────────

const PlayingPill: FC<{
  isPlaying: boolean;
  palette: PaletteType;
  accentTextColor: string;
}> = memo(({ isPlaying, palette, accentTextColor }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.88, y: 4 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.88, y: 4 }}
    transition={SP_SNAPPY}
    className="flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md bg-card/75 shadow-raised"
    style={{
      borderColor: palette.r(0.35),
    }}
  >
    <WaveformBars color={accentTextColor} active={isPlaying} />
    <span
      className="text-[10px] font-black uppercase tracking-widest"
      style={{ color: accentTextColor }}
    >
      {isPlaying ? "Đang phát" : "Đã tạm dừng"}
    </span>
  </motion.div>
));
PlayingPill.displayName = "PlayingPill";

// ─── HeroCoverImage ────────────────────────────────────────────────────────────

const HeroCoverImage: FC<{ src: string; isDark: boolean }> = memo(
  ({ src, isDark }) => {
    const [loaded, setLoaded] = useState(false);

    return (
      <>
        {/* Blurred placeholder */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-cover bg-center z-0 pointer-events-none scale-105 blur-xl transition-opacity duration-700",
            loaded ? "opacity-0" : "opacity-100",
          )}
          style={{ backgroundImage: `url(${src})` }}
        />
        {/* Full image */}
        <img
          src={src}
          alt=""
          aria-hidden="true"
          onLoad={() => setLoaded(true)}
          className={cn(
            "absolute inset-0 size-full object-cover z-0 pointer-events-none transition-all duration-[5000ms] ease-out group-hover/hero:scale-105",
            loaded ? "opacity-100 blur-0" : "opacity-0 blur-xl",
            isDark ? "mix-blend-overlay" : "",
          )}
          style={{
            opacity: loaded ? (isDark ? 0.34 : 0.72) : 0,
            filter: !isDark ? "saturate(1.06) brightness(0.98)" : undefined,
          }}
        />
      </>
    );
  },
);
HeroCoverImage.displayName = "HeroCoverImage";

// ─── BiographyCard ────────────────────────────────────────────────────────────

const BiographyCard: FC<{
  artist: IArtist;
  palette: PaletteType;
}> = memo(({ artist }) => {
  const initial = (artist.name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <section
      aria-label="Tiểu sử nghệ sĩ"
      className="bg-card/85 backdrop-blur-md rounded-2xl p-6 border border-border/60 shadow-raised overflow-hidden"
    >
      <h3 className="font-display font-bold text-base uppercase tracking-wider mb-5 flex items-center gap-2.5 text-foreground">
        <Info className="size-4 text-primary shrink-0" aria-hidden="true" />
        Tiểu sử
      </h3>

      <div className="flex items-center gap-3 mb-5 pb-5 border-b border-border/50">
        <Avatar className="size-14 rounded-2xl border border-border/60 shadow-raised shrink-0">
          <AvatarImage
            src={artist.avatar}
            alt={artist.name}
            className="object-cover"
          />
          <AvatarFallback className="rounded-2xl bg-primary/15 text-primary font-display font-black text-lg">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="font-display font-bold text-sm text-foreground truncate tracking-tight">
            {artist.name}
          </p>
          <Badge
            variant="secondary"
            className="mt-1 text-[9px] font-bold uppercase tracking-widest bg-primary/10 text-primary border border-primary/20 px-2 py-0.5"
          >
            Hồ sơ chính thức
          </Badge>
        </div>
      </div>

      {artist.bio ? (
        <p className="text-[13px] sm:text-sm text-muted-foreground leading-[1.85] font-medium line-clamp-[14] border-l-2 border-primary/35 pl-3.5">
          {artist.bio}
        </p>
      ) : (
        <div className="py-8 text-center bg-surface-1/70 rounded-2xl border border-dashed border-border/60">
          <Mic2
            className="size-7 text-muted-foreground/35 mx-auto mb-2.5"
            aria-hidden="true"
          />
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            Tiểu sử đang cập nhật
          </p>
        </div>
      )}

      {artist.aliases && artist.aliases.length > 0 && (
        <div className="mt-5 pt-4 border-t border-border/50 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Tên gọi khác
          </p>
          <div className="flex flex-wrap gap-1.5">
            {artist.aliases.map((alias) => (
              <span
                key={alias}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-2 border border-border/60 text-foreground/85"
              >
                {alias}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
});
BiographyCard.displayName = "BiographyCard";

// ─── SocialLinksSection ────────────────────────────────────────────────────────

const SocialLinksSection: FC<{
  socialLinks: IArtist["socialLinks"];
  accentTextColor: string;
}> = memo(({ socialLinks, accentTextColor }) => {
  if (!socialLinks || !Object.values(socialLinks).some(Boolean)) return null;
  return (
    <section aria-label="Liên kết mạng xã hội" className="space-y-3">
      <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2 px-1">
        <span
          className="inline-block w-4 h-0.5 rounded-full"
          style={{ backgroundColor: accentTextColor }}
          aria-hidden="true"
        />
        Mạng xã hội
      </h3>
      <div className="grid grid-cols-2 gap-2">
        <SocialLink
          icon={<Instagram size={18} />}
          label="Instagram"
          href={socialLinks.instagram}
          iconClassName="text-primary"
        />
        <SocialLink
          icon={<Facebook size={18} />}
          label="Facebook"
          href={socialLinks.facebook}
          iconClassName="text-info"
        />
        <SocialLink
          icon={<Youtube size={18} />}
          label="YouTube"
          href={socialLinks.youtube}
          iconClassName="text-destructive"
        />
        <SocialLink
          icon={<Twitter size={18} />}
          label="Twitter (X)"
          href={socialLinks.twitter}
          iconClassName="text-info"
        />
        <SocialLink
          icon={<Music2 size={18} />}
          label="Spotify"
          href={socialLinks.spotify}
          iconClassName="text-success"
        />
        <SocialLink
          icon={<Globe size={18} />}
          label="Website"
          href={socialLinks.website}
          iconColor={accentTextColor}
        />
      </div>
    </section>
  );
});
SocialLinksSection.displayName = "SocialLinksSection";

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

const ArtistDetailPage: FC<ArtistDetailPageProps> = ({
  variant = "page",
  slugOverride,
  onClose,
}) => {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = slugOverride ?? paramSlug ?? "";
  const isEmbedded = variant === "embedded";
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showAllAlbums, setShowAllAlbums] = useState(false);

  useEffect(() => {
    setShowAllAlbums(false);
  }, [slug]);

  // ── Scroll ────────────────────────────────────────────────────────────────
  const scrollY = useScrollY(scrollRef, !isEmbedded);
  const isScrolled = scrollY > (isEmbedded ? 150 : 340);

  // ── Data ──────────────────────────────────────────────────────────────────
  const {
    data: artist,
    isLoading,
    isError,
    error,
    refetch,
  } = useArtistDetail(slug);

  const albums = artist?.albums ?? [];

  const {
    data: tracksData,
    isLoading: isLoadingTracks,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: tracksError,
    refetch: refetchTracks,
  } = useArtistTracksInfinite(artist?._id);

  const {
    togglePlayArtist,
    shuffleArtist,
    isThisArtistActive,
    isThisArtistPlaying,
    isFetching: isPlaybackFetching,
  } = useArtistPlayback(artist);

  // ── Derived state ─────────────────────────────────────────────────────────
  const allTracks = useMemo(
    () => tracksData?.allTracks ?? ([] as ITrack[]),
    [tracksData?.allTracks],
  );
  const totalItems = artist?.trackIds.length ?? tracksData?.totalItems ?? 0;

  const artistIds = useMemo(
    () => (artist?._id ? [artist._id] : []),
    [artist?._id],
  );
  useSyncInteractions(artistIds, "follow", "artist", !!artist?._id);

  // ── Palette & accessible accent ───────────────────────────────────────────
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const palette = useMemo(() => {
    const raw = isUnusableThemeColor(artist?.themeColor)
      ? getCSSVar("--primary", "258 90% 56%")
      : artist!.themeColor;
    return buildPalette(raw);
  }, [artist?.themeColor]);

  const accentTextColor = useMemo(
    () =>
      calibrateAccentForSurface(palette.hex, isDark ? "dark" : "light", {
        fallback: "hsl(var(--primary))",
      }),
    [palette.hex, isDark],
  );

  // ── Memoized styles ───────────────────────────────────────────────────────
  const accentBg = useMemo<CSSProperties>(
    () => ({ backgroundColor: palette.hex }),
    [palette.hex],
  );
  const accentColor = useMemo<CSSProperties>(
    () => ({ color: accentTextColor }),
    [accentTextColor],
  );

  // ── Prefetch lazy chunk ───────────────────────────────────────────────────
  useEffect(() => {
    void import("@/features/track/components/TrackList");
  }, []);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleBack = useSmartBack();
  const { className: titleCls } = useTitleStyle(artist?.name ?? "");
  const { openArtistSheet } = useContextSheet();
  const handleMoreOptions = useCallback(
    (a: IArtistDetail) => openArtistSheet(a),
    [openArtistSheet],
  );

  // ── Shared props ──────────────────────────────────────────────────────────
  const sharedActionBarProps = useMemo<ArtistActionBarProps>(
    () => ({
      artist: artist!,
      handleMoreOptions,
      palette,
      isLoadingPlay: isPlaybackFetching,
      isLoadingShuffle: isPlaybackFetching,
      isPlaying: isThisArtistPlaying,
      hasTracks: totalItems > 0,
      onPlay: togglePlayArtist,
      onShuffle: shuffleArtist,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      artist?._id,
      isPlaybackFetching,
      isThisArtistPlaying,
      totalItems,
      togglePlayArtist,
      shuffleArtist,
      handleMoreOptions,
      palette,
    ],
  );

  const trackListProps = useMemo(
    () => ({
      allTrackIds: artist?.trackIds,
      tracks: allTracks,
      totalItems,
      isLoading: isLoadingTracks,
      error: tracksError as Error | null,
      isFetchingNextPage,
      hasNextPage: hasNextPage ?? false,
      onFetchNextPage: fetchNextPage,
      onRetry: refetchTracks,
      source: {
        id: artist?._id ?? "",
        type: "artist" as QueueSourceType,
        title: artist?.name,
        url: `/artists/${artist?.slug}`,
      },
    }),
    [
      artist?.trackIds,
      allTracks,
      totalItems,
      isLoadingTracks,
      tracksError,
      isFetchingNextPage,
      hasNextPage,
      fetchNextPage,
      refetchTracks,
      artist?._id,
      artist?.name,
      artist?.slug,
    ],
  );

  const isOnline = useOnlineStatus();

  // ── Early returns ──────────────────────────────────────────────────────────
  if (!isOnline) {
    return (
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
        <MusicResult
          variant="error-network"
          onRetry={refetch}
          onBack={handleBack}
        />
      </div>
    );
  }

  if (isLoading && !artist) {
    return <Artistdetailskeleton variant={variant} />;
  }

  if (isError || !artist) {
    return (
      <div className="section-container space-y-6 sm:space-y-8 pt-4 pb-4">
        <QueryErrorResult error={error} missing={!artist} onRetry={refetch} />
      </div>
    );
  }

  const artistInitial =
    (artist.name || "?").trim().charAt(0).toUpperCase() || "?";
  const visibleAlbums = showAllAlbums ? albums : albums.slice(0, 4);

  // ─────────────────────────────────────────────────────────────────────────
  // EMBEDDED VARIANT
  // ─────────────────────────────────────────────────────────────────────────

  if (isEmbedded) {
    return (
      <div
        ref={scrollRef}
        className="relative flex flex-col h-full overflow-y-auto bg-background text-foreground scrollbar-thin"
        role="region"
        aria-label={`Nghệ sĩ: ${artist.name}`}
      >
        {/* Color wash strip */}
        <div
          aria-hidden="true"
          className="sticky top-0 h-[200px] shrink-0 pointer-events-none z-0"
          style={{ background: palette.heroGradient }}
        />

        <div className="relative z-10 -mt-[200px] px-4 pb-10">
          {/* Close button */}
          {onClose && (
            <div className="pt-4 pb-3">
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1.5 text-sm font-bold text-foreground/70 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg px-2 py-1"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Đóng
              </button>
            </div>
          )}

          {/* Avatar + meta */}
          <motion.div
            className="flex items-end gap-4 pt-4 pb-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SP_GENTLE}
          >
            <ArtistAvatar
              src={artist.avatar}
              name={artist.name}
              palette={palette}
              size="sm"
            />
            <div className="flex-1 min-w-0 pb-1">
              {artist.isVerified && (
                <div className="flex items-center gap-1 mb-1">
                  <BadgeCheck
                    className="size-3.5 fill-info text-background"
                    aria-hidden="true"
                  />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-info">
                    Xác thực
                  </span>
                </div>
              )}
              <h2 className="font-display text-2xl font-black tracking-tight leading-tight truncate text-foreground">
                {artist.name}
              </h2>
              {artist.monthlyListeners > 0 && (
                <p className="text-xs font-mono tabular-nums font-medium text-muted-foreground mt-0.5">
                  {formatListeners(artist.monthlyListeners)} người nghe / tháng
                </p>
              )}

              <AnimatePresence>
                {isThisArtistPlaying && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="flex items-center gap-1.5 mt-1.5"
                  >
                    <WaveformBars
                      color={accentTextColor}
                      active={isThisArtistPlaying}
                    />
                    <span
                      className="text-[9px] font-bold uppercase tracking-widest"
                      style={accentColor}
                    >
                      Đang phát
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <div className="mb-5">
            <ArtistActionBar {...sharedActionBarProps} density="full" />
          </div>

          {/* Top tracks */}
          {totalItems > 0 && (
            <div className="mt-7">
              <SectionHeader
                label="Phổ biến"
                icon={
                  <TrendingUp
                    className="size-3.5 text-primary"
                    aria-hidden="true"
                  />
                }
                compact
              />
              <Suspense fallback={<WaveformLoader />}>
                <TrackList
                  {...trackListProps}
                  maxHeight={500}
                  moodColor={palette.hslChannels}
                  skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
                  staggerAnimation={false}
                />
              </Suspense>
            </div>
          )}

          {/* Albums */}
          <div className="mt-8">
            <SectionHeader
              label="Đĩa nhạc"
              icon={
                <Disc3 className="size-3.5 text-primary" aria-hidden="true" />
              }
              compact
            />
            {albums.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {albums.slice(0, 4).map((album: IAlbum) => (
                  <PublicAlbumCard key={album._id} album={album} />
                ))}
              </div>
            ) : (
              <MusicResult
                variant="empty-albums"
                description="Nghệ sĩ chưa có đĩa nhạc nào"
              />
            )}
          </div>

          {/* Bio snippet */}
          {artist.bio && (
            <div className="mt-7 p-4 rounded-2xl bg-card/80 border border-border/60 shadow-raised">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary" aria-hidden="true" />{" "}
                Tiểu sử
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4 font-medium">
                {artist.bio}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PAGE VARIANT
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <main className="relative min-h-screen bg-background text-foreground overflow-x-clip pb-32 selection:bg-primary/20 animate-in fade-in duration-700">
      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section
        aria-label="Thông tin nghệ sĩ"
        className="relative w-full min-h-[440px] sm:min-h-[500px] md:min-h-[580px] flex flex-col justify-end overflow-hidden shrink-0 group/hero"
      >
        {/* Color wash */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 pointer-events-none transition-colors duration-1000"
          style={{ background: palette.heroGradient }}
        />

        {/* Cover image with blur-up */}
        {artist.coverImage && (
          <HeroCoverImage src={artist.coverImage} isDark={isDark} />
        )}

        {/* Bottom fade */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent z-0 pointer-events-none"
        />

        {/* Back button */}
        <div className="absolute top-5 left-4 sm:left-6 lg:left-8 z-20">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground bg-card/75 hover:bg-card border border-border/60 shadow-raised backdrop-blur-md transition-colors px-3.5 py-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Quay lại
          </button>
        </div>

        {/* Hero content */}
        <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14 mt-20">
          <motion.div
            className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10 text-center md:text-left"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            {/* Avatar */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SP_HERO, delay: 0.08 }}
            >
              <ArtistAvatar
                src={artist.avatar}
                name={artist.name}
                palette={palette}
                isPlaying={isThisArtistPlaying}
                size="lg"
              />
            </motion.div>

            {/* Name + meta */}
            <motion.div
              className="flex flex-col items-center md:items-start gap-3 sm:gap-4 flex-1 min-w-0 pb-1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SP_HERO, delay: 0.14 }}
            >
              {artist.isVerified && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card/80 backdrop-blur-md border border-border/60 shadow-raised text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">
                  <BadgeCheck
                    className="size-3.5 sm:size-4 fill-info text-background"
                    aria-hidden="true"
                  />
                  Nghệ sĩ xác thực
                </div>
              )}

              <h1
                className={cn(
                  "font-display font-black tracking-tight leading-[0.92] drop-shadow-xl text-foreground w-full",
                  titleCls,
                )}
              >
                {artist.name}
              </h1>

              {/* Stats pills */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-2.5 mt-1">
                {artist.monthlyListeners > 0 && (
                  <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised text-[12px] sm:text-[13px] font-bold text-foreground">
                    <TrendingUp
                      className="size-3.5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums">
                      {formatListeners(artist.monthlyListeners)}
                      <span className="font-sans text-muted-foreground font-medium ml-1.5 text-[11px]">
                        người nghe/tháng
                      </span>
                    </span>
                  </div>
                )}
                {artist.totalFollowers > 0 && (
                  <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised text-[12px] sm:text-[13px] font-bold text-foreground">
                    <Users
                      className="size-3.5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums">
                      {formatListeners(artist.totalFollowers)}
                      <span className="font-sans text-muted-foreground font-medium ml-1.5 text-[11px]">
                        theo dõi
                      </span>
                    </span>
                  </div>
                )}
                {(totalItems > 0 || artist.totalTracks > 0) && (
                  <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised text-[12px] sm:text-[13px] font-bold text-foreground">
                    <Music2
                      className="size-3.5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums">
                      {totalItems || artist.totalTracks}
                      <span className="font-sans text-muted-foreground font-medium ml-1.5 text-[11px]">
                        bài hát
                      </span>
                    </span>
                  </div>
                )}
                {artist.nationality && (
                  <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-card/75 backdrop-blur-md border border-border/60 shadow-raised text-[12px] font-bold text-foreground/90">
                    <MapPin
                      className="size-3.5 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    {artist.nationality}
                  </div>
                )}
              </div>

              {/* Playing pill */}
              <AnimatePresence>
                {isThisArtistActive && (
                  <PlayingPill
                    isPlaying={isThisArtistPlaying}
                    palette={palette}
                    accentTextColor={accentTextColor}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── Sticky Action Bar ────────────────────────────────────────────────── */}
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={cn(
            "sticky z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-8",
            "flex flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0",
            "transition-[background,box-shadow,border-color] duration-300",
            "top-[var(--navbar-height,64px)]",
            "shadow-brand-dynamic",
            isScrolled
              ? "bg-background/88 backdrop-blur-2xl border-b border-border/60 shadow-raised"
              : "bg-transparent border-b border-transparent",
          )}
          style={
            {
              "--local-shadow-color": palette.hslChannels || "var(--primary)",
            } as CSSProperties
          }
        >
          <ArtistActionBar {...sharedActionBarProps} density="full" />

          {/* Scrolled identity badge */}
          <AnimatePresence>
            {isScrolled && (
              <motion.div
                className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0 overflow-hidden pointer-events-none select-none"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={SP_GENTLE}
                aria-hidden="true"
              >
                <AnimatePresence>
                  {isThisArtistPlaying && (
                    <span className="hidden sm:flex shrink-0">
                      <WaveformBars
                        color={accentTextColor}
                        active={isThisArtistPlaying}
                      />
                    </span>
                  )}
                </AnimatePresence>

                <span className="text-sm font-display font-bold text-foreground/85 truncate min-w-0 max-w-[180px] lg:max-w-[260px] hidden md:block">
                  {artist.name}
                </span>

                <Avatar
                  className={cn(
                    "size-9 sm:size-10 rounded-full border shrink-0 transition-all duration-300",
                    isThisArtistPlaying
                      ? "border-transparent"
                      : "border-border/60",
                  )}
                  style={
                    isThisArtistPlaying
                      ? { boxShadow: `0 0 0 2px ${palette.r(0.7)}` }
                      : undefined
                  }
                >
                  <AvatarImage
                    src={artist.avatar}
                    alt={artist.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">
                    {artistInitial}
                  </AvatarFallback>
                </Avatar>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Main Content ─────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 mt-8 md:mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-14 xl:gap-20">
          {/* Left column */}
          <div className="lg:col-span-8 space-y-16">
            {/* Top tracks */}
            <motion.section
              aria-label="Bài hát phổ biến"
              {...FADE_UP}
              transition={{ ...SP_GENTLE, delay: 0.18 }}
            >
              <SectionHeader
                label="Phổ biến"
                icon={
                  <TrendingUp
                    className="size-[18px] text-primary"
                    aria-hidden="true"
                  />
                }
              />
              <Suspense fallback={<WaveformLoader />}>
                <TrackList
                  {...trackListProps}
                  maxHeight={500}
                  moodColor={palette.hslChannels}
                  skeletonCount={APP_CONFIG.PAGINATION_LIMIT}
                  staggerAnimation
                />
              </Suspense>
            </motion.section>

            {/* Photo gallery */}
            {artist.images?.length > 0 && (
              <motion.section
                aria-label="Thư viện ảnh"
                {...FADE_UP}
                transition={{ ...SP_GENTLE, delay: 0.22 }}
              >
                <SectionHeader
                  label="Thư viện ảnh"
                  icon={
                    <Camera
                      className="size-[18px] text-primary"
                      aria-hidden="true"
                    />
                  }
                />
                <DraggableImageGallery
                  images={artist.images}
                  artistName={artist.name}
                />
              </motion.section>
            )}

            {/* Discography */}
            <motion.section
              aria-label="Đĩa nhạc"
              {...FADE_UP}
              transition={{ ...SP_GENTLE, delay: 0.26 }}
            >
              <SectionHeader
                label="Đĩa nhạc"
                icon={
                  <Disc3
                    className="size-[18px] text-primary"
                    aria-hidden="true"
                  />
                }
                action={
                  albums.length > 4 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllAlbums((prev) => !prev)}
                      className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full px-3 py-1 bg-surface-1 border border-border/60"
                    >
                      {showAllAlbums
                        ? "Thu gọn"
                        : `Xem tất cả (${albums.length})`}
                      <ChevronRight
                        className={cn(
                          "size-3.5 transition-transform",
                          showAllAlbums && "rotate-90",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  ) : undefined
                }
              />
              {albums.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-9">
                  {visibleAlbums.map((album: IAlbum) => (
                    <PublicAlbumCard key={album._id} album={album} />
                  ))}
                </div>
              ) : (
                <MusicResult
                  variant="empty-albums"
                  description="Nghệ sĩ chưa có đĩa nhạc nào"
                />
              )}
            </motion.section>
          </div>

          {/* Right column — sticky sidebar */}
          <motion.aside
            className="lg:col-span-4"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SP_GENTLE, delay: 0.3 }}
          >
            <div className="sticky top-[calc(var(--navbar-height,64px)+4.5rem)] space-y-8">
              {/* Ambient glow */}
              <div
                aria-hidden="true"
                className="absolute -top-12 -right-8 w-[110%] aspect-square rounded-full blur-[100px] opacity-10 pointer-events-none -z-10"
                style={accentBg}
              />

              <BiographyCard artist={artist} palette={palette} />
              <SocialLinksSection
                socialLinks={artist.socialLinks}
                accentTextColor={accentTextColor}
              />
            </div>
          </motion.aside>
        </div>
      </div>
    </main>
  );
};

export default ArtistDetailPage;
