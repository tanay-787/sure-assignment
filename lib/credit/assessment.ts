import { formatInr, formatOrdinal } from "./format.ts";
import { getUtilizationPct } from "./rbi-calendar.ts";
import type {
  CreditAssessment,
  PillarStatus,
  ProfileWarning,
  ScoreProjection,
  SimulationControls,
  StageId,
  UserCreditProfile,
} from "./types.ts";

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
