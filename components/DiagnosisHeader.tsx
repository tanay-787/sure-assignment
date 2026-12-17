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
    text: "Optimize · Strengthen Lending Terms",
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

      {/* Cause-and-effect breakdown of the primary factor */}
      <div className="mt-7 border-t border-zinc-800/80 pt-5">
        {creditStage.stage === "GUARDRAIL" && (
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-rose-300">
              Why This Comes First
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
              Payment discipline is the heaviest dimension of your credit
              profile (~30% weight). While{" "}
              <strong className="text-white">
                {creditStage.blocker === "OVERDUE"
                  ? `${formatInr(profile.activeOverdueAmount)} remains overdue`
                  : 'a "Settled" status remains unresolved'}
              </strong>
              , adjusting card utilization will not meaningfully help your
              score—resolving this prerequisite comes first.
            </p>
          </div>
        )}

        {creditStage.stage === "STARTER" && (
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-sky-300">
              How Your First Profile Forms
            </p>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
              Bureaus cannot score an empty file—and applying for standard
              cards without history often leads to rejections. An{" "}
              <strong className="text-white">FD-backed secured card</strong>{" "}
              avoids rejection pulls; putting one recurring bill (1%–10% of
              limit) on <strong className="text-white">Auto-Pay</strong>{" "}
              demonstrates steady usage so bureaus can typically generate a
              first score around{" "}
              <strong className="text-lime-300">730–750</strong> over 90–120
              days.
            </p>
          </div>
        )}

        {showUtilizationStory && (
          <div className="space-y-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                1. The Statement Date Matters
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300">
                Even if you pay your full bill by the due date, your bank
                snapshots your balance on the{" "}
                <strong className="text-white">
                  statement date ({formatOrdinal(profile.statementDay)})
                </strong>
                . Paying on the due date protects payment history, but reducing
                the balance before reporting helps ensure a lower utilization
                figure reaches the bureau.
              </p>

              {/* Current position bar */}
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="text-zinc-400">
                  Credit limit{" "}
                  <strong className="font-mono text-white">
                    {formatInr(profile.cardLimit)}
                  </strong>
                </span>
                <span className="text-zinc-400">
                  Reported balance{" "}
                  <strong className="font-mono text-white">
                    {formatInr(profile.cardSpend)} ({utilPct}%)
                  </strong>
                </span>
              </div>

              <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-900">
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
                  title="10% practical target"
                  className="absolute inset-y-0 left-[10%] w-0.5 bg-lime-300"
                />
                <div
                  title="30% manageable ceiling"
                  className="absolute inset-y-0 left-[30%] w-0.5 bg-zinc-400"
                />
              </div>

              <div className="mt-1.5 flex justify-between font-mono text-[11px] text-zinc-500">
                <span>0%</span>
                <span className="text-lime-300/80">1%–10% practical target</span>
                <span>30% manageable</span>
                <span>100%</span>
              </div>

              {/* Proposed adjustment math */}
              {paydown.amountToPay > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 border-l-2 border-zinc-800 pl-4 text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-zinc-500">Current balance</div>
                    <div className="mt-0.5 font-mono text-sm text-zinc-200">
                      {formatInr(profile.cardSpend)}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Advance payment</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-lime-300">
                      −{formatInr(paydown.amountToPay)}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Remaining balance</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                      {formatInr(paydown.targetBalance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Resulting usage</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-lime-300">
                      {paydown.targetPct}%
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-lime-300">
                  Your current {utilPct}% balance is already within your{" "}
                  {paydown.targetPct}% target.
                </p>
              )}
            </div>

            {/* Why the reporting date matters */}
            {paydown.amountToPay > 0 && (
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                  2. Why {formatShortDate(paydown.prepayByDate)} Matters (RBI
                  Reporting Dates)
                </p>
                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-400">
                  Under RBI&apos;s updated reporting framework (effective July 1,
                  2026), institutions report as on the{" "}
                  <strong className="text-zinc-200">
                    9th, 16th, 23rd, and last day of each month
                  </strong>
                  . Reducing your balance ahead of your statement helps a lower
                  figure reach the next cycle—though actual update timing
                  depends on issuer processing.
                </p>

                <div className="mt-3 space-y-1.5 font-mono text-xs">
                  <div className="flex items-baseline gap-4">
                    <span className="w-16 shrink-0 text-lime-300">
                      {formatShortDate(paydown.prepayByDate)}
                    </span>
                    <span className="text-zinc-300">
                      Advance payment of {formatInr(paydown.amountToPay)} (only
                      if liquidity permits)
                    </span>
                  </div>
                  <div className="flex items-baseline gap-4">
                    <span className="w-16 shrink-0 text-zinc-400">
                      {formatShortDate(paydown.statementDate)}
                    </span>
                    <span className="text-zinc-300">
                      Statement generated with ~
                      {formatInr(paydown.targetBalance)} ({paydown.targetPct}%)
                      outstanding
                    </span>
                  </div>
                  <div className="flex items-baseline gap-4">
                    <span className="w-16 shrink-0 text-zinc-400">
                      {formatShortDate(paydown.nextRbiCutoff)}
                    </span>
                    <span className="text-zinc-300">
                      Next RBI reporting reference date
                    </span>
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs leading-relaxed text-zinc-400">
              <strong className="text-zinc-200">Core principle:</strong>{" "}
              You&apos;re not trying to eliminate credit usage—you&apos;re
              demonstrating you can use available credit without depending
              heavily on it. Only make advance payments that don&apos;t strain
              your emergency liquidity.
            </p>
          </div>
        )}

        {(creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
          !showUtilizationStory && (
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                Why Pausing New Applications & Keeping Streaks Clean Helps
              </p>
              <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
                Every loan or card application adds a{" "}
                <strong className="text-white">hard inquiry</strong> (~20% of
                scoring drivers). With{" "}
                <strong className="text-white">
                  {profile.recentInquiries} pull
                  {profile.recentInquiries === 1 ? "" : "s"} in 6 months
                </strong>{" "}
                and a{" "}
                <strong className="text-white">
                  {profile.oldestAccountYears}-year
                </strong>{" "}
                oldest account, pausing new applications avoids fresh inquiries
                while <strong className="text-lime-300">6–12 on-time cycles</strong>{" "}
                gradually outweigh past late payments.
              </p>
            </div>
          )}
      </div>

      <BureauBreakdown />
    </section>
  );
}
