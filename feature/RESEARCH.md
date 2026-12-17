# Domain Research: Indian Credit Bureaus & RBI Rules (2025–2026)

---

## 1. How CIBIL / Bureau Scoring Actually Works
TransUnion CIBIL (300–900 scale) uses a proprietary algorithm and does not publish an exact mathematical formula. Industry consensus across Indian banks and bureau guidance breaks the drivers into four weighted buckets:

| Factor | Est. Weight | What Bureaus Actually Check | Product Implication |
| :--- | :---: | :--- | :--- |
| **Payment History** | **~30%** | On-time EMIs & card bills, `DPD` (Days Past Due), defaults, `"Settled"` vs `"Closed"` tags, guarantor/co-applicant exposure. | Single biggest lever. Active `DPD` or `"Settled"` overrides card hacks → triggers our Step-0 Guardrail. |
| **Credit Exposure / Utilization** | **~25%** | Credit card balance ÷ total credit limit across cards, plus overall active debt burden. | Fastest movable lever. Sweet spot is **1%–10%** (and `< 30%`). **0% every month hurts** by showing no active usage. |
| **Credit Mix & History Length** | **~25%** | Balance of **secured** (home/auto/FD-backed) vs **unsecured** (cards/personal) credit + age of oldest accounts. | Warn users against closing their oldest zero-fee card; guide thin-file users toward FD-backed secured cards. |
| **New Credit & Hard Inquiries** | **~20%** | Frequency of new loan/card applications (`hard pulls`). | Coach users to pause applications ("inquiry freeze") for 60–90 days while optimizing. |

### What Bureaus Explicitly Do *Not* Factor In
- Salary, income, or net worth
- Savings/bank balances or debit card usage
- Mutual funds / SIPs *(Note: `SureWay` SIP improves **LTV / down payment** when applying for a loan, not the CIBIL number directly)*
- Demographics (age, gender, address)

---

## 2. Fresh RBI Regulatory Shifts (2025–2026)

### A. Weekly Bureau Reporting Is Live (No Longer 30–45 Days!)
- **Jan 1, 2025** (*RBI/2024-25/60*): RBI shifted lenders from monthly reporting to **fortnightly (15-day)** reporting (15th and last day of the month, submitted within 7 calendar days).
- **July 1, 2026** (*RBI/DOR/2025-26/119*, issued Dec 4, 2025): RBI refined reporting reference dates to **four dates per month — the 9th, 16th, 23rd, and last day of each month** (plus full-file active/closed submissions by the 5th of the next month).
- **Why this changes our product:**
  - Paying down card utilization or closing an account reflects on bureau reports in **~7–14 days**, not 45–60 days.
  - Our feature can compute a live **"Next RBI Reporting Cutoff Countdown"** (next of `9th / 16th / 23rd / month-end`) so users know the exact date to pay down by.

### B. Strict 30-Day Dispute SLA + ₹100/Day Compensation
- Under RBI's consumer protection framework, lenders (**21 days**) and Credit Information Companies (**9 days**) have a combined **30 calendar days** to resolve a credit report dispute.
- Failure to resolve within 30 days makes the lender/CIC liable to pay **₹100 per day of delay** to the borrower.
- **Why this changes our product:**
  - Our Dispute Draft tool can embed a **30-day RBI SLA tracker** (`Day 1–21 Lender` / `Day 22–30 Bureau`) and cite the statutory **₹100/day** mandate.

---

## 3. Hidden Tactical Mechanics

1. **Statement Date vs. Due Date:**
   - Paying in full by the *due date* avoids interest, **not** high utilization.
   - Banks snapshot your balance on your **statement generation date** (and weekly cutoff dates). Paying down the excess **3–5 days before statement date** ensures low utilization (`1%–10%`) is reported.
2. **Avoid the "₹0 Utilization" Myth:**
   - Reporting ₹0 across all cards every month can look like dormant/unused credit. Leaving **1%–10%** on statement day and paying in full before due date builds stronger positive history.
3. **Limit Increase Math:**
   - Increasing a card limit (e.g., `₹1L → ₹2.5L` on a pre-approved offer with no hard pull) cuts utilization ratio on the exact same monthly spend.
4. **Co-Applicant / Guarantor Drag:**
   - Missed EMIs by a primary borrower on a joint/guaranteed loan hit the guarantor's credit score equally.
