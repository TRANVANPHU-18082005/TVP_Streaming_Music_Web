import { memo } from "react";
import { motion } from "framer-motion";
import {
  SearchIcon,
  Loader2,
  Mic2,
  Music2,
  Disc3,
  Tag,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { SPRING_FAST, SuggestItem } from "@/features/search";
import { highlightMatch } from "../utils";

const TYPE_META: Record<
  string,
  { label: string; icon: React.ElementType; badgeClass: string }
> = {
  artist: {
    label: "Nghệ sĩ",
    icon: Mic2,
    badgeClass: "bg-info/12 text-info border-info/25",
  },
  album: {
    label: "Album",
    icon: Disc3,
    badgeClass: "bg-success/12 text-success border-success/25",
  },
  genre: {
    label: "Thể loại",
    icon: Tag,
    badgeClass: "bg-warning/12 text-warning border-warning/25",
  },
  track: {
    label: "Bài hát",
    icon: Music2,
    badgeClass: "bg-primary/12 text-primary border-primary/25",
  },
};

interface Props {
  suggestions: SuggestItem[];
  isLoading: boolean;
  query: string;
  onSelect: (item: SuggestItem) => void;
  onSearchAll?: (query: string) => void;
  activeIndex: number;
  className?: string;
}

const SuggestionDropdown = memo(
  ({
    suggestions,
    isLoading,
    query,
    onSelect,
    onSearchAll,
    activeIndex,
    className,
  }: Props) => (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={SPRING_FAST}
      role="listbox"
      aria-label="Gợi ý tìm kiếm"
      className={cn(
        "absolute top-[calc(100%+6px)] left-0 right-0 z-[60]",
        "rounded-2xl overflow-hidden",
        "bg-popover text-popover-foreground",
        "border border-border/70 shadow-floating",
        className,
      )}
    >
      {isLoading ? (
        <div className="flex items-center gap-2.5 px-4 py-3.5 text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
          <span className="text-sm font-medium">Đang tìm gợi ý…</span>
        </div>
      ) : suggestions.length === 0 ? (
        <div className="px-4 py-3.5 text-sm text-muted-foreground">
          Không có gợi ý nhanh cho «{query.trim()}»
        </div>
      ) : (
        <ul className="py-1.5 max-h-80 overflow-y-auto custom-scrollbar">
          {suggestions.map((item, i) => {
            const meta = TYPE_META[item.type] || TYPE_META.track;
            const Icon = meta.icon;
            return (
              <li key={`${item.type}-${item.id}`} role="option" aria-selected={activeIndex === i}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors",
                    activeIndex === i
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-surface-2/80 text-foreground",
                  )}
                >
                  {item.image ? (
                    <div
                      className={cn(
                        "size-8 shrink-0 overflow-hidden bg-surface-2 ring-1 ring-border/50",
                        item.type === "artist" ? "rounded-full" : "rounded-lg",
                      )}
                    >
                      <ImageWithFallback
                        src={item.image}
                        alt=""
                        className="size-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="size-8 shrink-0 rounded-lg bg-surface-2 flex items-center justify-center text-muted-foreground">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </div>
                  )}

                  <span className="flex-1 text-sm font-medium truncate">
                    {highlightMatch(item.label, query)}
                  </span>

                  <span
                    className={cn(
                      "hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                      meta.badgeClass,
                    )}
                  >
                    <Icon className="size-2.5" aria-hidden="true" />
                    {meta.label}
                  </span>

                  <ArrowUpRight className="size-3.5 text-muted-foreground/60 shrink-0" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {onSearchAll && query.trim().length >= 2 && (
        <button
          type="button"
          onClick={() => onSearchAll(query.trim())}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 border-t border-border/50 bg-surface-1/60 hover:bg-surface-2 text-xs font-semibold text-primary transition-colors text-left"
        >
          <SearchIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Tìm tất cả kết quả cho «{query.trim()}»</span>
        </button>
      )}
    </motion.div>
  ),
);

SuggestionDropdown.displayName = "SuggestionDropdown";
export default SuggestionDropdown;
