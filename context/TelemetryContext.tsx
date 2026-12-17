"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { PRESET_PROFILES } from "@/lib/credit-engine";
import { EmittedEvent } from "@/lib/score-machine";
import {
  computeFunnelSummary,
  createEvent,
  FunnelSummary,
  TelemetryEvent,
} from "@/lib/telemetry";

interface TelemetryContextValue {
  events: TelemetryEvent[];
  funnel: FunnelSummary;
  track: (
    name: string,
    properties?: Record<string, string | number | boolean>
  ) => void;
  trackBatch: (emitted: EmittedEvent[]) => void;
  clearEvents: () => void;
}

const INITIAL_EVENTS: TelemetryEvent[] = [
  {
    id: "init-triage",
    name: "triage_routed",
    properties: {
      preset_id: PRESET_PROFILES[0].id,
      track: "OPTIMIZE",
      score: PRESET_PROFILES[0].score,
    },
    timestamp: "Session start",
  },
];

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

export function TelemetryProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<TelemetryEvent[]>(INITIAL_EVENTS);

  const track = useCallback(
    (
      name: string,
      properties: Record<string, string | number | boolean> = {}
    ) => {
      setEvents((prev) => [createEvent(name, properties), ...prev].slice(0, 60));
    },
    []
  );

  const trackBatch = useCallback((emitted: EmittedEvent[]) => {
    if (emitted.length === 0) return;
    setEvents((prev) => {
      const next = [...emitted]
        .reverse()
        .map((e) => createEvent(e.name, e.properties));
      return [...next, ...prev].slice(0, 60);
    });
  }, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

  const funnel = useMemo(() => computeFunnelSummary(events), [events]);

  const value = useMemo(
    () => ({ events, funnel, track, trackBatch, clearEvents }),
    [events, funnel, track, trackBatch, clearEvents]
  );

  return (
    <TelemetryContext.Provider value={value}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry(): TelemetryContextValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    throw new Error("useTelemetry must be used inside TelemetryProvider");
  }
  return ctx;
}
