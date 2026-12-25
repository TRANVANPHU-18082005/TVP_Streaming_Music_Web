import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  ShieldCheck,
  Eye,
  EyeOff,
  Music,
  Users,
  Mic2,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitialsTextAvartar } from "@/utils/genTextAvartar";
import { useNavigate } from "react-router-dom";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { IArtist } from "../types";

const getFlagEmoji = (countryCode: string) => {
  if (!countryCode) return "";
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

interface ArtistCardProps {
  artist: IArtist;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
  onRestore?: () => void;
}

const ArtistCard: React.FC<ArtistCardProps> = ({
  artist,
  onEdit,
  onDelete,
  onToggle,
  onRestore,
}) => {
  const navigate = useNavigate();
  const handleView = () => navigate(`/artists/${artist.slug}`);

  return (
    <div
      className={cn(
        "group relative flex flex-col bg-card border border-border/60 rounded-2xl overflow-hidden transition-all duration-300 shadow-raised",
        "hover:shadow-floating hover:border-primary/40 hover:-translate-y-0.5",
        (!artist.isActive || artist.isDeleted) && "opacity-75",
      )}
    >
      {/* Cover Image */}
      <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-surface-2">
        {artist.coverImage ? (
          <ImageWithFallback
            src={artist.coverImage}
            alt={artist.name}
            className={cn(
              "w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105",
              (!artist.isActive || artist.isDeleted) && "grayscale",
            )}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-surface-2 flex items-center justify-center">
            <Music className="size-7 text-muted-foreground/35" aria-hidden="true" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-media-bg/70 via-transparent to-transparent opacity-65"
        />

        {/* Top controls */}
        <div className="absolute top-2 left-2 right-2 flex justify-between items-center z-20 gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={artist.isActive ? "Ẩn nghệ sĩ" : "Hiện nghệ sĩ"}
              className={cn(
                "size-7 sm:size-8 rounded-full backdrop-blur-md border border-media-border/25 shadow-raised",
                artist.isActive
                  ? "bg-success/25 text-success hover:bg-success/35"
                  : "bg-media-bg/60 text-media-fg/80 hover:bg-media-bg/80",
              )}
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
            >
              {artist.isActive ? (
                <Eye className="size-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="size-3.5" aria-hidden="true" />
              )}
            </Button>

            {artist.themeColor && (
              <span
                title={`Màu chủ đề: ${artist.themeColor}`}
                aria-label={`Màu chủ đề ${artist.themeColor}`}
                className="size-4 rounded-full border border-media-border/40 shadow-raised shrink-0"
                style={{ backgroundColor: artist.themeColor }}
              />
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Thao tác khác"
                className="size-7 sm:size-8 bg-media-bg/55 hover:bg-media-bg/80 backdrop-blur-md border border-media-border/25 text-media-fg rounded-full shadow-raised"
              >
                <MoreHorizontal className="size-3.5" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1">
              <DropdownMenuItem
                onClick={onEdit}
                className="py-2 px-3 font-medium cursor-pointer"
              >
                <Edit className="size-4 mr-2 text-primary" aria-hidden="true" />
                Chỉnh sửa
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleView}
                className="py-2 px-3 font-medium cursor-pointer"
              >
                <ExternalLink
                  className="size-4 mr-2 text-muted-foreground"
                  aria-hidden="true"
                />
                Xem trang công khai
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={onToggle}
                className="py-2 px-3 font-medium cursor-pointer"
              >
                {artist.isActive ? (
                  <>
                    <EyeOff className="size-4 mr-2 text-warning" aria-hidden="true" />
                    Ẩn nghệ sĩ
                  </>
                ) : (
                  <>
                    <Eye className="size-4 mr-2 text-success" aria-hidden="true" />
                    Hiển thị nghệ sĩ
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              {artist.isDeleted ? (
                <DropdownMenuItem
                  onClick={() => onRestore?.()}
                  className="text-success font-bold py-2 px-3 focus:bg-success/10 cursor-pointer"
                >
                  <RotateCcw className="size-4 mr-2" aria-hidden="true" />
                  Khôi phục
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={onDelete}
                  className="text-destructive font-bold py-2 px-3 focus:bg-destructive/10 cursor-pointer"
                >
                  <Trash2 className="size-4 mr-2" aria-hidden="true" />
                  Xóa nghệ sĩ
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Status ribbon */}
        {(artist.isDeleted || !artist.isActive) && (
          <span
            className={cn(
              "absolute bottom-2 right-2 z-20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border backdrop-blur-sm",
              artist.isDeleted
                ? "bg-destructive/20 text-destructive border-destructive/40"
                : "bg-warning/20 text-warning border-warning/40",
            )}
          >
            {artist.isDeleted ? "Đã xóa" : "Đang ẩn"}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col items-center px-3 sm:px-4 pb-3.5 sm:pb-4 -mt-8 sm:-mt-9 relative z-10 flex-1 bg-card rounded-t-2xl border-t border-border/40">
        {/* Avatar */}
        <div className="relative mb-2">
          <button
            type="button"
            onClick={handleView}
            aria-label={`Mở trang nghệ sĩ ${artist.name}`}
            className="rounded-full p-0.5 bg-card shadow-raised border border-border/60 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar className="size-15 sm:size-18 ring-2 ring-background">
              <AvatarImage
                src={artist.avatar}
                alt={artist.name}
                className="object-cover"
              />
              <AvatarFallback className="bg-primary/15 text-primary font-display font-black text-lg">
                {getInitialsTextAvartar(artist.name)}
              </AvatarFallback>
            </Avatar>
          </button>

          {artist.isVerified && (
            <div
              title="Nghệ sĩ đã xác minh"
              className="absolute bottom-0 right-0 bg-info p-1 rounded-full border-2 border-card shadow-raised z-20"
            >
              <ShieldCheck
                className="size-3 text-primary-foreground"
                aria-hidden="true"
              />
            </div>
          )}
        </div>

        {/* Name & Badge */}
        <div className="text-center w-full space-y-1.5">
          <h3 className="font-display font-bold text-sm sm:text-base text-foreground tracking-tight line-clamp-1 flex items-center justify-center gap-1.5 px-1">
            <span className="truncate">{artist.name}</span>
            {artist.nationality && (
              <span
                className="text-sm select-none shrink-0"
                title={artist.nationality}
              >
                {getFlagEmoji(artist.nationality)}
              </span>
            )}
          </h3>

          <div className="hidden sm:flex items-center justify-center">
            <Badge
              variant="secondary"
              className={cn(
                "h-5 text-[10px] px-2 font-bold uppercase tracking-wider border",
                artist.user
                  ? "bg-info/10 text-info border-info/25"
                  : "bg-surface-2 text-muted-foreground border-border/60",
              )}
            >
              {artist.user ? "Tài khoản liên kết" : "Hồ sơ nội bộ"}
            </Badge>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 w-full mt-3 pt-3 border-t border-dashed border-border/60">
          <div className="flex flex-col items-center border-r border-dashed border-border/60">
            <div className="flex items-center gap-1 text-foreground">
              <Users className="size-3 text-primary" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-mono tabular-nums font-bold">
                {(artist.totalFollowers || 0).toLocaleString()}
              </span>
            </div>
            <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
              Theo dõi
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-foreground">
              <Mic2 className="size-3 text-primary" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-mono tabular-nums font-bold">
                {artist.totalTracks || 0}
              </span>
            </div>
            <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
              Bài hát
            </span>
          </div>
        </div>

        {/* 1-click Quick Actions */}
        <div className="grid grid-cols-2 gap-1.5 w-full mt-3 pt-3 border-t border-border/50">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEdit}
            className="h-8 text-xs font-semibold rounded-lg border-border/60 hover:bg-primary/10 hover:text-primary hover:border-primary/35"
          >
            <Edit className="size-3.5 mr-1.5" aria-hidden="true" />
            Sửa
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleView}
            className="h-8 text-xs font-semibold rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-2"
          >
            <ExternalLink className="size-3.5 mr-1.5" aria-hidden="true" />
            Xem
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ArtistCard;
