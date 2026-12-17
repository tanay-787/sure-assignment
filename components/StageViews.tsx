"use client";

import { useScoreActions, useScoreState } from "@/context/ScoreContext";
import { formatInr, STARTER_STEPS } from "@/lib/credit-engine";

export function GuardrailView() {
  const { profile, creditStage } = useScoreState();
  const { resolveGuardrail } = useScoreActions();

  if (creditStage.stage !== "GUARDRAIL") return null;

  return (
    <section className="border-b border-zinc-800 py-8">
      <p className="font-mono text-xs uppercase tracking-widest text-rose-300">
        Prerequisite Steps
      </p>
      <h2 className="mt-1 text-xl font-semibold text-white">
        Two steps before score optimization can help
      </h2>

      <ol className="mt-5 space-y-4 border-l-2 border-rose-400/50 pl-5 text-sm">
        <li>
          <p className="font-medium text-zinc-100">
            1. Clear the overdue or settlement balance
          </p>
          <p className="mt-0.5 text-zinc-400">
            {creditStage.blocker === "OVERDUE"
              ? `Pay ${formatInr(profile.activeOverdueAmount)} directly to the lender and keep the payment receipt.`
              : 'Pay the remaining waived balance to convert "Settled" into a "Closed" status and collect a No Objection Certificate (NOC).'}
          </p>
        </li>
        <li>
          <p className="font-medium text-zinc-100">
            2. Wait for the next RBI reporting cycle (9th / 16th / 23rd / month-end)
          </p>
          <p className="mt-0.5 text-zinc-400">
            Once the lender reports zero overdue dues, your recovery plan
            unlocks cleanly.
          </p>
        </li>
      </ol>

      <button
        type="button"
        onClick={resolveGuardrail}
        className="mt-6 rounded-full border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 hover:border-lime-300 hover:text-lime-300"
      >
        Simulate after clearing overdue →
      </button>
    </section>
  );
}

export function StarterPlan() {
  const { creditStage } = useScoreState();
  const { toggleStarterStep } = useScoreActions();

  if (creditStage.stage !== "STARTER") return null;

  return (
    <section className="border-b border-zinc-800 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-sky-300">
            Starter · 90-Day Credit Foundation
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Three steps to build your first score
          </h2>
        </div>
        <span className="font-mono text-xs text-zinc-500">
          {creditStage.starterStepIds.length}/{STARTER_STEPS.length} committed
        </span>
      </div>

      <div className="mt-6 divide-y divide-zinc-800/80 border-t border-zinc-800/80">
        {STARTER_STEPS.map((step, index) => {
          const checked = creditStage.starterStepIds.includes(step.id);
          return (
            <label
              key={step.id}
              className="flex cursor-pointer items-start gap-3 py-5"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleStarterStep(step.id)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-lime-300"
              />
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-zinc-100">
                    {index + 1}. {step.title}
                  </span>
                  <span className="font-mono text-xs text-zinc-500">
                    {step.timeline}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {step.detail}
                </p>
              </div>
            </label>
          );
        })}
      </div>
    </section>
  );
}
