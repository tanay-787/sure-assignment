import {
  PRESET_PROFILES,
  resolveCreditStage,
  type SimulationControls,
  type StageId,
  type UserCreditProfile,
} from "../credit/index.ts";
import type { CreditStage, OptimizePlan, ScoreMachineState } from "./types.ts";

const DEFAULT_STARTER_STEPS: string[] = [];

export function defaultOptimizePlan(): OptimizePlan {
  return {
    targetUtilizationPct: 9,
    commitUtilization: false,
    disputeReasons: [],
    commitDispute: false,
    commitInquiryFreeze: false,
    commitKeepOldestCard: false,
  };
}

export function isOptimizeLike(
  creditStage: CreditStage
): creditStage is { stage: "OPTIMIZE" | "RECOVER"; plan: OptimizePlan } {
  return creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER";
}

/**
 * Resolves the valid CreditStage for a profile while preserving active
 * user commitments when transitioning between compatible stages.
 */
export function resolveStageState(
  profile: UserCreditProfile,
  prevStage?: CreditStage
): CreditStage {
  const stage: StageId = resolveCreditStage(profile);

  if (stage === "GUARDRAIL") {
    return {
      stage: "GUARDRAIL",
      blocker: profile.activeOverdueAmount > 0 ? "OVERDUE" : "SETTLED",
    };
  }

  if (stage === "STARTER") {
    return {
      stage: "STARTER",
      starterStepIds:
        prevStage?.stage === "STARTER"
          ? prevStage.starterStepIds
          : DEFAULT_STARTER_STEPS,
    };
  }

  const plan =
    prevStage && isOptimizeLike(prevStage)
      ? prevStage.plan
      : defaultOptimizePlan();

  return { stage, plan };
}

export function createInitialMachineState(
  preset: UserCreditProfile = PRESET_PROFILES[0]
): ScoreMachineState {
  return {
    profile: preset,
    creditStage: resolveStageState(preset),
  };
}

export function toSimulationControls(creditStage: CreditStage): SimulationControls {
  if (creditStage.stage === "STARTER") {
    return {
      targetUtilizationPct: 9,
      commitUtilization: false,
      disputeReasons: [],
      commitDispute: false,
      commitInquiryFreeze: false,
      commitKeepOldestCard: false,
      starterStepIds: creditStage.starterStepIds,
    };
  }
  if (creditStage.stage === "GUARDRAIL") {
    return {
      targetUtilizationPct: 9,
      commitUtilization: false,
      disputeReasons: [],
      commitDispute: false,
      commitInquiryFreeze: false,
      commitKeepOldestCard: false,
      starterStepIds: [],
    };
  }
  return {
    ...creditStage.plan,
    starterStepIds: [],
  };
}
