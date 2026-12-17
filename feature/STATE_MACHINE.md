# State Machine & Context Architecture

> **Goal:** Make invalid credit-stage states unrepresentable, keep transitions atomic without `useReducer`/Redux boilerplate, and decouple cross-cutting analytics from credit-domain logic.

---

## 1. Two-Provider Separation

1. **`AnalyticsProvider`** (`context/AnalyticsContext.tsx` — Outer)
   - Owns the event stream, session activation funnel summary, `track(name, properties)`, and `clearEvents()`.
   - Cross-cutting infrastructure concern: any current or future surface (`Score`, `Loans`, `SureWay`, `Sensei`) calls `useAnalytics()` without coupling analytics state to the credit machine.

2. **`ScoreProvider`** (`context/ScoreContext.tsx` — Inner)
   - Holds one atomic `ScoreMachineState` (`profile` + `creditStage: CreditStage`) so `profile` and `creditStage` always transition together in a single state update.
   - Splits consumer subscriptions into two hooks:
     - `useScoreState()` — `profile`, `creditStage` (`GUARDRAIL | STARTER | RECOVER | OPTIMIZE`), and derived outputs (`assessment`, `paydown`, `projection`, `loanSavings`).
     - `useScoreActions()` — stable semantic transition methods (`selectPreset`, `updateProfile`, `resolveGuardrail`, `setTargetUtilization`, `togglePlanItem`, `toggleDisputeReason`, `toggleStarterStep`).

---

## 2. Discriminated-Union State Shape (`lib/score-machine.ts`)

```ts
type CreditStage =
  | { stage: "GUARDRAIL"; blocker: "OVERDUE" | "SETTLED" }
  | { stage: "STARTER"; starterStepIds: string[] }
  | { stage: "RECOVER"; plan: OptimizePlan }
  | { stage: "OPTIMIZE"; plan: OptimizePlan };

interface ScoreMachineState {
  profile: UserCreditProfile;
  creditStage: CreditStage;
}
```

- A `GUARDRAIL` state cannot carry active utilization/dispute commitments.
- A `STARTER` state only carries `starterStepIds`.
- `RECOVER` and `OPTIMIZE` carry `plan: OptimizePlan` and preserve user plan edits if profile tweaks move between `RECOVER ↔ OPTIMIZE`.

---

## 3. Transition Guards & Auto-Analytics

Every profile change passes through `resolveStageState(profile, prevStage)` in priority order:
1. `activeOverdueAmount > 0 || hasUnresolvedSettled` → `GUARDRAIL`
2. `!hasScore` → `STARTER`
3. `score < 680 || hasPastDpd` → `RECOVER`
4. Otherwise → `OPTIMIZE`

Pure transition functions return `{ state, events }`, so whenever `prev.creditStage.stage !== next.creditStage.stage`, `stage_assessed` (and `guardrail_triggered` when entering `GUARDRAIL`) emits automatically—regardless of which UI control triggered it.
