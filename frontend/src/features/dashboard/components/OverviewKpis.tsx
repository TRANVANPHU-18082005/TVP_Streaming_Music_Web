import { Disc, Headphones, Music, Users } from "lucide-react";
import type { DashboardRange } from "../schemas/dashboard.schema";
import type { DashboardData } from "../types";
import { dashboardRangeLabel } from "../rangeLabel";
import { formatNumber } from "@/utils/format";
import { cn } from "@/lib/utils";

const cards = [
  { key: "users", label: "Người dùng", icon: Users, tone: "bg-info/10 text-info border-info/20" },
  { key: "tracks", label: "Bài hát", icon: Music, tone: "bg-primary/10 text-primary border-primary/20" },
  { key: "albums", label: "Album", icon: Disc, tone: "bg-warning/10 text-warning border-warning/20" },
  { key: "plays", label: "Lượt nghe", icon: Headphones, tone: "bg-success/10 text-success border-success/20" },
] as const;

export function OverviewKpis({
  overview,
  range,
}: {
  overview: DashboardData["overview"];
  range: DashboardRange;
}) {
  const windowLabel = `trong ${dashboardRangeLabel(range)}`;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => {
        const stat = overview[card.key];
        const positive = stat.growth >= 0;
        const Icon = card.icon;
        return (
          <div
            key={card.key}
            className="rounded-2xl border border-border/60 bg-card p-5 shadow-raised transition-shadow hover:shadow-floating"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-muted-foreground">
                  {card.label}
                </span>
                <p className="mt-2 font-display text-3xl font-extrabold font-mono tabular-nums tracking-tight text-foreground leading-none">
                  {formatNumber(stat.value)}
                </p>
              </div>
              <div
                className={cn(
                  "size-10 rounded-xl border flex items-center justify-center shrink-0",
                  card.tone,
                )}
              >
                <Icon className="size-4.5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground truncate">{windowLabel}</span>
              <span
                className={cn(
                  "font-mono font-bold tabular-nums shrink-0",
                  positive ? "text-success" : "text-destructive",
                )}
              >
                {positive ? "+" : ""}
                {stat.growth}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
