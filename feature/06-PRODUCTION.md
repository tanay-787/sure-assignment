# Production Architecture & Data Model

This assignment runs intentionally as a zero-friction, client-side simulator (no auth walls, cold starts, or fake persistence) so anyone can evaluate all four credit stages (`GUARDRAIL`, `STARTER`, `RECOVER`, `OPTIMIZE`) immediately.

Below is the minimal architecture to take the same feature into production with real Indian bureau data.

---

## 1. What Stays Pure vs. What Moves Server-Side

- **Pure domain & state layers stay intact (`lib/credit/`, `lib/score/`):** The same deterministic rules run server-side on bureau sync (assessment, reminders, eligibility) and client-side for zero-latency interactive simulation (target utilization slider).
- **Bureau ingestion moves to the backend:** Replace manual presets with a one-time PAN + OTP bureau pull (CIBIL / Experian) or Account Aggregator sync so users never face a manual onboarding form before seeing value.

---

## 2. Core SQL Data Model

### `credit_snapshots`
Immutable point-in-time bureau pulls so score trajectory is auditable across cycles.

```sql
-- One row per bureau credit report pull (immutable snapshot used to track score trajectory across cycles).
CREATE TABLE credit_snapshots (
  id           UUID PRIMARY KEY,
  user_id      UUID NOT NULL,
  bureau       TEXT NOT NULL CHECK (bureau IN ('CIBIL', 'EXPERIAN', 'CRIF', 'EQUIFAX')),
  score        SMALLINT CHECK (score BETWEEN 300 AND 900), -- NULL for thin-file / STARTER users
  active_stage TEXT NOT NULL CHECK (active_stage IN ('GUARDRAIL', 'STARTER', 'RECOVER', 'OPTIMIZE')),
  pulled_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_credit_snapshots_user_pulled
  ON credit_snapshots (user_id, pulled_at DESC); -- Latest snapshot + score trajectory
```

### `credit_accounts`
Individual credit accounts (cards or loans) on the user's bureau report—known as "tradelines" in bureau terminology—replacing the simulator's single aggregate card and loan fields.

```sql
-- One row per credit card or loan reported on the snapshot (called a "tradeline" by credit bureaus).
CREATE TABLE credit_accounts (
  id                    UUID PRIMARY KEY,
  snapshot_id           UUID NOT NULL REFERENCES credit_snapshots(id) ON DELETE CASCADE,
  issuer_name           TEXT NOT NULL, -- Accounts for bank-specific lag around RBI weekly cutoffs
  account_type          TEXT NOT NULL CHECK (account_type IN ('CREDIT_CARD', 'HOME_LOAN', 'LAP', 'AUTO', 'PERSONAL')),
  ownership_type        TEXT NOT NULL CHECK (ownership_type IN ('INDIVIDUAL', 'JOINT', 'GUARANTOR')), -- Auto-detects GUARANTOR_DRAG without user guesswork
  account_status        TEXT NOT NULL CHECK (account_status IN ('ACTIVE', 'CLOSED', 'SETTLED', 'WRITTEN_OFF')), -- Separates SETTLED (NOC path) from WRITTEN_OFF in GUARDRAIL
  rate_type             TEXT CHECK (rate_type IN ('EBLR', 'MCLR', 'FIXED')), -- Gates repricing eligibility: RBI spread reset applies cleanly to floating EBLR loans
  interest_rate         NUMERIC(5,2),
  conversion_fee_pct    NUMERIC(4,2), -- Lets the engine compute net savings after bank repricing fee
  credit_limit          INTEGER,      -- Enables per-card utilization prioritization (pay highest spike first)
  reported_balance      INTEGER NOT NULL DEFAULT 0,
  statement_day         SMALLINT CHECK (statement_day BETWEEN 1 AND 28),
  dpd_months_since_last SMALLINT      -- Weights recent vs. aged late payments in RECOVER
);

CREATE INDEX idx_credit_accounts_snapshot_status
  ON credit_accounts (snapshot_id, account_status); -- Load snapshot accounts & filter ACTIVE / SETTLED
```

### `action_plans`
Persisted user commitments from `ActionPlan` alongside statutory RBI dispute tracking.

```sql
-- One row per committed move in the user's plan (utilization target, dispute ticket, inquiry freeze, or card retention).
CREATE TABLE action_plans (
  id                   UUID PRIMARY KEY,
  user_id              UUID NOT NULL,
  snapshot_id          UUID NOT NULL REFERENCES credit_snapshots(id) ON DELETE CASCADE,
  move_type            TEXT NOT NULL CHECK (move_type IN ('UTILIZATION_PAYDOWN', 'BUREAU_DISPUTE', 'INQUIRY_FREEZE', 'KEEP_OLDEST_CARD')),
  target_value         SMALLINT, -- e.g. target utilization %
  status               TEXT NOT NULL CHECK (status IN ('PLANNED', 'COMPLETED', 'EXPIRED')),
  dispute_reference_id TEXT,     -- Bureau control/ticket ID required to enforce RBI's 30-day SLA
  filed_at             TIMESTAMPTZ,
  due_at               TIMESTAMPTZ -- statement_day - 3 for paydown, or filed_at + 30d for disputes
);

CREATE INDEX idx_action_plans_user_status_due
  ON action_plans (user_id, status, due_at); -- Active plan queries & scheduled reminder worker
```

### `bureau_checkins`
Closes the feedback loop after RBI weekly reporting cutoffs (`9th`, `16th`, `23rd`, month-end).

```sql
-- One row per post-action bureau refresh check-in, comparing predicted vs. actual score after an RBI cutoff.
CREATE TABLE bureau_checkins (
  id              UUID PRIMARY KEY,
  snapshot_id     UUID NOT NULL REFERENCES credit_snapshots(id) ON DELETE CASCADE,
  rbi_cutoff_date DATE NOT NULL,
  projected_min   SMALLINT NOT NULL,
  projected_max   SMALLINT NOT NULL,
  actual_score    SMALLINT -- Compared against [projected_min, projected_max] to calibrate projectScore() heuristics
);

CREATE INDEX idx_bureau_checkins_snapshot_cutoff
  ON bureau_checkins (snapshot_id, rbi_cutoff_date DESC); -- Check-ins & prediction calibration by cutoff
```

---

## 3. Minimal Reminder Loop (2 Triggers)

1. **`statement_day - 3`:** Reminder with the exact advance payment amount needed to hit the user's target utilization before statement generation.
2. **`filed_at + 21d` / `+ 30d`:** Dispute escalation nudge referencing RBI's ₹100/day delay compensation if `dispute_reference_id` remains unresolved.

---

## 4. Analytics Sink Swap

`AnalyticsContext` already decouples event emission (`stage_assessed`, `utilization_simulated`, `action_committed`, `dispute_draft_copied`, `repricing_draft_copied`) and 4-step funnel derivation (`lib/analytics.ts`) from storage. In production, swapping the in-memory array for PostHog or Segment is a single-file change inside `AnalyticsContext` with zero component edits.
