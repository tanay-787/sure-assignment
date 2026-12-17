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

function formatOrdinal(day: number): string {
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

export function DiagnosisHeader() {
  const { profile, creditStage, assessment, paydown } = useScoreState();
  const badge = STAGE_LABELS[assessment.stage];
  const utilPct = getUtilizationPct(profile);
  const showUtilizationStory =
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

      {/* Human-term explanation + visual math for the #1 bottleneck */}
      <div className="mt-7 border-t border-zinc-800/80 pt-5">
        {creditStage.stage === "GUARDRAIL" && (
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-rose-300">
              Why This Comes First
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
              On-time repayment is the foundation of your score (~30% weight).
              As long as{" "}
              <strong className="text-white">
                {creditStage.blocker === "OVERDUE"
                  ? `${formatInr(profile.activeOverdueAmount)} is overdue`
                  : 'a "Settled" tag remains open'}
              </strong>
              , lowering credit card spend won&apos;t move the needle—clearing
              this single blocker first is what unlocks the rest of your plan.
            </p>
          </div>
        )}

        {creditStage.stage === "STARTER" && (
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-sky-300">
              How Your First Score Gets Built
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
              Bureaus can&apos;t score what they can&apos;t see—and applying for
              regular cards with zero history usually leads to rejections. An{" "}
              <strong className="text-white">FD-backed secured card</strong>{" "}
              approves guaranteed; put one small bill (1%–10% of your limit) on{" "}
              <strong className="text-white">Auto-Pay</strong> and bureaus get
              90 days of clean proof to generate your first{" "}
              <strong className="text-lime-300">~730–750 score</strong>.
            </p>
          </div>
        )}

        {showUtilizationStory && (
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
              Why Your Statement Date Matters (~25% Score Weight)
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300">
              Even if you pay in full on your due date, banks snapshot your
              balance on your{" "}
              <strong className="text-white">
                statement date ({formatOrdinal(profile.statementDay)})
              </strong>
              . At{" "}
              <strong className="text-white">
                {formatInr(profile.cardSpend)} ({utilPct}%)
              </strong>{" "}
              of your {formatInr(profile.cardLimit)} limit, bureaus read that as
              heavy credit reliance.
            </p>

            {/* Visual utilization bar with 10% ideal & 30% ceiling markers */}
            <div className="relative mt-4 h-2.5 w-full overflow-hidden rounded-full bg-zinc-900">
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
              <span>0% (looks unused)</span>
              <span className="text-lime-300/80">1%–10% sweet spot</span>
              <span>30% safe ceiling</span>
              <span>100%</span>
            </div>

            {paydown.amountToPay > 0 ? (
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300">
                Paying{" "}
                <strong className="text-lime-300">
                  {formatInr(paydown.amountToPay)} by{" "}
                  {formatShortDate(paydown.prepayByDate)}
                </strong>{" "}
                (3 days early) leaves{" "}
                <strong className="text-white">
                  {formatInr(paydown.targetBalance)} ({paydown.targetPct}%)
                </strong>{" "}
                on your statement—proving active usage without looking
                credit-hungry ahead of the{" "}
                <strong className="text-white">
                  {formatShortDate(paydown.nextRbiCutoff)}
                </strong>{" "}
                weekly bureau snapshot.
              </p>
            ) : (
              <p className="mt-4 text-sm text-lime-300">
                Your current {utilPct}% balance is already within your{" "}
                {paydown.targetPct}% target for the next{" "}
                {formatShortDate(paydown.nextRbiCutoff)} bureau snapshot.
              </p>
            )}
          </div>
        )}

        {(creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
          !showUtilizationStory && (
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                Why Pausing Applications & Keeping Streaks Clean Works
              </p>
              <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
                Every loan or card application leaves a{" "}
                <strong className="text-white">hard inquiry</strong> (~20% of
                your score). With{" "}
                <strong className="text-white">
                  {profile.recentInquiries} pull
                  {profile.recentInquiries === 1 ? "" : "s"} in 6 months
                </strong>{" "}
                and a{" "}
                <strong className="text-white">
                  {profile.oldestAccountYears}-year
                </strong>{" "}
                oldest account, pausing new applications lets those pulls cool
                off while{" "}
                <strong className="text-lime-300">6–12 on-time bills</strong>{" "}
                steadily outweigh past late payments.
              </p>
            </div>
          )}
      </div>

      <BureauBreakdown />
    </section>
  );
}
