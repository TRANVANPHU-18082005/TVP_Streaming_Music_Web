import {
  Compass,
  HeartHandshake,
  MoonStar,
  RefreshCw,
  TrendingDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CatalogHealthMetrics } from "@/features/dashboard/types";

interface CatalogHealthSectionProps {
  health: CatalogHealthMetrics;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function CatalogHealthSection({
  health,
  isRefreshing,
  onRefresh,
}: CatalogHealthSectionProps) {
  const cards = [
    {
      label: "Độ phủ kho nhạc (30 ngày)",
      value: `${health.catalogCoverage30d.toFixed(1)}%`,
      detail: `${health.activeTracks30d.toLocaleString("vi-VN")} / ${health.totalReadyTracks.toLocaleString("vi-VN")} bài có lượt nghe`,
      icon: Compass,
      tone: "text-primary bg-primary/10 border-primary/25",
    },
    {
      label: "Tỉ trọng nhạc ít nghe",
      value: `${health.longTailPlayShare.toFixed(1)}%`,
      detail: `Trung vị toàn kho: ${health.medianPlayCount.toLocaleString("vi-VN")} lượt`,
      icon: TrendingDown,
      tone: "text-info bg-info/10 border-info/25",
    },
    {
      label: "Bài ngủ đông (14 ngày)",
      value: health.dormantTracks14d.toLocaleString("vi-VN"),
      detail: `Độ phủ đề xuất 7 ngày: ${health.exposureCoverage7d.toFixed(1)}%`,
      icon: MoonStar,
      tone: "text-warning bg-warning/10 border-warning/25",
    },
    {
      label: "Tỉ lệ nghe trọn đề xuất",
      value:
        health.hiddenGemAcceptanceRate != null
          ? `${health.hiddenGemAcceptanceRate.toFixed(1)}%`
          : "Chưa có dữ liệu",
      detail:
        health.totalCompletes + health.totalEarlySkips > 0
          ? `${health.totalCompletes.toLocaleString("vi-VN")} nghe trọn · ${health.totalEarlySkips.toLocaleString("vi-VN")} bỏ qua sớm`
          : "Đang thu thập phản hồi từ trình phát",
      icon: HeartHandshake,
      tone: "text-success bg-success/10 border-success/25",
    },
  ] as const;

  return (
    <section
      className="space-y-4"
      aria-labelledby="catalog-health-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            id="catalog-health-heading"
            className="font-display text-lg font-bold tracking-tight text-foreground"
          >
            Sức khỏe kho nhạc & Đề xuất
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Theo dõi mức độ lan tỏa kho nhạc cũ và hiệu quả thuật toán đề xuất 4 tầng.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          onClick={onRefresh}
          className="rounded-xl gap-2 self-start sm:self-auto"
        >
          <RefreshCw
            className={cn("size-3.5", isRefreshing && "animate-spin")}
            aria-hidden="true"
          />
          Làm mới tín hiệu
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-border bg-card p-5 shadow-raised flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-muted-foreground truncate">
                  {item.label}
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold font-mono tabular-nums text-foreground leading-none">
                  {item.value}
                </p>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <div
                className={cn(
                  "size-10 rounded-xl border flex items-center justify-center shrink-0",
                  item.tone,
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default CatalogHealthSection;
