"use client";

import { useState } from "react";
import {
  buildRepricingEmailDraft,
  formatInr,
  formatShortDate,
  LoanSavingsUnlock,
  PaydownPlan,
  ScoreProjection,
  SimulationControls,
  TrackId,
  UserCreditProfile,
} from "@/lib/credit-engine";

interface PayoffSectionProps {
  profile: UserCreditProfile;
  track: TrackId;
  projection: ScoreProjection;
  paydown: PaydownPlan;
  loanSavings: LoanSavingsUnlock | null;
  controls: SimulationControls;
  today: Date;
  onCopyRepricing: () => void;
  onAskSensei: (prompt: string) => void;
}

export function PayoffSection({
  profile,
  track,
  projection,
  paydown,
  loanSavings,
  controls,
  today,
  onCopyRepricing,
  onAskSensei,
}: PayoffSectionProps) {
  const [copiedRepricing, setCopiedRepricing] = useState(false);
  const [senseiReply, setSenseiReply] = useState<string | null>(null);

  const repricingDraft =
    loanSavings && loanSavings.unlocked
      ? buildRepricingEmailDraft(profile, projection, loanSavings)
      : null;

  function handleCopyRepricing() {
    if (!repricingDraft) return;
    navigator.clipboard?.writeText(repricingDraft).catch(() => {});
    setCopiedRepricing(true);
    onCopyRepricing();
    setTimeout(() => setCopiedRepricing(false), 2000);
  }

  function triggerSensei(prompt: string, reply: string) {
    setSenseiReply(reply);
    onAskSensei(prompt);
  }

  const refreshEstimateDate = new Date(paydown.nextRbiCutoff);
  refreshEstimateDate.setDate(refreshEstimateDate.getDate() + 5);

  const checkpoints: { date: string; text: string }[] = [];
  if (track === "GENESIS") {
    checkpoints.push(
      { date: "Week 1", text: "Open FD-backed secured card & set Auto-Pay" },
      { date: "Monthly", text: "Keep recurring spend between 1%–10% of limit" },
      { date: "Day 90+", text: "Check first generated bureau score in Sure" }
    );
  } else if (track !== "GUARDRAIL") {
    if (controls.commitUtilization && profile.cardLimit > 0) {
      checkpoints.push({
        date: formatShortDate(paydown.prepayByDate),
        text: `Pay ${formatInr(paydown.amountToPay)} before statement date`,
      });
    }
    checkpoints.push({
      date: formatShortDate(paydown.nextRbiCutoff),
      text: "Next RBI weekly bureau reporting snapshot",
    });
    checkpoints.push({
      date: formatShortDate(refreshEstimateDate),
      text: "Re-sync score in Sure to verify movement",
    });
    if (controls.commitDispute && controls.disputeReasons.length > 0) {
      const slaDate = new Date(today);
      slaDate.setDate(slaDate.getDate() + 30);
      checkpoints.push({
        date: formatShortDate(slaDate),
        text: "RBI 30-day Dispute SLA deadline (₹100/day penalty if unresolved)",
      });
    }
  }

  return (
    <section className="py-8">
      <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
        Projected Outcome & Sure Payoff
      </p>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-6 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs text-zinc-400">
            {track === "GENESIS"
              ? "Estimated First Score Range"
              : "Directional Score Projection"}
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-white">
            {track === "GUARDRAIL" ? (
              <span className="text-rose-300">Paused at {profile.score}</span>
            ) : track === "GENESIS" ? (
              projection.minScore > 0 ? (
                <>
                  <span className="text-zinc-500">No Score → </span>
                  <span className="text-lime-300">
                    {projection.minScore}–{projection.maxScore}
                  </span>
                </>
              ) : (
                <span className="text-zinc-400">No Score → Pending plan</span>
              )
            ) : (
              <>
                <span className="text-zinc-400">{profile.score} → </span>
                <span className="text-lime-300">
                  {projection.minScore}–{projection.maxScore}
                </span>
                {projection.maxGain > 0 && (
                  <span className="ml-2 font-mono text-sm font-normal text-zinc-400">
                    (+{projection.minGain} to +{projection.maxGain} pts)
                  </span>
                )}
              </>
            )}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            {projection.timelineLabel}
          </p>
        </div>

        {loanSavings && (
          <div className="sm:text-right">
            <p className="text-xs text-zinc-400">Home Loan Spread Unlocked</p>
            {loanSavings.unlocked ? (
              <>
                <p className="mt-1 text-2xl font-semibold text-lime-300">
                  Save {formatInr(loanSavings.lifetimeInterestSaved)}
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-300">
                  {loanSavings.currentRate}% → {loanSavings.unlockedRate}% (
                  {formatInr(loanSavings.monthlyDelta)}/mo less ·{" "}
                  {loanSavings.tierLabel})
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-zinc-400">
                Commit moves to cross 780+ / 800+ and lower your{" "}
                {loanSavings.currentRate}% rate.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Repricing Email Off-Ramp */}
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
              {copiedRepricing ? "Copied!" : "Copy RM repricing email"}
            </button>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Ask {profile.lenderName || "your bank"} to reduce your spread first
            (~₹3.5k–₹6k fee) before paying ₹30k–₹50k for a Balance Transfer.
          </p>
        </div>
      )}

      {/* Dated Checkpoint Timeline */}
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

      {/* Contextual Sensei Bridge */}
      <div className="mt-7 border-t border-zinc-800/80 pt-5">
        <p className="font-mono text-xs text-zinc-500">
          CONTEXTUAL SENSEI PROMPTS (FIXES DEAD-END DISCOVERY)
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              triggerSensei(
                "Why report 1%–10% instead of 0%?",
                "Bureaus check active credit management. Reporting 0% every month across all cards can look like an unused line, whereas reporting 1%–10% on statement day and paying in full before due date proves active, controlled usage with zero interest."
              )
            }
            className="rounded-full border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:border-sky-400 hover:text-sky-300"
          >
            Ask Sensei: Why 1%–10% instead of 0%?
          </button>
          <button
            type="button"
            onClick={() =>
              triggerSensei(
                "Repricing vs Balance Transfer?",
                "Always try internal spread repricing with your current bank first (typically ₹3,500–₹6,000 fee, zero property re-mortgage). Only do a Balance Transfer if your bank refuses and another lender beats your rate net of ₹30k–₹50k switching costs."
              )
            }
            className="rounded-full border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:border-sky-400 hover:text-sky-300"
          >
            Ask Sensei: Repricing vs Balance Transfer?
          </button>
        </div>
        {senseiReply && (
          <p className="mt-3 border-l-2 border-sky-400/70 pl-3 text-xs leading-relaxed text-sky-100">
            <strong className="text-sky-300">Sensei: </strong>
            {senseiReply}
          </p>
        )}
      </div>
    </section>
  );
}
