// src/features/onboarding/types/tour.types.ts

export type TourPlacement = "top" | "bottom" | "left" | "right" | "center";

export interface TourStep {
  id: string;
  /** CSS selector to identify the element (e.g. `[data-tour="player-expand-btn"]`) */
  targetSelector: string;
  /** Alternate CSS selector for mobile screens (< 768px) where desktop nav is hidden */
  mobileTargetSelector?: string;
  title: string;
  description: string;
  /** Custom description tailored for mobile users if needed */
  mobileDescription?: string;
  badge?: string;
  placement?: TourPlacement;
  /** Custom highlight padding in px (default: 8) */
  padding?: number;
  /** Action executed before focusing this step (e.g. opening FullPlayer, switching tab) */
  actionBefore?: () => Promise<void> | void;
  /** Action executed after moving away from this step */
  actionAfter?: () => Promise<void> | void;
  /** Optional dedicated tour ID to jump directly into from an overview step */
  actionTourId?: string;
  /** Optional route to navigate to when a step has no dedicated tour */
  actionRoute?: string;
  /** Optional Vietnamese button label for the jump action */
  actionLabel?: string;
}

export interface TourConfig {
  id: string;
  name: string;
  description: string;
  iconName?: string;
  category?: "core" | "player" | "social" | "studio" | "discovery" | "admin" | "feature";
  /** If true, this tour can only run when an audio track is currently loaded/playing */
  requiresActivePlayer?: boolean;
  /** If true, destination route requires an authenticated user */
  requiresAuth?: boolean;
  /** Route path prefix where this tour is valid */
  requiresRoute?: string;
  /** Tour version for versioning and re-prompting on major updates */
  version?: number;
  steps: TourStep[];
}

export interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}
