import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Globe, Lock, Link as LinkIcon, Loader2, ListMusic } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { usePlaylistMutations } from "@/features/playlist/hooks/usePlaylistMutations";
import type { PlaylistVisibility } from "@/features/playlist/schemas/playlist.schema";

const VISIBILITY_CHOICES: {
  id: PlaylistVisibility;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    id: "public",
    label: "Công khai",
    icon: Globe,
    activeClass: "border-success/40 bg-success/10 text-success",
  },
  {
    id: "private",
    label: "Riêng tư",
    icon: Lock,
    activeClass: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  {
    id: "unlisted",
    label: "Bảo mật link",
    icon: LinkIcon,
    activeClass: "border-info/40 bg-info/10 text-info",
  },
];

export function CreatePlaylistModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const { createQuickPlaylistAsync, isCreating } = usePlaylistMutations();
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<PlaylistVisibility>("public");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Vui lòng nhập tên danh sách phát");
      return;
    }

    try {
      const res = await createQuickPlaylistAsync({
        title: trimmed,
        visibility,
      });
      setTitle("");
      setVisibility("public");
      onOpenChange(false);
      if (res?.data?._id) {
        navigate(`/playlists/${res.data._id}`);
      }
    } catch {
      // toast handled by mutation onError
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border/70 text-foreground rounded-2xl shadow-floating sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <ListMusic className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-display font-extrabold tracking-tight">
                Tạo danh sách phát mới
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Tạo nhanh playlist và thêm bài hát ngay lập tức.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-5 mt-2">
          <div className="space-y-2">
            <Label
              htmlFor="profile-create-playlist-title"
              className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              Tên playlist <span className="text-destructive">*</span>
            </Label>
            <Input
              id="profile-create-playlist-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Nhạc chill buổi tối..."
              maxLength={100}
              autoFocus
              className="h-11 bg-surface-1 border-border/70 rounded-xl text-sm font-medium focus-visible:ring-1 focus-visible:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Quyền riêng tư
            </span>
            <div className="grid grid-cols-3 gap-2">
              {VISIBILITY_CHOICES.map((choice) => {
                const Icon = choice.icon;
                const active = visibility === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setVisibility(choice.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-semibold transition-all",
                      active
                        ? choice.activeClass
                        : "border-border/60 bg-surface-1 text-muted-foreground hover:text-foreground hover:border-primary/30",
                    )}
                  >
                    <Icon className="size-4" />
                    <span className="truncate">{choice.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isCreating}
              onClick={() => onOpenChange(false)}
              className="rounded-xl font-semibold"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isCreating || !title.trim()}
              className="rounded-xl bg-primary text-primary-foreground font-bold shadow-brand hover:bg-primary/90 min-w-[120px]"
            >
              {isCreating ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-1.5" />
                  Đang tạo...
                </>
              ) : (
                "Tạo ngay"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
