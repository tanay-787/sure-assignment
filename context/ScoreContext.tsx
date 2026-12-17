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
  assessProfile,
  computePaydownPlan,
  CreditAssessment,
  DisputeReason,
  evaluateLoanSavings,
  LoanSavingsUnlock,
  PaydownPlan,
  projectScore,
  ScoreProjection,
  UserCreditProfile,
} from "@/lib/credit-engine";
import {
  createInitialMachineState,
  CreditStage,
  patchProfile,
  PlanToggleItem,
  resolveGuardrail,
  ScoreMachineState,
  selectPreset,
  setTargetUtilization,
  toggleDisputeReason,
  togglePlanItem,
  toggleStarterStep,
  toSimulationControls,
  TransitionOutcome,
} from "@/lib/score-machine";
import { useAnalytics } from "./AnalyticsContext";

interface ScoreStateContextValue {
  profile: UserCreditProfile;
  creditStage: CreditStage;
  today: Date;
  assessment: CreditAssessment;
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
  toggleStarterStep: (stepId: string) => void;
}

const ScoreStateContext = createContext<ScoreStateContextValue | null>(null);
const ScoreActionsContext = createContext<ScoreActionsContextValue | null>(null);

export function ScoreProvider({ children }: { children: ReactNode }) {
  const { trackBatch, resetSession } = useAnalytics();
  const [machineState, setMachineState] = useState<ScoreMachineState>(() =>
    createInitialMachineState()
  );
  const stateRef = useRef<ScoreMachineState>(machineState);
  const today = useMemo(() => new Date(), []);

  const applyTransition = useCallback(
    (
      run: (current: ScoreMachineState) => TransitionOutcome,
      resetAnalytics = false
    ) => {
      const outcome = run(stateRef.current);
      stateRef.current = outcome.state;
      setMachineState(outcome.state);
      if (resetAnalytics) {
        resetSession(outcome.events);
      } else {
        trackBatch(outcome.events);
      }
    },
    [trackBatch, resetSession]
  );

  const actions = useMemo<ScoreActionsContextValue>(
    () => ({
      selectPreset: (preset) =>
        applyTransition((s) => selectPreset(s, preset), true),
      updateProfile: (patch) =>
        applyTransition((s) => patchProfile(s, patch)),
      resolveGuardrail: () => applyTransition((s) => resolveGuardrail(s)),
      setTargetUtilization: (pct) =>
        applyTransition((s) => setTargetUtilization(s, pct)),
      togglePlanItem: (item) =>
        applyTransition((s) => togglePlanItem(s, item)),
      toggleDisputeReason: (reason) =>
        applyTransition((s) => toggleDisputeReason(s, reason)),
      toggleStarterStep: (stepId) =>
        applyTransition((s) => toggleStarterStep(s, stepId)),
    }),
    [applyTransition]
  );

  const { profile, creditStage } = machineState;

  const stateValue = useMemo<ScoreStateContextValue>(() => {
    const assessment = assessProfile(profile);
    const controls = toSimulationControls(creditStage);
    const targetPct =
      creditStage.stage === "OPTIMIZE" || creditStage.stage === "RECOVER"
        ? creditStage.plan.targetUtilizationPct
        : 9;
    const paydown = computePaydownPlan(profile, targetPct, today);
    const projection = projectScore(profile, controls, creditStage.stage);
    const midScore = Math.round((projection.minScore + projection.maxScore) / 2);
    const loanSavings = evaluateLoanSavings(profile, midScore);

    return {
      profile,
      creditStage,
      today,
      assessment,
      paydown,
      projection,
      loanSavings,
    };
  }, [profile, creditStage, today]);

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
