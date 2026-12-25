import { memo } from "react";
import { Link } from "react-router-dom";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { Plus, TvMinimalPlay, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useMyShorts } from "@/features/shorts/hooks/useShorts";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { CLIENT_PATHS } from "@/config/paths";

const getStatusBadge = (status?: string, published?: boolean) => {
  if (published || status === "approved") {
    return {
      label: "Đã duyệt",
      className: "bg-success/12 text-success border border-success/25",
    };
  }
  if (status === "rejected") {
    return {
      label: "Bị từ chối",
      className:
        "bg-destructive/12 text-destructive border border-destructive/25",
    };
  }
  return {
    label: "Chờ duyệt",
    className: "bg-warning/12 text-warning border border-warning/25",
  };
};

const UserShortsTab = memo(() => {
  const { data, isLoading, isError, error, refetch } = useMyShorts();
  const shorts = data?.data?.data ?? [];

  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Đang tải short">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-3"
          >
            <div className="skeleton size-14 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="skeleton skeleton-text w-2/5" />
              <div className="skeleton skeleton-text w-3/5" />
            </div>
            <div className="skeleton h-6 w-20 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <QueryErrorResult
        error={error}
        onRetry={() => void refetch()}
        size="sm"
      />
    );
  }

  if (shorts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center border border-dashed border-border/70 bg-card/70 rounded-3xl">
        <div className="size-14 rounded-2xl bg-primary/12 border border-primary/20 flex items-center justify-center mb-4">
          <TvMinimalPlay className="size-7 text-primary" />
        </div>
        <h3 className="font-display text-xl font-bold text-foreground mb-2">
          Chưa có Short nào
        </h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm">
          Cắt một đoạn highlight 10–60 giây từ bài hát yêu thích và gửi admin duyệt.
        </p>
        <Link
          to={`/${CLIENT_PATHS.SHORTS_CREATE}`}
          className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 h-10 text-sm font-semibold shadow-brand hover:bg-primary/90 transition-colors"
        >
          <Plus className="size-4" /> Tạo Short
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-overline text-muted-foreground/60 mb-1">
            Video ngắn
          </p>
          <h3 className="font-display text-display-lg text-foreground">
            Short của tôi
          </h3>
        </div>
        <Link
          to={`/${CLIENT_PATHS.SHORTS_CREATE}`}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-primary bg-primary/[0.06] border border-primary/15 hover:bg-primary/12 transition-colors"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Tạo mới
        </Link>
      </div>
      <div className="grid gap-3">
        {shorts.map((short) => {
          const badge = getStatusBadge(
            short.moderationStatus,
            short.isPublished,
          );
          const isWatchable =
            short.isPublished || short.moderationStatus === "approved";
          const content = (
            <>
              <div className="relative size-14 rounded-xl overflow-hidden bg-media-surface ring-1 ring-border/60 shrink-0">
                <ImageWithFallback
                  src={short.moodVideo?.thumbnailUrl || short.track?.coverImage}
                  className="size-full object-cover"
                />
                {isWatchable && (
                  <div className="absolute inset-0 bg-media-bg/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Play className="size-5 text-media-fg fill-current ml-0.5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground truncate">
                  {short.title || short.track?.title || "Không rõ bài hát"}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                    {Math.round(short.startTime || 0)}s–
                    {Math.round(short.endTime || 0)}s
                  </span>
                  {short.caption && (
                    <span className="text-xs text-muted-foreground truncate">
                      · {short.caption}
                    </span>
                  )}
                </div>
                {short.moderationStatus === "rejected" &&
                  short.rejectionReason && (
                    <p className="text-xs text-destructive mt-1">
                      Lý do: {short.rejectionReason}
                    </p>
                  )}
              </div>
              <Badge className={`shrink-0 ${badge.className}`}>
                {badge.label}
              </Badge>
            </>
          );

          if (isWatchable) {
            return (
              <Link
                key={short._id}
                to={`/${CLIENT_PATHS.SHORTS}/${short._id}`}
                className="group flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card/90 p-3 shadow-xs hover:shadow-raised hover:border-primary/35 transition-all"
              >
                {content}
              </Link>
            );
          }

          return (
            <div
              key={short._id}
              className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-card/80 p-3"
            >
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
});
UserShortsTab.displayName = "UserShortsTab";

export default UserShortsTab;
