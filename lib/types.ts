// ---------------------------------------------------------------------------
// Request taxonomy — aligned with Vomela "Rules of Engagement - Hiring" (Mar 2026)
// ---------------------------------------------------------------------------

export type RequestType =
  | "direct_labor_backfill" // e.g. Press Operator backfill — Plant Manager owns
  | "sga_backfill" // e.g. Project Manager backfill — Senior Leader → Segment President
  | "growth_net_new"; // e.g. Sales Consultant — Functional Leader → CRO → CEO

export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  direct_labor_backfill: "Direct Labor Backfill",
  sga_backfill: "SG&A Backfill",
  growth_net_new: "Growth / Net New",
};

export const REQUEST_TYPE_DESCRIPTIONS: Record<RequestType, string> = {
  direct_labor_backfill:
    "Production / plant role backfill (e.g. Press Operator). Approved at the site by the Plant Manager.",
  sga_backfill:
    "Salaried support role backfill (e.g. Project Manager). Routed through senior leadership and Segment President.",
  growth_net_new:
    "New position that grows headcount (e.g. Sales Consultant). Requires CRO and CEO approval; consider labor-neutral alternatives first.",
};

// ---------------------------------------------------------------------------
// Approval stages
// ---------------------------------------------------------------------------

export type ApprovalStage =
  | "plant_manager"
  | "hr_partner"
  | "senior_leader"
  | "segment_president"
  | "talent_acquisition"
  | "functional_leader"
  | "cro"
  | "ceo";

export const STAGE_LABELS: Record<ApprovalStage, string> = {
  plant_manager: "Plant Manager",
  hr_partner: "HR Partner",
  senior_leader: "Senior Leader",
  segment_president: "Segment President",
  talent_acquisition: "Talent Acquisition",
  functional_leader: "Functional Leader",
  cro: "CRO",
  ceo: "CEO",
};

export const STAGE_ORDER_BY_TYPE: Record<RequestType, ApprovalStage[]> = {
  direct_labor_backfill: ["plant_manager", "hr_partner"],
  // Talent Acquisition was previously the final approver on SG&A backfills.
  // As of June 2026 they are informed (not approving) — see TA_PARTNERS +
  // Notification fan-out in lib/store.ts (triggered on Segment President
  // approval). The talent_acquisition ApprovalStage enum value is retained
  // for backward-compatibility with any legacy localStorage data that may
  // still carry status === "pending_talent_acquisition".
  sga_backfill: ["senior_leader", "hr_partner", "segment_president"],
  growth_net_new: ["functional_leader", "hr_partner", "cro", "ceo"],
};

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export type RequestStatus =
  | "pending_plant_manager"
  | "pending_hr_partner"
  | "pending_senior_leader"
  | "pending_segment_president"
  | "pending_talent_acquisition"
  | "pending_functional_leader"
  | "pending_cro"
  | "pending_ceo"
  | "approved"
  | "rejected";

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending_plant_manager: "Pending Plant Manager",
  pending_hr_partner: "Pending HR Partner",
  pending_senior_leader: "Pending Senior Leader",
  pending_segment_president: "Pending Segment President",
  pending_talent_acquisition: "Pending Talent Acquisition",
  pending_functional_leader: "Pending Functional Leader",
  pending_cro: "Pending CRO",
  pending_ceo: "Pending CEO",
  approved: "Approved",
  rejected: "Rejected",
};

export function pendingStatusFor(stage: ApprovalStage): RequestStatus {
  return `pending_${stage}` as RequestStatus;
}

export function stageForStatus(status: RequestStatus): ApprovalStage | null {
  if (status === "approved" || status === "rejected") return null;
  return status.replace("pending_", "") as ApprovalStage;
}

export function initialStatus(type: RequestType): RequestStatus {
  return pendingStatusFor(STAGE_ORDER_BY_TYPE[type][0]);
}

export function nextStatus(
  type: RequestType,
  currentStage: ApprovalStage,
): RequestStatus {
  const order = STAGE_ORDER_BY_TYPE[type];
  const idx = order.indexOf(currentStage);
  if (idx < 0 || idx === order.length - 1) return "approved";
  return pendingStatusFor(order[idx + 1]);
}

// ---------------------------------------------------------------------------
// Departure (backfills) — Slide 7 & 8
// ---------------------------------------------------------------------------

export type DepartureReason =
  | "relocation"
  | "higher_wage"
  | "career_change"
  | "performance"
  | "retirement"
  | "involuntary"
  | "other";

export const DEPARTURE_REASON_LABELS: Record<DepartureReason, string> = {
  relocation: "Relocation",
  higher_wage: "Offered equivalent role at higher wage",
  career_change: "Career change",
  performance: "Performance / termination",
  retirement: "Retirement",
  involuntary: "Reduction in force",
  other: "Other",
};

export type DepartureInfo = {
  departingEmployee: string;
  reason: DepartureReason;
  trendNote?: string; // is this part of a broader trend?
};

// ---------------------------------------------------------------------------
// Decision tree — Slide 9
// ---------------------------------------------------------------------------

export type YesNo = "yes" | "no";

export type DecisionTreeAnswers = {
  businessNeed: YesNo; // Does the role directly support a critical business objective?
  strategicAlignment: YesNo; // Aligns with org priorities and future goals?
  alternativesConsidered?: YesNo; // restructure / technology — only if strategicAlignment = no
  budgetAvailable: YesNo;
  workloadImpact: YesNo; // If left vacant, will it negatively impact customer?
  internalCandidate?: YesNo; // Only relevant if workloadImpact = yes
  internalCandidateDetails?: string; // Optional name + title, only when internalCandidate = yes
  skillsRequired: YesNo; // Updated skills to meet evolving needs?
  employeeImpact: YesNo; // morale, quality, engagement
  executiveApproval: YesNo; // final gate
  notes?: string;
};

export type DecisionOutcome =
  | "consider_backfilling" // green
  | "consider_alternatives" // pink
  | "consider_not_backfilling" // yellow
  | "do_not_backfill"; // red

export const OUTCOME_LABELS: Record<DecisionOutcome, string> = {
  consider_backfilling: "Consider backfilling",
  consider_alternatives: "Consider alternatives",
  consider_not_backfilling: "Consider not backfilling",
  do_not_backfill: "Do not backfill",
};

export function evaluateDecisionTree(
  a: DecisionTreeAnswers,
): DecisionOutcome {
  // Final executive gate is hard rule (red) per slide 9.
  if (a.executiveApproval === "no") return "do_not_backfill";
  // Business need failure = "Consider not backfilling" (yellow).
  if (a.businessNeed === "no") return "consider_not_backfilling";
  // Strategic / budget gaps without acknowledged alternatives = pink.
  if (
    (a.strategicAlignment === "no" && a.alternativesConsidered !== "yes") ||
    a.budgetAvailable === "no"
  )
    return "consider_alternatives";
  // Workload+internal-candidate path → still acceptable per PDF green box.
  return "consider_backfilling";
}

// ---------------------------------------------------------------------------
// Growth / Net New — Slide 10
// ---------------------------------------------------------------------------

export type LaborNeutralInfo = {
  considered: YesNo;
  reasonNotPursued?: string; // required if considered=yes but not pursued, or considered=no
};

// ---------------------------------------------------------------------------
// HR-approval triggers — Slide 11
// ---------------------------------------------------------------------------

export type HrApprovalTrigger =
  | "non_standard_wage"
  | "bonus"
  | "flsa_or_title_change"
  | "third_party_search"
  | "independent_contractor"
  | "confidential_search";

export const HR_TRIGGER_LABELS: Record<HrApprovalTrigger, string> = {
  non_standard_wage: "Non-standard wage",
  bonus: "Sign-on or guaranteed bonus",
  flsa_or_title_change: "FLSA reclassification or non-standard title",
  third_party_search: "3rd-party search firm",
  independent_contractor: "Independent contractor",
  confidential_search: "Confidential / non-public posting",
};

// ---------------------------------------------------------------------------
// Out-of-process — Slide 11 (lower section)
// ---------------------------------------------------------------------------

export type OutOfProcessType =
  | "reclassification"
  | "temp_conversion"
  | "restructuring"
  | "opportunistic";

export const OUT_OF_PROCESS_LABELS: Record<OutOfProcessType, string> = {
  reclassification: "Job reclassification",
  temp_conversion: "Temporary employee conversion",
  restructuring: "Restructuring",
  opportunistic: "Opportunistic hire",
};

export type OutOfProcessRequest = {
  id: string;
  type: OutOfProcessType;
  manager: string;
  department: string;
  subject: string; // employee name or role title
  context: string;
  status: "pending_hr_review" | "approved" | "rejected";
  createdAt: string;
  reviewer?: string;
  reviewNote?: string;
  reviewedAt?: string;
};

// ---------------------------------------------------------------------------
// Approval action + main request type
// ---------------------------------------------------------------------------

export type ApprovalAction = {
  stage: ApprovalStage;
  approver: string;
  decision: "approved" | "rejected";
  note?: string;
  timestamp: string;
};

// ---------------------------------------------------------------------------
// Talent Acquisition — notification recipients (TA is informed, not approving,
// on SG&A backfill final approval as of June 2026).
// ---------------------------------------------------------------------------

export type TalentAcquisitionPartner = {
  id: string;
  name: string;
  email: string;
};

export const TA_PARTNERS: readonly TalentAcquisitionPartner[] = [
  {
    id: "rachel.brown",
    name: "Rachel Brown",
    email: "Rachel.Brown@vomela.com",
  },
  {
    id: "suzie.lalich",
    name: "Suzie Lalich",
    email: "Suzie.Lalich@vomela.com",
  },
] as const;

// ---------------------------------------------------------------------------
// IT — notified on FINAL approval of every request type (Direct Labor, SG&A,
// Growth / Net New). Provisioning context: laptop / accounts / accesses.
// Placeholder entry today (a shared IT distribution list); swap to named
// individuals or a real ops alias by editing IT_PARTNERS.
// ---------------------------------------------------------------------------

export type ItPartner = {
  id: string;
  name: string;
  email: string;
};

export const IT_PARTNERS: readonly ItPartner[] = [
  {
    id: "it.ops",
    name: "IT Ops",
    email: "it-ops@vomela.com",
  },
] as const;

// ---------------------------------------------------------------------------
// Notifications — in-tool delivery layer (no email / no auth on this
// prototype). Two fan-out events:
//
//   • SG&A backfill final approval (Segment President)  → TA_PARTNERS
//       kind: "sga_final_approval"   (sourcing context — open requisition)
//   • ANY request type's final approval                 → IT_PARTNERS
//       kind: "it_final_approval"    (provisioning — laptop / accounts)
//
// Persisted in localStorage alongside the request store; cleared by the
// "Reset demo data" button.
// ---------------------------------------------------------------------------

export type NotificationKind = "sga_final_approval" | "it_final_approval";

export type Notification = {
  id: string;
  kind: NotificationKind;
  requestId: string;
  // For "sga_final_approval" → matches TA_PARTNERS.id.
  // For "it_final_approval" → matches IT_PARTNERS.id.
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  dismissed: boolean;
};

// ---------------------------------------------------------------------------
// Bonus — optional addition to comp band. Tagged union so we can't end up in
// the ambiguous "both percent and flat are set" state. value === 0 is treated
// as "no bonus" at the form layer; on the request, presence of the field
// implies a non-zero bonus (form is responsible for omitting at value === 0).
// ---------------------------------------------------------------------------

export type BonusMode = "percent" | "flat";

export type Bonus = {
  mode: BonusMode;
  value: number; // % when mode==="percent" (e.g. 15 = 15%); USD when mode==="flat"
};

export type EmploymentType = "full_time" | "part_time" | "contract";
export type Urgency = "low" | "medium" | "high";

export type HeadcountRequest = {
  id: string;
  requestType: RequestType;
  roleTitle: string;
  department: string;
  // Routing inputs (resolved to a specific approver in lib/routing.ts):
  plant?: string; // plant id — set for direct_labor_backfill; resolves the Plant Manager and (via plant→segment rollup) the HR Partner
  segment?: string; // segment id — set for sga_backfill + growth_net_new; resolves HR Partner + Segment President
  manager: string;
  justification: string;
  employmentType: EmploymentType;
  level: string;
  salaryMin: number;
  salaryMax: number;
  bonus?: Bonus;
  startDate: string;
  urgency: Urgency;
  status: RequestStatus;
  createdAt: string;
  history: ApprovalAction[];

  // Type-specific extensions
  departure?: DepartureInfo; // backfills only
  laborNeutral?: LaborNeutralInfo; // growth_net_new only
  decisionTree?: DecisionTreeAnswers; // sga_backfill + growth_net_new
  decisionOutcome?: DecisionOutcome;
  hrTriggers?: HrApprovalTrigger[];
  overrideJustification?: string; // required if outcome != consider_backfilling
};
