"use client";

import { useState } from "react";
import {
  buildDisputeDraft,
  DisputeReason,
  formatShortDate,
  PaydownPlan,
  SimulationControls,
  UserCreditProfile,
} from "@/lib/credit-engine";

interface ActionPlanProps {
  profile: UserCreditProfile;
  controls: SimulationControls;
  paydown: PaydownPlan;
  today: Date;
  onChangeTargetUtil: (pct: number) => void;
  onToggleCommitUtil: () => void;
  onToggleDisputeReason: (reason: DisputeReason) => void;
  onToggleCommitDispute: () => void;
  onToggleInquiryFreeze: () => void;
  onToggleOldestCard: () => void;
  onCopyDisputeDraft: () => void;
}

const DISPUTE_OPTIONS: { id: DisputeReason; label: string }[] = [
  { id: "CLOSED_STILL_OPEN", label: "Closed loan still marked active" },
  { id: "WRONG_DPD", label: "Wrong late payment (DPD) tag" },
  { id: "GUARANTOR_DRAG", label: "Co-applicant / guarantor overdue" },
];

export function ActionPlan({
  profile,
  controls,
  paydown,
  today,
  onChangeTargetUtil,
  onToggleCommitUtil,
  onToggleDisputeReason,
  onToggleCommitDispute,
  onToggleInquiryFreeze,
  onToggleOldestCard,
  onCopyDisputeDraft,
}: ActionPlanProps) {
  const [copiedDispute, setCopiedDispute] = useState(false);
  const disputeDraft = buildDisputeDraft(controls.disputeReasons, today);

  function handleCopyDispute() {
    navigator.clipboard?.writeText(disputeDraft).catch(() => {});
    setCopiedDispute(true);
    onCopyDisputeDraft();
    setTimeout(() => setCopiedDispute(false), 2000);
  }

  return (
    <section className="border-b border-zinc-800 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Prioritized By Speed × Impact
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Your ranked moves (fastest first)
          </h2>
        </div>
        <span className="font-mono text-xs text-zinc-400">
          Next RBI cutoff: {formatShortDate(paydown.nextRbiCutoff)}
        </span>
      </div>

      <div className="mt-6 divide-y divide-zinc-800/80 border-t border-zinc-800/80">
        {/* Move 1: Pre-statement utilization */}
        <div className="py-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-lime-300">01</span>
                <h3 className="text-base font-medium text-white">
                  Pre-Statement Utilization Paydown
                </h3>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Reflects in ~7–14 days (next weekly RBI reporting cutoff)
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleCommitUtil}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                controls.commitUtilization
                  ? "bg-lime-300 text-zinc-950"
                  : "border border-zinc-700 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              {controls.commitUtilization ? "✓ In my plan" : "Add to plan"}
            </button>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-zinc-300">
            {paydown.note}
          </p>

          {profile.cardLimit > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>
                  Target reported utilization:{" "}
                  <strong className="font-mono text-white">
                    {controls.targetUtilizationPct}%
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
                value={controls.targetUtilizationPct}
                onChange={(e) => onChangeTargetUtil(Number(e.target.value))}
                className="mt-2 w-full accent-lime-300"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-zinc-500">
                <span>0% (dormant)</span>
                <span>9% (ideal)</span>
                <span>30% (max safe)</span>
                <span>60%</span>
              </div>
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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-lime-300">02</span>
                <h3 className="text-base font-medium text-white">
                  Bureau Error & Guarantor Audit
                </h3>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                RBI 30-day statutory resolution SLA (₹100/day delay penalty)
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleCommitDispute}
              disabled={controls.disputeReasons.length === 0}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                controls.commitDispute && controls.disputeReasons.length > 0
                  ? "bg-lime-300 text-zinc-950"
                  : "border border-zinc-700 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              {controls.commitDispute && controls.disputeReasons.length > 0
                ? "✓ In my plan"
                : "Select issue below"}
            </button>
          </div>

          <p className="mt-3 text-sm text-zinc-400">
            Check your report for discrepancies—even timely payers lose points
            to closed loans left open or co-applicant defaults.
          </p>

          <div className="mt-3 flex flex-wrap gap-4">
            {DISPUTE_OPTIONS.map((opt) => {
              const checked = controls.disputeReasons.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className="flex cursor-pointer items-center gap-2 text-xs text-zinc-200"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleDisputeReason(opt.id)}
                    className="h-3.5 w-3.5 accent-lime-300"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>

          {controls.disputeReasons.length > 0 && (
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
                  90-Day Inquiry Freeze & Credit Age Guard
                </h3>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                Protects ~45% combined weight (Mix/Age ~25% + Inquiries ~20%)
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-3 text-sm text-zinc-300">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={controls.commitInquiryFreeze}
                onChange={onToggleInquiryFreeze}
                className="mt-1 h-4 w-4 accent-lime-300"
              />
              <span>
                Pause new card/BNPL applications for 90 days (you currently have{" "}
                <strong className="text-white">
                  {profile.recentInquiries}
                </strong>{" "}
                recent hard pull{profile.recentInquiries === 1 ? "" : "s"}).
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={controls.commitKeepOldestCard}
                onChange={onToggleOldestCard}
                className="mt-1 h-4 w-4 accent-lime-300"
              />
              <span>
                Keep oldest zero-fee card open ({profile.oldestAccountYears} yrs
                age).{" "}
                <span className="text-amber-200/90">
                  Backfire warning: closing it shrinks your total limit and
                  shortens history.
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
