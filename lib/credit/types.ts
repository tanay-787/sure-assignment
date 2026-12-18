export type StageId = "GUARDRAIL" | "STARTER" | "RECOVER" | "OPTIMIZE";

export type DisputeReason =
  | "CLOSED_STILL_OPEN"
  | "WRONG_DPD"
  | "GUARANTOR_DRAG";

export interface UserCreditProfile {
  id: string;
  personName: string;
  label: string;
  tagline: string;
  hasScore: boolean;
  score: number; // 300-900 when hasScore is true
  activeOverdueAmount: number; // > 0 triggers Guardrail
  hasUnresolvedSettled: boolean; // true triggers Guardrail
  cardLimit: number;
  cardSpend: number;
  statementDay: number; // 1-28
  recentInquiries: number; // last 6 months
  hasPastDpd: boolean; // historical late payment (now current)
  oldestAccountYears: number;
  hasHomeLoan: boolean;
  loanPrincipal: number;
  loanRate: number; // annual %
  loanRemainingYears: number;
  lenderName: string;
}

export interface SimulationControls {
  targetUtilizationPct: number; // 0-60
  commitUtilization: boolean;
  disputeReasons: DisputeReason[];
  commitDispute: boolean;
  commitInquiryFreeze: boolean;
  commitKeepOldestCard: boolean;
  starterStepIds: string[];
}

export interface PillarStatus {
  id: "payment" | "utilization" | "mix_age" | "inquiries";
  label: string;
  weightPct: number;
  health: "healthy" | "watch" | "drag";
  summary: string;
}

export interface ScoreProjection {
  minScore: number;
  maxScore: number;
  minGain: number;
  maxGain: number;
  earliestDays: number;
  timelineLabel: string;
}

export interface PaydownPlan {
  currentPct: number;
  targetPct: number;
  targetBalance: number;
  amountToPay: number;
  prepayByDate: Date;
  statementDate: Date;
  nextRbiCutoff: Date;
  note: string;
  warning: string | null;
}

export interface LoanSavingsUnlock {
  currentRate: number;
  unlockedRate: number;
  tierLabel: string;
  monthlyEmiCurrent: number;
  monthlyEmiUnlocked: number;
  monthlyDelta: number;
  lifetimeInterestSaved: number;
  unlocked: boolean;
}

export interface CreditAssessment {
  stage: StageId;
  verdictTitle: string;
  verdictBody: string;
  primaryDrag: string;
  pillars: PillarStatus[];
}

export type ProfileField =
  | "hasScore"
  | "score"
  | "cardLimit"
  | "cardSpend"
  | "statementDay"
  | "activeOverdueAmount"
  | "loanRate";

export interface ProfileWarning {
  field: ProfileField;
  message: string;
}
