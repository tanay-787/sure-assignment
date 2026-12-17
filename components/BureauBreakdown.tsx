"use client";

import { useScoreState } from "@/context/ScoreContext";

const HEALTH_DOT: Record<"healthy" | "watch" | "drag", string> = {
  healthy: "bg-lime-300",
  watch: "bg-amber-300",
  drag: "bg-rose-400",
};

const PILLAR_EXPLANATION: Record<
  "payment" | "utilization" | "mix_age" | "inquiries",
  string
> = {
  payment: "Consistent on-time EMIs and card bills build the core of your score.",
  utilization: "Measures how heavily you rely on your available card limits.",
  mix_age: "Rewards older accounts and a balanced mix of secured and card credit.",
  inquiries: "Frequent new applications can signal short-term credit urgency.",
};

export function BureauBreakdown() {
  const { assessment } = useScoreState();

  return (
    <div className="mt-4 space-y-3 border-l-2 border-zinc-800 pl-4">
      {assessment.pillars.map((pillar) => (
        <div
          key={pillar.id}
          className="flex flex-col justify-between gap-1 border-b border-zinc-900 pb-2.5 last:border-b-0 sm:flex-row sm:items-center"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 rounded-full ${HEALTH_DOT[pillar.health]}`}
              />
              <span className="text-sm font-medium text-zinc-200">
                {pillar.label}
              </span>
              <span className="font-mono text-xs text-zinc-500">
                ~{pillar.weightPct}%
              </span>
            </div>
            <p className="mt-0.5 pl-4 text-xs text-zinc-500">
              {PILLAR_EXPLANATION[pillar.id]}
            </p>
          </div>
          <span className="pl-4 text-xs text-zinc-300 sm:pl-0 sm:text-right">
            {pillar.summary}
          </span>
        </div>
      ))}

      <p className="pt-1 text-xs text-zinc-500">
        <strong className="text-zinc-400">Good to know:</strong> Your salary,
        bank balance, debit cards, and mutual fund SIPs do not count toward your
        CIBIL score—only how you manage credit accounts.
      </p>
    </div>
  );
}
