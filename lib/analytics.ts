export interface AnalyticsEvent {
  id: string;
  name: string;
  properties: Record<string, string | number | boolean>;
  timestamp: string;
}

export interface FunnelSummary {
  assessed: boolean;
  simulated: boolean;
  committed: boolean;
  nextStepTaken: boolean;
}

export function createEvent(
  name: string,
  properties: Record<string, string | number | boolean> = {}
): AnalyticsEvent {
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

export function computeFunnelSummary(events: AnalyticsEvent[]): FunnelSummary {
  const names = new Set(events.map((e) => e.name));
  return {
    assessed: names.has("stage_assessed") || names.has("preset_selected"),
    simulated:
      names.has("utilization_simulated") ||
      names.has("profile_edited") ||
      names.has("starter_step_toggled"),
    committed:
      names.has("action_committed") || names.has("starter_step_toggled"),
    nextStepTaken:
      names.has("dispute_draft_copied") ||
      names.has("repricing_draft_copied") ||
      names.has("sensei_prompt_opened"),
  };
}
