import { formatInr, formatShortDate } from "./format.ts";
import type { PaydownPlan, UserCreditProfile } from "./types.ts";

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
