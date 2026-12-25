import { memo } from "react";
import { Link } from "react-router-dom";
import { Users, Lock, Music2 } from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import type { MusicRoom } from "../types/room.types";
import { ROOM_THEMES, formatRoomTrackArtist } from "../types/room.types";
import { cn } from "@/lib/utils";

interface Props {
  room: MusicRoom;
}

const RoomCard = memo(({ room }: Props) => {
  const theme = room.theme as keyof typeof ROOM_THEMES;
  const config = ROOM_THEMES[theme] ?? ROOM_THEMES.bar;
  const maxMembers = Math.max(1, room.maxMembers || 1);
  const fillPercent = Math.min(100, Math.round((room.memberCount / maxMembers) * 100));
  const hostName = room.host?.username || room.host?.fullName || "Ẩn danh";
  const hostInitial = (room.host?.fullName || room.host?.username || "?").charAt(0).toUpperCase();

  return (
    <Link
      to={`/rooms/${room.roomCode}`}
      id={`room-card-${room.roomCode}`}
      className="group block"
    >
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/90 backdrop-blur-md shadow-raised transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-floating group-hover:border-primary/40">
        {/* Subtle theme tint */}
        <div
          className={cn(
            "absolute inset-0 bg-gradient-to-br opacity-45 dark:opacity-55 pointer-events-none",
            config.gradient,
          )}
        />

        <div className="relative flex flex-col gap-3.5 p-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 flex items-center gap-1.5">
                {!room.isPublic && (
                  <Lock className="size-3 shrink-0 text-warning" />
                )}
                <h3 className="truncate text-sm font-bold font-display text-foreground leading-tight group-hover:text-primary transition-colors">
                  {room.name}
                </h3>
              </div>
              <p className="text-[11px] font-medium text-muted-foreground">
                {config.label} ·{" "}
                <span className="font-mono tabular-nums">{room.roomCode}</span>
              </p>
            </div>

            <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-destructive/12 border border-destructive/25 px-2 py-0.5 text-[10px] font-bold text-destructive">
              <span className="size-1.5 rounded-full bg-destructive animate-pulse" />
              Live
            </span>
          </div>

          {/* Current track */}
          {room.currentTrack ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-surface-1/75 border border-border/55 p-2">
              <div className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-media-surface">
                <ImageWithFallback
                  src={room.currentTrack.coverImage}
                  alt={room.currentTrack.title}
                  className="size-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-media-bg/45">
                  <div className="eq-bars eq-bars--thin h-3.5" aria-hidden="true">
                    {[1, 2, 3].map((b) => (
                      <span key={b} className="eq-bar" />
                    ))}
                  </div>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate text-foreground">
                  {room.currentTrack.title}
                </p>
                <p className="text-[11px] truncate text-muted-foreground">
                  {formatRoomTrackArtist(room.currentTrack)}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl bg-surface-1/60 border border-dashed border-border/60 px-3 py-2.5 text-muted-foreground">
              <Music2 className="size-3.5 shrink-0" />
              <p className="text-xs">Chưa phát bài nào</p>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-muted-foreground font-mono tabular-nums">
              <Users className="size-3.5" />
              <span className="text-xs font-semibold text-foreground">
                {room.memberCount}
                <span className="text-muted-foreground font-normal">
                  /{room.maxMembers}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 min-w-0">
              <div className="size-5 shrink-0 overflow-hidden rounded-full ring-1 ring-border/70 bg-primary/15">
                {room.host?.avatar ? (
                  <ImageWithFallback
                    src={room.host.avatar}
                    alt={hostName}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-[9px] font-bold text-primary-foreground bg-primary">
                    {hostInitial}
                  </div>
                )}
              </div>
              <span className="max-w-[96px] truncate text-xs text-muted-foreground">
                {hostName}
              </span>
            </div>
          </div>

          {/* Capacity bar */}
          <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
});

RoomCard.displayName = "RoomCard";
export default RoomCard;
