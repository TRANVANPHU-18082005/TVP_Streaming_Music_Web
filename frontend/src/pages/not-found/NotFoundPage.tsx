import { Disc, Home, Search, Music } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background bg-mesh-deep font-sans text-foreground selection:bg-primary/20 overflow-hidden relative p-6">
      {/* --- BACKGROUND EFFECTS --- */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="orb-float orb-float--brand orb-float--lg top-1/4 left-1/4 w-[500px] h-[500px]" />
        <div className="orb-float orb-float--wave-2 orb-float--slow bottom-1/4 right-1/4 w-[600px] h-[600px]" />
      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl mx-auto space-y-8 animate-fade-up">
        {/* GLITCHING VINYL DISC */}
        <div className="relative group">
          <div className="absolute inset-0 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />

          <div className="relative w-40 h-40 md:w-56 md:h-56 flex items-center justify-center rounded-full vinyl-disc paused group-hover:[animation-play-state:running] border border-border/60 shadow-elevated">
            <div className="w-16 h-16 md:w-24 md:h-24 bg-card rounded-full flex items-center justify-center border border-border relative overflow-hidden">
              <Music className="w-8 h-8 md:w-10 md:h-10 text-muted-foreground relative z-10" />
              <div className="absolute top-0 left-1/2 w-[1px] h-full bg-border-strong/70 -rotate-45 transform origin-center" />
            </div>

            <div className="absolute -top-4 -right-8 bg-primary text-primary-foreground text-xs font-mono font-bold px-2.5 py-1 rounded-md rotate-12 shadow-brand">
              ERR_404
            </div>
          </div>
        </div>

        {/* TEXT CONTENT */}
        <div className="space-y-4 max-w-md">
          <h1 className="font-display text-6xl md:text-8xl font-black text-gradient-brand tracking-tighter drop-shadow-2xl">
            404
          </h1>
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground uppercase tracking-widest">
            Not Found
          </h2>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            Có vẻ như bài hát bạn đang tìm kiếm đã bị xóa hoặc đường dẫn bị
            hỏng. Giai điệu này không tồn tại trong thư viện của chúng tôi.
          </p>
        </div>

        {/* ACTIONS */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto pt-4">
          <Button
            variant="brand"
            size="lg"
            className="w-full sm:w-auto h-12 px-8 rounded-full font-bold gap-2.5"
            onClick={() => navigate("/")}
          >
            <Home className="w-4 h-4" />
            Về Trang Chủ
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto h-12 px-8 rounded-full font-bold gap-2.5"
            onClick={() => navigate("/search")}
          >
            <Search className="w-4 h-4" />
            Tìm Bài Hát Khác
          </Button>
        </div>
      </div>

      {/* FOOTER DECORATION */}
      <div className="absolute bottom-8 text-[10px] text-muted-foreground font-mono uppercase tracking-widest flex items-center gap-2 opacity-70">
        <Disc className="w-3 h-3 animate-spin" />
        TVP Music System • Signal Lost
      </div>
    </div>
  );
}
