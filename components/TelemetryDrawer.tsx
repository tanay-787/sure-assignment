"use client";

import { computeFunnelSummary, TelemetryEvent } from "@/lib/telemetry";

interface TelemetryDrawerProps {
  open: boolean;
  events: TelemetryEvent[];
  onClose: () => void;
  onReset: () => void;
}

export function TelemetryDrawer({
  open,
  events,
  onClose,
  onReset,
}: TelemetryDrawerProps) {
  if (!open) return null;

  const funnel = computeFunnelSummary(events);
  const steps = [
    { label: "1. Triaged", done: funnel.triaged },
    { label: "2. Simulated", done: funnel.simulated },
    { label: "3. Committed", done: funnel.committed },
    { label: "4. Artifact / Sensei", done: funnel.artifactUsed },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div className="flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 p-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-lime-300">
              Product Engineer View
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-white">
              Live Funnel & PostHog Event Log
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono text-zinc-400 hover:text-white"
          >
            Close [ESC]
          </button>
        </div>

        {/* 4-Step Session Funnel */}
        <div className="mt-4 border-b border-zinc-800 pb-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Session Activation Funnel
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {steps.map((s) => (
              <div
                key={s.label}
                className={`border px-2.5 py-1.5 font-mono text-xs ${
                  s.done
                    ? "border-lime-300/40 bg-lime-300/10 text-lime-300"
                    : "border-zinc-800 text-zinc-500"
                }`}
              >
                {s.done ? "✓ " : "○ "}
                {s.label}
              </div>
            ))}
          </div>
        </div>

        {/* Event Stream */}
        <div className="mt-4 flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Captured Events ({events.length})
          </span>
          <button
            type="button"
            onClick={onReset}
            className="font-mono text-[11px] text-zinc-400 underline hover:text-white"
          >
            Clear log
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="border-b border-zinc-900 pb-2 font-mono text-[11px]"
            >
              <div className="flex items-center justify-between text-zinc-200">
                <span className="text-lime-300">{ev.name}</span>
                <span className="text-zinc-500">{ev.timestamp}</span>
              </div>
              {Object.keys(ev.properties).length > 0 && (
                <pre className="mt-1 whitespace-pre-wrap text-[10px] text-zinc-400">
                  {JSON.stringify(ev.properties)}
                </pre>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
