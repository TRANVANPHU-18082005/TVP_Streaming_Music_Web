import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Layers, Sparkles } from "lucide-react";
import { CLIENT_PATHS } from "@/config/paths";
import type { ITrackShort } from "@/features/shorts/types";
import { MashupStudio } from "../components/MashupStudio";

interface BuilderLocationState {
  aiGeneratedShorts?: ITrackShort[];
  seedShort?: ITrackShort;
  editMashupId?: string;
}

export const MashupBuilderPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as BuilderLocationState | null) ?? {};

  return (
    <div className="section-container max-w-6xl py-6 md:py-10 relative z-10 min-h-[calc(100dvh-8rem)]">
      {/* Subtle ambient glow */}
      <div
        className="pointer-events-none absolute top-0 left-0 w-full h-[420px] overflow-hidden -z-10"
        aria-hidden="true"
      >
        <div className="absolute -top-24 -left-16 w-[50%] h-[90%] rounded-full bg-primary/10 blur-[120px]" />
      </div>

      {/* Compact Studio Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-2xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Layers className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-display tracking-tight text-foreground flex items-center gap-2">
              {state.editMashupId ? "Chỉnh sửa Mashup" : "Mashup Studio"}
              <Sparkles className="size-5 text-primary" />
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground">
              Phối nhanh các đoạn Short bằng AI Auto-Mix hoặc kéo thả tùy chỉnh từng chuyển bài.
            </p>
          </div>
        </div>

        <Link
          to={`/${CLIENT_PATHS.MASHUPS_FEED}`}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs md:text-sm font-medium text-muted-foreground hover:text-foreground bg-surface-1/85 border border-border/70 hover:border-primary/35 transition-colors w-fit"
        >
          <ChevronLeft className="size-4" />
          Quay lại Mashups
        </Link>
      </header>

      <MashupStudio
        mode="client"
        editMashupId={state.editMashupId}
        aiGeneratedShorts={state.aiGeneratedShorts}
        seedShort={state.seedShort}
        onSuccess={(_mashup, isPublished) => {
          navigate(isPublished ? `/${CLIENT_PATHS.MASHUPS_FEED}` : "/profile?tab=mashups");
        }}
      />
    </div>
  );
};

export default MashupBuilderPage;
