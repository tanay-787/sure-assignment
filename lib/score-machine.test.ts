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
  toggleGenesisStep,
} from "./score-machine.ts";

test("selectPreset routes to track and emits guardrail event when overdue", () => {
  const init = createInitialMachineState(PRESET_PROFILES[0]);
  assert.equal(init.mode.track, "OPTIMIZE");

  const { state, events } = selectPreset(init, PRESET_PROFILES[3]);
  assert.equal(state.mode.track, "GUARDRAIL");
  assert.deepEqual(
    events.map((e) => e.name),
    ["preset_selected", "guardrail_triggered"]
  );
});

test("patchProfile transitions between OPTIMIZE and GUARDRAIL and auto-emits triage_routed", () => {
  const init = createInitialMachineState(PRESET_PROFILES[0]);
  const { state: guardState, events } = patchProfile(init, {
    activeOverdueAmount: 5000,
  });
  assert.equal(guardState.mode.track, "GUARDRAIL");
  assert.equal(events.some((e) => e.name === "triage_routed"), true);
  assert.equal(events.some((e) => e.name === "guardrail_triggered"), true);
});

test("resolveGuardrail only executes in GUARDRAIL and transitions to RECOVERY", () => {
  const optimize = createInitialMachineState(PRESET_PROFILES[0]);
  assert.equal(resolveGuardrail(optimize).events.length, 0);

  const guardrail = createInitialMachineState(PRESET_PROFILES[3]);
  const { state, events } = resolveGuardrail(guardrail);
  assert.equal(state.mode.track, "RECOVERY");
  assert.equal(state.profile.activeOverdueAmount, 0);
  assert.deepEqual(
    events.map((e) => e.name),
    ["guardrail_resolved", "triage_routed"]
  );
});

test("track-scoped mutations no-op safely in incompatible tracks", () => {
  const genesis = createInitialMachineState(PRESET_PROFILES[2]);
  assert.equal(genesis.mode.track, "GENESIS");
  assert.equal(setTargetUtilization(genesis, 15).events.length, 0);
  assert.equal(toggleDisputeReason(genesis, "WRONG_DPD").events.length, 0);

  const { state: nextGenesis, events } = toggleGenesisStep(
    genesis,
    "zero-inquiries"
  );
  assert.equal(nextGenesis.mode.track, "GENESIS");
  assert.equal(nextGenesis.mode.committedStepIds.includes("zero-inquiries"), true);
  assert.equal(events[0]?.name, "genesis_step_toggled");
});

test("plan selections survive OPTIMIZE <-> RECOVERY profile edits", () => {
  const init = createInitialMachineState(PRESET_PROFILES[0]);
  const { state: withUtil } = setTargetUtilization(init, 5);
  const { state: recovery } = patchProfile(withUtil, { score: 670 });
  assert.equal(recovery.mode.track, "RECOVERY");
  if (recovery.mode.track === "RECOVERY") {
    assert.equal(recovery.mode.plan.targetUtilizationPct, 5);
  }
});
