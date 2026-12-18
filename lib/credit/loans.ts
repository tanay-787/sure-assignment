import type { LoanSavingsUnlock, UserCreditProfile } from "./types.ts";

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
