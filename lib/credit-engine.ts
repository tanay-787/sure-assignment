export type TrackId = "STABILIZE" | "ESTABLISH" | "RECOVER" | "OPTIMIZE";

export type DisputeReason =
  | "CLOSED_STILL_OPEN"
  | "WRONG_DPD"
  | "GUARANTOR_DRAG";

export interface UserCreditProfile {
  id: string;
  label: string;
  tagline: string;
  hasScore: boolean;
  score: number; // 300-900 when hasScore is true
  activeOverdueAmount: number; // > 0 triggers Step-0 Guardrail
  hasUnresolvedSettled: boolean; // true triggers Step-0 Guardrail
  cardLimit: number;
  cardSpend: number;
  statementDay: number; // 1-28
  recentInquiries: number; // last 6 months
  hasPastDpd: boolean; // historical DPD (now current)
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
  genesisStepIds: string[];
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

export interface TriageResult {
  track: TrackId;
  verdictTitle: string;
  verdictBody: string;
  primaryDrag: string;
  pillars: PillarStatus[];
}

export const PRESET_PROFILES: UserCreditProfile[] = [
  {
    id: "overpaying-borrower",
    label: "Overpaying Borrower (738)",
    tagline: "Active home loan, 62% card utilization, statement timing blindspot",
    hasScore: true,
    score: 738,
    activeOverdueAmount: 0,
    hasUnresolvedSettled: false,
    cardLimit: 200000,
    cardSpend: 124000,
    statementDay: 22,
    recentInquiries: 2,
    hasPastDpd: false,
    oldestAccountYears: 4.5,
    hasHomeLoan: true,
    loanPrincipal: 5000000,
    loanRate: 8.85,
    loanRemainingYears: 18,
    lenderName: "HDFC Bank",
  },
  {
    id: "card-heavy-recovery",
    label: "Inquiry & Card Heavy (665)",
    tagline: "78% card utilization, 4 recent inquiries, 1 closed loan error",
    hasScore: true,
    score: 665,
    activeOverdueAmount: 0,
    hasUnresolvedSettled: false,
    cardLimit: 120000,
    cardSpend: 93600,
    statementDay: 14,
    recentInquiries: 4,
    hasPastDpd: true,
    oldestAccountYears: 2.5,
    hasHomeLoan: false,
    loanPrincipal: 0,
    loanRate: 0,
    loanRemainingYears: 0,
    lenderName: "",
  },
  {
    id: "no-score-cold-start",
    label: "No Score Found",
    tagline: "Zero cards or loans — fixes Sure's current cold-start dead-end",
    hasScore: false,
    score: 0,
    activeOverdueAmount: 0,
    hasUnresolvedSettled: false,
    cardLimit: 0,
    cardSpend: 0,
    statementDay: 15,
    recentInquiries: 0,
    hasPastDpd: false,
    oldestAccountYears: 0,
    hasHomeLoan: false,
    loanPrincipal: 0,
    loanRate: 0,
    loanRemainingYears: 0,
    lenderName: "",
  },
  {
    id: "active-overdue-guardrail",
    label: "Active Overdue (Stabilize)",
    tagline: "₹14,200 overdue EMI — triggers the honest Stabilize gate",
    hasScore: true,
    score: 612,
    activeOverdueAmount: 14200,
    hasUnresolvedSettled: false,
    cardLimit: 100000,
    cardSpend: 55000,
    statementDay: 18,
    recentInquiries: 2,
    hasPastDpd: true,
    oldestAccountYears: 3,
    hasHomeLoan: false,
    loanPrincipal: 0,
    loanRate: 0,
    loanRemainingYears: 0,
    lenderName: "",
  },
];

export const ESTABLISH_STEPS = [
  {
    id: "secured-card",
    title: "Open 1 FD-backed secured credit card (₹15k–₹25k FD)",
    detail:
      "Guaranteed approval with zero income proof or rejection risk. Creates your first active tradeline reported to CIBIL/Experian.",
    timeline: "Week 1",
  },
  {
    id: "small-autopay",
    title: "Put 1 small recurring bill (1%–10% of limit) + enable Auto-Pay",
    detail:
      "Spend ₹500–₹1,500/month on a phone/broadband bill. Never hit 0% dormancy and never miss a due date.",
    timeline: "Months 1–3",
  },
  {
    id: "zero-inquiries",
    title: "Zero unsecured card or BNPL applications for 90 days",
    detail:
      "Every rejected application adds a hard inquiry without adding history. Let your secured card report cleanly across weekly cutoffs.",
    timeline: "Days 1–90",
  },
] as const;

export function formatInr(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(date);
}

/**
 * RBI/DOR/2025-26/119 (effective July 1, 2026): Credit institutions report
 * consumer credit data as on the 9th, 16th, 23rd, and last day of each month.
 */
export function getNextRbiCutoff(fromDate: Date): Date {
  const year = fromDate.getFullYear();
  const month = fromDate.getMonth();
  const day = fromDate.getDate();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const cutoffs = [9, 16, 23, lastDay];

  const nextDay = cutoffs.find((d) => d >= day);
  if (nextDay !== undefined) {
    return new Date(year, month, nextDay);
  }
  return new Date(year, month + 1, 9);
}

/**
 * Computes the next statement date and the recommended prepay-by date
 * (3 days before statement generation so low utilization gets snapshotted).
 */
export function getNextStatementDates(
  statementDay: number,
  fromDate: Date
): { statementDate: Date; prepayByDate: Date } {
  const clampedDay = Math.min(Math.max(Math.round(statementDay), 1), 28);
  const year = fromDate.getFullYear();
  const month = fromDate.getMonth();

  let statementDate = new Date(year, month, clampedDay);
  let prepayByDate = new Date(year, month, clampedDay - 3);

  // If the prepay window already passed this cycle, target next month's cycle
  if (prepayByDate.getTime() < new Date(year, month, fromDate.getDate()).getTime()) {
    statementDate = new Date(year, month + 1, clampedDay);
    prepayByDate = new Date(year, month + 1, clampedDay - 3);
  }

  return { statementDate, prepayByDate };
}

export function getUtilizationPct(profile: UserCreditProfile): number {
  if (profile.cardLimit <= 0) return 0;
  return Math.min(Math.round((profile.cardSpend / profile.cardLimit) * 100), 100);
}

export function computePaydownPlan(
  profile: UserCreditProfile,
  targetPct: number,
  today: Date
): PaydownPlan {
  const currentPct = getUtilizationPct(profile);
  const clampedTarget = Math.min(Math.max(Math.round(targetPct), 0), 60);
  const targetBalance = Math.round((profile.cardLimit * clampedTarget) / 100);
  const amountToPay = Math.max(0, Math.round(profile.cardSpend - targetBalance));
  const { statementDate, prepayByDate } = getNextStatementDates(
    profile.statementDay,
    today
  );
  const nextRbiCutoff = getNextRbiCutoff(prepayByDate);

  let warning: string | null = null;
  if (clampedTarget === 0) {
    warning =
      "Reporting 0% across all cards every cycle can signal credit dormancy. Keeping 1%–10% on statement day is stronger.";
  } else if (clampedTarget > 30) {
    warning =
      "Above 30% utilization still signals high credit exposure to bureaus. Aim for 1%–10% for maximum score lift.";
  }

  const note =
    profile.cardLimit <= 0
      ? "Add a credit card limit to calculate pre-statement paydown."
      : amountToPay === 0
        ? `Your current ${currentPct}% utilization is already within your ${clampedTarget}% target.`
        : `Pay ${formatInr(amountToPay)} by ${formatShortDate(prepayByDate)} (3 days before your ${formatShortDate(statementDate)} statement & ahead of the ${formatShortDate(nextRbiCutoff)} RBI cutoff) so only ${formatInr(targetBalance)} (${clampedTarget}%) is reported.`;

  return {
    currentPct,
    targetPct: clampedTarget,
    targetBalance,
    amountToPay,
    prepayByDate,
    statementDate,
    nextRbiCutoff,
    note,
    warning,
  };
}

export function resolveTrack(profile: UserCreditProfile): TrackId {
  if (profile.activeOverdueAmount > 0 || profile.hasUnresolvedSettled) {
    return "STABILIZE";
  }
  if (!profile.hasScore) {
    return "ESTABLISH";
  }
  if (profile.score < 680 || profile.hasPastDpd) {
    return "RECOVER";
  }
  return "OPTIMIZE";
}

export function triageProfile(profile: UserCreditProfile): TriageResult {
  const utilPct = getUtilizationPct(profile);
  const track = resolveTrack(profile);

  // Build 4 CIBIL pillar diagnostics
  const paymentHealth: PillarStatus["health"] =
    profile.activeOverdueAmount > 0 || profile.hasUnresolvedSettled
      ? "drag"
      : profile.hasPastDpd
        ? "watch"
        : "healthy";

  const utilHealth: PillarStatus["health"] =
    !profile.hasScore || profile.cardLimit <= 0
      ? "watch"
      : utilPct > 30
        ? "drag"
        : utilPct > 10 || utilPct === 0
          ? "watch"
          : "healthy";

  const mixHealth: PillarStatus["health"] =
    !profile.hasScore || profile.oldestAccountYears < 1
      ? "drag"
      : profile.oldestAccountYears < 3 && !profile.hasHomeLoan
        ? "watch"
        : "healthy";

  const inquiryHealth: PillarStatus["health"] =
    profile.recentInquiries >= 3
      ? "drag"
      : profile.recentInquiries >= 1
        ? "watch"
        : "healthy";

  const pillars: PillarStatus[] = [
    {
      id: "payment",
      label: "Payment History",
      weightPct: 30,
      health: paymentHealth,
      summary:
        profile.activeOverdueAmount > 0
          ? `${formatInr(profile.activeOverdueAmount)} currently overdue`
          : profile.hasUnresolvedSettled
            ? 'Unresolved "Settled" account on report'
            : profile.hasPastDpd
              ? "Past missed payment (now current)"
              : "100% on-time repayments",
    },
    {
      id: "utilization",
      label: "Credit Exposure",
      weightPct: 25,
      health: utilHealth,
      summary:
        profile.cardLimit <= 0
          ? "No active credit card limit"
          : `${utilPct}% used (${formatInr(profile.cardSpend)} / ${formatInr(profile.cardLimit)})`,
    },
    {
      id: "mix_age",
      label: "Mix & History Age",
      weightPct: 25,
      health: mixHealth,
      summary: !profile.hasScore
        ? "No active tradeline history yet"
        : `${profile.oldestAccountYears} yrs oldest line${profile.hasHomeLoan ? " + secured loan" : ", unsecured only"}`,
    },
    {
      id: "inquiries",
      label: "Hard Inquiries",
      weightPct: 20,
      health: inquiryHealth,
      summary:
        profile.recentInquiries === 0
          ? "0 inquiries in last 6 months"
          : `${profile.recentInquiries} hard pull${profile.recentInquiries > 1 ? "s" : ""} in last 6 months`,
    },
  ];

  if (track === "STABILIZE") {
    const issue =
      profile.activeOverdueAmount > 0
        ? `${formatInr(profile.activeOverdueAmount)} in active overdue dues`
        : 'an unresolved "Settled" loan status';
    return {
      track: "STABILIZE",
      verdictTitle: "Optimization paused — clear the active credit block first.",
      verdictBody: `You currently have ${issue}. Bureau scoring weighs payment defaults (~30%) heavily enough that card utilization tricks won't lift your score until this is resolved.`,
      primaryDrag: "Payment History (Active Delinquency / Settled Tag)",
      pillars,
    };
  }

  if (track === "ESTABLISH") {
    return {
      track: "ESTABLISH",
      verdictTitle: "No bureau history yet — build your first ~740+ score in 90 days.",
      verdictBody:
        "You don't have active cards or loans for bureaus to score yet. Instead of applying blindly (which adds hard rejections), start one secured tradeline and keep reported usage at 1%–10%.",
      primaryDrag: "Zero Active Tradelines (Thin File)",
      pillars,
    };
  }

  if (track === "RECOVER") {
    const primaryDrag =
      utilPct > 30
        ? `${utilPct}% card utilization + historical DPD recovery`
        : profile.recentInquiries >= 3
          ? `${profile.recentInquiries} recent inquiries + past DPD`
          : "Past DPD decay & report hygiene";

    return {
      track: "RECOVER",
      verdictTitle: `Score ${profile.score} needs fast utilization relief + a clean 6-month streak.`,
      verdictBody:
        utilPct > 30
          ? `Lowering card utilization from ${utilPct}% to 1%–10% can lift your score within 1–2 weekly RBI reporting cycles, while any past missed payments fade steadily over 6–12 months of on-time bills.`
          : `With no current overdues, your fastest check is disputing any inaccurate entries (30-day RBI SLA) while sustaining an unbroken payment streak.`,
      primaryDrag,
      pillars,
    };
  }

  const primaryDrag =
    utilPct > 30
      ? `${utilPct}% card utilization on statement date`
      : profile.recentInquiries >= 2
        ? `${profile.recentInquiries} recent hard inquiries`
        : "Fine-tuning utilization to 1%–10% & protecting age";

  return {
    track: "OPTIMIZE",
    verdictTitle:
      utilPct > 30
        ? `Your score (${profile.score}) is held back mainly by ${utilPct}% card utilization.`
        : `Your score (${profile.score}) is solid — a few precision tweaks can push you into top bank tiers.`,
    verdictBody:
      profile.hasHomeLoan
        ? `Because RBI now mandates weekly bureau reporting (9th, 16th, 23rd, month-end), dropping utilization before statement date can reflect in 7–14 days and unlock lower home loan spreads.`
        : `Paying down before your statement snapshot—and avoiding new hard pulls—gives you the fastest lift into prime 780–800+ approval tiers.`,
    primaryDrag,
    pillars,
  };
}

export function projectScore(
  profile: UserCreditProfile,
  controls: SimulationControls,
  track: TrackId
): ScoreProjection {
  if (track === "STABILIZE") {
    return {
      minScore: profile.score,
      maxScore: profile.score,
      minGain: 0,
      maxGain: 0,
      earliestDays: 0,
      timelineLabel: "Paused until overdue / settled item is resolved",
    };
  }

  if (track === "ESTABLISH") {
    const stepsDone = controls.genesisStepIds.length;
    if (stepsDone === 0) {
      return {
        minScore: 0,
        maxScore: 0,
        minGain: 0,
        maxGain: 0,
        earliestDays: 90,
        timelineLabel: "Select the starter steps below to model your 90-day trajectory",
      };
    }
    const baseMin = 710 + stepsDone * 10;
    const baseMax = 735 + stepsDone * 12;
    return {
      minScore: baseMin,
      maxScore: baseMax,
      minGain: baseMin,
      maxGain: baseMax,
      earliestDays: 90,
      timelineLabel: "First bureau score typically generates in ~90–120 days",
    };
  }

  let minGain = 0;
  let maxGain = 0;
  let earliestDays = 14;
  const currentUtil = getUtilizationPct(profile);

  // 1. Utilization paydown impact (fast: 7-14 days via weekly cutoffs)
  if (controls.commitUtilization && profile.cardLimit > 0) {
    const deltaPct = currentUtil - controls.targetUtilizationPct;
    if (deltaPct >= 40 && controls.targetUtilizationPct >= 1 && controls.targetUtilizationPct <= 10) {
      minGain += 25;
      maxGain += 42;
    } else if (deltaPct >= 20 && controls.targetUtilizationPct <= 30) {
      minGain += 15;
      maxGain += 28;
    } else if (deltaPct > 0 && controls.targetUtilizationPct >= 1 && controls.targetUtilizationPct <= 10) {
      minGain += 8;
      maxGain += 15;
    } else if (controls.targetUtilizationPct === 0 && currentUtil <= 15) {
      minGain += 0;
      maxGain += 2;
    }
  }

  // 2. Bureau error / guarantor dispute impact (up to 30 days RBI SLA)
  if (controls.commitDispute && controls.disputeReasons.length > 0) {
    const hasWrongDpd = controls.disputeReasons.includes("WRONG_DPD");
    const hasGuarantor = controls.disputeReasons.includes("GUARANTOR_DRAG");
    const hasClosedOpen = controls.disputeReasons.includes("CLOSED_STILL_OPEN");
    if (hasWrongDpd || hasGuarantor) {
      minGain += 20;
      maxGain += 45;
      earliestDays = Math.max(earliestDays, 30);
    } else if (hasClosedOpen) {
      minGain += 10;
      maxGain += 20;
      earliestDays = Math.max(earliestDays, 30);
    }
  }

  // 3. Inquiry freeze impact (60-90 days)
  if (controls.commitInquiryFreeze) {
    if (profile.recentInquiries >= 3) {
      minGain += 10;
      maxGain += 18;
      earliestDays = Math.max(earliestDays, 60);
    } else if (profile.recentInquiries >= 1) {
      minGain += 5;
      maxGain += 10;
      earliestDays = Math.max(earliestDays, 60);
    }
  }

  // 4. Protecting oldest card
  if (controls.commitKeepOldestCard) {
    minGain += 3;
    maxGain += 6;
  }

  // Scale down conservatively as score approaches upper 830+ ceiling
  const ceiling = 855;
  const minScore = Math.min(profile.score + minGain, ceiling - 10);
  const maxScore = Math.min(Math.max(minScore, profile.score + maxGain), ceiling);

  const timelineLabel =
    minGain === 0 && maxGain === 0
      ? "Commit to at least 1 move below to see projected range"
      : earliestDays <= 14
        ? "Initial movement possible in ~7–14 days (next weekly RBI cutoff)"
        : earliestDays <= 30
          ? "Reflects across ~14–30 days (with RBI 30-day dispute SLA)"
          : track === "RECOVER"
            ? "Quick wins in 14–30 days; full streak stabilization over 6–12 months"
            : "Quick utilization lift in 7–14 days; full impact over 60–90 days";

  return {
    minScore,
    maxScore,
    minGain: minScore - profile.score,
    maxGain: maxScore - profile.score,
    earliestDays,
    timelineLabel,
  };
}

export function calculateEmi(
  principal: number,
  annualRatePct: number,
  years: number
): number {
  if (principal <= 0 || years <= 0) return 0;
  const n = Math.round(years * 12);
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / n;
  const factor = Math.pow(1 + r, n);
  return (principal * r * factor) / (factor - 1);
}

export function calculateTotalInterest(
  principal: number,
  annualRatePct: number,
  years: number
): number {
  if (principal <= 0 || years <= 0) return 0;
  const n = Math.round(years * 12);
  const emi = calculateEmi(principal, annualRatePct, years);
  return Math.max(0, emi * n - principal);
}

/**
 * Maps projected credit score to Indian home loan rate tiers (inspired by
 * disclosed bank rate grids: <750, 750-779, 780-799, 800-824, 825+).
 */
export function evaluateLoanSavings(
  profile: UserCreditProfile,
  projectedMidScore: number
): LoanSavingsUnlock | null {
  if (!profile.hasHomeLoan || profile.loanPrincipal <= 0 || profile.loanRemainingYears <= 0) {
    return null;
  }

  let tierLabel = "750–779 Standard Tier";
  let targetRate = profile.loanRate;

  if (projectedMidScore >= 825) {
    tierLabel = "825+ Prime Lowest-Spread Tier";
    targetRate = Math.min(profile.loanRate, 8.1);
  } else if (projectedMidScore >= 800) {
    tierLabel = "800–824 Super-Prime Tier";
    targetRate = Math.min(profile.loanRate, 8.2);
  } else if (projectedMidScore >= 780) {
    tierLabel = "780–799 Prime Tier";
    targetRate = Math.min(profile.loanRate, 8.35);
  } else if (projectedMidScore >= 760) {
    tierLabel = "760–779 Improved Tier";
    targetRate = Math.min(profile.loanRate, 8.55);
  }

  const emiCurrent = calculateEmi(
    profile.loanPrincipal,
    profile.loanRate,
    profile.loanRemainingYears
  );
  const emiUnlocked = calculateEmi(
    profile.loanPrincipal,
    targetRate,
    profile.loanRemainingYears
  );
  const totalInterestCurrent = calculateTotalInterest(
    profile.loanPrincipal,
    profile.loanRate,
    profile.loanRemainingYears
  );
  const totalInterestUnlocked = calculateTotalInterest(
    profile.loanPrincipal,
    targetRate,
    profile.loanRemainingYears
  );

  const lifetimeInterestSaved = Math.max(0, totalInterestCurrent - totalInterestUnlocked);

  return {
    currentRate: profile.loanRate,
    unlockedRate: Number(targetRate.toFixed(2)),
    tierLabel,
    monthlyEmiCurrent: Math.round(emiCurrent),
    monthlyEmiUnlocked: Math.round(emiUnlocked),
    monthlyDelta: Math.max(0, Math.round(emiCurrent - emiUnlocked)),
    lifetimeInterestSaved: Math.round(lifetimeInterestSaved),
    unlocked: targetRate < profile.loanRate && projectedMidScore > profile.score,
  };
}

export function buildDisputeDraft(
  reasons: DisputeReason[],
  today: Date
): string {
  const reasonLabels: Record<DisputeReason, string> = {
    CLOSED_STILL_OPEN:
      "An account that has been fully closed/paid off is still reflecting as 'Active' with an outstanding balance.",
    WRONG_DPD:
      "An erroneous Days Past Due (DPD) / late payment marker appears on an account paid on time.",
    GUARANTOR_DRAG:
      "An overdue account linked only as co-applicant/guarantor requires verification and status separation.",
  };

  const bullets =
    reasons.length > 0
      ? reasons.map((r, i) => `${i + 1}. ${reasonLabels[r]}`).join("\n")
      : "1. [Specify inaccurate account / DPD entry from credit report]";

  const slaDeadline = new Date(today);
  slaDeadline.setDate(slaDeadline.getDate() + 30);

  return `Subject: Urgent Credit Information Report Dispute & Correction Request (RBI 30-Day SLA)

Dear Grievance Redressal Officer / Credit Bureau Team,

During a review of my Credit Information Report on ${formatShortDate(today)}, I identified the following discrepancy(ies):

${bullets}

Under RBI's Credit Information Reporting framework, lenders (21 days) and Credit Information Companies (9 days) have a combined statutory window of 30 calendar days to resolve this dispute (by ${formatShortDate(slaDeadline)}), failing which ₹100/day compensation applies.

Please verify with the reporting institution, rectify the record, and confirm once the updated data is reflected in the next weekly reporting cycle.

Attachments: Masked PAN, Credit Report Control Number, Loan Closure NOC / Payment Proof

Regards,
[Your Full Name]
[Registered Mobile]`;
}

export function buildRepricingEmailDraft(
  profile: UserCreditProfile,
  projection: ScoreProjection,
  savings: LoanSavingsUnlock
): string {
  return `Subject: Request for Home Loan Interest Spread Repricing — Improved Credit Profile

Dear ${profile.lenderName || "Home Loan"} Relationship Manager,

I hold an active home loan of ${formatInr(profile.loanPrincipal)} with ${profile.lenderName || "your bank"} at an effective rate of ${savings.currentRate}%.

My credit profile is projected to reach ${projection.minScore}–${projection.maxScore} (${savings.tierLabel}), with clean repayment discipline. Under current market rate grids for borrowers in this score bracket, prevailing rates are closer to ${savings.unlockedRate}%.

Under RBI guidelines permitting spread reduction for customer retention, I would like to request a review and repricing of my credit risk spread to bring my effective rate in line with current ${savings.tierLabel} offers.

Please share the applicable conversion fee and next steps to process this internally.

Regards,
[Your Full Name]
[Loan Account Number]`;
}
