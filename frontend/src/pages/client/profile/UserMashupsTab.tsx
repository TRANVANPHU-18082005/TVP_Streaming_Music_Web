import { memo } from "react";
import { useMyMashups } from "@/features/mashup/hooks/useMashups";
import { MashupCard } from "@/features/mashup/components/MashupCard";
import CardSkeleton from "@/components/ui/CardSkeleton";
import { QueryErrorResult } from "@/components/ui/QueryState";
import { Layers, Plus, ExternalLink, Edit2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { CLIENT_PATHS } from "@/config/paths";
import type { IMashup } from "@/features/mashup/types";

const UserMashupsTab = memo(() => {
  const navigate = useNavigate();
  const { data: mashupRes, isLoading, isError, error, refetch } = useMyMashups({ limit: 50 });
  const mashups = (mashupRes?.data?.mashups || []) as IMashup[];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
        {Array.from({ length: 10 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return <QueryErrorResult error={error} onRetry={() => void refetch()} size="sm" />;
  }

  if (mashups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border/70 rounded-3xl bg-surface-1/50 px-6">
        <div className="size-16 rounded-2xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center mb-4">
          <Layers className="size-8" />
        </div>
        <h3 className="text-xl font-bold font-display mb-2 text-foreground">
          Chưa có Mashup nào
        </h3>
        <p className="text-muted-foreground max-w-sm mb-6 text-sm">
          Bạn chưa tạo hoặc lưu bản nháp Mashup nào. Hãy thử công cụ AI Auto-Mix để tạo nên những bản phối độc đáo nhé!
        </p>
        <Link
          to={`/${CLIENT_PATHS.MASHUPS_CREATE}`}
          className="inline-flex items-center justify-center whitespace-nowrap text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground shadow-brand hover:brightness-105 h-10 px-6 rounded-full gap-2"
        >
          <Plus className="size-4" />
          Đến Mashup Studio
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-overline text-muted-foreground/60 mb-1">
            Sáng tạo
          </p>
          <h3 className="text-display-lg font-display flex items-center gap-2 text-foreground">
            Mashup của bạn{" "}
            <span className="text-muted-foreground text-sm font-mono tabular-nums font-normal">
              ({mashupRes?.data?.total || mashups.length})
            </span>
          </h3>
        </div>
        <Link
          to={`/${CLIENT_PATHS.MASHUPS_CREATE}`}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-primary bg-primary/[0.06] border border-primary/15 hover:bg-primary/12 transition-colors"
        >
          Tạo mới <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-6">
        {mashups.map((mashup, i) => (
          <motion.div
            key={mashup._id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.03, 0.25), duration: 0.22 }}
            className="relative group"
          >
            <MashupCard mashup={mashup} variant="default" />

            {/* Draft badge */}
            {!mashup.isPublished && (
              <div className="absolute top-4 left-4 z-20 pointer-events-none">
                <Badge className="bg-media-bg/75 backdrop-blur-md border border-media-border/15 text-media-fg shadow-sm">
                  Bản nháp
                </Badge>
              </div>
            )}

            {/* Quick edit button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`, {
                  state: { editMashupId: mashup._id },
                });
              }}
              aria-label="Chỉnh sửa Mashup"
              title="Chỉnh sửa"
              className="absolute top-4 right-4 z-30 size-8 rounded-full bg-media-bg/75 border border-media-border/20 text-media-fg hover:bg-primary hover:text-primary-foreground hover:border-primary backdrop-blur-md flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all shadow-sm"
            >
              <Edit2 className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
});
UserMashupsTab.displayName = "UserMashupsTab";

export default UserMashupsTab;
