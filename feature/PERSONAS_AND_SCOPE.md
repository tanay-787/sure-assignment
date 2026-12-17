# Personas & Scope Boundary

---

## The Boundary Line: "Current & Solvent" vs. "Active Distress"

| Category | Status | Why |
| :--- | :--- | :--- |
| **Track 1: Optimize & Unlock (`~680–775`)** | ✅ **In Scope (Primary ICP)** | Current on payments, held back by fixable levers (card utilization, statement-date timing, hard inquiry stacking, minor errors). Fast 30–90 day upside that unlocks Sure's home loan repricing / BT savings. |
| **Track 2: Build From Zero (`No Score Found`)** | ✅ **In Scope (Cold-Start)** | Thin-file / new-to-credit users with 0 credit lines. Needs a 90–180 day Credit Genesis roadmap (FD-backed secured card, <10% rule, autopay) instead of a dead-end empty state. |
| **Track 3: Stabilized Recovery & Dispute (`~600–680`)** | ✅ **In Scope (Guardrailed)** | Past `DPD`, co-applicant drag, or bureau inaccuracies—now current on EMIs. Needs honest 6–12 month streak expectations + formal bureau dispute tooling. |
| **Active Defaults (`Current DPD > 0` / `90+ DPD`) & Severe Over-Leverage (`FOIR > 65%`)** | ⛔ **Out of Scope** | Score is a symptom of a cashflow/solvency problem. Utilization tips cannot help if minimum obligations aren't being met; requires debt restructuring, not a score coach. |
| **Unresolved `"Settled"` / Written-Off Tags** | ⛔ **Out of Scope** | `"Settled"` status depresses bureau scores for years regardless of card habits until converted to `"Closed"` via balance clearance/NOC. |
| **Under-18 / No PAN / "Instant Repair" Seekers** | ⛔ **Out of Scope** | Legal credit eligibility gate + legitimate bureau cycles require 30–45+ days minimum. |

---

## Detailed Personas

### 1. Primary ICP — "The Near-Prime Overpayer" (`Score ~680–765`)
- **Profile:** Salaried or established self-employed, 1–3 credit cards, often carrying an active home/auto loan. Cashflow-positive.
- **Bottleneck:** High reported utilization (`40–80%`), paying on the *due date* instead of before *statement generation date*, or 2–3 recent inquiries.
- **Goal:** Reach `790–800+` in 30–90 days to qualify for lower home loan spreads or prime credit cards.

### 2. Cold-Start Persona — "New-to-Credit / Thin File" (`No Score Found`)
- **Profile:** First-jobber, student, or UPI/debit-only user with zero credit lines.
- **Bottleneck:** No bureau history exists to score.
- **Goal:** Establish a first bureau score (`730–750+`) safely within 90–180 days without rejection-driven hard inquiries.

### 3. Recovery Persona — "Stabilized Past-Hit / Bureau Error" (`Score ~600–680`)
- **Profile:** Recovered from a temporary cash crunch (now paying on time), harmed by a guarantor loan, or carrying a reporting discrepancy.
- **Bottleneck:** Historical `DPD` decay takes time; inaccurate records require formal disputes.
- **Goal:** Clear any disputable errors immediately and sustain a clean repayment streak without taking toxic shortcuts.

---

## Out-of-Scope Behavior: The "Step-0 Guardrail"
Users who cross the boundary (e.g., flag an **active overdue EMI** or **unresolved `"Settled"` loan**) must **not** be shown fake `+35 pts` sliders or generic card advice.

Instead, the product triggers an explicit **Step-0 Guardrail**:
1. Explain *why* optimization sliders are paused (active delinquency overrides utilization/inquiry gains).
2. Surface the **single prerequisite action**: clear the overdue ₹ amount (or pay the settlement gap for a `"Closed"` NOC).
3. Invite them back once current to unlock their 90-day recovery plan.
