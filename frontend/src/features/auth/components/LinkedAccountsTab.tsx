import React, { useState, useMemo } from "react";
import {
  ShieldCheck,
  KeyRound,
  Link2,
  Unlink,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Plus,
  Loader2,
  ExternalLink,
  Sparkles,
  Github,
  Check,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { FaFacebook, FaApple, FaMicrosoft } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { toast } from "sonner";
import authApi from "@/features/auth/api/authApi";
import { useLinkedAccounts } from "../hooks/useLinkedAccounts";
import { startSocialAuth } from "../utils/socialAuth";
import { useAppSelector } from "@/store/hooks";
import { handleError } from "@/utils/handleError";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AuthInputField, PasswordStrengthMeter } from "./AuthPrimitives";

export const LinkedAccountsTab: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const {
    identities,
    isLoading,
    linkProvider,
    isLinking,
    unlinkProvider,
    isUnlinking,
  } = useLinkedAccounts();

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<
    "google" | "facebook"
  >("google");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testUserId, setTestUserId] = useState("");
  const [unlinkTarget, setUnlinkTarget] = useState<
    "google" | "facebook" | null
  >(null);

  // In-app Change Password dialog (fixes broken link to GuestRoute /forgot-password)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const pwdIdentity = useMemo(
    () => identities.find((i) => i.provider === "password"),
    [identities],
  );
  const googleIdentity = useMemo(
    () => identities.find((i) => i.provider === "google"),
    [identities],
  );
  const facebookIdentity = useMemo(
    () => identities.find((i) => i.provider === "facebook"),
    [identities],
  );

  const totalConnected = identities.length;
  const isDevMode = import.meta.env.DEV;

  const handleOpenLinkModal = (provider: "google" | "facebook") => {
    setSelectedProvider(provider);
    if (isDevMode) {
      const randomId = `${provider}_${Math.floor(100000000 + Math.random() * 900000000)}`;
      const defaultEmail = `${user?.username || "user"}.${provider}@gmail.com`;
      setTestUserId(randomId);
      setTestEmail(defaultEmail);
    }
    setModalOpen(true);
  };

  const handleStartOAuthLink = async () => {
    setIsRedirecting(true);
    try {
      await startSocialAuth(selectedProvider);
    } catch {
      toast.error(
        `Không thể mở trang xác thực ${selectedProvider === "google" ? "Google" : "Facebook"}.`,
      );
    } finally {
      window.setTimeout(() => setIsRedirecting(false), 1200);
    }
  };

  const handleSimulateLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail || !testUserId) return;
    linkProvider(
      {
        provider: selectedProvider,
        providerUserId: testUserId,
        providerEmail: testEmail,
      },
      {
        onSuccess: () => {
          setModalOpen(false);
        },
      },
    );
  };

  const handleUnlink = (provider: "google" | "facebook") => {
    if (totalConnected <= 1) {
      toast.warning(
        "Bạn không thể hủy liên kết phương thức đăng nhập cuối cùng.",
      );
      return;
    }
    setUnlinkTarget(provider);
  };

  const confirmUnlink = () => {
    if (!unlinkTarget) return;
    unlinkProvider(unlinkTarget, {
      onSuccess: () => setUnlinkTarget(null),
    });
  };

  const resetPasswordForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPwd(false);
    setShowNewPwd(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Vui lòng nhập đầy đủ thông tin mật khẩu.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    setIsChangingPassword(true);
    try {
      await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      toast.success("Đổi mật khẩu thành công!");
      setPasswordModalOpen(false);
      resetPasswordForm();
    } catch (error: unknown) {
      handleError(error, "Đổi mật khẩu thất bại. Vui lòng thử lại.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div
        className="space-y-4 max-w-4xl mx-auto"
        aria-busy="true"
        aria-label="Đang tải liên kết tài khoản"
      >
        <div className="skeleton h-40 rounded-3xl" />
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* 1. HEADER CARD (Token-native, no heavy blur orbs) */}
      <div className="relative overflow-hidden rounded-3xl bg-card border border-border p-6 sm:p-8 shadow-elevated">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: [
              "radial-gradient(ellipse 60% 70% at 95% 0%, hsl(var(--primary) / 0.12), transparent 65%)",
              "radial-gradient(ellipse 50% 60% at 0% 100%, hsl(var(--wave-2) / 0.08), transparent 65%)",
            ].join(","),
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="size-13 sm:size-14 rounded-2xl gradient-brand flex items-center justify-center shadow-brand shrink-0">
              <ShieldCheck className="w-7 h-7 text-primary-foreground" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  Bảo mật & Liên kết tài khoản
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/12 text-primary border border-primary/25 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Bảo mật nâng cao
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1.5 max-w-2xl leading-relaxed">
                Quản lý các phương thức đăng nhập được kết nối với hồ sơ của bạn. Bạn có thể dùng bất kỳ phương thức đã liên kết nào để truy cập cùng một tài khoản.
              </p>
            </div>
          </div>

          <div className="bg-surface-1 border border-border rounded-2xl px-4 py-3 flex items-center gap-3 shrink-0 self-stretch sm:self-auto justify-between sm:justify-center">
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Đã kết nối
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-foreground leading-none mt-0.5">
                {totalConnected} / 3
              </p>
            </div>
            <div className="size-9 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <Link2 className="w-4 h-4" />
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 bg-warning/10 border border-warning/25 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
          <div className="text-xs text-foreground/85 leading-relaxed">
            <span className="font-bold text-warning">
              Chống mất quyền truy cập:
            </span>{" "}
            Hệ thống yêu cầu duy trì ít nhất <strong>1 phương thức xác thực</strong> đang hoạt động. Bạn không thể hủy liên kết phương thức cuối cùng.
          </div>
        </div>
      </div>

      {/* 2. DANH SÁCH PHƯƠNG THỨC LIÊN KẾT */}
      <div className="space-y-3.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
          Phương thức đăng nhập đang hoạt động
        </h3>

        <div className="grid grid-cols-1 gap-3.5">
          {/* --- PROVIDER: EMAIL & PASSWORD --- */}
          <div className="card-base card-base--hover p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="size-12 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-foreground text-base">
                    Email & Mật khẩu
                  </h4>
                  {(pwdIdentity || user?.email) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-success/12 text-success border border-success/25">
                      <CheckCircle2 className="w-3 h-3" /> Đã kết nối
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {pwdIdentity?.provider_email ||
                    user?.email ||
                    "Chưa thiết lập email"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPasswordModalOpen(true)}
                className="rounded-xl text-xs font-semibold"
              >
                <KeyRound className="w-3.5 h-3.5 text-primary" /> Đổi mật khẩu
              </Button>
            </div>
          </div>

          {/* --- PROVIDER: GOOGLE OAUTH --- */}
          <div
            className={cn(
              "card-base p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
              googleIdentity
                ? "card-base--hover border-border-strong/60"
                : "opacity-90 hover:opacity-100",
            )}
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="size-12 rounded-xl bg-surface-2 border border-border flex items-center justify-center shrink-0">
                <FcGoogle className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-foreground text-base">
                    Google Sign-In
                  </h4>
                  {googleIdentity ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-success/12 text-success border border-success/25">
                      <CheckCircle2 className="w-3 h-3" /> Đã liên kết
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground border border-border">
                      Chưa kết nối
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 font-mono truncate">
                  {googleIdentity?.provider_email ||
                    googleIdentity?.provider_user_id ||
                    "Đăng nhập nhanh chỉ với 1 chạm thông qua Google"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              {googleIdentity ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleUnlink("google")}
                  disabled={isUnlinking || totalConnected <= 1}
                  className="rounded-xl text-xs font-semibold border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  title={
                    totalConnected <= 1
                      ? "Không thể hủy liên kết phương thức duy nhất"
                      : "Hủy liên kết tài khoản Google"
                  }
                >
                  {isUnlinking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Unlink className="w-3.5 h-3.5" />
                  )}
                  Hủy liên kết
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="brand"
                  onClick={() => handleOpenLinkModal("google")}
                  className="rounded-xl text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Liên kết Google
                </Button>
              )}
            </div>
          </div>

          {/* --- PROVIDER: FACEBOOK OAUTH --- */}
          <div
            className={cn(
              "card-base p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
              facebookIdentity
                ? "card-base--hover border-border-strong/60"
                : "opacity-90 hover:opacity-100",
            )}
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="size-12 rounded-xl bg-surface-2 border border-border flex items-center justify-center shrink-0">
                <FaFacebook className="w-6 h-6 text-info" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-foreground text-base">
                    Facebook Sign-In
                  </h4>
                  {facebookIdentity ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-success/12 text-success border border-success/25">
                      <CheckCircle2 className="w-3 h-3" /> Đã liên kết
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground border border-border">
                      Chưa kết nối
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 font-mono truncate">
                  {facebookIdentity?.provider_email ||
                    facebookIdentity?.provider_user_id ||
                    "Đăng nhập qua tài khoản mạng xã hội Facebook"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              {facebookIdentity ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleUnlink("facebook")}
                  disabled={isUnlinking || totalConnected <= 1}
                  className="rounded-xl text-xs font-semibold border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  title={
                    totalConnected <= 1
                      ? "Không thể hủy liên kết phương thức duy nhất"
                      : "Hủy liên kết tài khoản Facebook"
                  }
                >
                  {isUnlinking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Unlink className="w-3.5 h-3.5" />
                  )}
                  Hủy liên kết
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="brand"
                  onClick={() => handleOpenLinkModal("facebook")}
                  className="rounded-xl text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Liên kết Facebook
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. MỞ RỘNG (SẮP HỖ TRỢ) */}
      <div className="space-y-3.5 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Phương thức sắp hỗ trợ
          </h3>
          <span className="text-[11px] text-muted-foreground font-medium">
            Mở rộng đa nhà cung cấp
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {[
            { icon: Github, name: "GitHub OAuth", desc: "Dành cho lập trình viên" },
            { icon: FaApple, name: "Apple ID", desc: "Bảo mật trên hệ sinh thái Apple" },
            { icon: FaMicrosoft, name: "Microsoft Entra ID", desc: "Tài khoản tổ chức" },
          ].map(({ icon: Icon, name, desc }) => (
            <div
              key={name}
              className="rounded-2xl bg-surface-1 border border-border p-4 flex items-center gap-3 opacity-65 select-none"
            >
              <div className="size-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">
                  {name}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. DIALOG LIÊN KẾT GOOGLE / FACEBOOK */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border p-6 rounded-3xl shadow-floating">
          <DialogHeader>
            <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-3">
              {selectedProvider === "google" ? (
                <FcGoogle className="w-6 h-6" />
              ) : (
                <FaFacebook className="w-6 h-6 text-info" />
              )}
            </div>
            <DialogTitle className="font-display text-xl font-bold text-foreground">
              Liên kết tài khoản {selectedProvider === "google" ? "Google" : "Facebook"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Kết nối tài khoản mạng xã hội vào hồ sơ hiện tại của bạn để đăng nhập nhanh hơn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 mt-3">
            <div className="p-4 rounded-2xl bg-surface-1 border border-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-primary" /> Xác thực OAuth 2.0
                </span>
                <span className="text-[10px] bg-primary/12 text-primary px-2 py-0.5 rounded-full font-bold">
                  Chính thức
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Mở cổng xác thực chính thức của{" "}
                {selectedProvider === "google" ? "Google" : "Facebook"} để cấp quyền truy cập an toàn.
              </p>
              <Button
                type="button"
                variant="brand"
                loading={isRedirecting}
                disabled={isRedirecting}
                onClick={() => void handleStartOAuthLink()}
                className="w-full h-11 rounded-xl text-xs font-bold"
              >
                {!isRedirecting &&
                  (selectedProvider === "google" ? (
                    <FcGoogle className="w-4 h-4" />
                  ) : (
                    <FaFacebook className="w-4 h-4" />
                  ))}
                Tiếp tục xác thực với{" "}
                {selectedProvider === "google" ? "Google" : "Facebook"}
              </Button>
            </div>

            {isDevMode && (
              <>
                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
                    Dev Test
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                <form
                  onSubmit={handleSimulateLink}
                  className="p-4 rounded-2xl bg-primary/5 border border-primary/25 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Mô phỏng liên kết (chỉ hiển thị khi dev)
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <Label className="text-[11px] font-medium text-muted-foreground">
                        Email giả lập từ Provider
                      </Label>
                      <Input
                        type="email"
                        value={testEmail}
                        onChange={(e) => setTestEmail(e.target.value)}
                        required
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-medium text-muted-foreground">
                        Provider User ID
                      </Label>
                      <Input
                        type="text"
                        value={testUserId}
                        onChange={(e) => setTestUserId(e.target.value)}
                        required
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="outline"
                    loading={isLinking}
                    disabled={isLinking}
                    className="w-full mt-1 rounded-xl text-xs font-bold"
                  >
                    {!isLinking && <Check className="w-4 h-4" />}
                    Xác nhận liên kết demo
                  </Button>
                </form>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 5. DIALOG ĐỔI MẬT KHẨU TRỰC TIẾP TRONG TÀI KHOẢN */}
      <Dialog
        open={passwordModalOpen}
        onOpenChange={(open) => {
          setPasswordModalOpen(open);
          if (!open) resetPasswordForm();
        }}
      >
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border border-border p-6 rounded-3xl shadow-floating">
          <DialogHeader>
            <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-3 text-primary">
              <KeyRound className="w-6 h-6" />
            </div>
            <DialogTitle className="font-display text-xl font-bold text-foreground">
              Đổi mật khẩu
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Nhập mật khẩu hiện tại và tạo mật khẩu mới để bảo vệ tài khoản của bạn.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleChangePassword} className="space-y-4 mt-2">
            <AuthInputField
              id="account-currentPassword"
              label="Mật khẩu hiện tại"
              icon={Lock}
              type={showCurrentPwd ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu hiện tại"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowCurrentPwd((p) => !p)}
                  aria-label={showCurrentPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showCurrentPwd ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />

            <AuthInputField
              id="account-newPassword"
              label="Mật khẩu mới"
              icon={Lock}
              type={showNewPwd ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Tạo mật khẩu mới"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowNewPwd((p) => !p)}
                  aria-label={showNewPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showNewPwd ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />

            <PasswordStrengthMeter
              password={newPassword}
              visible={Boolean(newPassword)}
            />

            <AuthInputField
              id="account-confirmPassword"
              label="Xác nhận mật khẩu mới"
              icon={Lock}
              type="password"
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={
                confirmPassword.length > 0 && confirmPassword !== newPassword
              }
              errorMessage={
                confirmPassword.length > 0 && confirmPassword !== newPassword
                  ? "Mật khẩu xác nhận không khớp"
                  : undefined
              }
              required
            />

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPasswordModalOpen(false)}
                disabled={isChangingPassword}
                className="rounded-xl font-semibold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="brand"
                loading={isChangingPassword}
                disabled={
                  isChangingPassword ||
                  !currentPassword ||
                  !newPassword ||
                  confirmPassword !== newPassword
                }
                className="rounded-xl font-semibold"
              >
                Lưu mật khẩu mới
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. DIALOG XÁC NHẬN HỦY LIÊN KẾT */}
      <Dialog
        open={!!unlinkTarget}
        onOpenChange={(open) => {
          if (!open) setUnlinkTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm bg-card text-card-foreground border border-border rounded-3xl shadow-floating">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              Hủy liên kết{" "}
              {unlinkTarget === "google" ? "Google" : "Facebook"}?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Bạn sẽ không thể đăng nhập bằng tài khoản{" "}
              <strong className="text-foreground">
                {unlinkTarget === "google" ? "Google" : "Facebook"}
              </strong>{" "}
              cho đến khi liên kết lại.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setUnlinkTarget(null)}
              disabled={isUnlinking}
              className="rounded-xl font-semibold"
            >
              Giữ lại
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmUnlink}
              disabled={isUnlinking}
              className="rounded-xl font-bold"
            >
              {isUnlinking ? (
                <Loader2
                  className="size-4 mr-1.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Unlink className="size-4 mr-1.5" aria-hidden="true" />
              )}
              Hủy liên kết
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LinkedAccountsTab;
