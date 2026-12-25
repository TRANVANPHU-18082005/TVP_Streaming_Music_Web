import { Link } from "react-router-dom";
import { Music2 } from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { formatCount } from "@/utils/track-helper";
import { IGenre } from "../types";

export interface SubGenreGridProps {
  genres: IGenre[];
  title?: string;
}

export const SubGenreGrid = ({ genres, title }: SubGenreGridProps) => {
  if (!genres || genres.length === 0) return null;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      {title && (
        <h3 className="font-display text-lg font-bold text-foreground mb-4">
          {title}
        </h3>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
        {genres.map((g) => (
          <Link
            key={g._id}
            to={`/genres/${g.slug}`}
            className="group relative aspect-square rounded-2xl overflow-hidden border border-border/50 bg-media-bg shadow-raised transition-all duration-300 hover:border-primary/40 hover:shadow-floating"
            style={{
              background: g.gradient || g.color || undefined,
            }}
          >
            {g.image ? (
              <ImageWithFallback
                src={g.image}
                alt={g.name}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="size-full flex items-center justify-center">
                <Music2
                  className="size-10 text-media-fg/35"
                  aria-hidden="true"
                />
              </div>
            )}

            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-media-bg/90 via-media-bg/25 to-transparent flex flex-col justify-end p-3 sm:p-3.5 gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                {g.color && (
                  <span
                    className="size-2 rounded-full shrink-0 border border-media-border/60"
                    style={{ backgroundColor: g.color }}
                    aria-hidden="true"
                  />
                )}
                <span className="font-display font-bold text-sm sm:text-[15px] text-media-fg truncate">
                  {g.name}
                </span>
              </div>
              {g.trackCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-media-fg/75">
                  {formatCount(g.trackCount)} bài
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default SubGenreGrid;
