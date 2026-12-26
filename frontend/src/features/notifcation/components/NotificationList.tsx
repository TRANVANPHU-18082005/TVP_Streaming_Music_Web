import { useEffect } from "react";
import { Bell, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useNotifications } from "../hooks/useNotifications";

export const NotificationList = ({ onClose }: { onClose: () => void }) => {
  const { notifications, isLoading } = useNotifications();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        role="region"
        aria-label="Danh sách thông báo"
        className="absolute right-0 mt-2 w-80 sm:w-96 bg-popover text-popover-foreground border border-border/70 rounded-2xl shadow-floating z-50 overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-surface-1/60">
          <span className="font-display text-sm font-bold text-foreground">
            Thông báo
          </span>
          {notifications.length > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
              {notifications.length}
            </span>
          )}
        </div>

        <div className="max-h-96 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
              Đang tải thông báo…
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
              <div className="size-11 rounded-2xl bg-surface-2 flex items-center justify-center text-muted-foreground">
                <Bell className="size-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Không có thông báo nào
              </p>
              <p className="text-xs text-muted-foreground">
                Các cập nhật mới nhất sẽ xuất hiện tại đây.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const senderName =
                (item.senderId as { fullName?: string; username?: string } | undefined)
                  ?.fullName ||
                (item.senderId as { fullName?: string; username?: string } | undefined)
                  ?.username ||
                "TVP";
              const senderAvatar = item.senderId?.avatar;

              return (
                <div
                  key={item._id}
                  className={cn(
                    "px-4 py-3.5 hover:bg-surface-2/70 cursor-pointer flex items-start gap-3 border-b border-border/40 last:border-b-0 transition-colors",
                    !item.isRead && "bg-primary/5",
                  )}
                >
                  <Avatar className="size-10 border border-border/60 shrink-0">
                    <AvatarImage src={senderAvatar} className="object-cover" />
                    <AvatarFallback className="text-xs font-bold bg-primary/12 text-primary">
                      {senderName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground line-clamp-2 leading-snug">
                      {item.message}
                    </p>
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      {formatDistanceToNow(new Date(item.createdAt), {
                        addSuffix: true,
                        locale: vi,
                      })}
                    </span>
                  </div>
                  {!item.isRead && (
                    <span
                      className="size-2 rounded-full bg-primary shrink-0 mt-2"
                      aria-label="Chưa đọc"
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
};

export default NotificationList;
