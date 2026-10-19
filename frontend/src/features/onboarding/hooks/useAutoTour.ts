import { useContext, useEffect } from "react";
import { UNSAFE_LocationContext } from "react-router-dom";
import { useTourSafe } from "../context/OnboardingContext";

export interface AutoTourOptions {
  tourId: string;
  /** Custom condition that must evaluate to true before tour auto-starts (e.g. data loaded, room connected) */
  triggerCondition?: boolean;
  /** Delay in milliseconds before starting the tour to ensure DOM mounting and transition finishes (default: 600ms) */
  delayMs?: number;
  /** Optional route prefix requirement (e.g. `/karaoke`, `/rooms`) */
  requiresRoute?: string;
}

function useSafeLocation() {
  const routerLocationContext = useContext(UNSAFE_LocationContext);
  if (routerLocationContext?.location) {
    return routerLocationContext.location;
  }
  return {
    pathname: typeof window !== "undefined" ? window.location.pathname : "",
  };
}

/**
 * Hook to automatically trigger an onboarding tour for first-time visitors
 * with session guard, route check, and non-intrusive collision prevention.
 */
export function useAutoTour({
  tourId,
  triggerCondition = true,
  delayMs = 600,
  requiresRoute,
}: AutoTourOptions) {
  const tour = useTourSafe();
  const location = useSafeLocation();

  useEffect(() => {
    if (!tour) return;
    const { isTourActive, hasSeenTour, startTour } = tour;

    // 1. Check route match if specified
    if (requiresRoute && !location.pathname.startsWith(requiresRoute)) {
      return;
    }

    // 2. Check caller condition (e.g. player active, data ready)
    if (!triggerCondition) return;

    // 3. If another tour is active or user already saw this tour, abort
    if (isTourActive || hasSeenTour(tourId)) return;

    // 4. Check if user dismissed this tour during current browser session
    const isDismissed =
      typeof sessionStorage !== "undefined" &&
      sessionStorage.getItem(`tvp_tour_dismissed_${tourId}`) === "true";
    if (isDismissed) return;

    // 5. Fire auto-trigger with delay
    const timer = window.setTimeout(() => {
      startTour(tourId, false);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    tour,
    tourId,
    triggerCondition,
    delayMs,
    requiresRoute,
    location.pathname,
  ]);
}
