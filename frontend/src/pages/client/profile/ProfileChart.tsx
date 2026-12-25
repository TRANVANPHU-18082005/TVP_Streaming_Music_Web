import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import { Headphones, TrendingUp } from "lucide-react";
import {
  AreaChart,
  Area,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  CartesianGrid,
} from "recharts";

interface ProfileChartPoint {
  date?: string;
  label?: string;
  count: number;
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-frosted rounded-xl px-3.5 py-2.5 shadow-floating border border-border/60 text-xs">
      <p className="text-muted-foreground font-medium mb-0.5">{label}</p>
      <p className="text-foreground font-bold font-mono tabular-nums">
        {Number(payload[0].value || 0).toLocaleString("vi-VN")} lượt nghe
      </p>
    </div>
  );
};

const ProfileChart = memo(({ data = [] }: { data?: ProfileChartPoint[] }) => {
  const summary = useMemo(() => {
    const safeData = Array.isArray(data) ? data : [];
    const total = safeData.reduce((acc, item) => acc + (Number(item?.count) || 0), 0);
    const avg = safeData.length > 0 ? Math.round(total / safeData.length) : 0;
    const peak = safeData.reduce<ProfileChartPoint | null>(
      (best, item) => (!best || (item.count || 0) > (best.count || 0) ? item : best),
      null,
    );
    return { total, avg, peak };
  }, [data]);

  if (!data?.length || summary.total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center gap-3">
        <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
          <TrendingUp className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-xs">
          <p className="text-sm font-semibold text-foreground">
            Chưa có dữ liệu nghe nhạc 7 ngày qua
          </p>
          <p className="text-xs text-muted-foreground">
            Nghe vài bài hát để biểu đồ hoạt động hàng tuần của bạn bắt đầu hiển thị.
          </p>
        </div>
        <Link
          to="/"
          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-4 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
        >
          <Headphones className="size-3.5" aria-hidden="true" />
          Khám phá ngay
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* 7-day summary strip */}
      <div className="grid grid-cols-3 divide-x divide-border/50 border-b border-border/40 bg-surface-1/40">
        <div className="px-4 py-3 text-center sm:text-left">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
            Tổng 7 ngày
          </p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-foreground mt-0.5">
            {summary.total.toLocaleString("vi-VN")}
          </p>
        </div>
        <div className="px-4 py-3 text-center sm:text-left">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
            Trung bình/ngày
          </p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-foreground mt-0.5">
            {summary.avg.toLocaleString("vi-VN")}
          </p>
        </div>
        <div className="px-4 py-3 text-center sm:text-left">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
            Ngày cao điểm
          </p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-primary mt-0.5 truncate">
            {summary.peak?.label || "—"}
          </p>
        </div>
      </div>

      <div className="h-48 sm:h-56 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 6, right: 8, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="profileChartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="hsl(var(--primary))"
                  stopOpacity={0.28}
                />
                <stop
                  offset="95%"
                  stopColor="hsl(var(--primary))"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 7"
              vertical={false}
              stroke="hsl(var(--border))"
              opacity={0.4}
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{
                fill: "hsl(var(--muted-foreground))",
                fontSize: 10,
                fontWeight: 600,
              }}
              dy={8}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="count"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#profileChartGrad)"
              dot={false}
              activeDot={{
                r: 4,
                fill: "hsl(var(--primary))",
                stroke: "hsl(var(--background))",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});
ProfileChart.displayName = "ProfileChart";

export default ProfileChart;
