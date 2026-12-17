"use client";

import { useEffect, useState } from "react";
import { ActionPlan } from "@/components/ActionPlan";
import { AnalyticsDrawer } from "@/components/AnalyticsDrawer";
import { DiagnosisHeader } from "@/components/DiagnosisHeader";
import { PayoffSection } from "@/components/PayoffSection";
import { ProfileBar } from "@/components/ProfileBar";
import { GuardrailView, StarterPlan } from "@/components/StageViews";
import { useAnalytics } from "@/context/AnalyticsContext";
import { useScoreState } from "@/context/ScoreContext";

export function CreditCoach() {
  const { creditStage } = useScoreState();
  const { events } = useAnalytics();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-lime-300" />
            <span className="text-sm font-semibold tracking-tight text-white">
              Sure · Score-to-Savings
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-full border border-zinc-800 px-3 py-1 font-mono text-xs text-zinc-300 hover:border-lime-300 hover:text-lime-300"
          >
            Analytics ({events.length})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8">
        <ProfileBar />
        <DiagnosisHeader />

        {creditStage.stage === "GUARDRAIL" && <GuardrailView />}
        {creditStage.stage === "STARTER" && <StarterPlan />}
        {(creditStage.stage === "OPTIMIZE" ||
          creditStage.stage === "RECOVER") && <ActionPlan />}

        <PayoffSection />
      </main>

      <AnalyticsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
