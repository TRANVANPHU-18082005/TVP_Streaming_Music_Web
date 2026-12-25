import { Link } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Check,
  ChevronRight,
  HardDrive,
  Monitor,
  Moon,
  Music,
  Shield,
  Sun,
  UserCheck,
  Users,
  UserCog,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAppSelector } from "@/store/hooks";
import { useTheme } from "@/hooks/useTheme";
import { useDashboardAnalytics } from "@/features/dashboard/hooks/useDashboard";
import { getInitialsTextAvartar } from "@/utils/genTextAvartar";
import { ADMIN_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  {
    id: "light" as const,
    label: "Sáng",
    desc: "Nền sáng, dễ đọc ban ngày",
    icon: Sun,
  },
  {
    id: "dark" as const,
    label: "Tối",
    desc: "Nền tối dịu mắt, chuẩn studio",
    icon: Moon,
  },
  {
    id: "system" as const,
    label: "Theo hệ thống",
    desc: "Tự đồng bộ với thiết bị",
    icon: Monitor,
  },
];

const QUICK_LINKS = [
  {
    label: "Xác minh nghệ sĩ",
    desc: "Duyệt yêu cầu cấp tích xanh",
    to: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.VERIFY_ARTIST}`,
    icon: UserCheck,
    tone: "bg-info/10 text-info border-info/20",
  },
  {
    label: "Quản lý người dùng",
    desc: "Phân quyền, khóa và mở khóa tài khoản",
    to: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.USERS}`,
    icon: Users,
    tone: "bg-primary/10 text-primary border-primary/20",
  },
  {
    label: "Quản lý bài hát",
    desc: "Tải lên, xử lý HLS và metadata",
    to: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.SONGS}`,
    icon: Music,
    tone: "bg-success/10 text-success border-success/20",
  },
  {
    label: "Phân tích trực tiếp",
    desc: "Theo dõi người nghe realtime",
    to: `${ADMIN_PATHS.ADMIN}/${ADMIN_PATHS.ANALYTICS}`,
    icon: BarChart3,
    tone: "bg-warning/10 text-warning border-warning/20",
  },
] as const;

const SettingsPage = () => {
  const user = useAppSelector((s) => s.auth.user);
  const { theme, setTheme } = useTheme();
  const { data: dashboard, isLoading } = useDashboardAnalytics("7d");

  const health = dashboard?.systemHealth;
  const redisUp = Boolean(health?.redis?.queueWorker);

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="Cài đặt quản trị"
        subtitle="Quản lý tài khoản quản trị viên, giao diện và tình trạng hệ thống."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT COLUMN (2/3) ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Admin Account Card */}
          <section className="rounded-2xl border border-border/60 bg-card p-6 shadow-raised space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
                <UserCog className="size-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-foreground">
                  Tài khoản quản trị viên
                </h3>
                <p className="text-xs text-muted-foreground">
                  Thông tin tài khoản đang đăng nhập phiên làm việc này.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl border border-border/60 bg-surface-1/60">
              <Avatar className="size-16 border-2 border-background shadow-raised shrink-0">
                <AvatarImage
                  src={user?.avatar}
                  alt={user?.fullName || "Admin"}
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary/15 text-primary font-display font-bold text-lg">
                  {getInitialsTextAvartar(user?.fullName || user?.username || "A")}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-display text-lg font-bold text-foreground truncate">
                    {user?.fullName || user?.username || "Quản trị viên"}
                  </p>
                  <Badge className="text-[10px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/25 gap-1">
                    <Shield className="size-3" aria-hidden="true" />
                    {user?.role || "admin"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  {user?.email || "—"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button asChild variant="brand" className="rounded-xl font-bold">
                <Link to="/settings">Chỉnh sửa hồ sơ & Đổi mật khẩu</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-xl font-semibold"
              >
                <Link to="/profile">Xem hồ sơ cá nhân</Link>
              </Button>
            </div>
          </section>

          {/* Theme Card */}
          <section className="rounded-2xl border border-border/60 bg-card p-6 shadow-raised space-y-5">
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Giao diện hệ thống
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Áp dụng cho cả trang quản trị và trang nghe nhạc.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(opt.id)}
                    className={cn(
                      "relative flex flex-col items-start gap-2.5 p-4 rounded-xl border text-left transition-all",
                      active
                        ? "border-primary/50 bg-primary/10 shadow-raised"
                        : "border-border/60 bg-surface-1/60 hover:border-border hover:bg-surface-2/60",
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div
                        className={cn(
                          "size-9 rounded-lg border flex items-center justify-center",
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-muted-foreground border-border/60",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </div>
                      {active && (
                        <Check
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* ── RIGHT COLUMN (1/3) ── */}
        <div className="space-y-6">
          {/* System Health Summary */}
          <section className="rounded-2xl border border-border/60 bg-card p-6 shadow-raised space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                <Activity className="size-4 text-primary" aria-hidden="true" />
                Tình trạng hệ thống
              </h3>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-bold",
                  isLoading
                    ? "border-border text-muted-foreground"
                    : redisUp
                      ? "border-success/35 bg-success/10 text-success"
                      : "border-warning/35 bg-warning/10 text-warning",
                )}
              >
                {isLoading ? "Đang tải" : redisUp ? "Ổn định" : "Cần kiểm tra"}
              </Badge>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                <div className="h-12 rounded-xl skeleton" />
                <div className="h-12 rounded-xl skeleton" />
                <div className="h-12 rounded-xl skeleton" />
              </div>
            ) : health ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface-1/70 border border-border/50">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <HardDrive className="size-4" aria-hidden="true" />
                    Dung lượng
                  </span>
                  <span className="font-mono tabular-nums font-bold text-foreground">
                    {health.storage.totalReadable}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface-1/70 border border-border/50">
                  <span className="text-muted-foreground">Hàng đợi chờ</span>
                  <span className="font-mono tabular-nums font-bold text-foreground">
                    {health.queue.waiting}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface-1/70 border border-border/50">
                  <span className="text-muted-foreground">Hàng đợi lỗi</span>
                  <span
                    className={cn(
                      "font-mono tabular-nums font-bold",
                      health.queue.failed > 0
                        ? "text-destructive"
                        : "text-success",
                    )}
                  >
                    {health.queue.failed}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-surface-1/70 border border-border/50">
                  <span className="text-muted-foreground">Redis Worker</span>
                  <span
                    className={cn(
                      "font-mono tabular-nums font-bold",
                      redisUp ? "text-success" : "text-warning",
                    )}
                  >
                    {redisUp ? `${health.redis.queueWorker?.hitRate ?? 0}% hit` : "Không kết nối"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Không thể lấy dữ liệu sức khỏe hệ thống lúc này.
              </p>
            )}
          </section>

          {/* Quick Links */}
          <section className="rounded-2xl border border-border/60 bg-card p-6 shadow-raised space-y-3">
            <h3 className="font-display text-base font-bold text-foreground">
              Truy cập nhanh
            </h3>
            <div className="space-y-2">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-surface-1/50 hover:bg-surface-2 hover:border-border transition-all"
                  >
                    <div
                      className={cn(
                        "size-9 rounded-lg border flex items-center justify-center shrink-0",
                        item.tone,
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {item.desc}
                      </p>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
