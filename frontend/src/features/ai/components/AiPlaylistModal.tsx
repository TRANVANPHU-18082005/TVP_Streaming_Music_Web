import { memo, useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Sparkles,
  Play,
  Plus,
  Loader2,
  RotateCcw,
  Lock,
  Globe,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAiPlaylist } from "../hooks/useAiPlaylist";
import { ITrack } from "@/features/track";
import { formatDuration } from "@/utils/track-helper";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { usePlayCollection } from "@/features/player/hooks/usePlayCollection";
import { usePlaylistMutations } from "@/features/playlist";
import { useAppSelector } from "@/store/hooks";
import { acquireScrollLock } from "@/utils/scrollLock";
import { toast } from "sonner";

interface AiPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROMPT_MAX = 300;
const PLAYLIST_PRESETS = [
  "Lofi chill làm việc đêm",
  "Ballad buồn ngày mưa",
  "Pop sôi động tập gym",
  "Indie Việt nhẹ nhàng",
  "Acoustic sáng cuối tuần",
] as const;

const AiPlaylistModal = memo(({ isOpen, onClose }: AiPlaylistModalProps) => {
  const [prompt, setPrompt] = useState("");
  const [playlistTitle, setPlaylistTitle] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const { mutate: generatePlaylist, isPending, data, reset } = useAiPlaylist();
  const { play } = usePlayCollection();
  const { createPlaylist, isCreating, addTracks } = usePlaylistMutations();
  const { user } = useAppSelector((state) => state.auth);

  const busy = isPending || isCreating || isSaving;

  const handleClose = useCallback(() => {
    if (busy) return;
    setPrompt("");
    setPlaylistTitle("");
    setVisibility("private");
    setRemovedIds([]);
    reset();
    onClose();
  }, [busy, onClose, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const release = acquireScrollLock("AiPlaylistModal");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [isOpen, busy, handleClose]);

  useEffect(() => {
    if (data && prompt.trim()) {
      const shortPrompt =
        prompt.trim().length > 36
          ? `${prompt.trim().slice(0, 36)}…`
          : prompt.trim();
      setPlaylistTitle(`AI: ${shortPrompt}`);
      setRemovedIds([]);
    }
  }, [data, prompt]);

  const handleGenerate = (overridePrompt?: string) => {
    const targetPrompt = (overridePrompt ?? prompt).trim();
    if (!targetPrompt) {
      toast.error("Vui lòng nhập yêu cầu tạo playlist!");
      return;
    }
    if (!user) {
      toast.error("Vui lòng đăng nhập để tạo playlist!");
      return;
    }
    setPrompt(targetPrompt);
    setRemovedIds([]);
    generatePlaylist(targetPrompt);
  };

  const handleResetToPrompt = () => {
    setRemovedIds([]);
    reset();
  };

  const tracks = (data?.tracks || []).filter(
    (t) => !removedIds.includes(t._id),
  );

  const handlePlayFromIndex = (startIndex: number) => {
    if (tracks.length === 0) return;
    play({
      queryKey: ["ai-playlist", prompt],
      fetchFn: async () => ({
        tracks,
        trackIds: tracks.map((t) => t._id),
        total: tracks.length,
      }),
      sourceType: "playlist",
      startIndex: Math.max(0, startIndex),
      collectionName: playlistTitle.trim() || "AI Playlist",
      shuffle: false,
    });
  };

  const handleRemoveTrack = (id: string) => {
    setRemovedIds((prev) => [...prev, id]);
  };

  const handleSavePlaylist = async () => {
    if (!user) {
      toast.error("Vui lòng đăng nhập để lưu playlist!");
      return;
    }
    if (tracks.length === 0 || isSaving) return;

    setIsSaving(true);
    const finalTitle =
      playlistTitle.trim() ||
      `AI: ${prompt.trim().slice(0, 30)}${prompt.trim().length > 30 ? "…" : ""}`;

    const formData = new FormData();
    formData.append("title", finalTitle);
    formData.append(
      "description",
      `Playlist được tạo tự động bởi AI với yêu cầu: "${prompt.trim()}"`,
    );
    formData.append("visibility", visibility);

    if (data?.coverImage) {
      try {
        const response = await fetch(data.coverImage);
        const blob = await response.blob();
        formData.append("coverImage", blob, "ai-cover.jpg");
      } catch {
        // Ignore cover download error — playlist can still be saved without AI cover
      }
    }

    createPlaylist(formData, {
      onSuccess: (newPlaylist) => {
        if (newPlaylist.data?._id && tracks.length > 0) {
          addTracks(
            newPlaylist.data._id,
            tracks.map((t) => t._id),
          );
          toast.success("Đã lưu playlist và thêm bài hát thành công!");
        } else {
          toast.success("Đã tạo playlist thành công!");
        }
        setIsSaving(false);
        setPrompt("");
        setPlaylistTitle("");
        setVisibility("private");
        setRemovedIds([]);
        reset();
        onClose();
      },
      onError: () => {
        setIsSaving(false);
      },
    });
  };

  const analyzed = data?.analyzed;
  const analyzedGenres: string[] = Array.isArray(analyzed?.genres)
    ? analyzed.genres
    : [];
  const analyzedMoods: string[] = Array.isArray(analyzed?.moods)
    ? analyzed.moods
    : [];

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-overlay/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-playlist-modal-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl bg-card text-card-foreground border border-border/70 rounded-3xl shadow-floating overflow-hidden flex flex-col max-h-[88dvh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border/60 bg-surface-1/75 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-9 rounded-xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                  <Sparkles className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="ai-playlist-modal-title"
                    className="font-display text-lg font-bold text-foreground leading-tight"
                  >
                    Tạo Playlist bằng AI
                  </h2>
                  <p className="text-xs text-muted-foreground truncate">
                    Nhấn Ctrl+Enter để tạo nhanh
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={busy}
                aria-label="Đóng"
                className="p-2 rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground transition-colors disabled:opacity-45"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-6 gap-4 overflow-y-auto overscroll-contain custom-scrollbar">
              {/* STATE 1: Prompt input */}
              {!data && !isPending && (
                <>
                  <p className="text-sm text-muted-foreground">
                    Mô tả tâm trạng, thể loại hoặc bối cảnh bạn muốn nghe — AI sẽ tự chọn các bài hát phù hợp nhất kèm ảnh bìa.
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {PLAYLIST_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleGenerate(preset)}
                        className="rounded-full border border-primary/25 bg-primary/[0.06] hover:bg-primary/12 hover:border-primary/45 px-3 py-1 text-xs font-medium text-foreground transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <textarea
                      value={prompt}
                      maxLength={PROMPT_MAX}
                      onChange={(e) => setPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          handleGenerate();
                        }
                      }}
                      placeholder="Ví dụ: Nhạc lofi chill làm việc buổi tối, giai điệu nhẹ nhàng thư giãn…"
                      className="w-full h-28 p-4 rounded-2xl bg-surface-1/85 border border-border/70 resize-none focus:outline-none focus:ring-2 focus:ring-ring text-sm text-foreground placeholder:text-muted-foreground"
                    />
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                      <span>Càng chi tiết, gợi ý càng sát gu bạn.</span>
                      <span className="font-mono tabular-nums">
                        {prompt.length}/{PROMPT_MAX}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleClose}
                      className="rounded-full"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleGenerate()}
                      disabled={!prompt.trim()}
                      className="rounded-full shadow-brand gap-2 px-6"
                    >
                      <Sparkles className="size-4" aria-hidden="true" />
                      Tạo danh sách
                    </Button>
                  </div>
                </>
              )}

              {/* STATE 2: Generating */}
              {isPending && !data && (
                <div className="flex flex-col items-center justify-center py-14 gap-5">
                  <div className="relative flex items-center justify-center size-20">
                    <span className="absolute inset-0 rounded-full border-2 border-primary/25 border-t-primary animate-spin" />
                    <Sparkles className="size-7 text-primary animate-pulse" aria-hidden="true" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      AI đang phân tích và tuyển chọn bài hát…
                    </p>
                    <p className="text-xs text-muted-foreground max-w-xs">
                      «{prompt.trim()}»
                    </p>
                  </div>
                </div>
              )}

              {/* STATE 3: Results */}
              {data && (
                <div className="flex flex-col gap-5">
                  {/* Cover + editable title + visibility */}
                  <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-surface-1/60 border border-border/60">
                    {data.coverImage && (
                      <div className="relative size-24 sm:size-28 rounded-xl overflow-hidden shadow-raised border border-border/60 shrink-0 mx-auto sm:mx-0">
                        <img
                          src={data.coverImage}
                          alt="Ảnh bìa playlist do AI tạo"
                          className="size-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-media-bg/70 to-transparent pointer-events-none" />
                        <span className="absolute bottom-1.5 left-1.5 text-[9px] font-bold text-media-fg bg-media-bg/65 px-1.5 py-0.5 rounded backdrop-blur-sm">
                          <Sparkles className="size-2.5 inline-block mr-0.5" aria-hidden="true" />
                          AI Cover
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <Input
                        value={playlistTitle}
                        onChange={(e) => setPlaylistTitle(e.target.value)}
                        placeholder="Tên playlist của bạn"
                        aria-label="Tên playlist"
                        className="h-9 rounded-xl bg-background/80 border-border/70 font-semibold text-sm"
                      />

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVisibility("private")}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors",
                            visibility === "private"
                              ? "bg-primary/12 text-primary border-primary/30"
                              : "bg-background/60 text-muted-foreground border-border/60 hover:text-foreground",
                          )}
                        >
                          <Lock className="size-3" aria-hidden="true" />
                          Riêng tư
                        </button>
                        <button
                          type="button"
                          onClick={() => setVisibility("public")}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors",
                            visibility === "public"
                              ? "bg-success/12 text-success border-success/30"
                              : "bg-background/60 text-muted-foreground border-border/60 hover:text-foreground",
                          )}
                        >
                          <Globe className="size-3" aria-hidden="true" />
                          Công khai
                        </button>
                        <span className="text-[11px] font-mono tabular-nums text-muted-foreground ml-auto">
                          {tracks.length} bài hát
                        </span>
                      </div>

                      {(analyzedGenres.length > 0 || analyzedMoods.length > 0) && (
                        <div className="flex flex-wrap gap-1">
                          {analyzedGenres.slice(0, 3).map((g) => (
                            <Badge
                              key={`g-${g}`}
                              variant="secondary"
                              className="text-[10px] px-2 py-0"
                            >
                              {g}
                            </Badge>
                          ))}
                          {analyzedMoods.slice(0, 3).map((m) => (
                            <Badge
                              key={`m-${m}`}
                              variant="outline"
                              className="text-[10px] px-2 py-0 text-muted-foreground border-border/60"
                            >
                              {m}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tracks list */}
                  {tracks.length > 0 ? (
                    <div className="flex flex-col gap-1 max-h-[38vh] overflow-y-auto pr-1 custom-scrollbar">
                      {tracks.map((track: ITrack, idx: number) => (
                        <div
                          key={track._id}
                          onClick={() => handlePlayFromIndex(idx)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handlePlayFromIndex(idx);
                            }
                          }}
                          className="group flex items-center gap-3 p-2 rounded-xl hover:bg-surface-2/80 cursor-pointer transition-colors"
                        >
                          <div className="relative size-10 rounded-lg overflow-hidden shrink-0 bg-surface-2 ring-1 ring-border/50">
                            <ImageWithFallback
                              src={track.coverImage}
                              alt={track.title}
                              className="size-full object-cover"
                            />
                            <span className="absolute inset-0 bg-media-bg/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <Play className="size-4 text-media-fg fill-current ml-0.5" aria-hidden="true" />
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                              {track.title}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {typeof track.artist === "object"
                                ? track.artist?.name || "Nghệ sĩ ẩn danh"
                                : "Nghệ sĩ ẩn danh"}
                            </p>
                          </div>
                          {track.duration > 0 && (
                            <span className="hidden sm:inline text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                              {formatDuration(track.duration)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveTrack(track._id);
                            }}
                            aria-label={`Bỏ "${track.title}" khỏi playlist`}
                            className="p-1.5 rounded-full text-muted-foreground opacity-100 sm:opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all shrink-0"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-10 text-center space-y-3 rounded-2xl border border-dashed border-border/70 bg-surface-1/40">
                      <p className="text-sm text-muted-foreground">
                        Không còn bài hát nào trong danh sách.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={handleResetToPrompt}
                      >
                        <RotateCcw className="size-3.5 mr-1.5" aria-hidden="true" />
                        Nhập yêu cầu khác
                      </Button>
                    </div>
                  )}

                  {/* Footer actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-border/60">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={handleResetToPrompt}
                      className="rounded-full gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Đổi yêu cầu
                    </Button>
                    {tracks.length > 0 && (
                      <div className="flex items-center gap-2 flex-1 justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handlePlayFromIndex(0)}
                          className="rounded-full gap-1.5"
                        >
                          <Play className="size-3.5 fill-current" aria-hidden="true" />
                          Phát hết
                        </Button>
                        <Button
                          type="button"
                          onClick={handleSavePlaylist}
                          disabled={busy}
                          className="rounded-full shadow-brand gap-1.5 px-5"
                        >
                          {isCreating || isSaving ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Plus className="size-4" aria-hidden="true" />
                          )}
                          Lưu playlist
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
});

AiPlaylistModal.displayName = "AiPlaylistModal";
export default AiPlaylistModal;
