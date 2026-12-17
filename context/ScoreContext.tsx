"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  computePaydownPlan,
  DisputeReason,
  evaluateLoanSavings,
  LoanSavingsUnlock,
  PaydownPlan,
  projectScore,
  ScoreProjection,
  triageProfile,
  TriageResult,
  UserCreditProfile,
} from "@/lib/credit-engine";
import {
  createInitialMachineState,
  patchProfile,
  PlanToggleItem,
  resolveGuardrail,
  ScoreMachineState,
  selectPreset,
  setTargetUtilization,
  toggleDisputeReason,
  toggleGenesisStep,
  togglePlanItem,
  toSimulationControls,
  TrackState,
  TransitionOutcome,
} from "@/lib/score-machine";
import { useTelemetry } from "./TelemetryContext";

interface ScoreStateContextValue {
  profile: UserCreditProfile;
  mode: TrackState;
  today: Date;
  triage: TriageResult;
  paydown: PaydownPlan;
  projection: ScoreProjection;
  loanSavings: LoanSavingsUnlock | null;
}

interface ScoreActionsContextValue {
  selectPreset: (preset: UserCreditProfile) => void;
  updateProfile: (patch: Partial<UserCreditProfile>) => void;
  resolveGuardrail: () => void;
  setTargetUtilization: (pct: number) => void;
  togglePlanItem: (item: PlanToggleItem) => void;
  toggleDisputeReason: (reason: DisputeReason) => void;
  toggleGenesisStep: (stepId: string) => void;
}

const ScoreStateContext = createContext<ScoreStateContextValue | null>(null);
const ScoreActionsContext = createContext<ScoreActionsContextValue | null>(null);

export function ScoreProvider({ children }: { children: ReactNode }) {
  const { trackBatch } = useTelemetry();
  const [machineState, setMachineState] = useState<ScoreMachineState>(() =>
    createInitialMachineState()
  );
  const stateRef = useRef<ScoreMachineState>(machineState);
  const today = useMemo(() => new Date(), []);

  const applyTransition = useCallback(
    (run: (current: ScoreMachineState) => TransitionOutcome) => {
      const outcome = run(stateRef.current);
      stateRef.current = outcome.state;
      setMachineState(outcome.state);
      trackBatch(outcome.events);
    },
    [trackBatch]
  );

  const actions = useMemo<ScoreActionsContextValue>(
    () => ({
      selectPreset: (preset) =>
        applyTransition((s) => selectPreset(s, preset)),
      updateProfile: (patch) =>
        applyTransition((s) => patchProfile(s, patch)),
      resolveGuardrail: () => applyTransition((s) => resolveGuardrail(s)),
      setTargetUtilization: (pct) =>
        applyTransition((s) => setTargetUtilization(s, pct)),
      togglePlanItem: (item) =>
        applyTransition((s) => togglePlanItem(s, item)),
      toggleDisputeReason: (reason) =>
        applyTransition((s) => toggleDisputeReason(s, reason)),
      toggleGenesisStep: (stepId) =>
        applyTransition((s) => toggleGenesisStep(s, stepId)),
    }),
    [applyTransition]
  );

  const { profile, mode } = machineState;

  const stateValue = useMemo<ScoreStateContextValue>(() => {
    const triage = triageProfile(profile);
    const controls = toSimulationControls(mode);
    const targetPct =
      mode.track === "OPTIMIZE" || mode.track === "RECOVERY"
        ? mode.plan.targetUtilizationPct
        : 9;
    const paydown = computePaydownPlan(profile, targetPct, today);
    const projection = projectScore(profile, controls, mode.track);
    const midScore = Math.round((projection.minScore + projection.maxScore) / 2);
    const loanSavings = evaluateLoanSavings(profile, midScore);

    return {
      profile,
      mode,
      today,
      triage,
      paydown,
      projection,
      loanSavings,
    };
  }, [profile, mode, today]);

  return (
    <ScoreStateContext.Provider value={stateValue}>
      <ScoreActionsContext.Provider value={actions}>
        {children}
      </ScoreActionsContext.Provider>
    </ScoreStateContext.Provider>
  );
}

export function useScoreState(): ScoreStateContextValue {
  const ctx = useContext(ScoreStateContext);
  if (!ctx) {
    throw new Error("useScoreState must be used inside ScoreProvider");
  }
  return ctx;
}

export function useScoreActions(): ScoreActionsContextValue {
  const ctx = useContext(ScoreActionsContext);
  if (!ctx) {
    throw new Error("useScoreActions must be used inside ScoreProvider");
  }
  return ctx;
}
