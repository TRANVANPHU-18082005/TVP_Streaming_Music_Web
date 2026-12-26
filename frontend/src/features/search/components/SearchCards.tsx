import React from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import {
  fadeUp,
  SearchAlbum,
  SearchArtist,
  SearchGenre,
  SearchPlaylist,
  SPRING_MEDIUM,
} from "@/features/search";

// ─────────────────────────────────────────────────────────────────────────────
// SECTION HEADER
// ─────────────────────────────────────────────────────────────────────────────

interface SectionHeaderProps {
  title: string;
  count?: number;
  showMore?: boolean;
  onMore?: () => void;
}

export const SectionHeader = ({
  title,
  count,
  showMore,
  onMore,
}: SectionHeaderProps) => (
  <div className="flex items-center justify-between gap-3 mb-4">
    <div className="flex items-center gap-2">
      <h2 className="text-overline text-muted-foreground">{title}</h2>
      {typeof count === "number" && count > 0 && (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums font-bold bg-surface-2 text-muted-foreground border border-border/60">
          {count}
        </span>
      )}
    </div>
    {showMore && (
      <motion.button
        type="button"
        onClick={onMore}
        whileHover={{ x: 2 }}
        transition={SPRING_MEDIUM}
        className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground hover:text-primary transition-colors"
      >
        Xem tất cả <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </motion.button>
    )}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// ARTIST CARD
// ─────────────────────────────────────────────────────────────────────────────

interface SearchArtistCardProps {
  artist: SearchArtist;
  onClick: (e: React.MouseEvent) => void;
}

export const SearchArtistCard = React.memo(
  ({ artist, onClick }: SearchArtistCardProps) => (
    <motion.button
      type="button"
      onClick={onClick}
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={SPRING_MEDIUM}
      className={cn(
        "group relative flex flex-col gap-3 p-3.5 rounded-2xl text-center w-full",
        "bg-card/70 border border-border/50 hover:bg-card hover:border-primary/35",
        "shadow-xs hover:shadow-raised transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <div className="relative aspect-square w-full rounded-full overflow-hidden shadow-card ring-1 ring-border/50 bg-surface-2">
        <ImageWithFallback
          src={artist.avatar}
          alt={artist.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col items-center min-w-0 w-full">
        <h3 className="flex items-center justify-center gap-1 text-sm font-bold truncate w-full text-foreground group-hover:text-primary transition-colors">
          <span
            className="truncate"
            dangerouslySetInnerHTML={{
              __html: artist.highlightHtml || artist.name,
            }}
          />
          {artist.isVerified && (
            <BadgeCheck className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          )}
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5 truncate w-full">
          {artist.totalFollowers
            ? `${Number(artist.totalFollowers).toLocaleString("vi-VN")} theo dõi`
            : "Nghệ sĩ"}
        </p>
      </div>
    </motion.button>
  ),
);
SearchArtistCard.displayName = "SearchArtistCard";

// ─────────────────────────────────────────────────────────────────────────────
// ALBUM CARD
// ─────────────────────────────────────────────────────────────────────────────

interface SearchAlbumCardProps {
  album: SearchAlbum;
  onClick: (e: React.MouseEvent) => void;
}

export const SearchAlbumCard = React.memo(
  ({ album, onClick }: SearchAlbumCardProps) => {
    const artistName =
      typeof album.artist === "object" ? album.artist?.name : null;
    const metaText =
      [artistName, album.releaseYear].filter(Boolean).join(" · ") || "Album";

    return (
      <motion.button
        type="button"
        onClick={onClick}
        variants={fadeUp}
        whileHover={{ y: -3 }}
        transition={SPRING_MEDIUM}
        className={cn(
          "group relative flex flex-col gap-3 p-3.5 rounded-2xl text-left w-full",
          "bg-card/70 border border-border/50 hover:bg-card hover:border-primary/35",
          "shadow-xs hover:shadow-raised transition-all",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <div className="relative aspect-square w-full rounded-xl overflow-hidden shadow-card ring-1 ring-border/50 bg-surface-2">
          <ImageWithFallback
            src={album.coverImage}
            alt={album.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-col min-w-0 w-full">
          <h3
            className="text-sm font-bold truncate w-full text-foreground group-hover:text-primary transition-colors"
            dangerouslySetInnerHTML={{
              __html: album.highlightHtml || album.title,
            }}
          />
          <p className="text-xs text-muted-foreground mt-0.5 truncate w-full">
            {metaText}
          </p>
        </div>
      </motion.button>
    );
  },
);
SearchAlbumCard.displayName = "SearchAlbumCard";

// ─────────────────────────────────────────────────────────────────────────────
// PLAYLIST CARD
// ─────────────────────────────────────────────────────────────────────────────

interface SearchPlaylistCardProps {
  playlist: SearchPlaylist;
  onClick: (e: React.MouseEvent) => void;
}

export const SearchPlaylistCard = React.memo(
  ({ playlist, onClick }: SearchPlaylistCardProps) => (
    <motion.button
      type="button"
      onClick={onClick}
      variants={fadeUp}
      whileHover={{ y: -3 }}
      transition={SPRING_MEDIUM}
      className={cn(
        "group relative flex flex-col gap-3 p-3.5 rounded-2xl text-left w-full",
        "bg-card/70 border border-border/50 hover:bg-card hover:border-primary/35",
        "shadow-xs hover:shadow-raised transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden shadow-card ring-1 ring-border/50 bg-surface-2">
        <ImageWithFallback
          src={playlist.coverImage}
          alt={playlist.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-col min-w-0 w-full">
        <h3
          className="text-sm font-bold truncate w-full text-foreground group-hover:text-primary transition-colors"
          dangerouslySetInnerHTML={{
            __html: playlist.highlightHtml || playlist.title,
          }}
        />
        <p className="text-xs text-muted-foreground mt-0.5 truncate w-full">
          {playlist.totalTracks
            ? `${playlist.totalTracks} bài hát`
            : "Danh sách phát"}
        </p>
      </div>
    </motion.button>
  ),
);
SearchPlaylistCard.displayName = "SearchPlaylistCard";

// ─────────────────────────────────────────────────────────────────────────────
// GENRE CARD
// ─────────────────────────────────────────────────────────────────────────────

interface SearchGenreCardProps {
  genre: SearchGenre;
  onClick: (e: React.MouseEvent) => void;
}

export const SearchGenreCard = React.memo(
  ({ genre, onClick }: SearchGenreCardProps) => (
    <motion.button
      type="button"
      onClick={onClick}
      variants={fadeUp}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={SPRING_MEDIUM}
      className="group relative aspect-[4/3] w-full rounded-2xl overflow-hidden cursor-pointer shadow-card hover:shadow-elevated transition-shadow text-left ring-1 ring-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ backgroundColor: genre.color || "hsl(var(--primary))" }}
    >
      <div className="absolute inset-0 bg-overlay/25 group-hover:bg-overlay/10 transition-colors" />
      <div className="relative z-10 p-4 flex flex-col justify-between h-full">
        <h3
          className="text-media-fg text-base sm:text-lg font-display font-black tracking-tight line-clamp-2 drop-shadow-sm pr-6"
          dangerouslySetInnerHTML={{ __html: genre.highlightHtml || genre.name }}
        />
        {typeof genre.trackCount === "number" && genre.trackCount > 0 && (
          <span className="self-start text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full bg-media-bg/55 text-media-fg border border-media-border/20 backdrop-blur-sm">
            {genre.trackCount} bài
          </span>
        )}
      </div>
      <ImageWithFallback
        src={genre.image}
        alt={genre.name}
        className="absolute -bottom-2 -right-3 w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl shadow-floating rotate-[22deg] transition-transform duration-500 group-hover:rotate-[16deg] group-hover:scale-110"
      />
    </motion.button>
  ),
);
SearchGenreCard.displayName = "SearchGenreCard";
