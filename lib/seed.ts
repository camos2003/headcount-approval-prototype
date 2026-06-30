import { HeadcountRequest, Notification, OutOfProcessRequest } from "./types";

export const SEED_REQUESTS: HeadcountRequest[] = [
  // ── Direct Labor backfill (Press Operator, relocation) — Slide 7 ──
  {
    id: "HC-1042",
    requestType: "direct_labor_backfill",
    roleTitle: "Press Operator",
    department: "Production - St. Paul",
    plant: "stp",
    manager: "Priya Raman",
    justification:
      "Press cell is down to 3 of 4 operators on second shift. Backfill needed to keep current production schedule for top customer accounts.",
    employmentType: "full_time",
    level: "L2",
    salaryMin: 52000,
    salaryMax: 62000,
    startDate: "2026-05-15",
    urgency: "high",
    status: "pending_plant_manager",
    createdAt: "2026-04-25T14:20:00Z",
    history: [],
    departure: {
      departingEmployee: "Marcus T.",
      reason: "relocation",
      trendNote: "Isolated departure — spouse job relocation. Not a trend.",
    },
  },

  // ── SG&A backfill (Project Manager, higher wage offer) — Slide 8 ──
  {
    id: "HC-1041",
    requestType: "sga_backfill",
    roleTitle: "Project Manager",
    department: "Operations",
    segment: "corporate",
    manager: "Marcus Lee",
    justification:
      "Departing PM owned 4 active customer programs representing $2.1M in annual revenue. Without backfill, account managers would absorb scope they aren't trained for.",
    employmentType: "full_time",
    level: "L4",
    salaryMin: 95000,
    salaryMax: 115000,
    bonus: { mode: "percent", value: 15 },
    startDate: "2026-06-01",
    urgency: "high",
    status: "pending_segment_president",
    createdAt: "2026-04-18T09:11:00Z",
    history: [
      {
        stage: "senior_leader",
        approver: "Morgan Tate (Senior Leader)",
        decision: "approved",
        note: "Confirmed scope and complexity per job architecture. Backfill recommended.",
        timestamp: "2026-04-20T15:00:00Z",
      },
      {
        stage: "hr_partner",
        approver: "Jordan Reyes (HR Partner)",
        decision: "approved",
        note: "Comp band aligned to market and internal equity. No compression risk.",
        timestamp: "2026-04-22T10:00:00Z",
      },
    ],
    departure: {
      departingEmployee: "Jamie K.",
      reason: "higher_wage",
      trendNote:
        "Second PM departure to a competitor in 90 days. Need to revisit market comp for the role family.",
    },
    decisionTree: {
      businessNeed: "yes",
      strategicAlignment: "yes",
      budgetAvailable: "yes",
      workloadImpact: "yes",
      internalCandidate: "no",
      skillsRequired: "yes",
      employeeImpact: "yes",
      executiveApproval: "yes",
    },
    decisionOutcome: "consider_backfilling",
  },

  // ── Growth / Net New (Sales Consultant) — Slide 10 ──
  {
    id: "HC-1040",
    requestType: "growth_net_new",
    roleTitle: "Sales Consultant - Mid Market",
    department: "Sales",
    segment: "graphics",
    manager: "Sasha Klein",
    justification:
      "Mid-market segment has 2.3x quota capacity in pipeline coverage. Adding one consultant supports five-boulder revenue growth target for FY27.",
    employmentType: "full_time",
    level: "L4",
    salaryMin: 85000,
    salaryMax: 110000,
    startDate: "2026-07-01",
    urgency: "medium",
    status: "pending_cro",
    createdAt: "2026-04-12T11:00:00Z",
    history: [
      {
        stage: "functional_leader",
        approver: "Riley Brennan (Functional Leader)",
        decision: "approved",
        note: "Aligned with FY27 sales prioritization. Territory mapping complete.",
        timestamp: "2026-04-15T13:20:00Z",
      },
      {
        stage: "hr_partner",
        approver: "Jordan Reyes (HR Partner)",
        decision: "approved",
        note: "Comp structure consistent with sales career ladder.",
        timestamp: "2026-04-17T10:15:00Z",
      },
    ],
    laborNeutral: {
      considered: "yes",
      reasonNotPursued:
        "Reviewed open roles in adjacent segments; none have transferable mid-market relationships. No internal swap available.",
    },
    decisionTree: {
      businessNeed: "yes",
      strategicAlignment: "yes",
      budgetAvailable: "yes",
      workloadImpact: "yes",
      internalCandidate: "no",
      skillsRequired: "yes",
      employeeImpact: "yes",
      executiveApproval: "yes",
    },
    decisionOutcome: "consider_backfilling",
  },

  // ── SG&A backfill — rejected (Junior Designer, contractor-first) ──
  {
    id: "HC-1039",
    requestType: "sga_backfill",
    roleTitle: "Junior Graphic Designer",
    department: "Marketing",
    segment: "corporate",
    manager: "Noah Patel",
    justification:
      "Support brand refresh and event collateral output. Could potentially be absorbed by contractor pipeline.",
    employmentType: "full_time",
    level: "L2",
    salaryMin: 55000,
    salaryMax: 68000,
    startDate: "2026-06-15",
    urgency: "low",
    status: "rejected",
    createdAt: "2026-03-22T08:40:00Z",
    history: [
      {
        stage: "senior_leader",
        approver: "Morgan Tate (Senior Leader)",
        decision: "approved",
        note: "Within department allocation but flagging contractor-first review.",
        timestamp: "2026-03-24T11:00:00Z",
      },
      {
        stage: "hr_partner",
        approver: "Jordan Reyes (HR Partner)",
        decision: "rejected",
        note: "Decision tree flagged 'consider alternatives'. Pursue contractor pipeline first; revisit after brand refresh scope lands.",
        timestamp: "2026-03-27T15:30:00Z",
      },
    ],
    departure: {
      departingEmployee: "Lee R.",
      reason: "career_change",
    },
    decisionTree: {
      businessNeed: "yes",
      strategicAlignment: "no",
      alternativesConsidered: "no",
      budgetAvailable: "yes",
      workloadImpact: "no",
      skillsRequired: "no",
      employeeImpact: "no",
      executiveApproval: "no",
    },
    decisionOutcome: "consider_alternatives",
    overrideJustification:
      "Manager requested override for brand refresh timing. Did not clear senior leadership.",
  },

  // ── SG&A backfill — fully approved (TA informed via notification) ──
  // Demonstrates the post-June-2026 routing: Senior Leader → HR Partner →
  // Segment President (final). Talent Acquisition receives a Notification
  // instead of approving (see SEED_NOTIFICATIONS below).
  {
    id: "HC-1037",
    requestType: "sga_backfill",
    roleTitle: "Senior Account Manager",
    department: "Sales",
    segment: "graphics",
    manager: "Sasha Klein",
    justification:
      "Replacement for departing AM on the top-3 enterprise account. Pipeline coverage and customer-relationship continuity require backfill before the current quarter close.",
    employmentType: "full_time",
    level: "L4",
    salaryMin: 92000,
    salaryMax: 112000,
    bonus: { mode: "flat", value: 10000 },
    startDate: "2026-06-15",
    urgency: "high",
    status: "approved",
    createdAt: "2026-04-02T10:30:00Z",
    history: [
      {
        stage: "senior_leader",
        approver: "Morgan Tate (Senior Leader)",
        decision: "approved",
        note: "Confirmed account ownership and customer-continuity risk. Backfill warranted.",
        timestamp: "2026-04-04T13:45:00Z",
      },
      {
        stage: "hr_partner",
        approver: "Jordan Reyes (HR Partner)",
        decision: "approved",
        note: "Comp band aligned to sales career ladder. No internal equity concerns.",
        timestamp: "2026-04-07T09:30:00Z",
      },
      {
        stage: "segment_president",
        approver: "Casey Whitfield (Segment President)",
        decision: "approved",
        note: "Approved. TA notified to open the requisition.",
        timestamp: "2026-04-10T16:20:00Z",
      },
    ],
    departure: {
      departingEmployee: "Taylor M.",
      reason: "career_change",
    },
    decisionTree: {
      businessNeed: "yes",
      strategicAlignment: "yes",
      budgetAvailable: "yes",
      workloadImpact: "yes",
      internalCandidate: "no",
      skillsRequired: "yes",
      employeeImpact: "yes",
      executiveApproval: "yes",
    },
    decisionOutcome: "consider_backfilling",
  },

  // ── Direct Labor backfill — fully approved ──
  {
    id: "HC-1038",
    requestType: "direct_labor_backfill",
    roleTitle: "Bindery Operator",
    department: "Production - Phoenix",
    plant: "phx",
    manager: "Priya Raman",
    justification:
      "Backfill for retiring operator. Critical to maintain finishing throughput on long-run jobs.",
    employmentType: "full_time",
    level: "L2",
    salaryMin: 48000,
    salaryMax: 58000,
    startDate: "2026-05-20",
    urgency: "medium",
    status: "approved",
    createdAt: "2026-04-05T10:00:00Z",
    history: [
      {
        stage: "plant_manager",
        approver: "Pat Halverson (Plant Manager)",
        decision: "approved",
        note: "Retirement was planned. Posting cleared.",
        timestamp: "2026-04-07T09:30:00Z",
      },
      {
        stage: "hr_partner",
        approver: "Jordan Reyes (HR Partner)",
        decision: "approved",
        note: "Posted internally and externally. TA engaged.",
        timestamp: "2026-04-09T14:10:00Z",
      },
    ],
    departure: {
      departingEmployee: "Eddie S.",
      reason: "retirement",
    },
  },
];

export const SEED_OUT_OF_PROCESS: OutOfProcessRequest[] = [
  {
    id: "OOP-204",
    type: "temp_conversion",
    manager: "Marcus Lee",
    department: "Operations",
    subject: "Alex W. (temp via Aerotek, 7 mo.)",
    context:
      "Temp has been performing at the Coordinator II level for 7 months. Manager wants to convert to FTE. Comp gap: temp rate $28/hr → FTE band $58–68K base.",
    status: "pending_hr_review",
    createdAt: "2026-04-22T13:00:00Z",
  },
  {
    id: "OOP-203",
    type: "reclassification",
    manager: "Sasha Klein",
    department: "Sales",
    subject: "Inside Sales Rep → Sales Consultant",
    context:
      "Two ISRs have grown into full-cycle ownership of mid-market accounts. Reclass would update title, FLSA review, and bring comp band in line with peers.",
    status: "approved",
    createdAt: "2026-04-10T09:00:00Z",
    reviewer: "Jordan Reyes (HR Partner)",
    reviewNote:
      "FLSA review confirmed exempt eligibility. Internal equity reviewed. Approved.",
    reviewedAt: "2026-04-14T16:00:00Z",
  },
  {
    id: "OOP-202",
    type: "opportunistic",
    manager: "Devon Marsh (CRO)",
    department: "Sales",
    subject: "Director of Strategic Accounts (passive candidate)",
    context:
      "Strong passive candidate surfaced through CEO network. Not in current staffing plan; would require labor-neutral offset.",
    status: "pending_hr_review",
    createdAt: "2026-04-26T11:00:00Z",
  },
];

// ---------------------------------------------------------------------------
// Seed notifications — mirror the fan-outs that would have fired on past
// final approvals. Two recipient classes:
//   • TA  fires only on SG&A backfill final approval  (HC-1037)
//   • IT  fires on EVERY request type's final approval (HC-1037 + HC-1038)
// ---------------------------------------------------------------------------
export const SEED_NOTIFICATIONS: Notification[] = [
  // ── HC-1037 (SG&A — Senior Account Manager) — TA + IT both fire ──
  {
    id: "NTF-rachel.brown-HC-1037",
    kind: "sga_final_approval",
    requestId: "HC-1037",
    recipientId: "rachel.brown",
    recipientName: "Rachel Brown",
    recipientEmail: "Rachel.Brown@vomela.com",
    title: "SG&A backfill approved — Senior Account Manager",
    message:
      "Senior Account Manager (Sales) submitted by Sasha Klein cleared final approval. Open the requisition when ready.",
    createdAt: "2026-04-10T16:20:00Z",
    read: false,
    dismissed: false,
  },
  {
    id: "NTF-suzie.lalich-HC-1037",
    kind: "sga_final_approval",
    requestId: "HC-1037",
    recipientId: "suzie.lalich",
    recipientName: "Suzie Lalich",
    recipientEmail: "Suzie.Lalich@vomela.com",
    title: "SG&A backfill approved — Senior Account Manager",
    message:
      "Senior Account Manager (Sales) submitted by Sasha Klein cleared final approval. Open the requisition when ready.",
    createdAt: "2026-04-10T16:20:00Z",
    read: false,
    dismissed: false,
  },
  {
    id: "NTF-it.ops-HC-1037",
    kind: "it_final_approval",
    requestId: "HC-1037",
    recipientId: "it.ops",
    recipientName: "IT Ops",
    recipientEmail: "it-ops@vomela.com",
    title: "Provision new hire — Senior Account Manager",
    message:
      "Senior Account Manager (Sales) approved. Submitted by Sasha Klein. Start date: 2026-06-15. Prep laptop / accounts / accesses.",
    createdAt: "2026-04-10T16:20:00Z",
    read: false,
    dismissed: false,
  },

  // ── HC-1038 (Direct Labor — Bindery Operator, retirement) — IT only ──
  {
    id: "NTF-it.ops-HC-1038",
    kind: "it_final_approval",
    requestId: "HC-1038",
    recipientId: "it.ops",
    recipientName: "IT Ops",
    recipientEmail: "it-ops@vomela.com",
    title: "Provision new hire — Bindery Operator",
    message:
      "Bindery Operator (Production - Phoenix) approved. Submitted by Priya Raman. Start date: 2026-05-20. Prep laptop / accounts / accesses.",
    createdAt: "2026-04-09T14:10:00Z",
    read: false,
    dismissed: false,
  },
];

export const DEPARTMENTS = [
  "Production - St. Paul",
  "Production - Phoenix",
  "Production - Other",
  "Sales",
  "Marketing",
  "Operations",
  "Finance",
  "People / HR",
  "IT",
  "Customer Success",
];

export const LEVELS = ["L1", "L2", "L3", "L4", "L5", "L6", "L7"];
