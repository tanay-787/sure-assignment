"use client";

import { useEffect, useState } from "react";
import { ActionPlan } from "@/components/ActionPlan";
import { DiagnosisHeader } from "@/components/DiagnosisHeader";
import { PayoffSection } from "@/components/PayoffSection";
import { ProfileBar } from "@/components/ProfileBar";
import { TelemetryDrawer } from "@/components/TelemetryDrawer";
import { GenesisPlan, GuardrailState } from "@/components/TrackStates";
import { useScoreState } from "@/context/ScoreContext";
import { useTelemetry } from "@/context/TelemetryContext";

export function ScoreWorkbench() {
  const { mode } = useScoreState();
  const { events } = useTelemetry();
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
            Telemetry ({events.length})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8">
        <ProfileBar />
        <DiagnosisHeader />

        {mode.track === "STABILIZE" && <GuardrailState />}
        {mode.track === "ESTABLISH" && <GenesisPlan />}
        {(mode.track === "OPTIMIZE" || mode.track === "RECOVER") && (
          <ActionPlan />
        )}

        <PayoffSection />
      </main>

      <TelemetryDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
