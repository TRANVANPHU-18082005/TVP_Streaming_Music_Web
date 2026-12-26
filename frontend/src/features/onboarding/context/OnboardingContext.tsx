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
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { selectCurrentTrack } from "@/features/player/slice/playerSlice";
import { TourConfig, TourStep, TargetRect } from "../types/tour.types";
import { playerTourConfig, PLAYER_TOUR_ID } from "../config/playerTourSteps";
import { welcomeTourConfig, WELCOME_TOUR_ID } from "../config/welcomeTourSteps";
import { roomTourConfig, ROOM_TOUR_ID } from "../config/roomTourSteps";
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

const AUTH_ROUTE_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-otp",
  "/reset-password",
  "/force-change-password",
  "/logout",
  "/auth/",
];

const HIDDEN_CHROME_PREFIXES = [
  "/for-me",
  "/shorts",
  "/mashups/feed",
  "/admin",
];

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTE_PREFIXES.some((p) => pathname.startsWith(p));
}

function isHiddenChromeRoute(pathname: string): boolean {
  if (/^\/rooms\/[^/]+$/.test(pathname)) return true;
  if (pathname === "/shorts/create") return false;
  return HIDDEN_CHROME_PREFIXES.some((p) => pathname.startsWith(p));
}

function isRectEqual(a: TargetRect | null, b: TargetRect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

function isElementVisible(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return true;
  const style = window.getComputedStyle(el);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.opacity === "0"
  ) {
    return false;
  }

  // Skip elements inside exiting AnimatePresence wrappers (opacity: 0 & pointer-events: none)
  let ancestor: HTMLElement | null = el.parentElement;
  while (ancestor) {
    const aStyle = window.getComputedStyle(ancestor);
    if (aStyle.display === "none" || aStyle.visibility === "hidden") {
      return false;
    }
    if (aStyle.opacity === "0" && aStyle.pointerEvents === "none") {
      return false;
    }
    ancestor = ancestor.parentElement;
  }

  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findVisibleTarget(step: TourStep): Element | null {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  if (isMobile && step.mobileTargetSelector) {
    const mobileCandidates = document.querySelectorAll(step.mobileTargetSelector);
    for (const c of mobileCandidates) {
      if (isElementVisible(c)) return c;
    }
  }

  const candidates = document.querySelectorAll(step.targetSelector);
  for (const c of candidates) {
    if (isElementVisible(c)) return c;
  }

  return null;
}

export const OnboardingProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { hasSeenTour, markTourComplete, resetAllTours } = useTourState();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTrack = useSelector(selectCurrentTrack);
  const hasActivePlayer = !!currentTrack;
  const isAdmin = useSelector(
    (s: any) => s?.auth?.user?.role === "admin",
  );

  const [activeTour, setActiveTour] = useState<TourConfig | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [isTourCenterOpen, setIsTourCenterOpen] = useState(false);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);

  const playerExpanderRef = useRef<(() => void) | null>(null);
  const playerCollapserRef = useRef<(() => void) | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const settleTimersRef = useRef<number[]>([]);
  const targetObserverRef = useRef<ResizeObserver | null>(null);
  const activeElRef = useRef<Element | null>(null);
  const rafRef = useRef<number | null>(null);

  // Auto show first-time welcome modal (never on auth routes)
  useEffect(() => {
    if (isAuthRoute(location.pathname)) {
      setIsWelcomeModalOpen(false);
      return;
    }
    if (!hasSeenTour(WELCOME_TOUR_ID)) {
      const isDismissed =
        typeof sessionStorage !== "undefined" &&
        sessionStorage.getItem("tvp_welcome_modal_dismissed") === "true";

      if (!isDismissed) {
        const timer = window.setTimeout(() => {
          setIsWelcomeModalOpen(true);
        }, 450);
        return () => window.clearTimeout(timer);
      }
    }
  }, [hasSeenTour, location.pathname]);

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

  const clearTimers = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    for (const id of settleTimersRef.current) {
      window.clearTimeout(id);
    }
    settleTimersRef.current = [];
    if (targetObserverRef.current) {
      targetObserverRef.current.disconnect();
      targetObserverRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    activeElRef.current = null;
  }, []);

  const commitRectForElement = useCallback((el: Element | null) => {
    if (!el || !isElementVisible(el)) return;
    const rect = el.getBoundingClientRect();
    const next: TargetRect = {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      bottom: rect.bottom,
      right: rect.right,
    };
    setTargetRect((prev) => (isRectEqual(prev, next) ? prev : next));
  }, []);

  const updateTargetRect = useCallback(
    (step: TourStep) => {
      clearTimers();

      if (
        step.targetSelector.includes("fullplayer-") &&
        !document.querySelector(step.targetSelector)
      ) {
        playerExpanderRef.current?.();
      } else if (step.targetSelector.includes("mini-player-")) {
        playerCollapserRef.current?.();
      }

      let attempts = 0;
      const maxAttempts = 25; // 2.5s max for lazy routes & Suspense

      const attachToElement = (el: Element) => {
        activeElRef.current = el;

        // Scroll only when outside comfortable viewport inset
        const initialRect = el.getBoundingClientRect();
        const vh = window.innerHeight;
        if (initialRect.top < 64 || initialRect.bottom > vh - 64) {
          const reduced =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          try {
            el.scrollIntoView({
              behavior: reduced ? "auto" : "smooth",
              block: "center",
              inline: "nearest",
            });
          } catch {
            // ignore in non-browser environments
          }
        }

        commitRectForElement(el);

        if (typeof ResizeObserver !== "undefined") {
          const ro = new ResizeObserver(() => {
            if (activeElRef.current) {
              commitRectForElement(activeElRef.current);
            }
          });
          ro.observe(el);
          targetObserverRef.current = ro;
        }

        // Re-measure after common Framer Motion / route transitions settle
        for (const delay of [0, 140, 300, 480]) {
          const id = window.setTimeout(() => {
            const refreshed = findVisibleTarget(step) ?? el;
            commitRectForElement(refreshed);
          }, delay);
          settleTimersRef.current.push(id);
        }
      };

      const checkElement = () => {
        attempts++;
        const el = findVisibleTarget(step);
        if (el) {
          if (pollTimerRef.current !== null) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          attachToElement(el);
        } else if (attempts >= maxAttempts) {
          if (pollTimerRef.current !== null) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          setTargetRect(null);
        }
      };

      checkElement();
      if (!activeElRef.current) {
        pollTimerRef.current = window.setInterval(checkElement, 100);
      }
    },
    [clearTimers, commitRectForElement],
  );

  // Track active step target
  useEffect(() => {
    let isCancelled = false;

    if (!currentStep) {
      setTargetRect(null);
      clearTimers();
      return;
    }

    if (currentStep.targetSelector.includes("fullplayer-")) {
      playerExpanderRef.current?.();
    } else if (currentStep.targetSelector.includes("mini-player-")) {
      playerCollapserRef.current?.();
    }

    if (currentStep.actionBefore) {
      Promise.resolve(currentStep.actionBefore()).then(() => {
        if (!isCancelled) {
          updateTargetRect(currentStep);
        }
      });
    } else {
      updateTargetRect(currentStep);
    }

    const handleReposition = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const el = findVisibleTarget(currentStep);
        if (el) {
          activeElRef.current = el;
          commitRectForElement(el);
        }
      });
    };

    window.addEventListener("resize", handleReposition, { passive: true });
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      isCancelled = true;
      clearTimers();
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [currentStep, updateTargetRect, clearTimers, commitRectForElement]);

  const startTour = useCallback(
    (tourId: string, force = false) => {
      const tour = REGISTERED_TOURS.find((t) => t.id === tourId);
      if (!tour) return;

      if (tour.requiresActivePlayer && !hasActivePlayer) {
        toast.info("Vui lòng phát một bài hát trước khi khám phá Trình phát nhạc!", {
          description:
            "Chọn một bài hát bất kỳ từ Trang chủ hoặc Bảng xếp hạng để bắt đầu.",
        });
        return;
      }

      if (!force && hasSeenTour(tourId)) {
        return;
      }

      // Smart route handling
      if (tour.id === ROOM_TOUR_ID) {
        if (!/^\/rooms\/[^/]+$/.test(location.pathname)) {
          navigate("/rooms");
          toast.info(
            "Hãy chọn hoặc tạo một Phòng nhạc để xem hướng dẫn trực tiếp bên trong phòng!",
          );
          return;
        }
      } else if (tour.requiresRoute) {
        if (!location.pathname.startsWith(tour.requiresRoute)) {
          navigate(tour.requiresRoute);
        }
      } else if (
        (tour.id === WELCOME_TOUR_ID || tour.id === PLAYER_TOUR_ID) &&
        isHiddenChromeRoute(location.pathname)
      ) {
        navigate("/");
      }

      setActiveTour(tour);
      setCurrentStepIndex(0);
    },
    [hasActivePlayer, hasSeenTour, location.pathname, navigate],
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

        if (!isDismissed && !activeTour && !isAuthRoute(location.pathname)) {
          const timer = window.setTimeout(() => {
            startTour(PLAYER_TOUR_ID, true);
          }, 750);
          return () => window.clearTimeout(timer);
        }
      }
    }
    prevHasPlayerRef.current = hasActivePlayer;
  }, [hasActivePlayer, hasSeenTour, startTour, activeTour, location.pathname]);

  const nextStep = useCallback(() => {
    if (!activeTour) return;

    if (currentStep?.actionAfter) {
      try {
        void currentStep.actionAfter();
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

  // Keyboard navigation while a tour is active
  useEffect(() => {
    if (!isTourActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === "Escape") {
        e.preventDefault();
        skipTour();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nextStep();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevStep();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isTourActive, skipTour, nextStep, prevStep]);

  const openTourCenter = useCallback(() => setIsTourCenterOpen(true), []);
  const closeTourCenter = useCallback(() => setIsTourCenterOpen(false), []);

  const overlayUI = (
    <>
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

      <TourLauncherModal
        isOpen={isTourCenterOpen}
        onClose={closeTourCenter}
        tours={REGISTERED_TOURS}
        hasSeenTour={hasSeenTour}
        onStartTour={(id) => startTour(id, true)}
        onResetTours={resetAllTours}
        hasActivePlayer={hasActivePlayer}
        currentPath={location.pathname}
        isAdmin={isAdmin}
      />
    </>
  );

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
      {typeof document !== "undefined"
        ? createPortal(overlayUI, document.body)
        : overlayUI}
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
