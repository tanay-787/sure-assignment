# Sure — Score-to-Savings Engine

Interactive credit-score coaching and home-loan savings simulator built for Indian credit rules (RBI weekly reporting cutoffs and 30-day dispute SLAs).

- **Live Demo:** https://sure-assignment.vercel.app
- **Repository:** https://github.com/tanay-787/sure-assignment

---

## What It Does

Most credit tools show a static score gauge and generic tips (*"pay on time"*). This app models **cause-and-effect timing and rupee impact**:

1. **Stage-based coaching (`GUARDRAIL` · `STARTER` · `RECOVER` · `OPTIMIZE`):** Routes users based on what actually blocks them—active overdues/settled flags must be cleared before optimization; thin-file users get a secured-card starter path.
2. **Statement Date vs. Due Date:** Simulates an advance payment 3 days before statement generation so lower utilization is captured ahead of RBI's reporting reference dates (`9th`, `16th`, `23rd`, month-end).
3. **30-Day RBI Dispute SLA:** Generates dispute drafts for closed loans still marked active, wrong DPD tags, or guarantor drag—citing the 30-day statutory resolution window (`₹100/day` penalty).
4. **Score-to-Savings:** Translates projected score tiers (`760+`, `780+`, `800+`, `825+`) into monthly EMI delta and lifetime home-loan interest savings, plus a lender spread-repricing email draft.

---

## Architecture

- **`lib/credit/`** — Pure domain rules (`types.ts`, `presets.ts`, `format.ts`, `rbi-calendar.ts`, `assessment.ts`, `loans.ts`, `drafts.ts`).
- **`lib/score/`** — Pure finite state machine (`types.ts`, `stage.ts`, `transitions.ts`) using a discriminated union (`CreditStage`) where every transition returns `{ state, events }`.
- **`lib/analytics.ts`** — Event factory and 4-step funnel derivation (`assessed` -> `simulated` -> `committed` -> `nextStepTaken`).
- **`context/`** — `ScoreContext` (state + actions) and `AnalyticsContext` (in-memory event log + live drawer inspection).
- **`components/`** — `CreditCoach`, `DiagnosisHeader`, `ActionPlan`, `StageViews`, `PayoffSection`, `BureauBreakdown`, `ScenarioDrawer`, `AnalyticsDrawer`.

---

## Feature & Architecture Docs

Read in order:

1. [01-PROBLEM.md](feature/01-PROBLEM.md) — Problem framing and core thesis
2. [02-PERSONAS_AND_SCOPE.md](feature/02-PERSONAS_AND_SCOPE.md) — Target personas and scope boundaries
3. [03-RESEARCH.md](feature/03-RESEARCH.md) — RBI reporting rules, utilization research, and bureau weights
4. [04-DESIGN_SPEC.md](feature/04-DESIGN_SPEC.md) — Content-first UX and interaction design
5. [05-STATE_MACHINE.md](feature/05-STATE_MACHINE.md) — Discriminated-union state machine and Context split
6. [06-PRODUCTION.md](feature/06-PRODUCTION.md) — Production SQL schema (`credit_snapshots`, `credit_accounts`, `action_plans`, `bureau_checkins`), reminder loop, and analytics sink

---

## Local Development

```bash
pnpm install
pnpm dev
```

Verify types and lint:

```bash
pnpm exec tsc --noEmit
pnpm lint
```
