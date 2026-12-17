"use client";

import { useScoreState } from "@/context/ScoreContext";

export function DiagnosisHeader() {
  const { assessment } = useScoreState();

  return (
    <section className="border-b border-zinc-800 py-6">
      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {assessment.verdictTitle}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
        {assessment.verdictBody}
      </p>
    </section>
  );
}
