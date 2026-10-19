// src/features/onboarding/hooks/useTourState.ts
import { useState, useCallback, useEffect } from "react";

const STORAGE_PREFIX = "tvp_tour_";

export function useTourState() {
  const [completedTours, setCompletedTours] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const data: Record<string, boolean> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          const tourId = key.replace(STORAGE_PREFIX, "");
          data[tourId] = localStorage.getItem(key) === "true";
        }
      }
      return data;
    } catch {
      return {};
    }
  });

  const hasSeenTour = useCallback(
    (tourId: string): boolean => {
      return !!completedTours[tourId];
    },
    [completedTours]
  );

  const markTourComplete = useCallback((tourId: string) => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${tourId}`, "true");
      setCompletedTours((prev) => ({ ...prev, [tourId]: true }));
    } catch (e) {
      console.warn("Failed to save tour state to localStorage", e);
    }
  }, []);

  const resetAllTours = useCallback(() => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      setCompletedTours({});
    } catch (e) {
      console.warn("Failed to reset tours", e);
    }
  }, []);

  return {
    hasSeenTour,
    markTourComplete,
    resetAllTours,
  };
}
