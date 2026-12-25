import { TvMinimalPlay, CheckCircle2, Clock } from "lucide-react";
import { ITrackShort } from "../types";
import { motion } from "framer-motion";

interface ShortStatsBarProps {
  shorts: ITrackShort[];
  isLoading?: boolean;
  totalCount?: number;
  pendingCount?: number;
}

interface StatItemProps {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  borderCls: string;
  delay: number;
}

const StatItem = ({
  icon,
  iconBg,
  label,
  value,
  borderCls,
  delay,
}: StatItemProps) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.28, delay }}
    className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border ${borderCls} bg-card/90 backdrop-blur-md shadow-raised hover:shadow-elevated hover:-translate-y-0.5 transition-all flex-1 min-w-[140px]`}
  >
    <div
      className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}
    >
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-xl font-display font-bold font-mono tabular-nums text-foreground leading-none">
        {value}
      </p>
      <p className="text-xs text-muted-foreground mt-1 truncate">{label}</p>
    </div>
  </motion.div>
);

export const ShortStatsBar = ({
  shorts,
  isLoading,
  totalCount,
  pendingCount = 0,
}: ShortStatsBarProps) => {
  if (isLoading) {
    return (
      <div className="flex gap-3 flex-wrap">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="skeleton h-[74px] flex-1 min-w-[140px] rounded-2xl border border-border/50"
          />
        ))}
      </div>
    );
  }

  const totalShorts = totalCount ?? shorts.length;
  const publishedCount = shorts.filter((s) => s.isPublished).length;

  return (
    <div className="flex gap-3 flex-wrap">
      <StatItem
        icon={<TvMinimalPlay className="size-5 text-primary" />}
        iconBg="bg-primary/12 border border-primary/20"
        label="Tổng Shorts"
        value={String(totalShorts)}
        borderCls="border-border/70"
        delay={0}
      />
      <StatItem
        icon={<CheckCircle2 className="size-5 text-success" />}
        iconBg="bg-success/12 border border-success/25"
        label="Đang hiển thị (trang này)"
        value={String(publishedCount)}
        borderCls="border-border/70"
        delay={0.05}
      />
      <StatItem
        icon={<Clock className="size-5 text-warning" />}
        iconBg="bg-warning/12 border border-warning/25"
        label="Chờ duyệt"
        value={String(pendingCount)}
        borderCls={pendingCount > 0 ? "border-warning/35" : "border-border/70"}
        delay={0.1}
      />
    </div>
  );
};
