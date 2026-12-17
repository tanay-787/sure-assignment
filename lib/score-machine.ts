import {
  type DisputeReason,
  PRESET_PROFILES,
  resolveCreditStage,
  type SimulationControls,
  type StageId,
  type UserCreditProfile,
} from "./credit-engine.ts";

export interface OptimizePlan {
  targetUtilizationPct: number;
  commitUtilization: boolean;
  disputeReasons: DisputeReason[];
  commitDispute: boolean;
  commitInquiryFreeze: boolean;
  commitKeepOldestCard: boolean;
}

export type PlanToggleItem =
  | "commitUtilization"
  | "commitDispute"
  | "commitInquiryFreeze"
  | "commitKeepOldestCard";

export type CreditStage =
  | { stage: "GUARDRAIL"; blocker: "OVERDUE" | "SETTLED" }
  | { stage: "STARTER"; starterStepIds: string[] }
  | { stage: "RECOVER"; plan: OptimizePlan }
  | { stage: "OPTIMIZE"; plan: OptimizePlan };

export interface ScoreMachineState {
  profile: UserCreditProfile;
  creditStage: CreditStage;
}

export interface EmittedEvent {
  name: string;
  properties: Record<string, string | number | boolean>;
}

export interface TransitionOutcome {
  state: ScoreMachineState;
  events: EmittedEvent[];
}

const DEFAULT_STARTER_STEPS = ["secured-card", "small-autopay"];

function defaultOptimizePlan(profile: UserCreditProfile): OptimizePlan {
  const utilRatio =
    profile.cardLimit > 0 ? profile.cardSpend / profile.cardLimit : 0;
  return {
    targetUtilizationPct: 9,
    commitUtilization: utilRatio > 0.1,
    disputeReasons:
      profile.id === "card-heavy-recovery" ? ["CLOSED_STILL_OPEN"] : [],
    commitDispute: profile.id === "card-heavy-recovery",
    commitInquiryFreeze: profile.recentInquiries >= 2,
    commitKeepOldestCard: false,
  };
}

function isOptimizeLike(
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
      : defaultOptimizePlan(profile);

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

export function selectPreset(
  _prev: ScoreMachineState,
  preset: UserCreditProfile
): TransitionOutcome {
  const nextStage = resolveStageState(preset);
  const events: EmittedEvent[] = [
    {
      name: "preset_selected",
      properties: {
        preset_id: preset.id,
        stage: nextStage.stage,
        has_score: preset.hasScore,
      },
    },
  ];
  if (nextStage.stage === "GUARDRAIL") {
    events.push({
      name: "guardrail_triggered",
      properties: {
        overdue_inr: preset.activeOverdueAmount,
        settled_flag: preset.hasUnresolvedSettled,
      },
    });
  }
  return {
    state: { profile: preset, creditStage: nextStage },
    events,
  };
}

export function patchProfile(
  prev: ScoreMachineState,
  patch: Partial<UserCreditProfile>
): TransitionOutcome {
  const nextProfile: UserCreditProfile = { ...prev.profile, ...patch };
  const nextStage = resolveStageState(nextProfile, prev.creditStage);
  const events: EmittedEvent[] = [
    {
      name: "profile_edited",
      properties: {
        stage: nextStage.stage,
        score: nextProfile.score,
      },
    },
  ];

  if (nextStage.stage !== prev.creditStage.stage) {
    events.push({
      name: "stage_assessed",
      properties: {
        from_stage: prev.creditStage.stage,
        stage: nextStage.stage,
      },
    });
    if (nextStage.stage === "GUARDRAIL") {
      events.push({
        name: "guardrail_triggered",
        properties: {
          overdue_inr: nextProfile.activeOverdueAmount,
          settled_flag: nextProfile.hasUnresolvedSettled,
        },
      });
    }
  }

  return {
    state: { profile: nextProfile, creditStage: nextStage },
    events,
  };
}

export function resolveGuardrail(prev: ScoreMachineState): TransitionOutcome {
  if (prev.creditStage.stage !== "GUARDRAIL") {
    return { state: prev, events: [] };
  }

  const clearedProfile: UserCreditProfile = {
    ...prev.profile,
    activeOverdueAmount: 0,
    hasUnresolvedSettled: false,
    hasPastDpd: true,
  };
  const nextStage = resolveStageState(clearedProfile, prev.creditStage);
  return {
    state: { profile: clearedProfile, creditStage: nextStage },
    events: [
      {
        name: "guardrail_resolved",
        properties: { next_stage: nextStage.stage },
      },
      {
        name: "stage_assessed",
        properties: { from_stage: "GUARDRAIL", stage: nextStage.stage },
      },
    ],
  };
}

export function setTargetUtilization(
  prev: ScoreMachineState,
  pct: number
): TransitionOutcome {
  if (!isOptimizeLike(prev.creditStage)) {
    return { state: prev, events: [] };
  }
  const clamped = Math.min(Math.max(Math.round(pct), 0), 60);
  return {
    state: {
      ...prev,
      creditStage: {
        ...prev.creditStage,
        plan: {
          ...prev.creditStage.plan,
          targetUtilizationPct: clamped,
          commitUtilization: true,
        },
      },
    },
    events: [
      { name: "utilization_simulated", properties: { target_pct: clamped } },
    ],
  };
}

const PLAN_ITEM_EVENT_ACTION: Record<PlanToggleItem, string> = {
  commitUtilization: "utilization_paydown",
  commitDispute: "bureau_dispute",
  commitInquiryFreeze: "inquiry_freeze",
  commitKeepOldestCard: "keep_oldest_card",
};

export function togglePlanItem(
  prev: ScoreMachineState,
  item: PlanToggleItem
): TransitionOutcome {
  if (!isOptimizeLike(prev.creditStage)) {
    return { state: prev, events: [] };
  }
  if (
    item === "commitDispute" &&
    prev.creditStage.plan.disputeReasons.length === 0
  ) {
    return { state: prev, events: [] };
  }
  const nextValue = !prev.creditStage.plan[item];
  return {
    state: {
      ...prev,
      creditStage: {
        ...prev.creditStage,
        plan: {
          ...prev.creditStage.plan,
          [item]: nextValue,
        },
      },
    },
    events: [
      {
        name: "action_committed",
        properties: {
          action: PLAN_ITEM_EVENT_ACTION[item],
          committed: nextValue,
        },
      },
    ],
  };
}

export function toggleDisputeReason(
  prev: ScoreMachineState,
  reason: DisputeReason
): TransitionOutcome {
  if (!isOptimizeLike(prev.creditStage)) {
    return { state: prev, events: [] };
  }
  const exists = prev.creditStage.plan.disputeReasons.includes(reason);
  const nextReasons = exists
    ? prev.creditStage.plan.disputeReasons.filter((r) => r !== reason)
    : [...prev.creditStage.plan.disputeReasons, reason];

  return {
    state: {
      ...prev,
      creditStage: {
        ...prev.creditStage,
        plan: {
          ...prev.creditStage.plan,
          disputeReasons: nextReasons,
          commitDispute: nextReasons.length > 0,
        },
      },
    },
    events: [
      {
        name: "dispute_reason_toggled",
        properties: { reason, selected_count: nextReasons.length },
      },
    ],
  };
}

export function toggleStarterStep(
  prev: ScoreMachineState,
  stepId: string
): TransitionOutcome {
  if (prev.creditStage.stage !== "STARTER") {
    return { state: prev, events: [] };
  }
  const exists = prev.creditStage.starterStepIds.includes(stepId);
  const nextSteps = exists
    ? prev.creditStage.starterStepIds.filter((s) => s !== stepId)
    : [...prev.creditStage.starterStepIds, stepId];

  return {
    state: {
      ...prev,
      creditStage: {
        stage: "STARTER",
        starterStepIds: nextSteps,
      },
    },
    events: [
      {
        name: "starter_step_toggled",
        properties: { step_id: stepId, committed_count: nextSteps.length },
      },
    ],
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
