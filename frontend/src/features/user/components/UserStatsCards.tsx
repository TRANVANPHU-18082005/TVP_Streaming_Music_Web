import React from "react";
import { Users, UserCheck, ShieldAlert, Mic2 } from "lucide-react";
import { useUserStatsQuery } from "../hooks/useUsersQuery";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  subLabel: string;
  iconClassName: string;
  borderClassName: string;
  isLoading: boolean;
}

const StatCard = ({
  title,
  value,
  icon,
  subLabel,
  iconClassName,
  borderClassName,
  isLoading,
}: StatCardProps) => {
  return (
    <div
      className={cn(
        "p-5 rounded-2xl border bg-card shadow-raised transition-colors",
        borderClassName,
      )}
    >
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {title}
          </p>
          {isLoading ? (
            <div className="skeleton h-8 w-20 rounded-md" />
          ) : (
            <h3 className="text-3xl font-bold font-display font-mono tabular-nums text-foreground leading-none">
              {Number(value).toLocaleString("vi-VN")}
            </h3>
          )}
        </div>
        <div
          className={cn(
            "p-2.5 rounded-xl border shrink-0",
            iconClassName,
          )}
        >
          {icon}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground truncate">{subLabel}</p>
    </div>
  );
};

export const UserStatsCards = () => {
  const { data: stats, isLoading } = useUserStatsQuery();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Tổng người dùng"
        value={stats?.totalUsers ?? 0}
        icon={<Users className="size-5" />}
        subLabel="Toàn bộ tài khoản đã đăng ký"
        iconClassName="bg-info/10 text-info border-info/20"
        borderClassName="border-border hover:border-info/40"
        isLoading={isLoading}
      />
      <StatCard
        title="Đang hoạt động"
        value={stats?.activeUsers ?? 0}
        icon={<UserCheck className="size-5" />}
        subLabel="Có thể đăng nhập bình thường"
        iconClassName="bg-success/10 text-success border-success/20"
        borderClassName="border-border hover:border-success/40"
        isLoading={isLoading}
      />
      <StatCard
        title="Bị khóa"
        value={stats?.blockedUsers ?? 0}
        icon={<ShieldAlert className="size-5" />}
        subLabel="Tài khoản đang tạm chặn"
        iconClassName="bg-destructive/10 text-destructive border-destructive/20"
        borderClassName="border-border hover:border-destructive/40"
        isLoading={isLoading}
      />
      <StatCard
        title="Nghệ sĩ xác thực"
        value={stats?.artistCount ?? 0}
        icon={<Mic2 className="size-5" />}
        subLabel="Tài khoản có vai trò nghệ sĩ"
        iconClassName="bg-warning/10 text-warning border-warning/20"
        borderClassName="border-border hover:border-warning/40"
        isLoading={isLoading}
      />
    </div>
  );
};
