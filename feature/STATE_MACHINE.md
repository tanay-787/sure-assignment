# State Machine & Context Architecture

> **Goal:** Make invalid track states unrepresentable, keep transitions atomic without `useReducer`/Redux boilerplate, and decouple cross-cutting telemetry from credit-domain logic.

---

## 1. Two-Provider Separation

1. **`TelemetryProvider`** (`context/TelemetryContext.tsx` — Outer)
   - Owns the event stream, session activation funnel summary, `track(name, properties)`, and `clearEvents()`.
   - Cross-cutting infrastructure concern: any current or future surface (`Score`, `Loans`, `SureWay`, `Sensei`) calls `useTelemetry()` without coupling analytics state to the credit machine.

2. **`ScoreProvider`** (`context/ScoreContext.tsx` — Inner)
   - Holds one atomic `ScoreMachineState` (`profile` + `mode: TrackState`) so `profile` and `mode` always transition together in a single state update.
   - Splits consumer subscriptions into two hooks:
     - `useScoreState()` — `profile`, `mode`, and derived outputs (`triage`, `paydown`, `projection`, `loanSavings`).
     - `useScoreActions()` — stable semantic transition methods (`selectPreset`, `updateProfile`, `resolveGuardrail`, `setTargetUtilization`, `togglePlanItem`, `toggleDisputeReason`, `toggleGenesisStep`).

---

## 2. Discriminated-Union State Shape (`lib/score-machine.ts`)

```ts
type TrackState =
  | { track: "GUARDRAIL"; blocker: "OVERDUE" | "SETTLED" }
  | { track: "GENESIS"; committedStepIds: string[] }
  | { track: "OPTIMIZE"; plan: OptimizePlan }
  | { track: "RECOVERY"; plan: OptimizePlan };

interface ScoreMachineState {
  profile: UserCreditProfile;
  mode: TrackState;
}
```

- A `GUARDRAIL` state cannot carry active utilization/dispute commitments.
- A `GENESIS` state only carries `committedStepIds`.
- `OPTIMIZE` and `RECOVERY` carry `plan: OptimizePlan` and preserve user plan edits if profile tweaks move between `OPTIMIZE ↔ RECOVERY`.

---

## 3. Transition Guards & Auto-Telemetry

Every profile change passes through `resolveMode(profile, prevMode)` in priority order:
1. `activeOverdueAmount > 0 || hasUnresolvedSettled` → `GUARDRAIL`
2. `!hasScore` → `GENESIS`
3. `score < 680 || hasPastDpd` → `RECOVERY`
4. Otherwise → `OPTIMIZE`

Pure transition functions return `{ state, events }`, so whenever `prev.mode.track !== next.mode.track`, `triage_routed` (and `guardrail_triggered` when entering `GUARDRAIL`) emits automatically—regardless of which UI control triggered it.
