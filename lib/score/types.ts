import type { DisputeReason, UserCreditProfile } from "../credit/index.ts";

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
