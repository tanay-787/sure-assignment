import assert from "node:assert/strict";
import test from "node:test";
import {
  computePaydownPlan,
  evaluateLoanSavings,
  getNextRbiCutoff,
  PRESET_PROFILES,
  projectScore,
  triageProfile,
} from "./credit-engine.ts";

test("getNextRbiCutoff returns 9, 16, 23, or month-end and rolls to next month", () => {
  assert.equal(getNextRbiCutoff(new Date(2026, 11, 17)).getDate(), 23);
  assert.equal(getNextRbiCutoff(new Date(2026, 11, 25)).getDate(), 31);
  const febRoll = getNextRbiCutoff(new Date(2026, 1, 28));
  assert.equal(febRoll.getMonth(), 1);
  assert.equal(febRoll.getDate(), 28);
});

test("triageProfile routes each preset to its expected track", () => {
  assert.equal(triageProfile(PRESET_PROFILES[0]).track, "OPTIMIZE");
  assert.equal(triageProfile(PRESET_PROFILES[1]).track, "RECOVER");
  assert.equal(triageProfile(PRESET_PROFILES[2]).track, "ESTABLISH");
  assert.equal(triageProfile(PRESET_PROFILES[3]).track, "STABILIZE");
});

test("computePaydownPlan calculates exact prepay amount and flags 0% dormancy", () => {
  const borrower = PRESET_PROFILES[0]; // 200k limit, 124k spend
  const plan9 = computePaydownPlan(borrower, 9, new Date(2026, 11, 17));
  assert.equal(plan9.targetBalance, 18000);
  assert.equal(plan9.amountToPay, 106000);
  assert.equal(plan9.warning, null);

  const plan0 = computePaydownPlan(borrower, 0, new Date(2026, 11, 17));
  assert.ok(plan0.warning !== null);
});

test("guardrail track freezes score projection at current score", () => {
  const overdue = PRESET_PROFILES[3];
  const proj = projectScore(
    overdue,
    {
      targetUtilizationPct: 9,
      commitUtilization: true,
      disputeReasons: ["WRONG_DPD"],
      commitDispute: true,
      commitInquiryFreeze: true,
      commitKeepOldestCard: true,
      genesisStepIds: [],
    },
    "STABILIZE"
  );
  assert.equal(proj.minGain, 0);
  assert.equal(proj.maxGain, 0);
});

test("evaluateLoanSavings unlocks lower rate tier and positive interest savings", () => {
  const borrower = PRESET_PROFILES[0];
  const savings = evaluateLoanSavings(borrower, 805);
  assert.ok(savings !== null);
  assert.equal(savings.unlocked, true);
  assert.ok(savings.unlockedRate < borrower.loanRate);
  assert.ok(savings.lifetimeInterestSaved > 100000);
});
