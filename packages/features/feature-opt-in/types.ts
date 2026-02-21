import type { FeatureState } from "@calcom/features/flags/config";

/**
 * Scope that determines at which levels a feature can be configured.
 *
 * - `org`: Feature can be configured at the organization level
 * - `team`: Feature can be configured at the team level
 * - `user`: Feature can be configured at the user level
 */
export type OptInFeatureScope = "org" | "team" | "user";

/**
 * Normalized feature representation used across all scopes (user, team, org).
 */
export interface NormalizedFeature {
  slug: string;
  globalEnabled: boolean;
  /** The current state value for this scope (userState, teamState, etc.) */
  currentState: FeatureState;
}

/**
 * Toggle option labels - differ between user and team/org scopes.
 */
export interface ToggleLabels {
  enabled: string;
  disabled: string;
  inherit: string;
}

/**
 * Common interface returned by all feature opt-in hooks.
 * This allows a single component to work with any scope.
 */
export interface UseFeatureOptInResult {
  // Query state
  features: NormalizedFeature[];
  autoOptIn: boolean;
  isLoading: boolean;

  // Mutations
  setFeatureState: (slug: string, state: FeatureState) => void;
  setAutoOptIn: (checked: boolean) => void;
  isStateMutationPending: boolean;
  isAutoOptInMutationPending: boolean;

  // Scope-specific configuration
  toggleLabels: ToggleLabels;

  /** Description for the auto opt-in toggle, varies by scope */
  autoOptInDescription: string;
}
