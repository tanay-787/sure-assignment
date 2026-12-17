import { Suspense } from "react";
import { ScoreWorkbench } from "@/components/ScoreWorkbench";
import { ScoreProvider } from "@/context/ScoreContext";
import { TelemetryProvider } from "@/context/TelemetryContext";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 px-5 py-12 font-mono text-xs text-zinc-500">
          Loading Score-to-Savings diagnostic...
        </div>
      }
    >
      <TelemetryProvider>
        <ScoreProvider>
          <ScoreWorkbench />
        </ScoreProvider>
      </TelemetryProvider>
    </Suspense>
  );
}
