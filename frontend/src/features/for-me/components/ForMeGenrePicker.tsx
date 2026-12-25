import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useGenresByUserQuery } from "@/features/genre/hooks/useGenresQuery";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ForMeGenrePickerProps {
  onSkip: () => void;
  onConfirm: (genreIds: string[]) => void;
}

const SKELETON_PILLS = [
  "w-20",
  "w-24",
  "w-16",
  "w-28",
  "w-20",
  "w-22",
  "w-24",
  "w-18",
  "w-26",
  "w-20",
] as const;

export const ForMeGenrePicker = ({ onSkip, onConfirm }: ForMeGenrePickerProps) => {
  const { data, isLoading } = useGenresByUserQuery({ page: 1, limit: 18, sort: "popular" });
  const [selected, setSelected] = useState<string[]>([]);
  const genres = data?.genres ?? [];
  const ready = selected.length >= 3;

  const toggle = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 5) return current;
      return [...current, id];
    });
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-overlay/75 backdrop-blur-md px-4">
      <div className="w-full max-w-lg rounded-3xl border border-border/70 bg-popover/95 text-popover-foreground backdrop-blur-2xl shadow-floating p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary"
              aria-hidden="true"
            >
              <Sparkles className="size-4" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                Chọn gu của bạn
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Chọn 3 đến 5 thể loại. Bạn có thể bỏ qua.
              </p>
            </div>
          </div>

          <span
            aria-live="polite"
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-1 font-mono tabular-nums text-xs font-semibold transition-colors",
              ready
                ? "bg-primary/15 text-primary border-primary/25"
                : "bg-muted text-muted-foreground border-border/60",
            )}
          >
            {selected.length}/5
          </span>
        </div>

        {isLoading ? (
          <div className="mt-5 flex flex-wrap gap-2 py-4" aria-label="Đang tải thể loại">
            {SKELETON_PILLS.map((width, index) => (
              <div
                key={index}
                aria-hidden="true"
                className={cn("skeleton h-9 rounded-full", width)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap gap-2">
            {genres.map((genre) => {
              const active = selected.includes(genre._id);
              return (
                <button
                  key={genre._id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggle(genre._id)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all cursor-pointer",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-glow-xs"
                      : "border-border bg-surface-1/75 text-foreground/85 hover:bg-accent hover:border-border-strong",
                  )}
                >
                  {genre.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={onSkip}
            className="rounded-full text-muted-foreground hover:text-foreground"
          >
            Bỏ qua
          </Button>
          <Button
            type="button"
            disabled={!ready}
            onClick={() => onConfirm(selected)}
            className="rounded-full font-semibold shadow-brand"
          >
            Nghe các thể loại này
          </Button>
        </div>
      </div>
    </div>
  );
};
