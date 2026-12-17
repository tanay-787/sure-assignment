"use client";

import { useScoreActions, useScoreState } from "@/context/ScoreContext";
import { ESTABLISH_STEPS, formatInr } from "@/lib/credit-engine";

export function GuardrailState() {
  const { profile, mode } = useScoreState();
  const { resolveGuardrail } = useScoreActions();

  if (mode.track !== "STABILIZE") return null;

  return (
    <section className="border-b border-zinc-800 py-8">
      <p className="font-mono text-xs uppercase tracking-widest text-rose-300">
        Stabilize · Prerequisite Before Optimization
      </p>
      <h2 className="mt-2 text-xl font-semibold text-white">
        Why we paused utilization sliders and point projections
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
        Payment history carries ~30% weight and overrides short-term card hacks.
        Promising &ldquo;+35 points in 14 days&rdquo; while an account is{" "}
        {mode.blocker === "OVERDUE"
          ? `${formatInr(profile.activeOverdueAmount)} overdue`
          : 'tagged as "Settled"'}
        {" "}would be misleading.
      </p>

      <ol className="mt-6 space-y-4 border-l-2 border-rose-400/50 pl-5 text-sm">
        <li>
          <p className="font-medium text-zinc-100">
            1. Clear the exact overdue / settlement gap
          </p>
          <p className="mt-0.5 text-zinc-400">
            {mode.blocker === "OVERDUE"
              ? `Pay ${formatInr(profile.activeOverdueAmount)} directly to the lender and keep the payment receipt.`
              : 'Pay the remaining waived balance to convert "Settled" into a "Closed" status and collect a No Objection Certificate (NOC).'}
          </p>
        </li>
        <li>
          <p className="font-medium text-zinc-100">
            2. Wait for the next weekly RBI bureau cycle (9th / 16th / 23rd / month-end)
          </p>
          <p className="mt-0.5 text-zinc-400">
            Once lenders report zero active overdue, return here to activate your
            6–12 month recovery sequence.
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

export function GenesisPlan() {
  const { mode } = useScoreState();
  const { toggleGenesisStep } = useScoreActions();

  if (mode.track !== "ESTABLISH") return null;

  return (
    <section className="border-b border-zinc-800 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-sky-300">
            Establish · 90-Day Starter Sequence
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Three steps to generate your first bureau score
          </h2>
        </div>
        <span className="font-mono text-xs text-zinc-500">
          {mode.committedStepIds.length}/{ESTABLISH_STEPS.length} committed
        </span>
      </div>

      <p className="mt-2 max-w-2xl text-sm text-zinc-400">
        Instead of a dead-end &ldquo;No Score Found&rdquo; screen, build one
        clean secured tradeline and avoid rejection-driven inquiries.
      </p>

      <div className="mt-6 divide-y divide-zinc-800/80 border-t border-zinc-800/80">
        {ESTABLISH_STEPS.map((step, index) => {
          const checked = mode.committedStepIds.includes(step.id);
          return (
            <label
              key={step.id}
              className="flex cursor-pointer items-start gap-4 py-5"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleGenesisStep(step.id)}
                className="mt-1 h-4 w-4 accent-lime-300"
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
