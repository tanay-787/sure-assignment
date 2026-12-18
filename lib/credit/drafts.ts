import { formatInr, formatShortDate } from "./format.ts";
import type {
  DisputeReason,
  LoanSavingsUnlock,
  ScoreProjection,
  UserCreditProfile,
} from "./types.ts";

export function buildDisputeDraft(
  reasons: DisputeReason[],
  today: Date,
  personName = "[Your Full Name]"
): string {
  const reasonLabels: Record<DisputeReason, string> = {
    CLOSED_STILL_OPEN:
      "An account that has been fully closed/paid off is still reflecting as 'Active' with an outstanding balance.",
    WRONG_DPD:
      "An erroneous late payment (DPD) marker appears on an account paid on time.",
    GUARANTOR_DRAG:
      "An overdue account linked only as co-applicant/guarantor requires verification and status separation.",
  };

  const bullets =
    reasons.length > 0
      ? reasons.map((r, i) => `${i + 1}. ${reasonLabels[r]}`).join("\n")
      : "1. [Specify inaccurate account / late payment entry from credit report]";

  const slaDeadline = new Date(today);
  slaDeadline.setDate(slaDeadline.getDate() + 30);

  return `Subject: Urgent Credit Information Report Dispute & Correction Request (RBI 30-Day SLA)

Dear Grievance Redressal Officer / Credit Bureau Team,

During a review of my Credit Information Report on ${formatShortDate(today)}, I identified the following discrepancy(ies):

${bullets}

Under RBI's Credit Information Reporting framework, lenders (21 days) and Credit Information Companies (9 days) have a combined statutory window of 30 calendar days to resolve this dispute (by ${formatShortDate(slaDeadline)}), failing which ₹100/day compensation applies.

Please verify with the reporting institution, rectify the record, and confirm once the updated data is reflected in the next weekly reporting cycle.

Attachments: Masked PAN, Credit Report Control Number, Loan Closure NOC / Payment Proof

Regards,
${personName}
[Registered Mobile]`;
}

export function buildRepricingEmailDraft(
  profile: UserCreditProfile,
  projection: ScoreProjection,
  savings: LoanSavingsUnlock
): string {
  return `Subject: Request for Home Loan Interest Spread Repricing — Improved Credit Profile

Dear ${profile.lenderName || "Home Loan"} Relationship Manager,

I hold an active home loan of ${formatInr(profile.loanPrincipal)} with ${profile.lenderName || "your bank"} at an effective rate of ${savings.currentRate}%.

My credit profile is projected to reach ${projection.minScore}–${projection.maxScore} (${savings.tierLabel}), with clean repayment discipline. Under current market rate grids for borrowers in this score bracket, prevailing rates are closer to ${savings.unlockedRate}%.

Under RBI guidelines permitting spread reduction for customer retention, I would like to request a review and repricing of my credit risk spread to bring my effective rate in line with current ${savings.tierLabel} offers.

Please share the applicable conversion fee and next steps to process this internally.

Regards,
${profile.personName || "[Your Full Name]"}
[Loan Account Number]`;
}
