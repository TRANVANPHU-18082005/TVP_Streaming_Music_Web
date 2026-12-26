import { memo } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { MarqueeContent } from "./MarqueeText";

interface Artist {
  _id: string;
  name: string;
  slug?: string;
}

export interface TrackTitleMarqueeProps {
  id: string;
  title: string;
  mainArtist: Artist;
  featuringArtists?: Artist[];
  className?: string;
  /** Surface tone: "media" for dark obsidian stages, "default" for theme surfaces. */
  tone?: "default" | "media";
  /** px/s — default 34 */
  speed?: number;
  /** ms pause before scrolling starts — default 1800 */
  pauseMs?: number;
  /** px gap between seamless loop copies — default 40 */
  gap?: number;
  /** Disable animation and render static text */
  disabled?: boolean;
  /** Override styles for title */
  titleClassName?: string;
  /** Override styles for artist suffix */
  artistClassName?: string;
}

function ArtistSuffix({
  mainArtist,
  featuringArtists = [],
  tone = "default",
  className,
  interactive = true,
}: {
  mainArtist: Artist;
  featuringArtists?: Artist[];
  tone?: "default" | "media";
  className?: string;
  interactive?: boolean;
}) {
  const isMedia = tone === "media";
  const sepCls = isMedia
    ? "mx-1.5 select-none text-media-fg/65"
    : "mx-1.5 select-none text-muted-foreground/80";
  const mainArtistCls = isMedia
    ? "font-medium text-media-fg/92 transition-colors hover:text-media-fg hover:underline underline-offset-2"
    : "font-medium text-foreground/85 transition-colors hover:text-primary hover:underline underline-offset-2";
  const featLabelCls = isMedia
    ? "mx-1 select-none text-[0.82em] font-normal text-media-fg/70"
    : "mx-1 select-none text-[0.82em] font-normal text-muted-foreground/85";
  const featArtistCls = isMedia
    ? "font-normal text-media-fg/80 transition-colors hover:text-media-fg hover:underline underline-offset-2"
    : "font-normal text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-2";
  const commaCls = isMedia
    ? "select-none mr-1 text-media-fg/65"
    : "select-none mr-1 text-muted-foreground/80";

  const renderArtist = (artist: Artist, cls: string) => {
    if (!interactive || !artist?.slug) {
      return <span className={cls}>{artist?.name}</span>;
    }
    return (
      <Link
        to={`/artists/${artist.slug}`}
        className={cls}
        onClick={(e) => e.stopPropagation()}
      >
        {artist.name}
      </Link>
    );
  };

  return (
    <span className={cn("inline-flex items-baseline", className)}>
      <span className={sepCls} aria-hidden="true">
        ·
      </span>
      {renderArtist(mainArtist, mainArtistCls)}

      {featuringArtists.length > 0 && (
        <>
          <span className={featLabelCls} aria-hidden="true">
            ft.
          </span>
          {featuringArtists.map((artist, index) => (
            <span
              key={`feat-${artist._id ?? artist.slug ?? index}-${index}`}
              className="inline-flex items-baseline"
            >
              {renderArtist(artist, featArtistCls)}
              {index < featuringArtists.length - 1 && (
                <span className={commaCls} aria-hidden="true">
                  ,
                </span>
              )}
            </span>
          ))}
        </>
      )}
    </span>
  );
}

export const TrackTitleMarquee = memo(
  ({
    id,
    title,
    mainArtist,
    featuringArtists = [],
    className,
    tone = "default",
    speed = 34,
    pauseMs = 1800,
    gap = 40,
    disabled = false,
    titleClassName,
    artistClassName,
  }: TrackTitleMarqueeProps) => {
    const defaultTitleCls =
      tone === "media"
        ? "font-semibold text-media-fg hover:underline underline-offset-2 transition-colors"
        : "font-semibold text-foreground hover:text-primary transition-colors";

    const primaryContent = (
      <>
        <Link
          to={`/tracks/${id}`}
          onClick={(e) => e.stopPropagation()}
          className={cn(defaultTitleCls, titleClassName)}
        >
          {title}
        </Link>
        <ArtistSuffix
          mainArtist={mainArtist}
          featuringArtists={featuringArtists}
          tone={tone}
          className={artistClassName}
          interactive
        />
      </>
    );

    const duplicateContent = (
      <>
        <span className={cn(defaultTitleCls, titleClassName)}>{title}</span>
        <ArtistSuffix
          mainArtist={mainArtist}
          featuringArtists={featuringArtists}
          tone={tone}
          className={artistClassName}
          interactive={false}
        />
      </>
    );

    return (
      <MarqueeContent
        className={className}
        speed={speed}
        pauseMs={pauseMs}
        gap={gap}
        disabled={disabled}
        duplicate={duplicateContent}
      >
        {primaryContent}
      </MarqueeContent>
    );
  },
);

TrackTitleMarquee.displayName = "TrackTitleMarquee";
