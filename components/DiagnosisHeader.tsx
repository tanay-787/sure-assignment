"use client";

import { useState } from "react";
import { BureauBreakdown } from "@/components/BureauBreakdown";
import { useScoreState } from "@/context/ScoreContext";
import { CreditAssessment, getUtilizationPct } from "@/lib/credit-engine";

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
  const { profile, creditStage, assessment } = useScoreState();
  const [openDetail, setOpenDetail] = useState<"none" | "dates" | "factors">(
    "none"
  );

  const badge = STAGE_LABELS[assessment.stage];
  const utilPct = getUtilizationPct(profile);
  const showUtilizationLesson =
    (creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER") &&
    profile.cardLimit > 0 &&
    (utilPct > 10 || creditStage.plan.commitUtilization);

  function toggleDetail(target: "dates" | "factors") {
    setOpenDetail((prev) => (prev === target ? "none" : target));
  }

  return (
    <section className="border-b border-zinc-800 py-6">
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
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
        {assessment.verdictBody}
      </p>

      {/* Progressive Disclosure Toggles — Concept & Factors only */}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-zinc-800/80 pt-4 font-mono text-xs">
        {showUtilizationLesson && (
          <button
            type="button"
            onClick={() => toggleDetail("dates")}
            className={`transition-colors ${
              openDetail === "dates"
                ? "text-lime-300"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Why statement & RBI dates matter{" "}
            {openDetail === "dates" ? "▴" : "▾"}
          </button>
        )}
        <button
          type="button"
          onClick={() => toggleDetail("factors")}
          className={`transition-colors ${
            openDetail === "factors"
              ? "text-lime-300"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          All 4 bureau factors {openDetail === "factors" ? "▴" : "▾"}
        </button>
      </div>

      {openDetail === "dates" && showUtilizationLesson && (
        <div className="mt-4 space-y-3 border-l-2 border-zinc-800 pl-4 text-xs leading-relaxed text-zinc-400">
          <p>
            <strong className="text-zinc-200">
              1. Statement date ({formatOrdinal(profile.statementDay)}) vs. due
              date:
            </strong>{" "}
            Paying on your due date protects payment history, but banks
            snapshot your balance on the statement date. Paying down before
            statement generation helps ensure a lower utilization figure reaches
            the bureau.
          </p>
          <p>
            <strong className="text-zinc-200">
              2. RBI reporting reference dates (effective July 1, 2026):
            </strong>{" "}
            Institutions report consumer credit data as on the{" "}
            <strong className="text-zinc-300">
              9th, 16th, 23rd, and last day of each month
            </strong>
            . Actual bureau update timing still depends on issuer reporting and
            processing.
          </p>
          <p>
            <strong className="text-zinc-200">Core principle:</strong>{" "}
            You&apos;re not trying to eliminate credit usage—you&apos;re
            demonstrating controlled usage without depending heavily on your
            limit.
          </p>
        </div>
      )}

      {openDetail === "factors" && <BureauBreakdown />}
    </section>
  );
}
