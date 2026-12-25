import React, { useEffect, useState, memo } from "react";
import { createPortal } from "react-dom";
import { X, Lock, Globe, Check, Radio } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { searchApi } from "@/features/search";
import { useDebounce } from "@/hooks/useDebounce";
import { acquireScrollLock } from "@/utils/scrollLock";
import type { RoomTheme } from "../types/room.types";
import { ROOM_THEMES } from "../types/room.types";
import type { CreateRoomPayload } from "../api/room.api";
import { cn } from "@/lib/utils";

interface Props {
  onClose: () => void;
  onSubmit: (payload: CreateRoomPayload) => Promise<void>;
  isLoading?: boolean;
}

const CreateRoomModal = memo(({ onClose, onSubmit, isLoading }: Props) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<RoomTheme>("bar");
  const [isPublic, setIsPublic] = useState(true);
  const [password, setPassword] = useState("");
  const [queueMode, setQueueMode] = useState<"open" | "approval">("open");
  const [starterQuery, setStarterQuery] = useState("");
  const debouncedStarter = useDebounce(starterQuery, 350);
  const [starterHits, setStarterHits] = useState<
    { id: string; title: string; kind: "track" | "playlist" }[]
  >([]);
  const [starter, setStarter] = useState<{
    id: string;
    title: string;
    kind: "track" | "playlist";
  } | null>(null);

  useEffect(() => {
    const release = acquireScrollLock("CreateRoomModal");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [onClose, isLoading]);

  useEffect(() => {
    if (!debouncedStarter.trim()) {
      setStarterHits([]);
      return;
    }
    searchApi
      .search({ q: debouncedStarter, limit: 5 })
      .then((data) => {
        const tracks = (data.tracks ?? []).slice(0, 4).map((item) => ({
          id: item._id,
          title: item.title,
          kind: "track" as const,
        }));
        const playlists = (data.playlists ?? []).slice(0, 3).map((item) => ({
          id: item._id,
          title: item.title,
          kind: "playlist" as const,
        }));
        setStarterHits([...tracks, ...playlists]);
      })
      .catch(() => setStarterHits([]));
  }, [debouncedStarter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!isPublic && !password.trim()) return;
    await onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      theme,
      isPublic,
      queueMode,
      password: !isPublic ? password.trim() : undefined,
      trackId: starter?.kind === "track" ? starter.id : undefined,
      playlistId: starter?.kind === "playlist" ? starter.id : undefined,
    });
  };

  const canSubmit =
    Boolean(name.trim()) && (isPublic || Boolean(password.trim())) && !isLoading;

  const modalContent = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-overlay/70 backdrop-blur-sm"
        onClick={() => !isLoading && onClose()}
        aria-hidden="true"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-room-title"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="relative flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-border/75 bg-card text-card-foreground shadow-floating"
      >
        {/* Header */}
        <div className="flex items-center justify-between shrink-0 border-b border-border/60 bg-surface-1/75 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="size-8 rounded-xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center">
              <Radio className="size-4" />
            </span>
            <h2
              id="create-room-title"
              className="text-lg font-bold font-display text-foreground"
            >
              Tạo phòng nhạc
            </h2>
          </div>
          <button
            id="create-room-close-btn"
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Đóng"
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">
          <form
            id="create-room-form"
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-4"
          >
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Tên phòng <span className="text-destructive">*</span>
              </label>
              <input
                id="room-name-input"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 60))}
                placeholder="VD: Đêm Nhạc Chill Cùng Bạn..."
                maxLength={60}
                required
                className="w-full rounded-2xl border border-border/70 bg-surface-1/85 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-primary/55 focus:ring-2 focus:ring-ring/40"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Mô tả{" "}
                <span className="text-muted-foreground font-normal">
                  (tùy chọn)
                </span>
              </label>
              <textarea
                id="room-desc-input"
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 300))}
                placeholder="Chia sẻ chủ đề âm nhạc của phòng..."
                rows={2}
                className="w-full resize-none rounded-2xl border border-border/70 bg-surface-1/85 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-primary/55 focus:ring-2 focus:ring-ring/40"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-foreground">
                Không khí phòng
              </label>
              <div className="grid grid-cols-5 gap-2">
                {(
                  Object.entries(ROOM_THEMES) as [
                    RoomTheme,
                    (typeof ROOM_THEMES)[RoomTheme],
                  ][]
                ).map(([key, config]) => (
                  <button
                    key={key}
                    type="button"
                    id={`theme-btn-${key}`}
                    onClick={() => setTheme(key)}
                    className={cn(
                      "relative rounded-2xl border p-1.5 transition-all",
                      theme === key
                        ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                        : "border-border/60 bg-surface-1/60 hover:border-border",
                    )}
                  >
                    <div
                      className={`h-7 rounded-xl bg-gradient-to-br ${config.gradient}`}
                      style={{
                        border: `1px solid hsl(var(--border) / 0.4)`,
                      }}
                    />
                    <p className="mt-1 truncate text-[9px] font-semibold leading-tight text-muted-foreground">
                      {config.label}
                    </p>
                    {theme === key && (
                      <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                        <Check className="size-2.5" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-foreground">
                Quyền truy cập
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  id="room-public-btn"
                  onClick={() => {
                    setIsPublic(true);
                    setQueueMode("open");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold transition-all",
                    isPublic
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-border/70 bg-surface-1/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Globe className="size-4" />
                  Công khai
                </button>
                <button
                  type="button"
                  id="room-private-btn"
                  onClick={() => {
                    setIsPublic(false);
                    setQueueMode("approval");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold transition-all",
                    !isPublic
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-border/70 bg-surface-1/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Lock className="size-4" />
                  Riêng tư
                </button>
              </div>
            </div>

            {!isPublic && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="overflow-hidden"
              >
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Mật khẩu phòng <span className="text-destructive">*</span>
                </label>
                <input
                  id="room-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu bảo vệ..."
                  className="w-full rounded-2xl border border-border/70 bg-surface-1/85 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all focus:border-primary/55 focus:ring-2 focus:ring-ring/40"
                />
              </motion.div>
            )}

            <div>
              <label className="mb-2 block text-xs font-semibold text-foreground">
                Quyền thêm bài hát
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQueueMode("open")}
                  className={cn(
                    "rounded-2xl border py-2 text-xs font-semibold transition-all",
                    queueMode === "open"
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-border/70 bg-surface-1/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  Ai cũng được
                </button>
                <button
                  type="button"
                  onClick={() => setQueueMode("approval")}
                  className={cn(
                    "rounded-2xl border py-2 text-xs font-semibold transition-all",
                    queueMode === "approval"
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-border/70 bg-surface-1/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  Cần Host duyệt
                </button>
              </div>
            </div>

            <div className="pb-1">
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Bài hoặc playlist mở đầu{" "}
                <span className="text-muted-foreground font-normal">
                  (tùy chọn)
                </span>
              </label>
              <div className="relative">
                <input
                  value={starter ? starter.title : starterQuery}
                  onChange={(event) => {
                    setStarter(null);
                    setStarterQuery(event.target.value);
                  }}
                  placeholder="Tìm bài hát hoặc playlist..."
                  className="w-full rounded-2xl border border-border/70 bg-surface-1/85 pl-4 pr-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/55 focus:ring-2 focus:ring-ring/40"
                />
                {(starter || starterQuery) && (
                  <button
                    type="button"
                    aria-label="Xóa lựa chọn mở đầu"
                    onClick={() => {
                      setStarter(null);
                      setStarterQuery("");
                      setStarterHits([]);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              {!starter && starterHits.length > 0 && (
                <div className="mt-2 max-h-40 overflow-y-auto rounded-2xl border border-border/70 bg-popover text-popover-foreground shadow-raised scrollbar-thin">
                  {starterHits.map((hit) => (
                    <button
                      key={`${hit.kind}-${hit.id}`}
                      type="button"
                      className="block w-full truncate px-4 py-2.5 text-left text-xs transition-colors hover:bg-accent/60"
                      onClick={() => {
                        setStarter(hit);
                        setStarterHits([]);
                      }}
                    >
                      <span className="font-semibold text-primary">
                        {hit.kind === "playlist" ? "Playlist" : "Bài hát"}
                      </span>
                      <span className="mx-2 text-muted-foreground">·</span>
                      {hit.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border/60 bg-surface-1/60 px-6 py-4 flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-full"
          >
            Hủy
          </Button>
          <Button
            id="create-room-submit-btn"
            type="submit"
            form="create-room-form"
            disabled={!canSubmit}
            className="flex-1 rounded-full shadow-brand"
          >
            {isLoading ? "Đang tạo..." : "Tạo phòng"}
          </Button>
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(modalContent, document.body)
    : modalContent;
});

CreateRoomModal.displayName = "CreateRoomModal";
export default CreateRoomModal;
