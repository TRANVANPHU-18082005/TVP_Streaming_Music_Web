// src/features/onboarding/context/OnboardingContext.tsx
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { selectCurrentTrack } from "@/features/player/slice/playerSlice";
import { TourConfig, TourStep, TargetRect } from "../types/tour.types";
import { playerTourConfig, PLAYER_TOUR_ID } from "../config/playerTourSteps";
import { welcomeTourConfig, WELCOME_TOUR_ID } from "../config/welcomeTourSteps";
import { roomTourConfig } from "../config/roomTourSteps";
import { karaokeTourConfig } from "../config/karaokeTourSteps";
import { shortsTourConfig } from "../config/shortsTourSteps";
import { mashupTourConfig } from "../config/mashupTourSteps";
import { forMeTourConfig } from "../config/forMeTourSteps";
import { adminAnalyticsTourConfig } from "../config/adminAnalyticsTourSteps";
import { useTourState } from "../hooks/useTourState";
import { TourSpotlightOverlay } from "../components/TourSpotlightOverlay";
import { TourPopoverCard } from "../components/TourPopoverCard";
import { TourLauncherModal } from "../components/TourLauncherModal";
import { WelcomeIntroModal } from "../components/WelcomeIntroModal";

interface OnboardingContextValue {
  activeTour: TourConfig | null;
  currentStepIndex: number;
  currentStep: TourStep | null;
  targetRect: TargetRect | null;
  isTourActive: boolean;
  isTourCenterOpen: boolean;
  hasActivePlayer: boolean;
  startTour: (tourId: string, force?: boolean) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  finishTour: () => void;
  openTourCenter: () => void;
  closeTourCenter: () => void;
  hasSeenTour: (tourId: string) => boolean;
  resetAllTours: () => void;
  tours: TourConfig[];
  registerPlayerExpander: (expandFn: () => void) => () => void;
  registerPlayerCollapser: (collapseFn: () => void) => () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

const REGISTERED_TOURS: TourConfig[] = [
  welcomeTourConfig,
  playerTourConfig,
  roomTourConfig,
  karaokeTourConfig,
  shortsTourConfig,
  mashupTourConfig,
  forMeTourConfig,
  adminAnalyticsTourConfig,
];

export const OnboardingProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { hasSeenTour, markTourComplete, resetAllTours } = useTourState();

  // Active track check from Redux
  const currentTrack = useSelector(selectCurrentTrack);
  const hasActivePlayer = !!currentTrack;

  const [activeTour, setActiveTour] = useState<TourConfig | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [isTourCenterOpen, setIsTourCenterOpen] = useState(false);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);

  const playerExpanderRef = useRef<(() => void) | null>(null);
  const playerCollapserRef = useRef<(() => void) | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Auto show first-time welcome modal for new users who haven't completed the platform tour
  useEffect(() => {
    if (!hasSeenTour(WELCOME_TOUR_ID)) {
      const isDismissed =
        typeof sessionStorage !== "undefined" &&
        sessionStorage.getItem("tvp_welcome_modal_dismissed") === "true";

      if (!isDismissed) {
        const timer = setTimeout(() => {
          setIsWelcomeModalOpen(true);
        }, 400);
        return () => clearTimeout(timer);
      }
    }
  }, [hasSeenTour]);

  const closeWelcomeModal = useCallback(() => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem("tvp_welcome_modal_dismissed", "true");
    }
    setIsWelcomeModalOpen(false);
  }, []);

  const registerPlayerExpander = useCallback((expandFn: () => void) => {
    playerExpanderRef.current = expandFn;
    return () => {
      if (playerExpanderRef.current === expandFn) {
        playerExpanderRef.current = null;
      }
    };
  }, []);

  const registerPlayerCollapser = useCallback((collapseFn: () => void) => {
    playerCollapserRef.current = collapseFn;
    return () => {
      if (playerCollapserRef.current === collapseFn) {
        playerCollapserRef.current = null;
      }
    };
  }, []);

  const currentStep = activeTour ? activeTour.steps[currentStepIndex] || null : null;
  const isTourActive = !!activeTour && !!currentStep;

  // Cleanup helper
  const clearPoll = () => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  // Check if an element is genuinely visible in DOM
  const isElementVisible = (el: Element): boolean => {
    if (!(el instanceof HTMLElement)) return true;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  // Find and track target element bounding rect
  const updateTargetRect = useCallback((step: TourStep) => {
    clearPoll();

    // If target selector requires FullPlayer and element isn't in DOM yet, trigger expander
    if (step.targetSelector.includes("fullplayer-") && !document.querySelector(step.targetSelector)) {
      if (playerExpanderRef.current) {
        playerExpanderRef.current();
      }
    }

    // If target selector requires MiniPlayer, ensure FullPlayer is collapsed
    if (step.targetSelector.includes("mini-player-")) {
      if (playerCollapserRef.current) {
        playerCollapserRef.current();
      }
    }

    let attempts = 0;
    const maxAttempts = 16; // 1.6s max polling for animations

    const checkElement = () => {
      attempts++;
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

      // Select target: Check mobile selector first if on mobile screen
      let el: Element | null = null;
      if (isMobile && step.mobileTargetSelector) {
        const mobileCandidates = document.querySelectorAll(step.mobileTargetSelector);
        for (const c of mobileCandidates) {
          if (isElementVisible(c)) {
            el = c;
            break;
          }
        }
      }

      // If mobile target not found or not applicable, query primary target
      if (!el || !isElementVisible(el)) {
        const candidates = document.querySelectorAll(step.targetSelector);
        for (const c of candidates) {
          if (isElementVisible(c)) {
            el = c;
            break;
          }
        }
      }

      if (el && isElementVisible(el)) {
        clearPoll();
        try {
          el.scrollIntoView({ behavior: "auto", block: "center", inline: "nearest" });
        } catch {
          // ignore scroll errors
        }

        const applyBoundingRect = () => {
          if (!el) return;
          const rect = el.getBoundingClientRect();
          setTargetRect({
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            bottom: rect.bottom,
            right: rect.right,
          });
        };

        applyBoundingRect();
        requestAnimationFrame(applyBoundingRect);
        window.setTimeout(applyBoundingRect, 100);
      } else if (attempts >= maxAttempts) {
        clearPoll();
        // Fallback: If element is not in DOM or hidden on this screen size, center the popover gracefully
        setTargetRect(null);
      }
    };

    // First check immediately
    checkElement();
    // If not visible yet, poll at 100ms
    pollTimerRef.current = window.setInterval(checkElement, 100);
  }, []);

  // Update rect when step changes
  useEffect(() => {
    let isCancelled = false;

    if (!currentStep) {
      setTargetRect(null);
      clearPoll();
      return;
    }

    // Automatically expand or collapse FullPlayer based on current step requirement
    if (currentStep.targetSelector.includes("fullplayer-")) {
      playerExpanderRef.current?.();
    } else if (currentStep.targetSelector.includes("mini-player-")) {
      playerCollapserRef.current?.();
    }

    // Run custom action before step if defined
    if (currentStep.actionBefore) {
      Promise.resolve(currentStep.actionBefore()).then(() => {
        if (!isCancelled) {
          updateTargetRect(currentStep);
        }
      });
    } else {
      updateTargetRect(currentStep);
    }

    // Track on resize / scroll
    const handleReposition = () => {
      if (currentStep) {
        const isMobile = window.innerWidth < 768;
        let el: Element | null = null;

        if (isMobile && currentStep.mobileTargetSelector) {
          const mobileCandidates = document.querySelectorAll(currentStep.mobileTargetSelector);
          for (const c of mobileCandidates) {
            if (isElementVisible(c)) {
              el = c;
              break;
            }
          }
        }

        if (!el) {
          const candidates = document.querySelectorAll(currentStep.targetSelector);
          for (const c of candidates) {
            if (isElementVisible(c)) {
              el = c;
              break;
            }
          }
        }

        if (el && isElementVisible(el)) {
          const rect = el.getBoundingClientRect();
          setTargetRect({
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            bottom: rect.bottom,
            right: rect.right,
          });
        }
      }
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      isCancelled = true;
      clearPoll();
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [currentStep, updateTargetRect]);

  const startTour = useCallback(
    (tourId: string, force = false) => {
      const tour = REGISTERED_TOURS.find((t) => t.id === tourId);
      if (!tour) return;

      // REQUIREMENT: Player tour can only start if audio player is active
      if (tour.requiresActivePlayer && !hasActivePlayer) {
        toast.info("Vui lòng phát một bài hát trước khi khám phá Trình phát nhạc!", {
          description: "Hãy chọn một bài hát bất kỳ từ Trang chủ hoặc Bảng xếp hạng để bắt đầu.",
        });
        return;
      }

      if (!force && hasSeenTour(tourId)) {
        return;
      }

      setActiveTour(tour);
      setCurrentStepIndex(0);
    },
    [hasActivePlayer, hasSeenTour]
  );

  const finishTour = useCallback(() => {
    if (activeTour) {
      markTourComplete(activeTour.id);
    }
    setActiveTour(null);
    setCurrentStepIndex(0);
    setTargetRect(null);
  }, [activeTour, markTourComplete]);

  const skipTour = useCallback(() => {
    if (activeTour) {
      markTourComplete(activeTour.id);
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(`tvp_tour_dismissed_${activeTour.id}`, "true");
      }
    }
    setActiveTour(null);
    setCurrentStepIndex(0);
    setTargetRect(null);
  }, [activeTour, markTourComplete]);

  // Auto trigger Player Mastery Tour on FIRST PLAY
  const prevHasPlayerRef = useRef(hasActivePlayer);
  useEffect(() => {
    if (!prevHasPlayerRef.current && hasActivePlayer) {
      if (!hasSeenTour(PLAYER_TOUR_ID)) {
        const isDismissed =
          typeof sessionStorage !== "undefined" &&
          sessionStorage.getItem(`tvp_tour_dismissed_${PLAYER_TOUR_ID}`) === "true";

        if (!isDismissed && !activeTour) {
          const timer = window.setTimeout(() => {
            startTour(PLAYER_TOUR_ID, true);
          }, 750);
          return () => window.clearTimeout(timer);
        }
      }
    }
    prevHasPlayerRef.current = hasActivePlayer;
  }, [hasActivePlayer, hasSeenTour, startTour, activeTour]);


  const nextStep = useCallback(() => {
    if (!activeTour) return;

    if (currentStep?.actionAfter) {
      try {
        currentStep.actionAfter();
      } catch {
        // continue
      }
    }

    if (currentStepIndex < activeTour.steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      finishTour();
    }
  }, [activeTour, currentStep, currentStepIndex, finishTour]);

  const prevStep = useCallback(() => {
    if (!activeTour) return;
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [activeTour, currentStepIndex]);

  const openTourCenter = useCallback(() => setIsTourCenterOpen(true), []);
  const closeTourCenter = useCallback(() => setIsTourCenterOpen(false), []);

  return (
    <OnboardingContext.Provider
      value={{
        activeTour,
        currentStepIndex,
        currentStep,
        targetRect,
        isTourActive,
        isTourCenterOpen,
        hasActivePlayer,
        startTour,
        nextStep,
        prevStep,
        skipTour,
        finishTour,
        openTourCenter,
        closeTourCenter,
        hasSeenTour,
        resetAllTours,
        tours: REGISTERED_TOURS,
        registerPlayerExpander,
        registerPlayerCollapser,
      }}
    >
      {children}

      {/* 1. Global Spotlight Cutout & Popover Card */}
      {isTourActive && (
        <>
          <TourSpotlightOverlay
            targetRect={targetRect}
            padding={currentStep?.padding ?? 8}
            onOverlayClick={nextStep}
          />

          {currentStep && (
            <TourPopoverCard
              step={currentStep}
              stepIndex={currentStepIndex}
              totalSteps={activeTour?.steps.length ?? 0}
              targetRect={targetRect}
              onNext={nextStep}
              onPrev={prevStep}
              onSkip={skipTour}
            />
          )}
        </>
      )}

      {/* 2. First-time Welcome Intro Modal */}
      <WelcomeIntroModal
        isOpen={isWelcomeModalOpen}
        onClose={closeWelcomeModal}
        onStartWelcomeTour={() => {
          closeWelcomeModal();
          startTour(WELCOME_TOUR_ID, true);
        }}
        onStartPlayerTour={() => {
          closeWelcomeModal();
          startTour(PLAYER_TOUR_ID, true);
        }}
        hasActivePlayer={hasActivePlayer}
      />

      {/* 3. On-Demand Tour Center Discovery Modal */}
      <TourLauncherModal
        isOpen={isTourCenterOpen}
        onClose={closeTourCenter}
        tours={REGISTERED_TOURS}
        hasSeenTour={hasSeenTour}
        onStartTour={(id) => startTour(id, true)}
        onResetTours={resetAllTours}
        hasActivePlayer={hasActivePlayer}
      />
    </OnboardingContext.Provider>
  );
};

export function useTour() {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error("useTour must be used within an OnboardingProvider");
  }
  return context;
}

export function useTourSafe() {
  return useContext(OnboardingContext);
}
