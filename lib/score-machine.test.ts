import assert from "node:assert/strict";
import test from "node:test";
import { PRESET_PROFILES } from "./credit-engine.ts";
import {
  createInitialMachineState,
  patchProfile,
  resolveGuardrail,
  selectPreset,
  setTargetUtilization,
  toggleDisputeReason,
  toggleStarterStep,
} from "./score-machine.ts";

test("selectPreset routes to stage and emits guardrail event when overdue", () => {
  const init = createInitialMachineState(PRESET_PROFILES[0]);
  assert.equal(init.creditStage.stage, "OPTIMIZE");
  if (init.creditStage.stage === "OPTIMIZE") {
    assert.equal(init.creditStage.plan.commitUtilization, false);
    assert.equal(init.creditStage.plan.commitInquiryFreeze, false);
    assert.equal(init.creditStage.plan.disputeReasons.length, 0);
  }

  const { state, events } = selectPreset(init, PRESET_PROFILES[3]);
  assert.equal(state.creditStage.stage, "GUARDRAIL");
  assert.deepEqual(
    events.map((e) => e.name),
    ["preset_selected", "guardrail_triggered"]
  );
});

test("patchProfile transitions between OPTIMIZE and GUARDRAIL and auto-emits stage_assessed", () => {
  const init = createInitialMachineState(PRESET_PROFILES[0]);
  const { state: guardState, events } = patchProfile(init, {
    activeOverdueAmount: 5000,
  });
  assert.equal(guardState.creditStage.stage, "GUARDRAIL");
  assert.equal(events.some((e) => e.name === "stage_assessed"), true);
  assert.equal(events.some((e) => e.name === "guardrail_triggered"), true);
});

test("resolveGuardrail only executes in GUARDRAIL and transitions to RECOVER", () => {
  const optimize = createInitialMachineState(PRESET_PROFILES[0]);
  assert.equal(resolveGuardrail(optimize).events.length, 0);

  const guardrail = createInitialMachineState(PRESET_PROFILES[3]);
  const { state, events } = resolveGuardrail(guardrail);
  assert.equal(state.creditStage.stage, "RECOVER");
  assert.equal(state.profile.activeOverdueAmount, 0);
  assert.deepEqual(
    events.map((e) => e.name),
    ["guardrail_resolved", "stage_assessed"]
  );
});

test("stage-scoped mutations no-op safely in incompatible stages", () => {
  const starter = createInitialMachineState(PRESET_PROFILES[2]);
  assert.equal(starter.creditStage.stage, "STARTER");
  assert.equal(setTargetUtilization(starter, 15).events.length, 0);
  assert.equal(toggleDisputeReason(starter, "WRONG_DPD").events.length, 0);

  const { state: nextStarter, events } = toggleStarterStep(
    starter,
    "zero-inquiries"
  );
  assert.equal(nextStarter.creditStage.stage, "STARTER");
  assert.equal(
    nextStarter.creditStage.starterStepIds.includes("zero-inquiries"),
    true
  );
  assert.equal(events[0]?.name, "starter_step_toggled");
});

test("plan selections survive OPTIMIZE <-> RECOVER profile edits", () => {
  const init = createInitialMachineState(PRESET_PROFILES[0]);
  const { state: withUtil } = setTargetUtilization(init, 5);
  const { state: recover } = patchProfile(withUtil, { score: 670 });
  assert.equal(recover.creditStage.stage, "RECOVER");
  if (recover.creditStage.stage === "RECOVER") {
    assert.equal(recover.creditStage.plan.targetUtilizationPct, 5);
  }
});
