import { useState, useEffect } from "react";
import { Search, Loader2, X } from "lucide-react";
import { useUsersQuery } from "@/features/user/hooks/useUsersQuery";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useDebounce } from "@/hooks/useDebounce";

interface UserSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (userId: string) => void;
  title?: string;
}

export const UserSelectModal = ({
  isOpen,
  onClose,
  onSelect,
  title = "Chọn người dùng",
}: UserSelectModalProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { data, isLoading } = useUsersQuery({
    page: 1,
    limit: 12,
    keyword: debouncedSearch,
  });

  useEffect(() => {
    if (isOpen) setSearchTerm("");
  }, [isOpen]);

  const users = data?.users || [];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{title}</DialogTitle>
          <DialogDescription>
            Tìm theo email, tên hiển thị hoặc username để cấp quyền Karaoke.
          </DialogDescription>
        </DialogHeader>

        <div className="relative mt-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm người dùng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rounded-full bg-surface-1 pl-9 pr-8"
          />
          {searchTerm && (
            <button
              type="button"
              aria-label="Xóa tìm kiếm"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <ScrollArea className="mt-2 h-[300px] rounded-2xl border border-border/65 bg-surface-1/60 p-2">
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Không tìm thấy người dùng nào.
            </div>
          ) : (
            <div className="space-y-1">
              {users.map((user) => {
                const name = user.fullName || user.username || "Ẩn danh";
                const handle = user.username || "unknown";
                const initials = (user.username || user.fullName || "?")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <button
                    key={user._id}
                    type="button"
                    onClick={() => onSelect(user._id)}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-accent/60"
                  >
                    <Avatar className="size-10 shrink-0 border border-border/70">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="bg-primary/15 text-xs font-bold text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        @{handle} • {user.email}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <div className="mt-1 flex justify-end">
          <Button variant="outline" onClick={onClose} className="rounded-full">
            Hủy bỏ
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
