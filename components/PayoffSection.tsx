"use client";

import { useState } from "react";
import { BureauBreakdown } from "@/components/BureauBreakdown";
import { useAnalytics } from "@/context/AnalyticsContext";
import { useScoreState } from "@/context/ScoreContext";
import {
  buildRepricingEmailDraft,
  formatInr,
  formatOrdinal,
  formatShortDate,
  getUtilizationPct,
} from "@/lib/credit-engine";

export function PayoffSection() {
  const { profile, creditStage, today, projection, paydown, loanSavings } =
    useScoreState();
  const { track } = useAnalytics();
  const [copiedRepricing, setCopiedRepricing] = useState(false);
  const [senseiReply, setSenseiReply] = useState<string | null>(null);
  const [openInfo, setOpenInfo] = useState<"none" | "dates" | "factors">(
    "none"
  );

  const utilPct = getUtilizationPct(profile);
  const showDatesInfo =
    (creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
    profile.cardLimit > 0 &&
    (utilPct > 10 || creditStage.plan.commitUtilization);

  const repricingDraft =
    loanSavings && loanSavings.unlocked
      ? buildRepricingEmailDraft(profile, projection, loanSavings)
      : null;

  function handleCopyRepricing() {
    if (!repricingDraft) return;
    navigator.clipboard?.writeText(repricingDraft).catch(() => {});
    setCopiedRepricing(true);
    track("repricing_draft_copied", {
      lender: profile.lenderName || "bank",
      potential_savings_inr: loanSavings?.lifetimeInterestSaved ?? 0,
    });
    setTimeout(() => setCopiedRepricing(false), 2000);
  }

  function triggerSensei(prompt: string, reply: string) {
    setSenseiReply(reply);
    track("sensei_prompt_opened", { prompt });
  }

  const refreshEstimateDate = new Date(paydown.nextRbiCutoff);
  refreshEstimateDate.setDate(refreshEstimateDate.getDate() + 7);

  const checkpoints: { date: string; text: string }[] = [];
  if (
    creditStage.stage === "STARTER" &&
    creditStage.starterStepIds.length > 0
  ) {
    checkpoints.push(
      { date: "Week 1", text: "Open FD-backed secured card & set Auto-Pay" },
      { date: "Monthly", text: "Keep recurring spend between 1%–10% of limit" },
      { date: "Day 90+", text: "Check first generated bureau score in Sure" }
    );
  } else if (
    (creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
    projection.maxGain > 0
  ) {
    const { plan } = creditStage;
    if (plan.commitUtilization && profile.cardLimit > 0) {
      if (paydown.amountToPay > 0) {
        checkpoints.push({
          date: formatShortDate(paydown.prepayByDate),
          text: `Advance payment of ${formatInr(paydown.amountToPay)} (if liquidity permits)`,
        });
      }
      checkpoints.push({
        date: formatShortDate(paydown.statementDate),
        text: `Statement generated near ${formatInr(paydown.targetBalance)} (${paydown.targetPct}%)`,
      });
    }
    checkpoints.push({
      date: formatShortDate(paydown.nextRbiCutoff),
      text: "Next RBI reporting reference date",
    });
    checkpoints.push({
      date: formatShortDate(refreshEstimateDate),
      text: "Check updated score in Sure (after ~7-day issuer window)",
    });
    if (plan.commitDispute && plan.disputeReasons.length > 0) {
      const slaDate = new Date(today);
      slaDate.setDate(slaDate.getDate() + 30);
      checkpoints.push({
        date: formatShortDate(slaDate),
        text: "RBI 30-day Dispute SLA deadline (₹100/day penalty if unresolved)",
      });
    }
  }

  const senseiPrompts =
    creditStage.stage === "GUARDRAIL"
      ? [
          {
            label: "Does clearing an overdue fix my score right away?",
            reply:
              "Clearing the overdue stops further delinquency damage and lets your score recover over time. Once the lender reports zero overdue in the next weekly RBI cycle, consistent on-time payments begin lifting your profile.",
          },
          {
            label: 'Difference between "Settled" and "Closed"?',
            reply:
              '"Closed" means you paid 100% of the dues owed. "Settled" means the lender accepted a lower amount and wrote off the rest—which stays on your bureau report and hurts approvals until you clear the gap and obtain a Closed NOC.',
          },
        ]
      : creditStage.stage === "STARTER"
        ? [
            {
              label: "Does an FD-backed card lock my money permanently?",
              reply:
                "No—your FD continues earning bank interest while backing your card limit. Once you build 6–12 months of clean score history and qualify for a regular unsecured card, you can close the FD or keep it running.",
            },
            {
              label: "Why do card rejections hurt before I have a score?",
              reply:
                "Every formal credit application triggers a hard inquiry on your PAN. Multiple applications without existing history look risky to lenders and start your score off lower once a file is generated.",
            },
          ]
        : [
            {
              label: "Why target 1%–10% instead of 0%?",
              reply:
                "You're not trying to eliminate credit usage—you're demonstrating controlled use without relying heavily on your limit. Reporting 1%–10% on statement day and paying in full by the due date builds active proof without interest.",
            },
            profile.hasHomeLoan
              ? {
                  label: "Repricing vs. Balance Transfer?",
                  reply:
                    "Try internal spread repricing with your current bank first (~₹3.5k–₹6k fee, no re-mortgage). Only consider a Balance Transfer if your bank refuses and another lender offers net savings after ₹30k–₹50k switching costs.",
                }
              : {
                  label: "How does RBI's 30-day dispute SLA work?",
                  reply:
                    "Once you file a bureau discrepancy with proof, the lender (21 days) and bureau (9 days) have 30 calendar days combined to resolve it—or ₹100/day compensation applies under RBI rules.",
                },
          ];

  return (
    <section className="py-8">
      <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
        Projected Outcome & Next Steps
      </p>

      <div className="mt-4 space-y-6 border-b border-zinc-800 pb-6">
        <div className="text-left">
          <p className="text-xs text-zinc-400">
            {creditStage.stage === "GUARDRAIL"
              ? "Current Score"
              : creditStage.stage === "STARTER"
                ? projection.minScore > 0
                  ? "Estimated First Score"
                  : "Current Score"
                : projection.maxGain > 0
                  ? "Projected Score"
                  : "Current Score"}
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-white">
            {creditStage.stage === "GUARDRAIL" ? (
              <span className="text-rose-300">Paused at {profile.score}</span>
            ) : creditStage.stage === "STARTER" ? (
              projection.minScore > 0 ? (
                <>
                  <span className="text-zinc-500">No Score → </span>
                  <span className="text-lime-300">
                    {projection.minScore}–{projection.maxScore}
                  </span>
                  <span className="text-zinc-500">*</span>
                </>
              ) : (
                <span className="text-white">No Score</span>
              )
            ) : projection.maxGain > 0 ? (
              <>
                <span className="text-zinc-400">{profile.score} → </span>
                <span className="text-lime-300">
                  {projection.minScore}–{projection.maxScore}
                </span>
                <span className="text-zinc-500">*</span>
                <span className="ml-2 font-mono text-sm font-normal text-zinc-400">
                  (+{projection.minGain} to +{projection.maxGain} pts)
                </span>
              </>
            ) : (
              <span className="text-white">{profile.score}</span>
            )}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            {creditStage.stage === "STARTER" && projection.minScore > 0
              ? `*${projection.timelineLabel}`
              : projection.timelineLabel}
          </p>
        </div>

        {loanSavings && (
          <div className="text-right">
            <p className="text-xs text-zinc-400">
              {loanSavings.unlocked
                ? "Home Loan Savings"
                : "Current Home Loan"}
            </p>
            {loanSavings.unlocked ? (
              <>
                <p className="mt-1 text-2xl font-semibold text-lime-300">
                  Save {formatInr(loanSavings.lifetimeInterestSaved)}
                  <span className="text-zinc-500">*</span>
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-300">
                  {loanSavings.currentRate}% → {loanSavings.unlockedRate}% (
                  {formatInr(loanSavings.monthlyDelta)}/mo less ·{" "}
                  {loanSavings.tierLabel})
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-2xl font-semibold text-white">
                  {loanSavings.currentRate}%
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-400">
                  {formatInr(loanSavings.monthlyEmiCurrent)}/mo EMI on{" "}
                  {formatInr(profile.loanPrincipal)}
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {repricingDraft && (
        <div className="mt-6 border-l-2 border-lime-300/70 pl-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-white">
              Ready once score refreshes: Request Internal Spread Repricing
            </span>
            <button
              type="button"
              onClick={handleCopyRepricing}
              className="font-mono text-xs text-lime-300 underline underline-offset-4 hover:text-lime-200"
            >
              {copiedRepricing ? "Copied!" : "Copy bank repricing email"}
            </button>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Ask {profile.lenderName || "your bank"} to review your spread first
            (~₹3.5k–₹6k fee) before paying ₹30k–₹50k for a Balance Transfer.
            Repricing remains subject to lender discretion and income/LTV checks.
          </p>
        </div>
      )}

      {checkpoints.length > 0 && (
        <div className="mt-6">
          <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
            Your Check-In Timeline
          </p>
          <ul className="mt-3 space-y-2.5 text-xs">
            {checkpoints.map((cp) => (
              <li key={cp.date + cp.text} className="flex items-baseline gap-4">
                <span className="w-16 shrink-0 font-mono text-lime-300">
                  {cp.date}
                </span>
                <span className="text-zinc-300">{cp.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Good to know + Ask Sensei (below total/outcome) */}
      <div
        className={
          repricingDraft || checkpoints.length > 0
            ? "mt-8 border-t border-zinc-800/80 pt-5"
            : "mt-6"
        }
      >
        <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
          Good to Know & Ask Sensei
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {senseiPrompts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => triggerSensei(item.label, item.reply)}
              className="rounded-full border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:border-sky-400 hover:text-sky-300"
            >
              Ask Sensei: {item.label}
            </button>
          ))}
        </div>

        {senseiReply && (
          <p className="mt-3 border-l-2 border-sky-400/70 pl-3 text-xs leading-relaxed text-sky-100">
            <strong className="text-sky-300">Sensei: </strong>
            {senseiReply}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs">
          {showDatesInfo && (
            <button
              type="button"
              onClick={() =>
                setOpenInfo((p) => (p === "dates" ? "none" : "dates"))
              }
              className={`transition-colors ${
                openInfo === "dates"
                  ? "text-lime-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              How statement & RBI dates work{" "}
              {openInfo === "dates" ? "▴" : "▾"}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setOpenInfo((p) => (p === "factors" ? "none" : "factors"))
            }
            className={`transition-colors ${
              openInfo === "factors"
                ? "text-lime-300"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            All 4 bureau factors {openInfo === "factors" ? "▴" : "▾"}
          </button>
        </div>

        {openInfo === "dates" && showDatesInfo && (
          <div className="mt-4 space-y-2.5 border-l-2 border-zinc-800 pl-4 text-xs leading-relaxed text-zinc-400">
            <p>
              <strong className="text-zinc-200">
                Statement date ({formatOrdinal(profile.statementDay)}) vs. due
                date:
              </strong>{" "}
              Paying on your due date protects payment history, but banks
              snapshot your balance on your statement date. Lowering it ahead of
              that snapshot helps a smaller ratio reach the bureau.
            </p>
            <p>
              <strong className="text-zinc-200">
                RBI reporting dates (effective July 1, 2026):
              </strong>{" "}
              Institutions report data as on the{" "}
              <strong className="text-zinc-300">
                9th, 16th, 23rd, and last day of each month
              </strong>
              . Actual bureau update timing depends on issuer reporting and
              processing.
            </p>
          </div>
        )}

        {openInfo === "factors" && <BureauBreakdown />}
      </div>
    </section>
  );
}
