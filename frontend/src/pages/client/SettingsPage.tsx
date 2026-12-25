import { useState, useCallback, useEffect, memo, lazy, Suspense } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  User,
  ShieldCheck,
  Palette,
  Volume2,
  LogOut,
  Check,
  Moon,
  Monitor,
  Sun,
  ChevronRight,
  Globe,
  Paintbrush,
  Share2,
  Pencil,
  ExternalLink,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Sparkles,
  BadgeCheck,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { useTheme, type Skin, type Theme } from "@/hooks/useTheme";
import { useAppSelector } from "@/store/hooks";
import { useProfileMutations } from "@/features/profile/hooks/useProfileMutations";
import { EditProfileModal } from "@/features/profile/components/EditProfileModal";
import { AUTH_PATHS, CLIENT_PATHS } from "@/config/paths";
import { cn } from "@/lib/utils";
import { buildShareUrl, shareOrCopy } from "@/utils/share";

const LinkedAccountsTab = lazy(
  () => import("@/features/auth/components/LinkedAccountsTab"),
);

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS — all 17 skins registered in index.css [data-theme] selectors
// ─────────────────────────────────────────────────────────────────────────────
const SKINS: { id: Skin; label: string; color: string; desc: string }[] = [
  { id: "tokyo", label: "Tokyo Night", color: "hsl(340 92% 70%)", desc: "Cyberpunk ánh hồng" },
  { id: "sahara", label: "Sahara Gold", color: "hsl(38 96% 58%)", desc: "Hổ phách sang trọng" },
  { id: "nordic", label: "Nordic Ice", color: "hsl(199 95% 68%)", desc: "Bắc Âu tối giản" },
  { id: "amazon", label: "Forest Zen", color: "hsl(152 70% 58%)", desc: "Xanh ngọc dịu mắt" },
  { id: "crimson", label: "Crimson Abyss", color: "hsl(351 90% 62%)", desc: "Đỏ ruby nồng nhiệt" },
  { id: "vapor", label: "Vaporwave", color: "hsl(286 94% 74%)", desc: "Mộng mơ thập niên 80" },
  { id: "slate", label: "Midnight Slate", color: "hsl(215 30% 78%)", desc: "Xám thép chuyên nghiệp" },
  { id: "arctic", label: "Arctic Light", color: "hsl(258 82% 72%)", desc: "Tương phản hiện đại" },
  { id: "ocean", label: "Deep Ocean", color: "hsl(213 100% 62%)", desc: "Đại dương sâu thẳm" },
  { id: "rose", label: "Rose Gold", color: "hsl(348 82% 74%)", desc: "Hồng phấn thanh lịch" },
  { id: "lime", label: "Neon Lime", color: "hsl(82 92% 62%)", desc: "Năng lượng bùng nổ" },
  { id: "mono", label: "Obsidian Mono", color: "hsl(0 0% 92%)", desc: "Đơn sắc tối giản" },
  { id: "aurora", label: "Aurora Borealis", color: "hsl(168 90% 58%)", desc: "Cực quang phương Bắc" },
  { id: "ember", label: "Ember Forge", color: "hsl(22 100% 64%)", desc: "Lửa ấm năng động" },
  { id: "galaxy", label: "Galaxy Core", color: "hsl(234 78% 76%)", desc: "Tím chàm vũ trụ" },
  { id: "matcha", label: "Matcha Stone", color: "hsl(142 60% 66%)", desc: "Trà xanh tĩnh tại" },
  { id: "dusk", label: "Dusk Opal", color: "hsl(292 82% 76%)", desc: "Hoàng hôn huyền ảo" },
];

const MODES: {
  id: Theme;
  label: string;
  icon: React.ElementType;
  desc: string;
}[] = [
  { id: "light", label: "Sáng", icon: Sun, desc: "Dùng ban ngày" },
  { id: "dark", label: "Tối", icon: Moon, desc: "Dịu mắt ban đêm" },
  { id: "system", label: "Hệ thống", icon: Monitor, desc: "Theo thiết bị" },
];

const ROLE_LABELS: Record<string, string> = {
  admin: "Quản trị viên",
  artist: "Nghệ sĩ",
  user: "Thành viên",
};

type SectionId = "account" | "security" | "appearance" | "playback";

const PLAYBACK_PREFS_KEY = "tvp-playback-prefs";

interface PlaybackPrefs {
  audioQuality: number;
  normalize: boolean;
}

function loadPlaybackPrefs(): PlaybackPrefs {
  try {
    const raw = localStorage.getItem(PLAYBACK_PREFS_KEY);
    if (!raw) return { audioQuality: 320, normalize: true };
    const parsed = JSON.parse(raw) as Partial<PlaybackPrefs>;
    const quality =
      typeof parsed.audioQuality === "number" &&
      parsed.audioQuality >= 96 &&
      parsed.audioQuality <= 320
        ? parsed.audioQuality
        : 320;
    return {
      audioQuality: quality,
      normalize: typeof parsed.normalize === "boolean" ? parsed.normalize : true,
    };
  } catch {
    return { audioQuality: 320, normalize: true };
  }
}

const SECTION_ITEMS: {
  id: SectionId;
  label: string;
  icon: React.ElementType;
  desc: string;
  authOnly?: boolean;
}[] = [
  { id: "account", label: "Tài khoản", icon: User, desc: "Hồ sơ & mật khẩu", authOnly: true },
  { id: "security", label: "Bảo mật", icon: ShieldCheck, desc: "Liên kết đăng nhập", authOnly: true },
  { id: "appearance", label: "Giao diện", icon: Palette, desc: "Chủ đề & màu sắc" },
  { id: "playback", label: "Phát nhạc", icon: Volume2, desc: "Chất lượng âm thanh" },
];

const PANEL_MOTION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const } },
};

// ─────────────────────────────────────────────────────────────────────────────
// SHARED CARD PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────
const SectionCard = memo(
  ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div className={cn("card-base glass-frosted overflow-hidden", className)}>
      {children}
    </div>
  ),
);
SectionCard.displayName = "SectionCard";

const SectionCardHeader = memo(
  ({
    icon: Icon,
    title,
    description,
  }: {
    icon: React.ElementType;
    title: string;
    description?: string;
  }) => (
    <div className="p-6 sm:p-7 pb-4 sm:pb-5 border-b border-border/40 bg-surface-1/35">
      <div className="flex items-center gap-3 mb-2">
        <div className="size-10 rounded-xl flex items-center justify-center bg-primary/12 text-primary border border-primary/20 shrink-0">
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
          {title}
        </h2>
      </div>
      {description && (
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
      )}
    </div>
  ),
);
SectionCardHeader.displayName = "SectionCardHeader";

// ─────────────────────────────────────────────────────────────────────────────
// SIDEBAR NAV ITEM
// ─────────────────────────────────────────────────────────────────────────────
const SectionNavItem = memo(
  ({
    section,
    isActive,
    onClick,
  }: {
    section: (typeof SECTION_ITEMS)[number];
    isActive: boolean;
    onClick: () => void;
  }) => (
    <button
      type="button"
      onClick={onClick}
      role="tab"
      aria-selected={isActive}
      aria-controls={`settings-panel-${section.id}`}
      className={cn(
        "group w-full flex items-center gap-3 px-3.5 sm:px-4 py-3 rounded-2xl border text-left transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive
          ? "bg-card border-primary/35 text-primary shadow-raised"
          : "border-transparent text-foreground hover:bg-surface-2/70 hover:border-border/50",
      )}
    >
      <div
        className={cn(
          "size-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200",
          isActive
            ? "bg-primary text-primary-foreground shadow-brand"
            : "bg-surface-2 text-muted-foreground group-hover:text-foreground",
        )}
      >
        <section.icon className="size-4" aria-hidden="true" />
      </div>

      <div className="hidden sm:block text-left flex-1 min-w-0">
        <p className="font-semibold text-sm leading-tight truncate">
          {section.label}
        </p>
        <p className="text-[11px] text-muted-foreground font-medium mt-0.5 truncate">
          {section.desc}
        </p>
      </div>
      <span className="sm:hidden text-xs font-semibold whitespace-nowrap">
        {section.label}
      </span>

      <ChevronRight
        className={cn(
          "hidden lg:block size-4 ml-auto shrink-0 text-muted-foreground/60 transition-all duration-200",
          isActive
            ? "opacity-100 translate-x-0 text-primary"
            : "opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0",
        )}
        aria-hidden="true"
      />
    </button>
  ),
);
SectionNavItem.displayName = "SectionNavItem";

// ─────────────────────────────────────────────────────────────────────────────
// ACCOUNT SECTION (Profile overview + Working Change Password form)
// ─────────────────────────────────────────────────────────────────────────────
const AccountSection = memo(({ onOpenEdit }: { onOpenEdit: () => void }) => {
  const { user } = useAppSelector((state) => state.auth);
  const { changePasswordAsync, isChangingPassword } = useProfileMutations();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!user) return null;

  const initials = (user.fullName || user.username || "U")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!currentPassword) {
      setFormError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (newPassword.length < 6) {
      setFormError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("Mật khẩu xác nhận không khớp.");
      return;
    }

    try {
      await changePasswordAsync({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      // toast already handled by useProfileMutations
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Summary */}
      <SectionCard>
        <SectionCardHeader
          icon={User}
          title="Thông tin tài khoản"
          description="Xem nhanh và cập nhật thông tin hiển thị của bạn trên TVP Music."
        />
        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="p-[2px] rounded-full avatar-gradient shrink-0">
              <Avatar className="size-20 border-2 border-card">
                <AvatarImage src={user.avatar} alt={user.fullName} className="object-cover" />
                <AvatarFallback className="text-xl font-black text-primary-foreground avatar-fallback-gradient">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="font-display text-xl font-bold text-foreground truncate">
                  {user.fullName}
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/12 text-primary border border-primary/25">
                  {user.isVerified && <BadgeCheck className="size-3" aria-hidden="true" />}
                  {ROLE_LABELS[user.role] || "Thành viên"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground font-mono truncate">
                {user.email}
                {user.username ? ` · @${user.username}` : ""}
              </p>
              <p className="text-xs text-muted-foreground/85 line-clamp-2 pt-0.5">
                {user.bio || "Chưa có tiểu sử cá nhân."}
              </p>
            </div>
          </div>

          <Separator className="bg-border/50" />

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={onOpenEdit}
              className="rounded-xl font-bold shadow-brand gap-2"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Chỉnh sửa hồ sơ
            </Button>

            <Button asChild variant="outline" className="rounded-xl font-semibold border-border/70 gap-2">
              <Link to={CLIENT_PATHS.PROFILE}>
                <ExternalLink className="size-4" aria-hidden="true" />
                Xem trang hồ sơ
              </Link>
            </Button>

            {user.role === "user" && (
              <Button asChild variant="secondary" className="rounded-xl font-semibold gap-2">
                <Link to={`/${CLIENT_PATHS.BECOME_ARTIST}`}>
                  <Sparkles className="size-4 text-primary" aria-hidden="true" />
                  Đăng ký Nghệ sĩ
                </Link>
              </Button>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Change Password */}
      <SectionCard>
        <SectionCardHeader
          icon={KeyRound}
          title="Đổi mật khẩu"
          description="Cập nhật mật khẩu định kỳ để bảo vệ tài khoản của bạn. Tài khoản chỉ đăng nhập bằng mạng xã hội có thể dùng mục Quên mật khẩu để thiết lập."
        />
        <form onSubmit={handlePasswordSubmit} className="p-6 sm:p-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="settings-current-pw" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
                Mật khẩu hiện tại
              </Label>
              <div className="relative">
                <Input
                  id="settings-current-pw"
                  type={showPasswords ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  autoComplete="current-password"
                  className="h-11 pr-11 rounded-xl bg-surface-1/60 border-border/70"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPasswords ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPasswords ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="settings-new-pw" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
                Mật khẩu mới
              </Label>
              <Input
                id="settings-new-pw"
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                autoComplete="new-password"
                className="h-11 rounded-xl bg-surface-1/60 border-border/70"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="settings-confirm-pw" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
                Xác nhận mật khẩu mới
              </Label>
              <Input
                id="settings-confirm-pw"
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                autoComplete="new-password"
                className="h-11 rounded-xl bg-surface-1/60 border-border/70"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-destructive flex items-center gap-1.5">
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              to={AUTH_PATHS.FORGOT_PASSWORD}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Quên mật khẩu?
            </Link>
            <Button
              type="submit"
              disabled={isChangingPassword}
              className="rounded-xl font-bold shadow-brand min-w-[160px]"
            >
              {isChangingPassword ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" aria-hidden="true" />
                  Đang cập nhật…
                </>
              ) : (
                "Cập nhật mật khẩu"
              )}
            </Button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
});
AccountSection.displayName = "AccountSection";

// ─────────────────────────────────────────────────────────────────────────────
// APPEARANCE SECTION
// ─────────────────────────────────────────────────────────────────────────────
const AppearanceSection = memo(
  ({
    currentMode,
    currentSkin,
    setTheme,
    setSkin,
  }: {
    currentMode: Theme;
    currentSkin: Skin;
    setTheme: (t: Theme) => void;
    setSkin: (s: Skin) => void;
  }) => (
    <div className="space-y-6">
      <SectionCard>
        <SectionCardHeader
          icon={Paintbrush}
          title="Chế độ giao diện"
          description="Tùy chỉnh độ sáng phù hợp với điều kiện ánh sáng xung quanh bạn."
        />
        <div className="p-6 sm:p-7 grid grid-cols-3 gap-3">
          {MODES.map((m) => {
            const isActive = currentMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTheme(m.id)}
                aria-pressed={isActive}
                aria-label={`Chọn chế độ ${m.label}`}
                className={cn(
                  "pressable flex flex-col items-center gap-3 p-4 sm:p-6 rounded-2xl border-2 transition-all duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-primary/8 border-primary shadow-brand"
                    : "bg-surface-1/60 border-border/50 hover:border-primary/30 hover:bg-surface-2/60",
                )}
              >
                <div
                  className={cn(
                    "size-11 rounded-full flex items-center justify-center transition-colors duration-200",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-brand"
                      : "bg-surface-2 text-muted-foreground",
                  )}
                >
                  <m.icon className="size-5" aria-hidden="true" />
                </div>
                <div className="text-center">
                  <p
                    className={cn(
                      "font-bold text-xs uppercase tracking-wider leading-none",
                      isActive ? "text-primary" : "text-foreground",
                    )}
                  >
                    {m.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5 font-medium">
                    {m.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard>
        <SectionCardHeader
          icon={Palette}
          title="Bảng màu chủ đề"
          description="Hệ thống 17 bảng màu tự động đồng bộ độ tương phản cho cả chế độ Sáng và Tối."
        />
        <div className="p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {SKINS.map((s) => {
            const isActive = currentSkin === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSkin(s.id)}
                aria-pressed={isActive}
                aria-label={`Áp dụng chủ đề ${s.label}`}
                className={cn(
                  "group pressable flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-primary/8 border-primary/50 shadow-raised"
                    : "bg-surface-1/60 border-border/50 hover:bg-surface-2/70 hover:border-border-strong",
                )}
              >
                <div
                  className="size-9 rounded-xl shrink-0 flex items-center justify-center shadow-raised transition-transform duration-200 group-hover:scale-105"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                >
                  {isActive && (
                    <span className="size-5 rounded-full bg-background/85 text-foreground flex items-center justify-center shadow-xs">
                      <Check className="size-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>
                <div className="text-left truncate min-w-0">
                  <p
                    className={cn(
                      "font-semibold text-sm leading-tight truncate",
                      isActive ? "text-primary" : "text-foreground",
                    )}
                  >
                    {s.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground font-medium truncate mt-0.5">
                    {s.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </SectionCard>
    </div>
  ),
);
AppearanceSection.displayName = "AppearanceSection";

// ─────────────────────────────────────────────────────────────────────────────
// PLAYBACK SECTION (Persisted to localStorage)
// ─────────────────────────────────────────────────────────────────────────────
const PlaybackSection = memo(
  ({
    audioQuality,
    setAudioQuality,
    normalize,
    setNormalize,
  }: {
    audioQuality: number;
    setAudioQuality: (v: number) => void;
    normalize: boolean;
    setNormalize: (v: boolean) => void;
  }) => (
    <SectionCard>
      <SectionCardHeader
        icon={Volume2}
        title="Chất lượng âm thanh & Phát nhạc"
        description="Tùy chọn được tự động lưu trên trình duyệt này."
      />
      <div className="p-6 sm:p-7 space-y-7">
        {/* Quality slider */}
        <div className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold text-base text-foreground">
                Chất lượng phát ưu tiên
              </p>
              <p className="text-sm text-muted-foreground">
                Bitrate cao hơn cho âm thanh chi tiết hơn nhưng dùng nhiều dữ liệu mạng hơn.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-display text-2xl font-bold font-mono tabular-nums text-primary">
                {audioQuality}
              </span>
              <span className="text-[11px] font-bold uppercase text-muted-foreground ml-1">
                kbps
              </span>
            </div>
          </div>

          <Slider
            value={[audioQuality]}
            onValueChange={([v]) => setAudioQuality(v)}
            max={320}
            min={96}
            step={32}
            className="cursor-grab active:cursor-grabbing"
            aria-label="Chất lượng phát nhạc tính bằng kbps"
          />

          <div className="flex justify-between px-1">
            {[96, 128, 160, 192, 256, 320].map((v) => (
              <span
                key={v}
                className={cn(
                  "text-[10px] font-mono tabular-nums",
                  audioQuality === v
                    ? "text-primary font-bold"
                    : "text-muted-foreground/50",
                )}
              >
                {v}
              </span>
            ))}
          </div>
        </div>

        <Separator className="bg-border/50" />

        {/* Normalize toggle */}
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5 flex-1 min-w-0">
            <Label
              htmlFor="settings-normalize"
              className="text-[15px] font-semibold text-foreground cursor-pointer"
            >
              Cân bằng âm lượng
            </Label>
            <p className="text-sm text-muted-foreground">
              Tự động điều chỉnh mức âm lượng đồng đều giữa các bài hát khi phát liên tiếp.
            </p>
          </div>
          <Switch
            id="settings-normalize"
            checked={normalize}
            onCheckedChange={setNormalize}
            aria-label="Cân bằng âm lượng"
          />
        </div>

        {/* HLS Architecture Info */}
        <div className="rounded-2xl bg-info/10 border border-info/25 p-4 flex items-start gap-3">
          <Info className="size-4 text-info shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs text-foreground/85 leading-relaxed">
            Hệ thống phát nhạc trực tuyến sử dụng luồng{" "}
            <strong className="font-mono">HLS (AAC 44.1 kHz, stereo)</strong>{" "}
            được mã hóa tối đa theo bitrate gốc của bài hát (lên tới 320 kbps) để đảm bảo khởi phát nhanh và ổn định.
          </p>
        </div>
      </div>
    </SectionCard>
  ),
);
PlaybackSection.displayName = "PlaybackSection";

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { theme: currentMode, skin: currentSkin, setTheme, setSkin } = useTheme();
  const { user } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isAdminRoute = location.pathname.startsWith("/admin");
  const visibleSections = SECTION_ITEMS.filter((s) => !s.authOnly || !!user);

  const initialTab = (): SectionId => {
    const requested = searchParams.get("tab") as SectionId | null;
    if (requested && visibleSections.some((s) => s.id === requested)) {
      return requested;
    }
    return user ? "account" : "appearance";
  };

  const [activeSection, setActiveSection] = useState<SectionId>(initialTab);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  const [prefs, setPrefs] = useState<PlaybackPrefs>(loadPlaybackPrefs);

  useEffect(() => {
    const requested = searchParams.get("tab") as SectionId | null;
    if (requested && visibleSections.some((s) => s.id === requested)) {
      setActiveSection(requested);
    } else if (!user && (activeSection === "account" || activeSection === "security")) {
      setActiveSection("appearance");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user]);

  const updateAudioQuality = useCallback((quality: number) => {
    setPrefs((prev) => {
      const next = { ...prev, audioQuality: quality };
      try {
        localStorage.setItem(PLAYBACK_PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore quota errors */
      }
      return next;
    });
  }, []);

  const updateNormalize = useCallback((normalize: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, normalize };
      try {
        localStorage.setItem(PLAYBACK_PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore quota errors */
      }
      toast.success(
        normalize ? "Đã bật cân bằng âm lượng" : "Đã tắt cân bằng âm lượng",
      );
      return next;
    });
  }, []);

  const handleSetSection = useCallback(
    (id: SectionId) => () => setActiveSection(id),
    [],
  );

  const handleSignOut = useCallback(() => {
    navigate(AUTH_PATHS.LOGOUT);
  }, [navigate]);

  return (
    <div className={cn("relative bg-background", isAdminRoute ? "pb-12" : "min-h-screen pb-24")}>
      {!isAdminRoute && (
        <div
          className="fixed inset-0 pointer-events-none overflow-hidden -z-10"
          aria-hidden="true"
        >
          <div className="orb-float orb-float--brand orb-float--lg absolute -top-32 -right-32 size-[500px] opacity-[0.12]" />
          <div className="orb-float orb-float--wave orb-float--slow absolute bottom-0 -left-32 size-[400px] opacity-[0.07]" />
        </div>
      )}

      <div className={cn(isAdminRoute ? "w-full space-y-6" : "section-container py-10 lg:py-14")}>
        {/* Header */}
        <header className={cn(isAdminRoute ? "mb-2" : "mb-9")}>
          <p className="text-overline text-primary mb-1.5">Cấu hình</p>
          <h1 className="text-display-xl font-display text-foreground">
            Cài đặt
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Quản lý tài khoản, bảo mật đăng nhập, giao diện và trải nghiệm phát nhạc.
          </p>
        </header>

        <div className="flex flex-col lg:flex-row gap-7 xl:gap-10">
          {/* Sidebar */}
          <aside className="lg:w-72 xl:w-76 shrink-0" aria-label="Điều hướng cài đặt">
            <div
              className={cn(
                "flex flex-row lg:flex-col gap-1.5",
                "overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 no-scrollbar",
              )}
              role="tablist"
              aria-label="Các mục cài đặt"
            >
              {visibleSections.map((section) => (
                <div key={section.id} className="shrink-0 lg:shrink w-auto lg:w-full">
                  <SectionNavItem
                    section={section}
                    isActive={activeSection === section.id}
                    onClick={handleSetSection(section.id)}
                  />
                </div>
              ))}
            </div>

            {/* System Actions */}
            <div className="mt-4 lg:mt-6 p-4 rounded-2xl glass border border-border/50 space-y-2.5">
              <p className="text-overline text-muted-foreground/60 px-1">
                Hệ thống
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    shareOrCopy({
                      title: "TVP Music - Nghe. Cảm. Lan tỏa.",
                      text: "Trải nghiệm âm nhạc tuyệt vời trên TVP Music",
                      url: buildShareUrl("/"),
                    });
                  }}
                  className="btn-ghost w-full justify-start gap-3 h-10 rounded-xl text-sm font-medium"
                >
                  <Share2 className="size-4" aria-hidden="true" />
                  Chia sẻ TVP Music
                </button>

                <div className="flex items-center gap-3 h-10 px-3 rounded-xl text-sm font-medium text-muted-foreground">
                  <Globe className="size-4 shrink-0" aria-hidden="true" />
                  <span>Ngôn ngữ</span>
                  <span className="ml-auto text-xs font-mono font-semibold text-primary">
                    Tiếng Việt
                  </span>
                </div>

                {user && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="btn-ghost w-full justify-start gap-3 h-10 rounded-xl text-sm font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Đăng xuất
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0" aria-live="polite">
            {activeSection === "account" && user && (
              <motion.div
                key="account"
                {...PANEL_MOTION}
                id="settings-panel-account"
                role="tabpanel"
              >
                <AccountSection onOpenEdit={() => setIsEditProfileOpen(true)} />
              </motion.div>
            )}

            {activeSection === "security" && user && (
              <motion.div
                key="security"
                {...PANEL_MOTION}
                id="settings-panel-security"
                role="tabpanel"
              >
                <Suspense
                  fallback={
                    <div className="space-y-4">
                      <div className="skeleton h-36 rounded-3xl" />
                      <div className="skeleton h-20 rounded-2xl" />
                      <div className="skeleton h-20 rounded-2xl" />
                    </div>
                  }
                >
                  <LinkedAccountsTab />
                </Suspense>
              </motion.div>
            )}

            {activeSection === "appearance" && (
              <motion.div
                key="appearance"
                {...PANEL_MOTION}
                id="settings-panel-appearance"
                role="tabpanel"
              >
                <AppearanceSection
                  currentMode={currentMode}
                  currentSkin={currentSkin}
                  setTheme={setTheme}
                  setSkin={setSkin}
                />
              </motion.div>
            )}

            {activeSection === "playback" && (
              <motion.div
                key="playback"
                {...PANEL_MOTION}
                id="settings-panel-playback"
                role="tabpanel"
              >
                <PlaybackSection
                  audioQuality={prefs.audioQuality}
                  setAudioQuality={updateAudioQuality}
                  normalize={prefs.normalize}
                  setNormalize={updateNormalize}
                />
              </motion.div>
            )}
          </main>
        </div>
      </div>

      <EditProfileModal
        open={isEditProfileOpen}
        onOpenChange={setIsEditProfileOpen}
      />
    </div>
  );
}
