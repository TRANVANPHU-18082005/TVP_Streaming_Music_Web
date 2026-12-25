import type { ReactNode } from "react";
import { Lock, LogIn, Music2, Users, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import type { MusicRoom } from "../types/room.types";
import { formatRoomTrackArtist } from "../types/room.types";

const SPRING = { type: "spring", stiffness: 340, damping: 28 } as const;

export type RoomGateKind =
  | "login"
  | "password"
  | "full"
  | "blocked"
  | "loading"
  | "join";

interface Props {
  kind: RoomGateKind;
  title: string;
  description?: string;
  room?: MusicRoom | null;
  password?: string;
  onPasswordChange?: (value: string) => void;
  onPrimary?: () => void;
  primaryLabel?: string;
  onBack?: () => void;
  backLabel?: string;
}

export const RoomGate = ({
  kind,
  title,
  description,
  room,
  password = "",
  onPasswordChange,
  onPrimary,
  primaryLabel,
  onBack,
  backLabel = "Về danh sách phòng",
}: Props) => {
  if (kind === "loading") {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-background px-4 text-center">
        <Loader2 className="size-7 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground">{title}</p>
      </div>
    );
  }

  const cover = room?.currentTrack?.coverImage || room?.coverImage;

  let icon: ReactNode = <Music2 className="size-7 text-primary" />;
  if (kind === "login") icon = <LogIn className="size-7 text-primary" />;
  if (kind === "password") icon = <Lock className="size-7 text-primary" />;

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-background p-4">
      {cover && (
        <ImageWithFallback
          src={cover}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full scale-110 object-cover opacity-25 blur-3xl"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={SPRING}
        className="relative z-10 w-full max-w-md rounded-3xl border border-border/75 bg-card/90 backdrop-blur-2xl p-6 text-center shadow-floating sm:p-8"
      >
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/12 border border-primary/20">
          {icon}
        </div>

        {kind === "join" && (
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            Tham gia với vai thành viên
          </p>
        )}

        <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        )}

        {kind === "join" && room && (
          <>
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-border/65 bg-surface-1/80 p-3 text-left">
              <ImageWithFallback
                src={room.currentTrack?.coverImage}
                alt=""
                className="size-14 shrink-0 rounded-xl object-cover bg-media-surface"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {room.currentTrack?.title || "Phòng đang chờ bài đầu tiên"}
                </p>
                <p className="truncate text-xs text-muted-foreground mt-0.5">
                  {room.currentTrack
                    ? `${formatRoomTrackArtist(room.currentTrack)} · Host ${room.host?.fullName || room.host?.username || "Ẩn danh"}`
                    : `Host ${room.host?.fullName || room.host?.username || "Ẩn danh"}`}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-1 border border-border/65 px-3 py-1 font-mono tabular-nums">
                <Users className="size-3.5 text-primary" />
                {room.memberCount}/{room.maxMembers}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-1 border border-border/65 px-3 py-1 font-mono tabular-nums">
                <Music2 className="size-3.5 text-primary" />
                {room.roomCode}
              </span>
              {!room.isPublic && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/12 border border-warning/25 text-warning px-3 py-1">
                  <Lock className="size-3.5" />
                  Riêng tư
                </span>
              )}
            </div>
          </>
        )}

        {kind === "password" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onPrimary?.();
            }}
            className="mt-5 space-y-4"
          >
            <input
              type="password"
              value={password}
              onChange={(event) => onPasswordChange?.(event.target.value)}
              placeholder="Nhập mật khẩu phòng"
              autoFocus
              className="w-full rounded-2xl border border-border/75 bg-surface-1/90 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/55 focus:ring-2 focus:ring-ring/40"
            />
            {onPrimary && primaryLabel && (
              <Button
                type="submit"
                disabled={!password.trim()}
                className="w-full rounded-full py-3 h-11 font-semibold shadow-brand"
              >
                {primaryLabel}
              </Button>
            )}
          </form>
        ) : (
          onPrimary &&
          primaryLabel && (
            <Button
              type="button"
              onClick={onPrimary}
              className="mt-6 w-full rounded-full py-3 h-11 font-semibold shadow-brand"
            >
              {primaryLabel}
            </Button>
          )
        )}

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mt-3 w-full py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {backLabel}
          </button>
        )}
      </motion.div>
    </div>
  );
};
