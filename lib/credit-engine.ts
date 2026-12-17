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

export function validateProfile(profile: UserCreditProfile): ProfileWarning[] {
  const warnings: ProfileWarning[] = [];

  if (profile.hasScore && (profile.score < 300 || profile.score > 900)) {
    warnings.push({
      field: "score",
      message: "Bureau scores range between 300 and 900.",
    });
  }

  if (!profile.hasScore && (profile.cardLimit > 0 || profile.hasHomeLoan || profile.activeOverdueAmount > 0)) {
    warnings.push({
      field: "hasScore",
      message:
        "Active card, loan, or overdue accounts normally generate a bureau score.",
    });
  }

  if (profile.cardLimit === 0 && profile.cardSpend > 0) {
    warnings.push({
      field: "cardSpend",
      message: "Add a credit limit above ₹0 to compute card utilization.",
    });
  } else if (profile.cardLimit > 0 && profile.cardSpend > profile.cardLimit) {
    warnings.push({
      field: "cardSpend",
      message: `Spend exceeds your ${formatInr(profile.cardLimit)} limit (>100% over-limit).`,
    });
  }

  if (profile.statementDay < 1 || profile.statementDay > 28) {
    warnings.push({
      field: "statementDay",
      message: "Use a statement day between 1 and 28.",
    });
  }

  if (profile.hasScore && profile.score >= 760 && profile.activeOverdueAmount > 0) {
    warnings.push({
      field: "activeOverdueAmount",
      message: "Scores 760+ rarely hold while an overdue balance stays open.",
    });
  }

  if (profile.hasHomeLoan && (profile.loanRate < 6 || profile.loanRate > 18)) {
    warnings.push({
      field: "loanRate",
      message: "Typical home loan rates sit between 6% and 18%.",
    });
  }

  return warnings;
}

export const PRESET_PROFILES: UserCreditProfile[] = [
  {
    id: "rohan-optimize",
    personName: "Rohan Sharma",
    label: "Rohan · 738",
    tagline: "Homeowner · ₹50L loan @ 8.85%, 62% card usage",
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
    id: "meera-recover",
    personName: "Meera Nair",
    label: "Meera · 665",
    tagline: "Card-heavy · 78% usage, 4 pulls, closed-loan error",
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
    id: "ananya-starter",
    personName: "Ananya Kulkarni",
    label: "Ananya · No Score",
    tagline: "First-jobber · 0 cards, 0 loans — starting fresh",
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
    id: "kabir-guardrail",
    personName: "Kabir Deshmukh",
    label: "Kabir · 612",
    tagline: "₹14,200 overdue EMI — blocked until cleared",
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

export const STARTER_STEPS = [
  {
    id: "secured-card",
    title: "Open 1 FD-backed secured credit card (₹15k–₹25k FD)",
    detail:
      "Guaranteed approval with zero income proof or rejection risk. Creates your first active credit account reported to CIBIL/Experian.",
    timeline: "Week 1",
  },
  {
    id: "small-autopay",
    title: "Put 1 small recurring bill (1%–10% of limit) + enable Auto-Pay",
    detail:
      "Spend ₹500–₹1,500/month on a phone/broadband bill. Keeping a small reported balance instead of ₹0 every month shows active usage without missed payments.",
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

export function formatOrdinal(day: number): string {
  if (day >= 11 && day <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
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
  return Math.round((profile.cardSpend / profile.cardLimit) * 100);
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
      "No need to force 0% every cycle—demonstrating controlled 1%–10% usage shows active credit management.";
  } else if (clampedTarget > 30) {
    warning =
      "Practical guideline: above 30% is generally viewed as higher utilization. A 1%–10% target is a stronger practical benchmark (not an official RBI band).";
  }

  const note =
    profile.cardLimit <= 0
      ? "Add a credit card limit to model a pre-statement payment adjustment."
      : amountToPay === 0
        ? `Your current ${currentPct}% utilization is already within your ${clampedTarget}% target.`
        : `An advance payment of ${formatInr(amountToPay)} before ${formatShortDate(prepayByDate)} brings your ${formatShortDate(statementDate)} statement near ${formatInr(targetBalance)} (${clampedTarget}%) ahead of the ${formatShortDate(nextRbiCutoff)} RBI reference date—only if it doesn't strain your liquidity.`;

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

export function resolveCreditStage(profile: UserCreditProfile): StageId {
  if (profile.activeOverdueAmount > 0 || profile.hasUnresolvedSettled) {
    return "GUARDRAIL";
  }
  if (!profile.hasScore) {
    return "STARTER";
  }
  if (profile.score < 680 || profile.hasPastDpd) {
    return "RECOVER";
  }
  return "OPTIMIZE";
}

export function assessProfile(profile: UserCreditProfile): CreditAssessment {
  const utilPct = getUtilizationPct(profile);
  const stage = resolveCreditStage(profile);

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
              ? "Past late payment (now current)"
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
        ? "No active credit accounts yet"
        : `${profile.oldestAccountYears} yrs oldest account${profile.hasHomeLoan ? " + secured loan" : ", unsecured only"}`,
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

  if (stage === "GUARDRAIL") {
    const issue =
      profile.activeOverdueAmount > 0
        ? `${formatInr(profile.activeOverdueAmount)} in active overdue dues`
        : 'an unresolved "Settled" loan status';
    return {
      stage: "GUARDRAIL",
      verdictTitle:
        profile.activeOverdueAmount > 0
          ? `Take care of the ${formatInr(profile.activeOverdueAmount)} overdue first — once it clears, the rest of your recovery plan opens up.`
          : 'Close the "Settled" status with an NOC first — once it clears, the rest of your recovery plan opens up.',
      verdictBody: `You currently have ${issue}. Because payment history carries ~30% weight, resolving this first lets the rest of your credit moves work effectively.`,
      primaryDrag: "Payment History (Active Overdue / Settled Tag)",
      pillars,
    };
  }

  if (stage === "STARTER") {
    return {
      stage: "STARTER",
      verdictTitle:
        "One secured card and a small monthly bill are all it takes to build your first ~740 score.",
      verdictBody:
        "Without existing credit history, regular card applications often trigger rejections. Starting with one FD-backed card and small Auto-Pay bills gives bureaus clean proof safely.",
      primaryDrag: "No Active Credit Accounts Yet",
      pillars,
    };
  }

  if (stage === "RECOVER") {
    const primaryDrag =
      utilPct > 30
        ? `${utilPct}% card utilization + past late-payment recovery`
        : profile.recentInquiries >= 3
          ? `${profile.recentInquiries} recent inquiries + past late payments`
          : "Past late-payment recovery & report hygiene";

    return {
      stage: "RECOVER",
      verdictTitle:
        utilPct > 30
          ? `Ease your reported card usage first, then let clean monthly bills rebuild your ${profile.score} score toward 750+.`
          : `Check any report errors first, then let clean monthly bills rebuild your ${profile.score} score toward 750+.`,
      verdictBody:
        utilPct > 30
          ? `Lowering card utilization can help earlier in the cycle, while clean on-time payments steadily outweigh past late payments over 6–12 billing cycles.`
          : `With no current overdues, disputing any inaccurate entries (30-day RBI SLA) and sustaining on-time bills builds momentum over time.`,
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
    stage: "OPTIMIZE",
    verdictTitle:
      utilPct > 30
        ? profile.hasHomeLoan
          ? `One timing shift before your ${formatOrdinal(profile.statementDay)} statement can move your ${profile.score} score closer to lower loan rates.`
          : `One timing shift before your ${formatOrdinal(profile.statementDay)} statement can move your ${profile.score} score into stronger credit tiers.`
        : `Your ${profile.score} score is in good shape — keeping reported usage under 10% helps you qualify for top lending tiers.`,
    verdictBody:
      utilPct > 30
        ? `Payment discipline and credit utilization are two different dimensions of credit health. Paying on time protects the first; managing your reported balance before statement generation addresses the second.`
        : `Keeping reported balances in a practical 1%–10% range and avoiding unnecessary hard pulls can support your credit profile over time alongside clean repayment history.`,
    primaryDrag,
    pillars,
  };
}

export function projectScore(
  profile: UserCreditProfile,
  controls: SimulationControls,
  stage: StageId
): ScoreProjection {
  if (stage === "GUARDRAIL") {
    return {
      minScore: profile.score,
      maxScore: profile.score,
      minGain: 0,
      maxGain: 0,
      earliestDays: 0,
      timelineLabel: "Paused until overdue / settled item is resolved",
    };
  }

  if (stage === "STARTER") {
    const stepsDone = controls.starterStepIds.length;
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

  if (controls.commitKeepOldestCard) {
    minGain += 3;
    maxGain += 6;
  }

  const safeScore = Math.min(Math.max(profile.score, 300), 900);
  const ceiling = 855;
  const minScore = Math.min(safeScore + minGain, ceiling - 10);
  const maxScore = Math.min(Math.max(minScore, safeScore + maxGain), ceiling);

  const hasUtilSelected = controls.commitUtilization && profile.cardLimit > 0;
  const hasDisputeSelected =
    controls.commitDispute && controls.disputeReasons.length > 0;
  const hasLongerHabit =
    controls.commitInquiryFreeze ||
    controls.commitKeepOldestCard ||
    stage === "RECOVER";

  let timelineLabel = "Add steps above to see an estimated range";
  if (minGain > 0 || maxGain > 0) {
    if (hasLongerHabit) {
      timelineLabel =
        hasUtilSelected || hasDisputeSelected
          ? "Card usage & disputes update sooner; inquiry and streak gains build over months"
          : "Inquiry and repayment streak gains build steadily over 6–12 billing cycles";
    } else if (hasUtilSelected && hasDisputeSelected) {
      timelineLabel =
        "Card usage can reflect sooner; error disputes take up to 30 days under RBI rules";
    } else if (hasDisputeSelected) {
      timelineLabel =
        "Error corrections can take up to 30 days under RBI rules";
    } else {
      timelineLabel =
        "Actual bureau updates depend on issuer reporting & processing";
    }
  }

  return {
    minScore,
    maxScore,
    minGain: minScore - safeScore,
    maxGain: maxScore - safeScore,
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
  today: Date,
  personName = "[Your Full Name]"
): string {
  const reasonLabels: Record<DisputeReason, string> = {
    CLOSED_STILL_OPEN:
      "An account that has been fully closed/paid off is still reflecting as 'Active' with an outstanding balance.",
    WRONG_DPD:
      "An erroneous late payment (DPD) marker appears on an account paid on time.",
    GUARANTOR_DRAG:
      "An overdue account linked only as co-applicant/guarantor requires verification and status separation.",
  };

  const bullets =
    reasons.length > 0
      ? reasons.map((r, i) => `${i + 1}. ${reasonLabels[r]}`).join("\n")
      : "1. [Specify inaccurate account / late payment entry from credit report]";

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
${personName}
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
${profile.personName || "[Your Full Name]"}
[Loan Account Number]`;
}
