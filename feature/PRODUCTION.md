# Production Architecture & Data Model

This assignment runs intentionally as a zero-friction, client-side simulator (no auth walls, cold starts, or fake persistence) so anyone can evaluate all four credit stages (`GUARDRAIL`, `STARTER`, `RECOVER`, `OPTIMIZE`) immediately.

Below is the minimal architecture to take the same feature into production with real Indian bureau data.

---

## 1. What Stays Pure vs. What Moves Server-Side

- **Pure domain & state layers stay intact (`lib/credit/`, `lib/score/`):** The same deterministic rules run server-side on bureau sync (assessment, reminders, eligibility) and client-side for zero-latency interactive simulation (target utilization slider).
- **Bureau ingestion moves to the backend:** Replace manual presets with a one-time PAN + OTP bureau pull (CIBIL / Experian) or Account Aggregator sync so users never face a manual onboarding form before seeing value.

---

## 2. Core SQL Data Model (4 Tables)

### `credit_snapshots`
Immutable point-in-time bureau pulls so score trajectory is auditable across cycles.
- `id`, `user_id`
- `bureau` (`CIBIL | EXPERIAN | CRIF | EQUIFAX`)
- `score`, `pulled_at`
- `active_stage` (`GUARDRAIL | STARTER | RECOVER | OPTIMIZE`)

### `tradelines`
Per-account bureau rows linked to `snapshot_id`. Moving from the simulator's single aggregate card to `N` tradelines unlocks three production capabilities:
- `id`, `snapshot_id`, `issuer_name`
- `account_type` (`CREDIT_CARD | HOME_LOAN | LAP | AUTO | PERSONAL`)
- `ownership_type` (`INDIVIDUAL | JOINT | GUARANTOR`) — auto-detects `GUARANTOR_DRAG` without manual user guesswork.
- `account_status` (`ACTIVE | CLOSED | SETTLED | WRITTEN_OFF`) — distinguishes `SETTLED` (NOC + closure) from `WRITTEN_OFF` in `GUARDRAIL`, and catches closed loans still reporting balances.
- `rate_type` (`EBLR | MCLR | FIXED`), `interest_rate`, `conversion_fee_pct` — gates `buildRepricingEmailDraft` so spread-reduction requests only fire for eligible floating `EBLR` loans where savings beat conversion fees.
- `credit_limit`, `reported_balance`, `statement_day` — enables per-card utilization prioritization (paying down the card with the highest single-card spike first) and issuer-specific reporting lag awareness.
- `dpd_months_since_last` — weights recent vs. aged late payments in `RECOVER`.

### `action_plans`
Persisted user commitments from `ActionPlan`:
- `id`, `user_id`, `snapshot_id`
- `move_type` (`UTILIZATION_PAYDOWN | BUREAU_DISPUTE | INQUIRY_FREEZE | KEEP_OLDEST_CARD`)
- `target_value` (e.g. target utilization %)
- `status` (`PLANNED | COMPLETED | EXPIRED`)
- `dispute_reference_id`, `filed_at`, `due_at` — tracks RBI's statutory 30-day dispute resolution window (`21` days lender + `9` days bureau).

### `bureau_checkins`
Closes the feedback loop after subsequent RBI weekly reporting cutoffs (`9th`, `16th`, `23rd`, month-end):
- `id`, `snapshot_id`, `rbi_cutoff_date`
- `projected_min`, `projected_max`, `actual_score`
- Used to empirically calibrate `projectScore()` point-delta heuristics against real bureau refreshes.

---

## 3. Minimal Reminder Loop (2 Triggers)

1. **`statement_day - 3`:** Reminder with the exact advance payment amount needed to hit the user's target utilization before statement generation.
2. **`filed_at + 21d` / `+ 30d`:** Dispute escalation nudge referencing RBI's ₹100/day delay compensation if `dispute_reference_id` remains unresolved.

---

## 4. Analytics Sink Swap

`AnalyticsContext` already decouples event emission (`stage_assessed`, `utilization_simulated`, `action_committed`, `dispute_draft_copied`, `repricing_draft_copied`) and 4-step funnel derivation (`lib/analytics.ts`) from storage. In production, swapping the in-memory array for PostHog or Segment is a single-file change inside `AnalyticsContext` with zero component edits.
