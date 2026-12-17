import {
  type DisputeReason,
  PRESET_PROFILES,
  resolveTrack,
  type SimulationControls,
  type TrackId,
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

export type TrackState =
  | { track: "STABILIZE"; blocker: "OVERDUE" | "SETTLED" }
  | { track: "ESTABLISH"; committedStepIds: string[] }
  | { track: "RECOVER"; plan: OptimizePlan }
  | { track: "OPTIMIZE"; plan: OptimizePlan };

export interface ScoreMachineState {
  profile: UserCreditProfile;
  mode: TrackState;
}

export interface EmittedEvent {
  name: string;
  properties: Record<string, string | number | boolean>;
}

export interface TransitionOutcome {
  state: ScoreMachineState;
  events: EmittedEvent[];
}

const DEFAULT_ESTABLISH_STEPS = ["secured-card", "small-autopay"];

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
  mode: TrackState
): mode is { track: "OPTIMIZE" | "RECOVER"; plan: OptimizePlan } {
  return mode.track === "OPTIMIZE" || mode.track === "RECOVER";
}

/**
 * Resolves the valid TrackState for a profile while preserving active
 * user commitments when transitioning between compatible tracks.
 */
export function resolveMode(
  profile: UserCreditProfile,
  prevMode?: TrackState
): TrackState {
  const track: TrackId = resolveTrack(profile);

  if (track === "STABILIZE") {
    return {
      track: "STABILIZE",
      blocker: profile.activeOverdueAmount > 0 ? "OVERDUE" : "SETTLED",
    };
  }

  if (track === "ESTABLISH") {
    return {
      track: "ESTABLISH",
      committedStepIds:
        prevMode?.track === "ESTABLISH"
          ? prevMode.committedStepIds
          : DEFAULT_ESTABLISH_STEPS,
    };
  }

  const plan =
    prevMode && isOptimizeLike(prevMode)
      ? prevMode.plan
      : defaultOptimizePlan(profile);

  return { track, plan };
}

export function createInitialMachineState(
  preset: UserCreditProfile = PRESET_PROFILES[0]
): ScoreMachineState {
  return {
    profile: preset,
    mode: resolveMode(preset),
  };
}

export function selectPreset(
  _prev: ScoreMachineState,
  preset: UserCreditProfile
): TransitionOutcome {
  const nextMode = resolveMode(preset);
  const events: EmittedEvent[] = [
    {
      name: "preset_selected",
      properties: {
        preset_id: preset.id,
        track: nextMode.track,
        has_score: preset.hasScore,
      },
    },
  ];
  if (nextMode.track === "STABILIZE") {
    events.push({
      name: "guardrail_triggered",
      properties: {
        overdue_inr: preset.activeOverdueAmount,
        settled_flag: preset.hasUnresolvedSettled,
      },
    });
  }
  return {
    state: { profile: preset, mode: nextMode },
    events,
  };
}

export function patchProfile(
  prev: ScoreMachineState,
  patch: Partial<UserCreditProfile>
): TransitionOutcome {
  const nextProfile: UserCreditProfile = { ...prev.profile, ...patch };
  const nextMode = resolveMode(nextProfile, prev.mode);
  const events: EmittedEvent[] = [
    {
      name: "profile_edited",
      properties: {
        track: nextMode.track,
        score: nextProfile.score,
      },
    },
  ];

  if (nextMode.track !== prev.mode.track) {
    events.push({
      name: "triage_routed",
      properties: {
        from_track: prev.mode.track,
        track: nextMode.track,
      },
    });
    if (nextMode.track === "STABILIZE") {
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
    state: { profile: nextProfile, mode: nextMode },
    events,
  };
}

export function resolveGuardrail(prev: ScoreMachineState): TransitionOutcome {
  if (prev.mode.track !== "STABILIZE") {
    return { state: prev, events: [] };
  }

  const clearedProfile: UserCreditProfile = {
    ...prev.profile,
    activeOverdueAmount: 0,
    hasUnresolvedSettled: false,
    hasPastDpd: true,
  };
  const nextMode = resolveMode(clearedProfile, prev.mode);
  return {
    state: { profile: clearedProfile, mode: nextMode },
    events: [
      {
        name: "guardrail_resolved",
        properties: { next_track: nextMode.track },
      },
      {
        name: "triage_routed",
        properties: { from_track: "STABILIZE", track: nextMode.track },
      },
    ],
  };
}

export function setTargetUtilization(
  prev: ScoreMachineState,
  pct: number
): TransitionOutcome {
  if (!isOptimizeLike(prev.mode)) {
    return { state: prev, events: [] };
  }
  const clamped = Math.min(Math.max(Math.round(pct), 0), 60);
  return {
    state: {
      ...prev,
      mode: {
        ...prev.mode,
        plan: {
          ...prev.mode.plan,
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
  if (!isOptimizeLike(prev.mode)) {
    return { state: prev, events: [] };
  }
  if (item === "commitDispute" && prev.mode.plan.disputeReasons.length === 0) {
    return { state: prev, events: [] };
  }
  const nextValue = !prev.mode.plan[item];
  return {
    state: {
      ...prev,
      mode: {
        ...prev.mode,
        plan: {
          ...prev.mode.plan,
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
  if (!isOptimizeLike(prev.mode)) {
    return { state: prev, events: [] };
  }
  const exists = prev.mode.plan.disputeReasons.includes(reason);
  const nextReasons = exists
    ? prev.mode.plan.disputeReasons.filter((r) => r !== reason)
    : [...prev.mode.plan.disputeReasons, reason];

  return {
    state: {
      ...prev,
      mode: {
        ...prev.mode,
        plan: {
          ...prev.mode.plan,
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

export function toggleGenesisStep(
  prev: ScoreMachineState,
  stepId: string
): TransitionOutcome {
  if (prev.mode.track !== "ESTABLISH") {
    return { state: prev, events: [] };
  }
  const exists = prev.mode.committedStepIds.includes(stepId);
  const nextSteps = exists
    ? prev.mode.committedStepIds.filter((s) => s !== stepId)
    : [...prev.mode.committedStepIds, stepId];

  return {
    state: {
      ...prev,
      mode: {
        track: "ESTABLISH",
        committedStepIds: nextSteps,
      },
    },
    events: [
      {
        name: "genesis_step_toggled",
        properties: { step_id: stepId, committed_count: nextSteps.length },
      },
    ],
  };
}

/**
 * Adapts TrackState into the SimulationControls shape expected by projectScore().
 */
export function toSimulationControls(mode: TrackState): SimulationControls {
  if (mode.track === "ESTABLISH") {
    return {
      targetUtilizationPct: 9,
      commitUtilization: false,
      disputeReasons: [],
      commitDispute: false,
      commitInquiryFreeze: false,
      commitKeepOldestCard: false,
      genesisStepIds: mode.committedStepIds,
    };
  }
  if (mode.track === "STABILIZE") {
    return {
      targetUtilizationPct: 9,
      commitUtilization: false,
      disputeReasons: [],
      commitDispute: false,
      commitInquiryFreeze: false,
      commitKeepOldestCard: false,
      genesisStepIds: [],
    };
  }
  return {
    ...mode.plan,
    genesisStepIds: [],
  };
}
