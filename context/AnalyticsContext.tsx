"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  AnalyticsEvent,
  computeFunnelSummary,
  createEvent,
  FunnelSummary,
} from "@/lib/analytics";
import { PRESET_PROFILES } from "@/lib/credit-engine";
import { EmittedEvent } from "@/lib/score-machine";

interface AnalyticsContextValue {
  events: AnalyticsEvent[];
  funnel: FunnelSummary;
  track: (
    name: string,
    properties?: Record<string, string | number | boolean>
  ) => void;
  trackBatch: (emitted: EmittedEvent[]) => void;
  resetSession: (emitted: EmittedEvent[]) => void;
  clearEvents: () => void;
}

const INITIAL_EVENTS: AnalyticsEvent[] = [
  {
    id: "init-assess",
    name: "stage_assessed",
    properties: {
      user: PRESET_PROFILES[0].personName,
      preset_id: PRESET_PROFILES[0].id,
      stage: "OPTIMIZE",
      score: PRESET_PROFILES[0].score,
    },
    timestamp: "Session start",
  },
];

const AnalyticsContext = createContext<AnalyticsContextValue | null>(null);

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<AnalyticsEvent[]>(INITIAL_EVENTS);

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

  const resetSession = useCallback((emitted: EmittedEvent[]) => {
    const next = [...emitted]
      .reverse()
      .map((e) => createEvent(e.name, e.properties));
    setEvents(next);
  }, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

  const funnel = useMemo(() => computeFunnelSummary(events), [events]);

  const value = useMemo(
    () => ({ events, funnel, track, trackBatch, resetSession, clearEvents }),
    [events, funnel, track, trackBatch, resetSession, clearEvents]
  );

  return (
    <AnalyticsContext.Provider value={value}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics(): AnalyticsContextValue {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) {
    throw new Error("useAnalytics must be used inside AnalyticsProvider");
  }
  return ctx;
}
