import { memo } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface Artist {
  _id: string;
  name: string;
  slug?: string;
  avatarUrl?: string;
}

type Variant = "list" | "player" | "media" | "detail";

interface ArtistDisplayProps {
  mainArtist: Artist;
  featuringArtists?: Artist[];
  variant?: Variant;
  singleLine?: boolean;
  className?: string;
}

const ArtistChip = memo(
  ({
    artist,
    isMain,
    variant,
  }: {
    artist: Artist;
    isMain: boolean;
    variant: Variant;
  }) => {
    const isMedia = variant === "media" || variant === "player";

    if (variant === "detail") {
      const chipCls = cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
        "bg-surface-1/80 border-border/70 hover:border-primary/45 hover:text-primary",
        isMain
          ? "font-semibold text-foreground"
          : "font-medium text-foreground/80",
      );

      const content = (
        <>
          {artist.avatarUrl && (
            <img
              src={artist.avatarUrl}
              alt={artist.name}
              className="size-4 rounded-full object-cover shrink-0"
              loading="lazy"
              decoding="async"
            />
          )}
          {artist.name}
        </>
      );

      if (!artist?.slug) return <span className={chipCls}>{content}</span>;

      return (
        <Link
          to={`/artists/${artist.slug}`}
          className={chipCls}
          onClick={(e) => e.stopPropagation()}
        >
          {content}
        </Link>
      );
    }

    const linkCls = cn(
      "rounded text-[1em] transition-colors hover:underline underline-offset-2",
      isMedia
        ? isMain
          ? "font-medium text-media-fg/95 hover:text-media-fg"
          : "font-normal text-media-fg/82 hover:text-media-fg"
        : isMain
          ? "font-medium text-foreground/90 hover:text-primary"
          : "font-normal text-muted-foreground hover:text-foreground",
    );

    if (!artist?.slug) return <span className={linkCls}>{artist?.name}</span>;

    return (
      <Link
        to={`/artists/${artist.slug}`}
        className={linkCls}
        onClick={(e) => e.stopPropagation()}
      >
        {artist.name}
      </Link>
    );
  },
);
ArtistChip.displayName = "ArtistChip";

const FeatLabel = memo(({ variant }: { variant: Variant }) => {
  const isMedia = variant === "media" || variant === "player";
  return (
    <span
      className={cn(
        "select-none font-normal mx-0.5",
        variant === "detail" ? "text-[11px]" : "text-[0.86em]",
        isMedia ? "text-media-fg/70" : "text-muted-foreground/85",
      )}
      aria-hidden="true"
    >
      ft.
    </span>
  );
});
FeatLabel.displayName = "FeatLabel";

export const ArtistDisplay = memo(
  ({
    mainArtist,
    featuringArtists = [],
    variant = "list",
    singleLine = false,
    className = "",
  }: ArtistDisplayProps) => {
    const isMedia = variant === "media" || variant === "player";
    const hasFeaturing = featuringArtists.length > 0;

    return (
      <span
        className={cn(
          singleLine
            ? "inline-flex items-baseline flex-nowrap whitespace-nowrap gap-1"
            : "flex items-center flex-wrap",
          !singleLine && (variant === "detail" ? "gap-1.5" : "gap-x-1 gap-y-0.5"),
          "text-xs",
          className,
        )}
      >
        <ArtistChip artist={mainArtist} isMain variant={variant} />

        {hasFeaturing && (
          <>
            <FeatLabel variant={variant} />

            {featuringArtists.map((artist, index) => (
              <span
                key={artist._id ?? artist.slug ?? `feat-${index}`}
                className="inline-flex items-baseline whitespace-nowrap"
              >
                <ArtistChip
                  artist={artist}
                  isMain={false}
                  variant={variant}
                />
                {index < featuringArtists.length - 1 && (
                  <span
                    className={cn(
                      "select-none text-[1em]",
                      isMedia ? "text-media-fg/65" : "text-muted-foreground/80",
                    )}
                    aria-hidden="true"
                  >
                    ,
                  </span>
                )}
              </span>
            ))}
          </>
        )}
      </span>
    );
  },
);

ArtistDisplay.displayName = "ArtistDisplay";
export default ArtistDisplay;
