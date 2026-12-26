import { lazy, memo, Suspense, useCallback, useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import trackApi from "@/features/track/api/trackApi";
import { setQueue, setIsPlaying } from "@/features/player/slice/playerSlice";

// Lazy-load all AI modals so ClientLayout initial bundle stays light
const AiHubModal = lazy(() => import("./AiHubModal"));
const AiPlaylistModal = lazy(() => import("./AiPlaylistModal"));
const AiTrackAnalysisModal = lazy(() => import("./AiTrackAnalysisModal"));
const AiMashupModal = lazy(() => import("./AiMashupModal"));

export const AiHubButton = memo(() => {
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);
  const [isMashupOpen, setIsMashupOpen] = useState(false);

  // Narrow selector: only re-renders if the active track object changes
  const currentTrack = useAppSelector((state) =>
    state.player.currentTrackId
      ? (state.player.trackMetadataCache[state.player.currentTrackId] ?? null)
      : null,
  );

  const dispatch = useAppDispatch();

  const handlePlayRandomTrack = useCallback(async () => {
    setIsHubOpen(false);
    const loadingToast = toast.loading("Đang tìm một bài hát ngẫu nhiên…");
    try {
      const res = await trackApi.getRandomTrack();
      if ((res.isSuccess || (res as { success?: boolean }).success) && res.data) {
        toast.success(`Đang phát: ${res.data.title}`, { id: loadingToast });
        dispatch(
          setQueue({
            trackIds: [res.data._id],
            initialMetadata: [res.data],
            startIndex: 0,
            source: { id: "random", type: "suggestions", title: "AI Copilot" },
          }),
        );
        dispatch(setIsPlaying(true));
      } else {
        toast.error("Không tìm thấy bài hát nào!", { id: loadingToast });
      }
    } catch {
      toast.error("Không tìm thấy bài hát nào!", { id: loadingToast });
    }
  }, [dispatch]);

  const handleOpenPlaylist = useCallback(() => {
    setIsHubOpen(false);
    setIsPlaylistOpen(true);
  }, []);

  const handleOpenAnalysis = useCallback(() => {
    if (!currentTrack) {
      toast.error("Vui lòng phát một bài hát để AI phân tích!");
      return;
    }
    setIsHubOpen(false);
    setIsAnalysisOpen(true);
  }, [currentTrack]);

  const handleOpenMashup = useCallback(() => {
    setIsHubOpen(false);
    setIsMashupOpen(true);
  }, []);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsHubOpen(true)}
        className="hidden md:flex items-center gap-1.5 rounded-full h-9 px-3.5 text-primary bg-primary/10 border border-primary/20 hover:bg-primary/18 hover:text-primary transition-colors focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Sparkles className="size-4" aria-hidden="true" />
        <span className="font-semibold text-[13px]">AI Copilot</span>
      </Button>

      <button
        type="button"
        aria-label="Mở AI Copilot"
        onClick={() => setIsHubOpen(true)}
        className="md:hidden flex items-center justify-center size-9 rounded-full text-primary bg-primary/10 hover:bg-primary/18 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Sparkles className="size-[18px]" aria-hidden="true" />
      </button>

      <Suspense fallback={null}>
        {isHubOpen && (
          <AiHubModal
            isOpen={isHubOpen}
            currentTrack={currentTrack}
            onClose={() => setIsHubOpen(false)}
            onOpenPlaylist={handleOpenPlaylist}
            onOpenAnalysis={handleOpenAnalysis}
            onPlayRandomTrack={handlePlayRandomTrack}
            onOpenAiMashup={handleOpenMashup}
          />
        )}

        {isPlaylistOpen && (
          <AiPlaylistModal
            isOpen={isPlaylistOpen}
            onClose={() => setIsPlaylistOpen(false)}
          />
        )}

        {isAnalysisOpen && (
          <AiTrackAnalysisModal
            isOpen={isAnalysisOpen}
            onClose={() => setIsAnalysisOpen(false)}
            track={currentTrack}
          />
        )}

        {isMashupOpen && (
          <AiMashupModal
            isOpen={isMashupOpen}
            onClose={() => setIsMashupOpen(false)}
          />
        )}
      </Suspense>
    </>
  );
});

AiHubButton.displayName = "AiHubButton";
export default AiHubButton;
