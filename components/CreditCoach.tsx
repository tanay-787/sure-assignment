"use client";

import { useEffect, useState } from "react";
import { ActionPlan } from "@/components/ActionPlan";
import { AnalyticsDrawer } from "@/components/AnalyticsDrawer";
import { DiagnosisHeader } from "@/components/DiagnosisHeader";
import { PayoffSection } from "@/components/PayoffSection";
import { ScenarioDrawer } from "@/components/ScenarioDrawer";
import { GuardrailView, StarterPlan } from "@/components/StageViews";
import { useAnalytics } from "@/context/AnalyticsContext";
import { useScoreState } from "@/context/ScoreContext";

export function CreditCoach() {
  const { profile, creditStage } = useScoreState();
  const { events } = useAnalytics();
  const [scenarioOpen, setScenarioOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  useEffect(() => {
    if (!scenarioOpen && !analyticsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setScenarioOpen(false);
        setAnalyticsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scenarioOpen, analyticsOpen]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4">
          <button
            type="button"
            onClick={() => setScenarioOpen(true)}
            className="flex items-center gap-2.5 rounded-full border border-zinc-800 px-3 py-1 text-left text-xs transition-colors hover:border-lime-300"
          >
            <span className="inline-block h-2 w-2 rounded-sm bg-lime-300" />
            <span className="font-mono text-zinc-400">Scenario:</span>
            <span className="font-medium text-white">{profile.personName}</span>
            <span className="text-zinc-500">▾</span>
          </button>

          <button
            type="button"
            onClick={() => setAnalyticsOpen(true)}
            className="rounded-full border border-zinc-800 px-3 py-1 font-mono text-xs text-zinc-300 hover:border-lime-300 hover:text-lime-300"
          >
            Analytics ({events.length})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-4">
        <DiagnosisHeader />

        {creditStage.stage === "GUARDRAIL" && <GuardrailView />}
        {creditStage.stage === "STARTER" && <StarterPlan />}
        {(creditStage.stage === "OPTIMIZE" ||
          creditStage.stage === "RECOVER") && (
          <ActionPlan key={`plan-${profile.id}`} />
        )}

        <PayoffSection key={`payoff-${profile.id}`} />
      </main>

      <ScenarioDrawer
        open={scenarioOpen}
        onClose={() => setScenarioOpen(false)}
      />
      <AnalyticsDrawer
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
      />
    </div>
  );
}
