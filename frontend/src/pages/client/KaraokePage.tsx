import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { KaraokePlayer } from "@/features/karaoke/components/KaraokePlayer";
import { KaraokeCommunityFeed } from "@/features/karaoke/components/KaraokeCommunityFeed";
import { KaraokeMyRecordings } from "@/features/karaoke/components/KaraokeMyRecordings";
import { Mic2, Globe, User2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useAutoTour, KARAOKE_TOUR_ID } from "@/features/onboarding";

const TABS = [
  { id: "studio", label: "Phòng thu", icon: Mic2 },
  { id: "my-recordings", label: "Bản thu của tôi", icon: User2 },
  { id: "community", label: "Cộng đồng", icon: Globe },
] as const;

type TabId = (typeof TABS)[number]["id"];

const SP = { type: "spring", stiffness: 380, damping: 30 } as const;

const KaraokePage = () => {
  const [activeTab, setActiveTab] = useState<TabId>("studio");
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || undefined;

  // Auto trigger Karaoke Studio Tour on first visit
  useAutoTour({
    tourId: KARAOKE_TOUR_ID,
    delayMs: 700,
    requiresRoute: "/karaoke",
  });

  return (
    <div className="min-h-screen bg-background text-foreground pb-28">
      {/* Compact Hero */}
      <section className="relative overflow-hidden border-b border-border/60 bg-card/35">
        <div
          className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-primary/14 blur-[120px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-6 right-1/5 h-56 w-56 rounded-full bg-wave-2/10 blur-[100px]"
          aria-hidden="true"
        />

        <div className="section-container relative py-8 md:py-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SP}
              className="space-y-2"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/12 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                <Mic2 className="size-3.5" />
                Phòng thu Karaoke
              </span>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Hát &amp; thu âm{" "}
                <span className="text-gradient-brand">cùng beat chuẩn</span>
              </h1>
              <p className="max-w-lg text-sm text-muted-foreground">
                Tìm beat YouTube, thu giọng tự động khớp nhịp, chỉnh trộn âm trực tiếp và chia sẻ lên cộng đồng.
              </p>
            </motion.div>

            {/* Tabs */}
            <div
              data-tour="karaoke-tabs"
              className="flex w-full shrink-0 items-center rounded-full border border-border/70 bg-surface-1/90 p-1 shadow-sm lg:w-auto"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-tour={`karaoke-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors lg:flex-none lg:px-5 lg:text-sm",
                      isActive
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="karaoke-active-tab"
                        className="absolute inset-0 rounded-full bg-primary shadow-brand"
                        initial={false}
                        transition={SP}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <Icon className="size-3.5 shrink-0 sm:size-4" />
                      <span className="truncate">{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Tab Content */}
      <main className="section-container py-6 md:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "studio" && (
              <div
                data-tour="karaoke-studio-card"
                className="overflow-hidden rounded-3xl border border-border/70 bg-card/85 shadow-raised backdrop-blur-xl"
              >
                <KaraokePlayer initialQuery={initialQuery} />
              </div>
            )}
            {activeTab === "my-recordings" && (
              <div className="rounded-3xl border border-border/70 bg-card/85 p-4 shadow-raised backdrop-blur-xl sm:p-6 md:p-8">
                <KaraokeMyRecordings onGoToStudio={() => setActiveTab("studio")} />
              </div>
            )}
            {activeTab === "community" && (
              <div
                data-tour="karaoke-community-card"
                className="rounded-3xl border border-border/70 bg-card/85 p-4 shadow-raised backdrop-blur-xl sm:p-6 md:p-8"
              >
                <KaraokeCommunityFeed onGoToStudio={() => setActiveTab("studio")} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default KaraokePage;
