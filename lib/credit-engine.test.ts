import assert from "node:assert/strict";
import test from "node:test";
import {
  assessProfile,
  computePaydownPlan,
  evaluateLoanSavings,
  getNextRbiCutoff,
  PRESET_PROFILES,
  projectScore,
  validateProfile,
} from "./credit-engine.ts";

test("getNextRbiCutoff returns 9, 16, 23, or month-end and rolls to next month", () => {
  assert.equal(getNextRbiCutoff(new Date(2026, 11, 17)).getDate(), 23);
  assert.equal(getNextRbiCutoff(new Date(2026, 11, 25)).getDate(), 31);
  const febRoll = getNextRbiCutoff(new Date(2026, 1, 28));
  assert.equal(febRoll.getMonth(), 1);
  assert.equal(febRoll.getDate(), 28);
});

test("assessProfile routes each preset to its expected stage", () => {
  assert.equal(assessProfile(PRESET_PROFILES[0]).stage, "OPTIMIZE");
  assert.equal(assessProfile(PRESET_PROFILES[1]).stage, "RECOVER");
  assert.equal(assessProfile(PRESET_PROFILES[2]).stage, "STARTER");
  assert.equal(assessProfile(PRESET_PROFILES[3]).stage, "GUARDRAIL");
});

test("computePaydownPlan calculates exact prepay amount and flags 0% dormancy", () => {
  const borrower = PRESET_PROFILES[0];
  const plan9 = computePaydownPlan(borrower, 9, new Date(2026, 11, 17));
  assert.equal(plan9.targetBalance, 18000);
  assert.equal(plan9.amountToPay, 106000);
  assert.equal(plan9.warning, null);

  const plan0 = computePaydownPlan(borrower, 0, new Date(2026, 11, 17));
  assert.ok(plan0.warning !== null);
});

test("guardrail stage freezes score projection at current score", () => {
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
      starterStepIds: [],
    },
    "GUARDRAIL"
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

test("validateProfile flags correlated contradictions across inputs", () => {
  for (const preset of PRESET_PROFILES) {
    assert.equal(validateProfile(preset).length, 0);
  }

  const spendOverLimit = validateProfile({
    ...PRESET_PROFILES[0],
    cardLimit: 100000,
    cardSpend: 140000,
  });
  assert.equal(spendOverLimit.some((w) => w.field === "cardSpend"), true);

  const noScoreWithLoan = validateProfile({
    ...PRESET_PROFILES[2],
    hasHomeLoan: true,
    loanPrincipal: 2500000,
  });
  assert.equal(noScoreWithLoan.some((w) => w.field === "hasScore"), true);

  const highScoreOverdue = validateProfile({
    ...PRESET_PROFILES[0],
    score: 790,
    activeOverdueAmount: 5000,
  });
  assert.equal(
    highScoreOverdue.some((w) => w.field === "activeOverdueAmount"),
    true
  );
});
