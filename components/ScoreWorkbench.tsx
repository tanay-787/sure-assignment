"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ActionPlan } from "@/components/ActionPlan";
import { DiagnosisHeader } from "@/components/DiagnosisHeader";
import { PayoffSection } from "@/components/PayoffSection";
import { ProfileBar } from "@/components/ProfileBar";
import { TelemetryDrawer } from "@/components/TelemetryDrawer";
import { GenesisPlan, GuardrailState } from "@/components/TrackStates";
import {
  computePaydownPlan,
  DisputeReason,
  evaluateLoanSavings,
  PRESET_PROFILES,
  projectScore,
  SimulationControls,
  triageProfile,
  UserCreditProfile,
} from "@/lib/credit-engine";
import { createEvent, TelemetryEvent } from "@/lib/telemetry";

const STORAGE_KEY = "sure_score_engine_controls_v1";

function defaultControlsFor(profile: UserCreditProfile): SimulationControls {
  return {
    targetUtilizationPct: 9,
    commitUtilization:
      profile.cardLimit > 0 && profile.cardSpend / profile.cardLimit > 0.1,
    disputeReasons:
      profile.id === "card-heavy-recovery" ? ["CLOSED_STILL_OPEN"] : [],
    commitDispute: profile.id === "card-heavy-recovery",
    commitInquiryFreeze: profile.recentInquiries >= 2,
    commitKeepOldestCard: false,
    genesisStepIds: ["secured-card", "small-autopay"],
  };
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

export function ScoreWorkbench() {
  const [profile, setProfile] = useState<UserCreditProfile>(PRESET_PROFILES[0]);
  const [controls, setControls] = useState<SimulationControls>(() =>
    defaultControlsFor(PRESET_PROFILES[0])
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [events, setEvents] = useState<TelemetryEvent[]>(INITIAL_EVENTS);

  const today = useMemo(() => new Date(), []);

  const logEvent = useCallback(
    (name: string, properties: Record<string, string | number | boolean> = {}) => {
      setEvents((prev) => [createEvent(name, properties), ...prev].slice(0, 60));
    },
    []
  );

  // Persist committed controls locally
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ profileId: profile.id, controls })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [profile.id, controls]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const triage = useMemo(() => triageProfile(profile), [profile]);
  const paydown = useMemo(
    () => computePaydownPlan(profile, controls.targetUtilizationPct, today),
    [profile, controls.targetUtilizationPct, today]
  );
  const projection = useMemo(
    () => projectScore(profile, controls, triage.track),
    [profile, controls, triage.track]
  );
  const projectedMidScore = Math.round(
    (projection.minScore + projection.maxScore) / 2
  );
  const loanSavings = useMemo(
    () => evaluateLoanSavings(profile, projectedMidScore),
    [profile, projectedMidScore]
  );

  function handleSelectPreset(preset: UserCreditProfile) {
    setProfile(preset);
    setControls(defaultControlsFor(preset));
    const nextTriage = triageProfile(preset);
    logEvent("preset_selected", {
      preset_id: preset.id,
      track: nextTriage.track,
      has_score: preset.hasScore,
    });
    if (nextTriage.track === "GUARDRAIL") {
      logEvent("guardrail_triggered", {
        overdue_inr: preset.activeOverdueAmount,
        settled_flag: preset.hasUnresolvedSettled,
      });
    }
  }

  function handleUpdateProfile(patch: Partial<UserCreditProfile>) {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      const nextTriage = triageProfile(next);
      logEvent("profile_edited", {
        track: nextTriage.track,
        score: next.score,
      });
      return next;
    });
  }

  function handleClearOverdueSimulation() {
    handleUpdateProfile({
      activeOverdueAmount: 0,
      hasUnresolvedSettled: false,
      hasPastDpd: true,
    });
  }

  function handleToggleDisputeReason(reason: DisputeReason) {
    setControls((prev) => {
      const exists = prev.disputeReasons.includes(reason);
      const nextReasons = exists
        ? prev.disputeReasons.filter((r) => r !== reason)
        : [...prev.disputeReasons, reason];
      logEvent("dispute_reason_toggled", {
        reason,
        selected_count: nextReasons.length,
      });
      return {
        ...prev,
        disputeReasons: nextReasons,
        commitDispute: nextReasons.length > 0,
      };
    });
  }

  function handleToggleGenesisStep(stepId: string) {
    setControls((prev) => {
      const exists = prev.genesisStepIds.includes(stepId);
      const nextSteps = exists
        ? prev.genesisStepIds.filter((s) => s !== stepId)
        : [...prev.genesisStepIds, stepId];
      logEvent("genesis_step_toggled", {
        step_id: stepId,
        committed_count: nextSteps.length,
      });
      return { ...prev, genesisStepIds: nextSteps };
    });
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-lime-300" />
            <span className="text-sm font-semibold tracking-tight text-white">
              Sure · Score-to-Savings
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-full border border-zinc-800 px-3 py-1 font-mono text-xs text-zinc-300 hover:border-lime-300 hover:text-lime-300"
          >
            Telemetry ({events.length})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-8">
        <ProfileBar
          profile={profile}
          onSelectPreset={handleSelectPreset}
          onUpdateProfile={handleUpdateProfile}
        />

        <DiagnosisHeader profile={profile} triage={triage} />

        {triage.track === "GUARDRAIL" && (
          <GuardrailState
            profile={profile}
            onClearToSimulate={handleClearOverdueSimulation}
          />
        )}

        {triage.track === "GENESIS" && (
          <GenesisPlan
            selectedStepIds={controls.genesisStepIds}
            onToggleStep={handleToggleGenesisStep}
          />
        )}

        {(triage.track === "OPTIMIZE" || triage.track === "RECOVERY") && (
          <ActionPlan
            profile={profile}
            controls={controls}
            paydown={paydown}
            today={today}
            onChangeTargetUtil={(pct) => {
              setControls((prev) => ({
                ...prev,
                targetUtilizationPct: pct,
                commitUtilization: true,
              }));
              logEvent("utilization_simulated", { target_pct: pct });
            }}
            onToggleCommitUtil={() => {
              setControls((prev) => {
                const next = !prev.commitUtilization;
                logEvent("action_committed", {
                  action: "utilization_paydown",
                  committed: next,
                });
                return { ...prev, commitUtilization: next };
              });
            }}
            onToggleDisputeReason={handleToggleDisputeReason}
            onToggleCommitDispute={() => {
              setControls((prev) => {
                const next = !prev.commitDispute;
                logEvent("action_committed", {
                  action: "bureau_dispute",
                  committed: next,
                });
                return { ...prev, commitDispute: next };
              });
            }}
            onToggleInquiryFreeze={() => {
              setControls((prev) => {
                const next = !prev.commitInquiryFreeze;
                logEvent("action_committed", {
                  action: "inquiry_freeze",
                  committed: next,
                });
                return { ...prev, commitInquiryFreeze: next };
              });
            }}
            onToggleOldestCard={() => {
              setControls((prev) => {
                const next = !prev.commitKeepOldestCard;
                logEvent("action_committed", {
                  action: "keep_oldest_card",
                  committed: next,
                });
                return { ...prev, commitKeepOldestCard: next };
              });
            }}
            onCopyDisputeDraft={() =>
              logEvent("dispute_draft_copied", {
                reasons_count: controls.disputeReasons.length,
              })
            }
          />
        )}

        <PayoffSection
          profile={profile}
          track={triage.track}
          projection={projection}
          paydown={paydown}
          loanSavings={loanSavings}
          controls={controls}
          today={today}
          onCopyRepricing={() =>
            logEvent("repricing_draft_copied", {
              lender: profile.lenderName || "bank",
              potential_savings_inr: loanSavings?.lifetimeInterestSaved ?? 0,
            })
          }
          onAskSensei={(prompt) =>
            logEvent("sensei_prompt_opened", { prompt })
          }
        />
      </main>

      <TelemetryDrawer
        open={drawerOpen}
        events={events}
        onClose={() => setDrawerOpen(false)}
        onReset={() => setEvents([])}
      />
    </div>
  );
}
