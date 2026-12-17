"use client";

import { BureauBreakdown } from "@/components/BureauBreakdown";
import { useScoreState } from "@/context/ScoreContext";
import {
  CreditAssessment,
  formatInr,
  formatShortDate,
  getUtilizationPct,
} from "@/lib/credit-engine";

const STAGE_LABELS: Record<
  CreditAssessment["stage"],
  { text: string; tone: string }
> = {
  GUARDRAIL: {
    text: "Guardrail · Clear Active Block",
    tone: "text-rose-300 border-rose-300/30 bg-rose-300/10",
  },
  STARTER: {
    text: "Starter · Build First Score",
    tone: "text-sky-300 border-sky-300/30 bg-sky-300/10",
  },
  RECOVER: {
    text: "Recover · Dispute & Rebuild Streak",
    tone: "text-amber-300 border-amber-300/30 bg-amber-300/10",
  },
  OPTIMIZE: {
    text: "Optimize · Unlock Lower Spreads",
    tone: "text-lime-300 border-lime-300/30 bg-lime-300/10",
  },
};

export function DiagnosisHeader() {
  const { profile, creditStage, assessment, paydown } = useScoreState();
  const badge = STAGE_LABELS[assessment.stage];
  const utilPct = getUtilizationPct(profile);
  const showUtilizationMath =
    (creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
    profile.cardLimit > 0 &&
    (utilPct > 10 || creditStage.plan.commitUtilization);

  return (
    <section className="border-b border-zinc-800 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-mono ${badge.tone}`}
        >
          {badge.text}
        </span>
        <span className="font-mono text-sm text-zinc-400">
          {profile.hasScore ? (
            <>
              Current Score:{" "}
              <strong className="text-base text-white">{profile.score}</strong>
            </>
          ) : (
            <strong className="text-base text-white">No Score Found</strong>
          )}
        </span>
      </div>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {assessment.verdictTitle}
      </h1>
      <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-400">
        {assessment.verdictBody}
      </p>

      {/* Main Factor Math Breakdown */}
      <div className="mt-7 border-t border-zinc-800/80 pt-5">
        {creditStage.stage === "GUARDRAIL" && (
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-rose-300">
              Why This Blocks Everything Else
            </p>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2 font-mono text-sm">
              <div>
                <span className="text-zinc-500">Payment weight: </span>
                <strong className="text-white">~30%</strong>
              </div>
              <div>
                <span className="text-zinc-500">Active block: </span>
                <strong className="text-rose-300">
                  {creditStage.blocker === "OVERDUE"
                    ? `${formatInr(profile.activeOverdueAmount)} overdue`
                    : '"Settled" status'}
                </strong>
              </div>
              <div>
                <span className="text-zinc-500">Card optimization: </span>
                <strong className="text-zinc-400">Locked until cleared</strong>
              </div>
            </div>
          </div>
        )}

        {creditStage.stage === "STARTER" && (
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-sky-300">
              The 0 → 740 Formula
            </p>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 font-mono text-sm text-zinc-200">
              <span>1 Secured Card (₹15k–₹25k FD)</span>
              <span className="text-zinc-600">+</span>
              <span>1%–10% Auto-Pay Bill</span>
              <span className="text-zinc-600">×</span>
              <span>90 Days</span>
              <span className="text-zinc-600">=</span>
              <strong className="text-lime-300">First ~730–750 Score</strong>
            </div>
          </div>
        )}

        {showUtilizationMath && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="uppercase tracking-wider text-zinc-500">
                Main Factor Math · Credit Exposure (~25% Weight)
              </span>
              <span className="text-zinc-400">
                {formatInr(profile.cardSpend)} / {formatInr(profile.cardLimit)} (
                {utilPct}%)
              </span>
            </div>

            {/* Visual utilization bar with 10% ideal & 30% ceiling markers */}
            <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-900">
              <div
                className={`h-full transition-all ${
                  utilPct > 30
                    ? "bg-rose-400"
                    : utilPct > 10 || utilPct === 0
                      ? "bg-amber-300"
                      : "bg-lime-300"
                }`}
                style={{ width: `${Math.min(100, utilPct)}%` }}
              />
              <div
                title="10% ideal threshold"
                className="absolute inset-y-0 left-[10%] w-0.5 bg-lime-300"
              />
              <div
                title="30% max safe threshold"
                className="absolute inset-y-0 left-[30%] w-0.5 bg-zinc-400"
              />
            </div>

            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-zinc-500">
              <span>0%</span>
              <span className="text-lime-300/80">10% ideal</span>
              <span>30% safe ceiling</span>
              <span>100%</span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2 font-mono text-sm">
              <div>
                <span className="text-zinc-500">Reported now: </span>
                <strong className="text-white">
                  {formatInr(profile.cardSpend)} ({utilPct}%)
                </strong>
              </div>
              <span className="text-zinc-600">−</span>
              <div>
                <span className="text-zinc-500">
                  Target ({paydown.targetPct}%):{" "}
                </span>
                <strong className="text-lime-300">
                  {formatInr(paydown.targetBalance)}
                </strong>
              </div>
              <span className="text-zinc-600">=</span>
              <div>
                <span className="text-zinc-500">
                  Pay before {formatShortDate(paydown.prepayByDate)}:{" "}
                </span>
                <strong className="text-white">
                  {formatInr(paydown.amountToPay)}
                </strong>
              </div>
            </div>
          </div>
        )}

        {(creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
          !showUtilizationMath && (
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                Main Factor Math · Inquiries (~20%) & History (~30%)
              </p>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2 font-mono text-sm">
                <div>
                  <span className="text-zinc-500">Recent inquiries: </span>
                  <strong className="text-white">
                    {profile.recentInquiries} in 6 mos
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-500">Oldest account: </span>
                  <strong className="text-white">
                    {profile.oldestAccountYears} yrs
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-500">Recovery cadence: </span>
                  <strong className="text-lime-300">
                    6–12 clean billing cycles
                  </strong>
                </div>
              </div>
            </div>
          )}
      </div>

      <BureauBreakdown />
    </section>
  );
}
