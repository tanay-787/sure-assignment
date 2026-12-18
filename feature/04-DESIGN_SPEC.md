# Design Spec: Sure Score-to-Savings Engine

---

## 1. Core UX Flow (3 Sequential Moments)

### Moment 1: Context Switcher, Honest Verdict & Attribution
- **Controls:** Preset selector (*Overpaying Borrower 738*, *Card-Heavy 675*, *No Score Found*, *Active Overdue*) + inline editable profile inputs (`Score`, `Total Card Limit`, `Current Card Spend`, `Statement Day`, `Home Loan Principal & Rate`, `Recent Inquiries`, `Active Overdue / Settled flags`).
- **Triage Routing:**
  - **Step-0 Guardrail** (`activeOverdue || unresolvedSettled`): Halts optimization sliders, explains *why*, and shows the single prerequisite step (clear overdue ₹ / obtain `"Closed"` NOC).
  - **Track 2 — Credit Genesis** (`noScore`): Switches to the 90–180 day starter blueprint (FD-backed secured card, 1%–10% rule, autopay, zero blind pulls).
  - **Track 1 — Optimize & Unlock** (`score >= 680`, current) & **Track 3 — Stabilized Recovery** (`score < 680`, current): Opens the speed-ranked interactive plan.
- **4-Pillar Attribution Strip:** Visualizes the 4 CIBIL factor buckets (`Payment 30%`, `Utilization 25%`, `Mix & Age 25%`, `Inquiries 20%`) and highlights the #1 drag in plain English.

### Moment 2: Speed-Ranked Interactive Moves
Ordered strictly from **fastest impact** to **longest habit**:

1. **Move #1 — Pre-Statement Utilization Paydown *(7–14 days via weekly RBI cutoffs)***
   - Target utilization slider (`0%–60%`), visually marking **`1%–10%` optimal** and warning on `0%` dormancy or `>30%` penalty.
   - Live calendar math from `today`: computes **exact ₹ to prepay**, **statement prepay target date (3–5 days before statement day)**, and **next RBI weekly cutoff (`9th / 16th / 23rd / month-end`)**.
   - Action: Toggle commit into active plan.
2. **Move #2 — Bureau Error & Guarantor Audit *(7–30 days)***
   - Checkboxes for common discrepancies (*Closed loan still open*, *Wrong DPD tag*, *Co-applicant/guarantor drag*).
   - Expands into an inline **Dispute Email Draft** citing the **30-day RBI SLA (`21d lender + 9d bureau`) and ₹100/day delay compensation** + 1-click copy.
3. **Move #3 — Inquiry Freeze & Account Age Guard *(60–90+ days)***
   - Toggleable commitment to pause new unsecured applications for 90 days + explicit warning against closing the oldest zero-fee card.

*(In **Track 2: `No Score Found`**, Moment 2 renders the 3-step 90-day Genesis sequence: FD-backed secured card → 1%–10% recurring bill + autopay → 90-day zero-hard-pull discipline.)*

### Moment 3: Live Payoff, Dated Checkpoints & Artifacts
- **Projected Outcome Strip:** `Current Score → Projected Range` (directional, never fake exact integers), earliest refresh date (next RBI cutoff), and **Home Loan Spread Tier Unlocked + Estimated ₹ Lifetime Interest Saved** (comparing current ROI vs unlocked tier ROI).
- **Executable Off-Ramps:** 1-click copyable **Bank Spread Repricing Email** (when a borrower's projected score crosses a bank tier) + **Ask Sensei** pre-seeded prompt starters.
- **Dated Checkpoint Timeline:** Concrete check-in dates (pre-statement paydown date → next RBI cutoff → next score refresh) so users don't quit during waiting windows.
- **Product Engineer Telemetry Drawer (Secondary):** Discreet header toggle (`Telemetry`) logging live PostHog-style events (`triage_routed`, `guardrail_triggered`, `utilization_simulated`, `action_committed`, `artifact_copied`) + step conversion summary.

---

## 2. Deterministic Scoring & Financial Math Rules

1. **Directional Score Range (No Fake Precision):**
   - Score deltas are returned as `[minGain, maxGain]` ranges capped conservatively (`max 850–865` realistic ceiling), scaled by current headroom and factor weight.
   - Track 3 (`< 680` with past `DPD`) explicitly adds `6–12 mo` timeline messaging alongside any quick utilization gains.
2. **RBI Weekly Cutoff Date Engine:**
   - Given any local date, deterministically finds the next cutoff among `[9, 16, 23, lastDayOfMonth]` and the next pre-statement target date (`statementDay - 3`, rolling to next month if passed).
3. **Home Loan Savings Math (Real Amortization):**
   - Exact monthly EMI formula: $E = P \cdot r \cdot \frac{(1+r)^n}{(1+r)^n - 1}$, comparing `totalInterest(currentRate)` vs `totalInterest(unlockedRate)` over remaining tenure.
   - Maps score tiers (`<750`, `750–779`, `780–799`, `800–824`, `825+`) to realistic spread drops (grounded in the Indian bank rate grids we researched).

---

## 3. Clean Code & Persistence Architecture
- `lib/credit-engine.ts` — Pure, unit-testable domain logic (triage, RBI cutoff calculator, utilization paydown math, directional score delta, home loan EMI/interest delta, email draft generators).
- `lib/telemetry.ts` — Structured PostHog-style client event logger + funnel summary + `localStorage` persistence.
- `components/` — Modular, cleanly separated UI sections (`DiagnosisHeader`, `ActionPlan`, `GenesisPlan`, `GuardrailBanner`, `PayoffStrip`, `TelemetryDrawer`) with zero duplicated logic.
