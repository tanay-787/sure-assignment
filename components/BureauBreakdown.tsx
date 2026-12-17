"use client";

import { useState } from "react";
import { useScoreState } from "@/context/ScoreContext";

const HEALTH_DOT: Record<"healthy" | "watch" | "drag", string> = {
  healthy: "bg-lime-300",
  watch: "bg-amber-300",
  drag: "bg-rose-400",
};

export function BureauBreakdown() {
  const { assessment } = useScoreState();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-6 border-t border-zinc-800/80 pt-4">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between text-left font-mono text-xs text-zinc-400 hover:text-zinc-200"
      >
        <span>
          See all 4 CIBIL weights (Payment 30% · Exposure 25% · Mix 25% ·
          Inquiries 20%)
        </span>
        <span>{expanded ? "▴" : "▾"}</span>
      </button>

      {expanded && (
        <div className="mt-4 space-y-2.5">
          {assessment.pillars.map((pillar) => (
            <div
              key={pillar.id}
              className="flex flex-col justify-between gap-1 border-b border-zinc-900 pb-2.5 last:border-b-0 sm:flex-row sm:items-center"
            >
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
              <span className="text-xs text-zinc-400 sm:text-right">
                {pillar.summary}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
