export interface TelemetryEvent {
  id: string;
  name: string;
  properties: Record<string, string | number | boolean>;
  timestamp: string;
}

export interface FunnelSummary {
  triaged: boolean;
  simulated: boolean;
  committed: boolean;
  artifactUsed: boolean;
}

export function createEvent(
  name: string,
  properties: Record<string, string | number | boolean> = {}
): TelemetryEvent {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    properties,
    timestamp: new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

export function computeFunnelSummary(events: TelemetryEvent[]): FunnelSummary {
  const names = new Set(events.map((e) => e.name));
  return {
    triaged: names.has("triage_routed") || names.has("preset_selected"),
    simulated:
      names.has("utilization_simulated") ||
      names.has("profile_edited") ||
      names.has("genesis_step_toggled"),
    committed:
      names.has("action_committed") || names.has("genesis_step_toggled"),
    artifactUsed:
      names.has("dispute_draft_copied") ||
      names.has("repricing_draft_copied") ||
      names.has("sensei_prompt_opened"),
  };
}
