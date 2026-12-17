import { Suspense } from "react";
import { CreditCoach } from "@/components/CreditCoach";
import { AnalyticsProvider } from "@/context/AnalyticsContext";
import { ScoreProvider } from "@/context/ScoreContext";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 px-5 py-12 font-mono text-xs text-zinc-500">
          Loading Credit Coach...
        </div>
      }
    >
      <AnalyticsProvider>
        <ScoreProvider>
          <CreditCoach />
        </ScoreProvider>
      </AnalyticsProvider>
    </Suspense>
  );
}
