# Sure — Score-to-Savings Engine

**Live Demo:** [sure-assignment.vercel.app](https://sure-assignment.vercel.app)

An interactive credit-coaching simulator built for Indian credit rules—connecting bureau reporting timing and dispute rights directly to ₹ home-loan savings instead of generic "pay on time" checklists.

## What It Does

1. **Classifies the user into 4 stages** (`GUARDRAIL`, `STARTER`, `RECOVER`, `OPTIMIZE`) so users with active overdues or thin files aren't given premature optimization advice.
2. **Models statement-date paydowns against RBI's weekly reporting cutoffs** (`9th`, `16th`, `23rd`, and month-end) rather than due dates.
3. **Tracks RBI's 30-day dispute SLA** (₹100/day penalty window) with ready-to-send dispute drafts for closed-loan or guarantor errors.
4. **Translates projected score ranges into ₹ savings**—showing estimated home-loan spread tiers, monthly EMI delta, and lifetime interest saved.
5. **Instruments the user funnel live** via an in-app Analytics drawer (`Assessed` → `Simulated` → `Committed` → `Next Step Taken`).

## Feature Docs (Read in Order)

1. [01-PROBLEM.md](feature/01-PROBLEM.md) — Core problem framing and why generic score advice fails
2. [02-PERSONAS_AND_SCOPE.md](feature/02-PERSONAS_AND_SCOPE.md) — Target personas, stage boundaries, and explicit non-goals
3. [03-RESEARCH.md](feature/03-RESEARCH.md) — Indian credit bureau mechanics, RBI reporting dates, and spread tiers
4. [04-DESIGN_SPEC.md](feature/04-DESIGN_SPEC.md) — Content-first UX decisions and progressive disclosure
5. [05-STATE_MACHINE.md](feature/05-STATE_MACHINE.md) — Discriminated-union state machine and Context architecture
6. [06-PRODUCTION.md](feature/06-PRODUCTION.md) — Production SQL schemas (`credit_snapshots`, `credit_accounts`, `action_plans`, `bureau_checkins`), reminders, and analytics sink swap

## Code Structure

- `lib/credit/` — Pure domain rules: RBI calendar & paydown math, stage assessment, score projection, loan amortization, validation, and email draft builders
- `lib/score/` — Pure finite state machine (`CreditStage` union + `{ state, events }` transitions)
- `lib/analytics.ts` — Event factory and 4-step funnel derivation
- `context/` — `ScoreContext` (split state/actions) and `AnalyticsContext`
- `components/` — `CreditCoach`, `DiagnosisHeader`, `ActionPlan`, `StageViews`, `PayoffSection`, `BureauBreakdown`, `ScenarioDrawer`, `AnalyticsDrawer`

## Run Locally

Built with Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS 4.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).
