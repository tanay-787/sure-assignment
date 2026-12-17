"use client";

import { useScoreState } from "@/context/ScoreContext";
import { CreditAssessment } from "@/lib/credit-engine";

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

const HEALTH_DOT: Record<"healthy" | "watch" | "drag", string> = {
  healthy: "bg-lime-300",
  watch: "bg-amber-300",
  drag: "bg-rose-400",
};

export function DiagnosisHeader() {
  const { profile, assessment } = useScoreState();
  const badge = STAGE_LABELS[assessment.stage];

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

      <div className="mt-4 text-xs font-mono text-zinc-300">
        <span className="text-zinc-500">PRIMARY BOTTLENECK: </span>
        {assessment.primaryDrag}
      </div>

      <div className="mt-7 space-y-3 border-t border-zinc-800/80 pt-5">
        <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-zinc-500">
          <span>Bureau Weight Attribution (Est. CIBIL Drivers)</span>
          <span>Status</span>
        </div>
        {assessment.pillars.map((pillar) => (
          <div
            key={pillar.id}
            className="flex flex-col justify-between gap-1 border-b border-zinc-900 pb-2.5 last:border-b-0 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-2.5">
              <span className={`h-2 w-2 rounded-full ${HEALTH_DOT[pillar.health]}`} />
              <span className="text-sm font-medium text-zinc-200">
                {pillar.label}
              </span>
              <span className="font-mono text-xs text-zinc-500">
                ~{pillar.weightPct}%
              </span>
            </div>
            <span className="text-xs text-zinc-400 sm:text-right">
              {pillar.summary}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
