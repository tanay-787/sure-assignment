"use client";

import { useState } from "react";
import { useAnalytics } from "@/context/AnalyticsContext";
import { useScoreActions, useScoreState } from "@/context/ScoreContext";
import {
  buildDisputeDraft,
  DisputeReason,
  formatInr,
  formatOrdinal,
  formatShortDate,
} from "@/lib/credit";

const DISPUTE_OPTIONS: { id: DisputeReason; label: string }[] = [
  { id: "CLOSED_STILL_OPEN", label: "Closed loan still marked active" },
  { id: "WRONG_DPD", label: "Wrong late payment (DPD) tag" },
  { id: "GUARANTOR_DRAG", label: "Co-applicant / guarantor overdue" },
];

export function ActionPlan() {
  const { profile, creditStage, paydown, today } = useScoreState();
  const { setTargetUtilization, togglePlanItem, toggleDisputeReason } =
    useScoreActions();
  const { track } = useAnalytics();
  const [copiedDispute, setCopiedDispute] = useState(false);

  if (creditStage.stage !== "OPTIMIZE" && creditStage.stage !== "RECOVER") {
    return null;
  }

  const { plan } = creditStage;
  const disputeDraft = buildDisputeDraft(
    plan.disputeReasons,
    today,
    profile.personName
  );

  function handleCopyDispute() {
    navigator.clipboard?.writeText(disputeDraft).catch(() => {});
    setCopiedDispute(true);
    track("dispute_draft_copied", {
      reasons_count: plan.disputeReasons.length,
    });
    setTimeout(() => setCopiedDispute(false), 2000);
  }

  return (
    <section className="border-b border-zinc-800 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Your Plan
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Start with these steps
          </h2>
        </div>
        <span className="font-mono text-xs text-zinc-400">
          Next RBI cutoff: {formatShortDate(paydown.nextRbiCutoff)}
        </span>
      </div>

      <div className="mt-4 divide-y divide-zinc-800/80">
        {/* Move 1: Pre-statement utilization */}
        <div className="py-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-lime-300">01</span>
                <h3 className="text-base font-medium text-white">
                  Adjust your card balance before statement day
                </h3>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Statement on the {formatOrdinal(profile.statementDay)} · aims
                for the {formatShortDate(paydown.nextRbiCutoff)} RBI reporting
                cycle
              </p>
            </div>
            <button
              type="button"
              onClick={() => togglePlanItem("commitUtilization")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                plan.commitUtilization
                  ? "bg-lime-300 text-zinc-950"
                  : "border border-zinc-700 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              {plan.commitUtilization ? "✓ In my plan" : "Add to plan"}
            </button>
          </div>

          {profile.cardLimit > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-l-2 border-lime-300/60 pl-4 text-xs sm:grid-cols-3">
              <div>
                <div className="text-zinc-500">Current balance</div>
                <div className="mt-0.5 font-mono text-sm text-zinc-200">
                  {formatInr(profile.cardSpend)} ({paydown.currentPct}%)
                </div>
              </div>
              <div>
                <div className="text-zinc-500">
                  {paydown.amountToPay > 0
                    ? `Pay by ${formatShortDate(paydown.prepayByDate)}`
                    : "Advance payment"}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-lime-300">
                  {paydown.amountToPay > 0
                    ? `−${formatInr(paydown.amountToPay)}`
                    : "₹0 needed"}
                </div>
              </div>
              <div>
                <div className="text-zinc-500">
                  {formatShortDate(paydown.statementDate)} statement
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {formatInr(paydown.targetBalance)} ({paydown.targetPct}%)
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-zinc-400">{paydown.note}</p>
          )}

          {profile.cardLimit > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>
                  Target reported utilization:{" "}
                  <strong className="font-mono text-white">
                    {plan.targetUtilizationPct}%
                  </strong>
                </span>
                <span className="font-mono text-lime-300">
                  Sweet spot: 1%–10%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={1}
                value={plan.targetUtilizationPct}
                onChange={(e) => setTargetUtilization(Number(e.target.value))}
                className="mt-2 w-full accent-lime-300"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-zinc-500">
                <span>0%</span>
                <span>10%</span>
                <span>30%</span>
                <span>60%</span>
              </div>
              {paydown.amountToPay > 0 && (
                <p className="mt-2.5 text-xs text-zinc-500">
                  Only pay early if it doesn&apos;t strain your emergency
                  liquidity.
                </p>
              )}
            </div>
          )}

          {paydown.warning && (
            <p className="mt-3 border-l-2 border-amber-300/70 pl-3 text-xs text-amber-200">
              {paydown.warning}
            </p>
          )}
        </div>

        {/* Move 2: Bureau error & guarantor audit */}
        <div className="py-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-lime-300">02</span>
                <h3 className="text-base font-medium text-white">
                  Check your report for errors or joint-loan drag
                </h3>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Banks and bureaus must resolve disputes within 30 days
                (₹100/day penalty if delayed)
              </p>
            </div>
            <button
              type="button"
              onClick={() => togglePlanItem("commitDispute")}
              disabled={plan.disputeReasons.length === 0}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                plan.commitDispute && plan.disputeReasons.length > 0
                  ? "bg-lime-300 text-zinc-950"
                  : "border border-zinc-700 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              {plan.commitDispute && plan.disputeReasons.length > 0
                ? "✓ In my plan"
                : "Select issue below"}
            </button>
          </div>

          <p className="mt-3 text-sm text-zinc-400">
            Check your report for discrepancies—even timely payers lose points
            to closed loans left open or co-applicant defaults.
          </p>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5">
            {DISPUTE_OPTIONS.map((opt) => {
              const checked = plan.disputeReasons.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-200"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDisputeReason(opt.id)}
                    className="h-3.5 w-3.5 shrink-0 accent-lime-300"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>

          {plan.disputeReasons.length > 0 && (
            <div className="mt-4 border-l-2 border-zinc-700 pl-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  Pre-filled RBI 30-Day Dispute Draft
                </span>
                <button
                  type="button"
                  onClick={handleCopyDispute}
                  className="text-xs font-mono text-lime-300 underline underline-offset-4 hover:text-lime-200"
                >
                  {copiedDispute ? "Copied!" : "Copy dispute email"}
                </button>
              </div>
              <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-zinc-400">
                {disputeDraft}
              </pre>
            </div>
          )}
        </div>

        {/* Move 3: Inquiry freeze & oldest card */}
        <div className="py-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-lime-300">03</span>
                <h3 className="text-base font-medium text-white">
                  Hold off on new applications and keep your oldest card
                </h3>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Keeps your credit history steady (~45% combined weight across
                age, mix, and inquiries)
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-3 text-sm text-zinc-300">
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={plan.commitInquiryFreeze}
                onChange={() => togglePlanItem("commitInquiryFreeze")}
                className="mt-0.5 h-4 w-4 shrink-0 accent-lime-300"
              />
              <span>
                Pause new card/BNPL applications for 90 days (you currently have{" "}
                <strong className="text-white">
                  {profile.recentInquiries}
                </strong>{" "}
                recent hard pull{profile.recentInquiries === 1 ? "" : "s"}).
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={plan.commitKeepOldestCard}
                onChange={() => togglePlanItem("commitKeepOldestCard")}
                className="mt-0.5 h-4 w-4 shrink-0 accent-lime-300"
              />
              <span>
                Keep oldest zero-fee card open ({profile.oldestAccountYears} yrs
                age) — closing it shrinks your total limit and shortens history.
              </span>
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
