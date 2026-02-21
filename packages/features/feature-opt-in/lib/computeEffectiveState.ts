import type { FeatureState } from "@calcom/features/flags/config";

export type EffectiveStateReason =
  | "feature_global_disabled"
  | "feature_user_disabled"
  | "feature_no_explicit_enablement"
  | "feature_enabled";

export type EffectiveStateResult = {
  enabled: boolean;
  reason: EffectiveStateReason;
};

/**
 * Computes the effective enabled state based on global, org, teams, and user settings.
 *
 * Org and team disabled states do not block lower levels - each scope can independently
 * enable the feature. The feature is enabled if:
 * - Global is enabled (kill switch)
 * - AND user has not explicitly disabled it
 * - AND at least one of: user, org, or any team has explicitly enabled it
 */
export function computeEffectiveStateAcrossTeams({
  globalEnabled,
  orgState,
  teamStates,
  userState,
}: {
  /**
   * Acts as a global kill switch. When false, the feature is disabled for everyone.
   */
  globalEnabled: boolean;
  orgState: FeatureState;
  teamStates: FeatureState[];
  userState: FeatureState;
}): EffectiveStateResult {
  if (!globalEnabled) {
    return { enabled: false, reason: "feature_global_disabled" };
  }

  if (userState === "disabled") {
    return { enabled: false, reason: "feature_user_disabled" };
  }

  const orgEnabled = orgState === "enabled";
  const anyTeamEnabled = teamStates.some((s) => s === "enabled");
  const userEnabled = userState === "enabled";

  if (userEnabled || orgEnabled || anyTeamEnabled) {
    return { enabled: true, reason: "feature_enabled" };
  }

  return { enabled: false, reason: "feature_no_explicit_enablement" };
}
