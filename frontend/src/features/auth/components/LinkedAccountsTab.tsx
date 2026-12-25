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
} from "lucide-react";
import { FaFacebook, FaApple, FaMicrosoft } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { toast } from "sonner";
import { useLinkedAccounts } from "../hooks/useLinkedAccounts";
import { useAppSelector } from "@/store/hooks";
import { env } from "@/config/env";
import { AUTH_PATHS } from "@/config/paths";
import { Link } from "react-router-dom";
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

  // Modal test liên kết nhanh cho developer / testing
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<"google" | "facebook">("google");
  const [testEmail, setTestEmail] = useState("");
  const [testUserId, setTestUserId] = useState("");
  const [unlinkTarget, setUnlinkTarget] = useState<"google" | "facebook" | null>(null);

  // Kiểm tra trạng thái từng provider
  const pwdIdentity = useMemo(
    () => identities.find((i) => i.provider === "password"),
    [identities]
  );
  const googleIdentity = useMemo(
    () => identities.find((i) => i.provider === "google"),
    [identities]
  );
  const facebookIdentity = useMemo(
    () => identities.find((i) => i.provider === "facebook"),
    [identities]
  );

  const totalConnected = identities.length;

  const handleOpenLinkModal = (provider: "google" | "facebook") => {
    setSelectedProvider(provider);
    const randomId = `${provider}_${Math.floor(100000000 + Math.random() * 900000000)}`;
    const defaultEmail = `${user?.username || "user"}.${provider}@gmail.com`;
    setTestUserId(randomId);
    setTestEmail(defaultEmail);
    setModalOpen(true);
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
      }
    );
  };

  const handleUnlink = (provider: "google" | "facebook") => {
    if (totalConnected <= 1) {
      toast.warning("Bạn không thể hủy liên kết phương thức đăng nhập cuối cùng.");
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

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto" aria-busy="true" aria-label="Đang tải liên kết tài khoản">
        <div className="skeleton h-40 rounded-3xl" />
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      {/* 1. HEADER CARD */}
      <div className="relative overflow-hidden rounded-3xl card-base glass-frosted bg-mesh-brand border border-border p-6 sm:p-8 shadow-elevated">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-64 h-64 bg-wave-2/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-2xl gradient-brand flex items-center justify-center shadow-brand shrink-0">
              <ShieldCheck className="w-7 h-7 text-primary-foreground" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  Bảo mật & Liên kết tài khoản
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary/12 text-primary border border-primary/25 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Enterprise Auth
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                Quản lý các tài khoản mạng xã hội và phương thức đăng nhập được kết nối với hồ sơ của bạn. Bạn có thể sử dụng bất kỳ phương thức đã liên kết nào để đăng nhập vào cùng một tài khoản này.
              </p>
            </div>
          </div>

          <div className="bg-surface-2/80 border border-border rounded-2xl px-4 py-3 flex items-center gap-3 shrink-0 self-stretch sm:self-auto justify-center">
            <div className="text-right">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Phương thức kết nối
              </p>
              <p className="text-lg font-bold font-mono text-foreground leading-none mt-0.5">
                {totalConnected} / 3
              </p>
            </div>
            <div className="size-9 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <Link2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* CẢNH BÁO AN TOÀN ENTERPRISE */}
        <div className="mt-6 bg-warning/10 border border-warning/25 rounded-2xl p-4 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
          <div className="text-xs text-foreground/85 leading-relaxed">
            <span className="font-bold text-warning">Quy tắc chống mất tài khoản (Account Lockout Prevention):</span> Hệ thống yêu cầu bạn phải duy trì ít nhất <strong>1 phương thức xác thực</strong> hoạt động. Bạn không thể hủy liên kết phương thức đăng nhập cuối cùng.
          </div>
        </div>
      </div>

      {/* 2. DANH SÁCH PHƯƠNG THỨC LIÊN KẾT */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground px-1">
          Phương thức đăng nhập đang hoạt động
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {/* --- PROVIDER: EMAIL & PASSWORD --- */}
          <div className="group card-base card-base--hover p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-foreground text-base">Email & Mật khẩu</h4>
                  {(pwdIdentity || user?.email) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-success/12 text-success border border-success/25">
                      <CheckCircle2 className="w-3 h-3" /> Đã kết nối
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {pwdIdentity?.provider_email || user?.email || "Chưa thiết lập email"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              {(pwdIdentity || user?.email) ? (
                <Button asChild variant="secondary" className="rounded-xl text-xs font-semibold">
                  <Link to={AUTH_PATHS.FORGOT_PASSWORD}>
                    <KeyRound className="w-3.5 h-3.5 text-primary" /> Đổi mật khẩu
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="brand" className="rounded-xl text-xs font-semibold">
                  <Link to={AUTH_PATHS.FORGOT_PASSWORD}>
                    <Plus className="w-3.5 h-3.5" /> Thiết lập mật khẩu
                  </Link>
                </Button>
              )}
            </div>
          </div>

          {/* --- PROVIDER: GOOGLE OAUTH --- */}
          <div
            className={cn(
              "group card-base p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
              googleIdentity ? "card-base--hover border-border-strong/60" : "opacity-85 hover:opacity-100",
            )}
          >
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-xl bg-surface-2 border border-border flex items-center justify-center shrink-0">
                <FcGoogle className="w-7 h-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-foreground text-base">Google Sign-In</h4>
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
                <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                  {googleIdentity?.provider_email || googleIdentity?.provider_user_id || "Đăng nhập nhanh chỉ với 1 chạm thông qua Google"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              {googleIdentity ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleUnlink("google")}
                  disabled={isUnlinking || totalConnected <= 1}
                  className="rounded-xl text-xs font-semibold border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  title={totalConnected <= 1 ? "Không thể hủy liên kết phương thức duy nhất" : "Hủy liên kết tài khoản Google"}
                >
                  {isUnlinking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlink className="w-3.5 h-3.5" />}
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
              "group card-base p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4",
              facebookIdentity ? "card-base--hover border-border-strong/60" : "opacity-85 hover:opacity-100",
            )}
          >
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-xl bg-surface-2 border border-border flex items-center justify-center shrink-0">
                <FaFacebook className="w-7 h-7 text-info" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-foreground text-base">Facebook Sign-In</h4>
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
                <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                  {facebookIdentity?.provider_email || facebookIdentity?.provider_user_id || "Đăng nhập qua tài khoản mạng xã hội Facebook"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              {facebookIdentity ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleUnlink("facebook")}
                  disabled={isUnlinking || totalConnected <= 1}
                  className="rounded-xl text-xs font-semibold border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  title={totalConnected <= 1 ? "Không thể hủy liên kết phương thức duy nhất" : "Hủy liên kết tài khoản Facebook"}
                >
                  {isUnlinking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlink className="w-3.5 h-3.5" />}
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

      {/* 3. MỞ RỘNG ENTERPRISE IDENTITIES (COMING SOON) */}
      <div className="space-y-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground px-1">
            Mở rộng chuẩn Enterprise (Sắp hỗ trợ)
          </h3>
          <span className="text-[11px] text-muted-foreground font-medium">
            Kiến trúc đa nhà cung cấp N-Identities
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-surface-1 border border-border p-4 flex items-center gap-3 opacity-60 select-none">
            <div className="size-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
              <Github className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">GitHub OAuth</p>
              <p className="text-[10px] text-muted-foreground">Dành cho Developer</p>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-1 border border-border p-4 flex items-center gap-3 opacity-60 select-none">
            <div className="size-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
              <FaApple className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">Apple ID</p>
              <p className="text-[10px] text-muted-foreground">Bảo mật tuyệt đối</p>
            </div>
          </div>

          <div className="rounded-2xl bg-surface-1 border border-border p-4 flex items-center gap-3 opacity-60 select-none">
            <div className="size-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
              <FaMicrosoft className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">Microsoft Entra ID</p>
              <p className="text-[10px] text-muted-foreground">Doanh nghiệp</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. MODAL TEST LIÊN KẾT NHANH (ON-DEMAND SIMULATED & OAUTH LINKING) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md bg-card text-card-foreground border-border p-6 rounded-3xl shadow-floating">
          <DialogHeader>
            <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-3">
              {selectedProvider === "google" ? (
                <FcGoogle className="w-6 h-6" />
              ) : (
                <FaFacebook className="w-6 h-6 text-info" />
              )}
            </div>
            <DialogTitle className="font-display text-xl font-bold text-foreground">
              Liên kết tài khoản {selectedProvider.toUpperCase()}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Chọn phương thức kết nối tài khoản mạng xã hội vào hồ sơ của bạn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 my-4">
            {/* Lựa chọn 1: OAuth Chuẩn */}
            <div className="p-4 rounded-2xl bg-surface-1 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-primary" /> Chuẩn OAuth 2.0 Redirect
                </span>
                <span className="text-[10px] bg-primary/12 text-primary px-2 py-0.5 rounded-full font-bold">
                  Production
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-normal">
                Chuyển hướng sang cổng xác thực chính thức của {selectedProvider.toUpperCase()} để xin quyền truy cập.
              </p>
              <Button asChild variant="secondary" className="w-full rounded-xl text-xs font-bold">
                <a href={`${env.API_URL}/auth/${selectedProvider}`}>
                  {selectedProvider === "google" ? (
                    <FcGoogle className="w-4 h-4" />
                  ) : (
                    <FaFacebook className="w-4 h-4 text-info" />
                  )}
                  Chuyển hướng xác thực ngay
                </a>
              </Button>
            </div>

            <div className="relative flex items-center justify-center">
              <span className="w-full border-t border-border" />
              <span className="absolute bg-card px-3 text-[10px] font-bold text-muted-foreground uppercase">
                Hoặc Test Demo API
              </span>
            </div>

            {/* Lựa chọn 2: Simulate Linking cho dev & test */}
            <form
              onSubmit={handleSimulateLink}
              className="p-4 rounded-2xl bg-primary/5 border border-primary/25 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Mô phỏng Liên kết nhanh (Dev Test)
                </span>
                <span className="text-[10px] bg-success/12 text-success px-2 py-0.5 rounded-full font-bold">
                  Instant
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-normal">
                Cho phép bạn kiểm tra tính năng liên kết và hủy liên kết trực tiếp trên giao diện mà không cần cấu hình API Key từ Google/Facebook.
              </p>

              <div className="space-y-2.5 pt-1">
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">
                    Email giả lập từ Provider:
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
                    Provider User ID:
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
                variant="brand"
                loading={isLinking}
                disabled={isLinking}
                className="w-full mt-2 rounded-xl text-xs font-bold"
              >
                {!isLinking && <Check className="w-4 h-4" />}
                Xác nhận Liên kết Demo ngay
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* 5. DIALOG XÁC NHẬN HỦY LIÊN KẾT */}
      <Dialog
        open={!!unlinkTarget}
        onOpenChange={(open) => {
          if (!open) setUnlinkTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm bg-card text-card-foreground border border-border/70 rounded-2xl shadow-floating">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              Hủy liên kết {unlinkTarget?.toUpperCase()}?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Bạn sẽ không thể đăng nhập bằng tài khoản{" "}
              <strong className="text-foreground uppercase">{unlinkTarget}</strong>{" "}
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
                <Loader2 className="size-4 mr-1.5 animate-spin" aria-hidden="true" />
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
