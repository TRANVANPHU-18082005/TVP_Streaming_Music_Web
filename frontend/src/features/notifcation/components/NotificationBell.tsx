import { useState } from "react";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotificationListener } from "../hooks/useNotificationListener";
import { useNotifications } from "../hooks/useNotifications";
import NotificationList from "./NotificationList";

export const NotificationBell = () => {
  useNotificationListener();
  const { unreadCount, markAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && unreadCount > 0) {
      markAsRead();
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        aria-label={
          unreadCount > 0
            ? `Thông báo (${unreadCount} chưa đọc)`
            : "Thông báo"
        }
        aria-expanded={isOpen}
        className="relative flex items-center justify-center size-9 rounded-full hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell
          className={cn(
            "size-5 transition-colors",
            unreadCount > 0 ? "text-foreground" : "text-muted-foreground",
          )}
          aria-hidden="true"
        />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold font-mono tabular-nums min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full border-2 border-background">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && <NotificationList onClose={() => setIsOpen(false)} />}
    </div>
  );
};

export default NotificationBell;
