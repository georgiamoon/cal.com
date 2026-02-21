import type { FeatureState } from "@calcom/features/flags/config";
import { describe, expect, it } from "vitest";
import { computeEffectiveStateAcrossTeams } from "./computeEffectiveState";

/**
 * Feature Opt-In Effective State Computation
 * ==========================================
 *
 * This module computes whether a feature is effectively enabled for a user
 * based on global, organization, team, and user-level settings.
 *
 * Org and team "disabled" states do NOT block lower levels. Each scope can
 * independently enable the feature. The feature is enabled when:
 * - Global is enabled (kill switch)
 * - AND user has not explicitly disabled it
 * - AND at least one of: user, org, or any team has explicitly enabled it
 *
 *
 * SCENARIO TABLE
 * ==============
 *
 * | # | Global | Org      | Teams                    | User     | Result  | Reason                        |
 * |---|--------|----------|--------------------------|----------|---------|-------------------------------|
 * | 1 | true   | inherit  | [inherit, inherit]       | enabled  | ENABLED | User opt-in activates         |
 * | 2 | true   | inherit  | [enabled, inherit]       | inherit  | ENABLED | Team enablement propagates    |
 * | 3 | true   | inherit  | [inherit, inherit]       | inherit  | BLOCKED | No explicit enablement        |
 * | 4 | true   | inherit  | [enabled, disabled]      | inherit  | ENABLED | At least one team enabled     |
 * | 5 | true   | enabled  | [inherit]                | inherit  | ENABLED | Org enablement propagates     |
 * | 6 | true   | enabled  | [disabled, disabled]     | enabled  | ENABLED | User enabled (no blocking)    |
 * | 7 | true   | disabled | [enabled]                | enabled  | ENABLED | Org disabled doesn't block    |
 * | 8 | true   | inherit  | [disabled]               | enabled  | ENABLED | Team disabled doesn't block   |
 * | 9 | true   | inherit  | [enabled]                | disabled | BLOCKED | User disabled                 |
 * |10 | false  | enabled  | [enabled]                | enabled  | BLOCKED | Global disabled               |
 *
 */

describe("computeEffectiveStateAcrossTeams", () => {
  describe("Global Kill Switch", () => {
    it("blocks feature when global is disabled regardless of other states", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: false,
          orgState: "enabled",
          teamStates: ["enabled"],
          userState: "enabled",
        })
      ).toEqual({ enabled: false, reason: "feature_global_disabled" });
    });
  });

  describe("User Opt-In", () => {
    it("allows user to self-enable even when org and teams only inherit", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: ["inherit", "inherit"],
          userState: "enabled",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("blocks when user explicitly disables (even with team and org enabled)", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "enabled",
          teamStates: ["enabled"],
          userState: "disabled",
        })
      ).toEqual({ enabled: false, reason: "feature_user_disabled" });
    });

    it("blocks when no explicit enablement exists anywhere", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: ["inherit", "inherit"],
          userState: "inherit",
        })
      ).toEqual({ enabled: false, reason: "feature_no_explicit_enablement" });
    });
  });

  describe("Team Enablement (no blocking on disable)", () => {
    it("allows feature when at least one team is enabled", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: ["enabled", "inherit", "inherit"],
          userState: "inherit",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("allows feature when one team enabled and another disabled (mixed)", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: ["enabled", "disabled", "inherit"],
          userState: "inherit",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("allows user to self-enable even when all teams are disabled", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: ["disabled", "disabled"],
          userState: "enabled",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("blocks when no explicit enablement and all teams are disabled", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: ["disabled"],
          userState: "inherit",
        })
      ).toEqual({ enabled: false, reason: "feature_no_explicit_enablement" });
    });
  });

  describe("Organization Enablement (no blocking on disable)", () => {
    it("allows feature when org is enabled and teams inherit", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "enabled",
          teamStates: ["inherit"],
          userState: "inherit",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("allows user to self-enable even when org is disabled", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "disabled",
          teamStates: ["inherit"],
          userState: "enabled",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("allows feature when org is disabled but a team has enabled it", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "disabled",
          teamStates: ["enabled"],
          userState: "inherit",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("blocks when org disabled and no other explicit enablement", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "disabled",
          teamStates: ["inherit"],
          userState: "inherit",
        })
      ).toEqual({ enabled: false, reason: "feature_no_explicit_enablement" });
    });
  });

  describe("No Teams Scenario", () => {
    it("allows when org enabled and user inherits (no teams)", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "enabled",
          teamStates: [],
          userState: "inherit",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("allows when user self-enables (no teams, org inherits)", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: [],
          userState: "enabled",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });

    it("blocks when no enablement anywhere (no teams)", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "inherit",
          teamStates: [],
          userState: "inherit",
        })
      ).toEqual({ enabled: false, reason: "feature_no_explicit_enablement" });
    });

    it("allows user to self-enable even when org is disabled (no teams)", () => {
      expect(
        computeEffectiveStateAcrossTeams({
          globalEnabled: true,
          orgState: "disabled",
          teamStates: [],
          userState: "enabled",
        })
      ).toEqual({ enabled: true, reason: "feature_enabled" });
    });
  });

  describe("Independent Scope Control", () => {
    it("user opt-in works regardless of org and team states", () => {
      for (const orgState of ["enabled", "disabled", "inherit"] as FeatureState[]) {
        for (const teamState of ["enabled", "disabled", "inherit"] as FeatureState[]) {
          expect(
            computeEffectiveStateAcrossTeams({
              globalEnabled: true,
              orgState,
              teamStates: [teamState],
              userState: "enabled",
            })
          ).toEqual({ enabled: true, reason: "feature_enabled" });
        }
      }
    });

    it("team enabled works regardless of org state", () => {
      for (const orgState of ["enabled", "disabled", "inherit"] as FeatureState[]) {
        expect(
          computeEffectiveStateAcrossTeams({
            globalEnabled: true,
            orgState,
            teamStates: ["enabled"],
            userState: "inherit",
          })
        ).toEqual({ enabled: true, reason: "feature_enabled" });
      }
    });
  });
});
