import { memo, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { mashupApi } from "../../mashup/api/mashupApi";
import { acquireScrollLock } from "@/utils/scrollLock";
import { CLIENT_PATHS } from "@/config/paths";
import { toast } from "sonner";

interface AiMashupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROMPT_MAX = 300;
const VIBE_PRESETS = [
  "EDM quẩy cuối tuần",
  "Ballad buồn chill",
  "V-Pop sôi động",
  "Lofi nhẹ nhàng",
] as const;

const AiMashupModal = memo(({ isOpen, onClose }: AiMashupModalProps) => {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const release = acquireScrollLock("AiMashupModal");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isGenerating) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      release();
    };
  }, [isOpen, isGenerating, onClose]);

  const handleGenerate = async (overridePrompt?: string) => {
    const query = (overridePrompt ?? prompt).trim();
    if (!query) {
      toast.error("Vui lòng nhập yêu cầu tạo Mashup!");
      return;
    }

    setPrompt(query);
    setIsGenerating(true);
    const loadingToast = toast.loading(
      "AI đang phân tích và tìm nhạc phù hợp nhất...",
      { duration: 20000 },
    );

    try {
      const res = await mashupApi.aiGenerateMashup(query);
      if (res.success && res.data && res.data.length > 0) {
        toast.dismiss(loadingToast);
        onClose();
        setPrompt("");
        navigate(`/${CLIENT_PATHS.MASHUPS_CREATE}`, {
          state: { aiGeneratedShorts: res.data },
        });
      } else {
        toast.error("Không đủ đoạn nhạc phù hợp cho yêu cầu này.", {
          id: loadingToast,
        });
      }
    } catch {
      toast.error("Không thể tạo Mashup lúc này, vui lòng thử lại sau!", {
        id: loadingToast,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isGenerating && onClose()}
            className="absolute inset-0 bg-overlay/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-mashup-modal-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className={cn(
              "relative w-full max-w-lg max-h-[88dvh] bg-card text-card-foreground border border-border/70 rounded-3xl shadow-floating overflow-hidden",
              "flex flex-col",
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/60 bg-surface-1/75 shrink-0">
              <div className="flex items-center gap-2.5 text-primary">
                <div className="size-8 rounded-xl bg-primary/12 border border-primary/20 flex items-center justify-center">
                  <Sparkles className="size-4" />
                </div>
                <h2
                  id="ai-mashup-modal-title"
                  className="text-lg font-bold font-display text-foreground"
                >
                  Auto DJ: AI Mashup
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="p-2 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                disabled={isGenerating}
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-6 gap-4 overflow-y-auto overscroll-contain custom-scrollbar">
              <p className="text-sm text-muted-foreground">
                Mô tả cảm xúc hoặc thể loại bạn muốn hòa trộn — AI sẽ chọn ra các đoạn nhạc tương thích nhất.
              </p>

              {/* Quick Vibe Chips */}
              <div className="flex flex-wrap gap-1.5">
                {VIBE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void handleGenerate(preset)}
                    className="rounded-full border border-primary/25 bg-primary/[0.06] hover:bg-primary/12 hover:border-primary/45 px-3 py-1 text-xs font-medium text-foreground transition-colors disabled:opacity-45"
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
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !isGenerating) {
                      e.preventDefault();
                      void handleGenerate();
                    }
                  }}
                  disabled={isGenerating}
                  placeholder='Ví dụ: "Một bản mashup EDM quẩy nhiệt tình cuối tuần" hoặc "Nhạc Lofi nhẹ nhàng dễ ngủ"…'
                  className="w-full h-28 p-4 rounded-2xl bg-surface-1/85 border border-border/70 resize-none focus:outline-none focus:ring-2 focus:ring-ring text-sm disabled:opacity-50 transition-all text-foreground placeholder:text-muted-foreground"
                />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                  <span>Nhấn Ctrl+Enter để tạo nhanh.</span>
                  <span className="font-mono tabular-nums">
                    {prompt.length}/{PROMPT_MAX}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-1">
                {prompt && !isGenerating && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setPrompt("")}
                    className="rounded-full mr-auto text-muted-foreground"
                  >
                    Xóa nội dung
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isGenerating}
                  onClick={onClose}
                  className="rounded-full"
                >
                  Đóng
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleGenerate()}
                  disabled={isGenerating || !prompt.trim()}
                  className="rounded-full shadow-brand w-full sm:w-auto min-w-[150px]"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Đang phân tích...
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-4 mr-2" />
                      Tạo Mashup ngay
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
});

AiMashupModal.displayName = "AiMashupModal";
export default AiMashupModal;
