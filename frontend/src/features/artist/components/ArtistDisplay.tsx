import { memo } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface Artist {
  _id: string;
  name: string;
  slug: string;
  avatarUrl?: string;
}

type Variant = "list" | "player" | "detail";

interface ArtistDisplayProps {
  mainArtist: Artist;
  featuringArtists?: Artist[];
  variant?: Variant;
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
    if (variant === "detail") {
      return (
        <Link
          to={`/artists/${artist.slug}`}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
            "bg-surface-1/70 border-border/60 hover:border-primary/40 hover:text-primary",
            isMain
              ? "font-semibold text-foreground"
              : "font-medium text-muted-foreground",
          )}
        >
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
        </Link>
      );
    }

    return (
      <Link
        to={`/artists/${artist.slug}`}
        className={cn(
          "rounded text-xs truncate hover:text-primary transition-colors",
          isMain
            ? "font-medium text-foreground/90"
            : "text-muted-foreground",
        )}
      >
        {artist.name}
      </Link>
    );
  },
);
ArtistChip.displayName = "ArtistChip";

const FeatLabel = memo(({ variant }: { variant: Variant }) => (
  <span
    className={cn(
      "select-none text-muted-foreground/70",
      variant === "detail" ? "text-[11px]" : "text-[10px]",
    )}
    aria-hidden="true"
  >
    ft.
  </span>
));
FeatLabel.displayName = "FeatLabel";

export const ArtistDisplay = memo(
  ({
    mainArtist,
    featuringArtists = [],
    variant = "list",
    className = "",
  }: ArtistDisplayProps) => {
    const hasFeaturing = featuringArtists.length > 0;

    return (
      <span
        className={cn(
          "flex items-center flex-wrap",
          variant === "detail" ? "gap-1.5" : "gap-0.5",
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
                className="inline-flex items-center"
              >
                <ArtistChip
                  artist={artist}
                  isMain={false}
                  variant={variant}
                />
                {index < featuringArtists.length - 1 && (
                  <span
                    className="text-xs text-muted-foreground/60 -ml-0.5 select-none"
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
