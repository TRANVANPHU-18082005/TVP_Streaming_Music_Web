import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  User as UserIcon,
  Shield,
  Lock,
  ShieldCheck,
  Mail,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  PenSquare,
  Eye,
  Trash2,
  Unlock,
  Mic2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { acquireScrollLock } from "@/utils/scrollLock";
import type { User as UserType } from "../types";

// UI Components
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Helper/Feature components
import { getInitialsTextAvartar } from "@/utils/genTextAvartar";
import { UserActivityLog } from "./UserActivityLog";

interface UserDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType | null;
  onEdit: (user: UserType) => void;
  onBlock: (user: UserType) => void;
  onDelete: (user: UserType) => void;
}

export const UserDetailDrawer: React.FC<UserDetailDrawerProps> = ({
  isOpen,
  onClose,
  user,
  onEdit,
  onBlock,
  onDelete,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("info");
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const handleClose = useCallback(() => {
    if (closeTimerRef.current !== null) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsClosing(false);
      onClose();
    }, 260);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !user) return;
    const release = acquireScrollLock("user-detail-drawer", {
      compensateScrollbar: true,
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [isOpen, user, handleClose]);

  if (!isOpen || !user) return null;

  const renderRoleBadge = (role: string) => {
    const roleLower = role.toLowerCase();
    if (roleLower === "admin") {
      return (
        <Badge variant="destructive" className="gap-1">
          <Shield className="size-3" /> Quản trị
        </Badge>
      );
    }
    if (roleLower === "artist") {
      return (
        <Badge className="bg-warning/15 text-warning gap-1 hover:bg-warning/20 border border-warning/25">
          <Mic2 className="size-3" /> Nghệ sĩ
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <UserIcon className="size-3" /> Người dùng
      </Badge>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] overflow-hidden flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết tài khoản ${user.fullName}`}
    >
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 bg-overlay/75 backdrop-blur-sm transition-opacity duration-300",
          isClosing ? "opacity-0" : "opacity-100",
        )}
        onClick={handleClose}
      />

      {/* Drawer Panel */}
      <div
        className={cn(
          "relative w-full max-w-md h-full bg-background shadow-floating border-l border-border flex flex-col transition-transform duration-300 ease-in-out",
          isClosing ? "translate-x-full" : "translate-x-0",
        )}
      >
        {/* Header (Hero Info) */}
        <div className="relative bg-muted/30 p-6 pt-12 border-b border-border shrink-0 flex flex-col items-center text-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Đóng chi tiết người dùng"
            onClick={handleClose}
            className="absolute top-4 left-4 h-8 w-8 rounded-full bg-background/70 hover:bg-background shadow-sm"
          >
            <ChevronRight className="size-4" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit(user)}
            className="absolute top-4 right-4 h-8 gap-2 bg-background shadow-sm"
          >
            <PenSquare className="size-3.5" />
            <span className="hidden sm:inline">Chỉnh sửa</span>
          </Button>

          <Avatar className="size-24 border-4 border-background shadow-raised mb-4">
            <AvatarImage src={user.avatar} className="object-cover" />
            <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
              {getInitialsTextAvartar(user.fullName)}
            </AvatarFallback>
          </Avatar>

          <h2 className="text-xl font-bold font-display text-foreground flex items-center justify-center gap-2">
            {user.fullName}
            {user.isVerified && (
              <CheckCircle2 className="size-5 text-info shrink-0" />
            )}
          </h2>
          <p className="text-sm text-muted-foreground mb-3 font-medium">
            @{user.username || user._id.slice(-6)}
          </p>

          <div className="flex flex-wrap justify-center gap-2">
            {renderRoleBadge(user.role)}
            <Badge
              variant={user.isActive ? "default" : "destructive"}
              className={cn(
                "font-medium shadow-none",
                user.isActive &&
                  "bg-success/15 text-success hover:bg-success/20 border border-success/25",
              )}
            >
              {user.isActive ? "Hoạt động" : "Bị khóa"}
            </Badge>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <Tabs
            defaultValue="info"
            className="flex-1 flex flex-col w-full"
            value={activeTab}
            onValueChange={setActiveTab}
          >
            <div className="px-6 pt-4 shrink-0 bg-background border-b border-border z-10">
              <TabsList className="w-full grid grid-cols-3 bg-muted/50 p-1">
                <TabsTrigger
                  value="info"
                  className="text-xs font-semibold data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md"
                >
                  Thông tin
                </TabsTrigger>
                <TabsTrigger
                  value="security"
                  className="text-xs font-semibold data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md"
                >
                  Bảo mật
                </TabsTrigger>
                <TabsTrigger
                  value="activity"
                  className="text-xs font-semibold data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md"
                >
                  Hoạt động
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {/* TAB: INFO */}
              <TabsContent
                value="info"
                className="m-0 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300"
              >
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground/80 uppercase tracking-wider flex items-center gap-2">
                    <UserIcon className="size-4" /> Chi tiết liên hệ
                  </h3>
                  <div className="bg-card border border-border rounded-xl p-4 space-y-4 shadow-sm">
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                        Email
                      </p>
                      <div className="flex items-center gap-2 text-sm font-medium break-all">
                        <Mail className="size-4 text-muted-foreground shrink-0" />
                        {user.email}
                      </div>
                    </div>
                    <Separator />
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                        ID Người dùng
                      </p>
                      <p className="text-xs font-mono text-muted-foreground break-all">
                        {user._id}
                      </p>
                    </div>
                    <Separator />
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                        Ngày tham gia
                      </p>
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="size-4 text-muted-foreground shrink-0" />
                        {new Date(user.createdAt).toLocaleDateString("vi-VN", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground/80 uppercase tracking-wider flex items-center gap-2">
                    <PenSquare className="size-4" /> Tiểu sử
                  </h3>
                  <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
                    {user.bio ? (
                      <p className="text-sm text-foreground/90 whitespace-pre-wrap">
                        {user.bio}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">
                        Người dùng này chưa có tiểu sử.
                      </p>
                    )}
                  </div>
                </div>

                {user.role === "artist" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      handleClose();
                      navigate("/admin/artists");
                    }}
                    className="w-full gap-2 border-primary/25 text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <Eye className="size-4" /> Xem hồ sơ Nghệ sĩ
                  </Button>
                )}
              </TabsContent>

              {/* TAB: SECURITY */}
              <TabsContent
                value="security"
                className="m-0 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300"
              >
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground/80 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="size-4" /> Trạng thái tài khoản
                  </h3>

                  <div className="bg-card border border-border rounded-xl p-4 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">Xác minh Email</span>
                        <span className="text-[11px] text-muted-foreground">
                          Tài khoản đã được xác thực
                        </span>
                      </div>
                      {user.isVerified ? (
                        <Badge className="bg-success/15 text-success hover:bg-success/20 shadow-none border border-success/25 shrink-0">
                          <CheckCircle2 className="size-3 mr-1" /> Đã xác minh
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="text-muted-foreground shadow-none shrink-0"
                        >
                          Chưa xác minh
                        </Badge>
                      )}
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">Quyền truy cập</span>
                        <span className="text-[11px] text-muted-foreground">
                          Đăng nhập vào hệ thống
                        </span>
                      </div>
                      {user.isActive ? (
                        <Badge className="bg-success/15 text-success hover:bg-success/20 shadow-none border border-success/25 shrink-0">
                          Được phép
                        </Badge>
                      ) : (
                        <Badge
                          variant="destructive"
                          className="shadow-none shrink-0"
                        >
                          <Lock className="size-3 mr-1" /> Bị chặn
                        </Badge>
                      )}
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">Đổi mật khẩu</span>
                        <span className="text-[11px] text-muted-foreground">
                          Yêu cầu đổi MK ở lần đăng nhập tới
                        </span>
                      </div>
                      {user.mustChangePassword ? (
                        <Badge className="bg-warning/15 text-warning hover:bg-warning/20 shadow-none border border-warning/25 shrink-0">
                          Bắt buộc
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="text-muted-foreground shadow-none shrink-0"
                        >
                          Không
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-destructive uppercase tracking-wider flex items-center gap-2">
                    <AlertTriangle className="size-4" /> Vùng nguy hiểm
                  </h3>

                  <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 space-y-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onBlock(user)}
                      className={cn(
                        "w-full justify-start",
                        user.isActive
                          ? "border-warning/30 text-warning hover:bg-warning/10 hover:text-warning"
                          : "border-success/30 text-success hover:bg-success/10 hover:text-success",
                      )}
                    >
                      {user.isActive ? (
                        <Lock className="size-4 mr-2" />
                      ) : (
                        <Unlock className="size-4 mr-2" />
                      )}
                      {user.isActive
                        ? "Khóa tài khoản này"
                        : "Mở khóa tài khoản"}
                    </Button>

                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => onDelete(user)}
                      className="w-full justify-start"
                    >
                      <Trash2 className="size-4 mr-2" /> Xóa vĩnh viễn tài khoản
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* TAB: ACTIVITY */}
              <TabsContent
                value="activity"
                className="m-0 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-10"
              >
                <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                  <UserActivityLog user={user} />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>,
    document.body,
  );
};
