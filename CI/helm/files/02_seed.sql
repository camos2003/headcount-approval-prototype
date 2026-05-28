-- Dev seed data — mirrors lib/seed.ts (5 headcount requests + 3 out-of-process).
-- Uses $$dollar-quoted$$ strings to avoid escaping apostrophes / em-dashes.
-- ON CONFLICT DO NOTHING so re-running against an existing dev DB is harmless.

INSERT INTO headcount_request (
  id, request_type, role_title, department, manager, justification,
  employment_type, level, salary_min, salary_max, start_date, urgency, status, created_at,
  history, departure
) VALUES (
  'HC-1042', 'direct_labor_backfill', 'Press Operator', 'Production - St. Paul', 'Priya Raman',
  $$Press cell is down to 3 of 4 operators on second shift. Backfill needed to keep current production schedule for top customer accounts.$$,
  'full_time', 'L2', 52000, 62000, '2026-05-15', 'high', 'pending_plant_manager', '2026-04-25T14:20:00Z',
  '[]'::jsonb,
  $${"departingEmployee":"Marcus T.","reason":"relocation","trendNote":"Isolated departure — spouse job relocation. Not a trend."}$$::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO headcount_request (
  id, request_type, role_title, department, manager, justification,
  employment_type, level, salary_min, salary_max, start_date, urgency, status, created_at,
  history, departure, decision_tree, decision_outcome
) VALUES (
  'HC-1041', 'sga_backfill', 'Project Manager', 'Operations', 'Marcus Lee',
  $$Departing PM owned 4 active customer programs representing $2.1M in annual revenue. Without backfill, account managers would absorb scope they aren't trained for.$$,
  'full_time', 'L4', 95000, 115000, '2026-06-01', 'high', 'pending_segment_president', '2026-04-18T09:11:00Z',
  $$[
    {"stage":"senior_leader","approver":"Morgan Tate (Senior Leader)","decision":"approved","note":"Confirmed scope and complexity per job architecture. Backfill recommended.","timestamp":"2026-04-20T15:00:00Z"},
    {"stage":"hr_partner","approver":"Jordan Reyes (HR Partner)","decision":"approved","note":"Comp band aligned to market and internal equity. No compression risk.","timestamp":"2026-04-22T10:00:00Z"}
  ]$$::jsonb,
  $${"departingEmployee":"Jamie K.","reason":"higher_wage","trendNote":"Second PM departure to a competitor in 90 days. Need to revisit market comp for the role family."}$$::jsonb,
  $${"businessNeed":"yes","strategicAlignment":"yes","budgetAvailable":"yes","workloadImpact":"yes","internalCandidate":"no","skillsRequired":"yes","employeeImpact":"yes","executiveApproval":"yes"}$$::jsonb,
  'consider_backfilling'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO headcount_request (
  id, request_type, role_title, department, manager, justification,
  employment_type, level, salary_min, salary_max, start_date, urgency, status, created_at,
  history, labor_neutral, decision_tree, decision_outcome
) VALUES (
  'HC-1040', 'growth_net_new', 'Sales Consultant - Mid Market', 'Sales', 'Sasha Klein',
  $$Mid-market segment has 2.3x quota capacity in pipeline coverage. Adding one consultant supports five-boulder revenue growth target for FY27.$$,
  'full_time', 'L4', 85000, 110000, '2026-07-01', 'medium', 'pending_cro', '2026-04-12T11:00:00Z',
  $$[
    {"stage":"functional_leader","approver":"Riley Brennan (Functional Leader)","decision":"approved","note":"Aligned with FY27 sales prioritization. Territory mapping complete.","timestamp":"2026-04-15T13:20:00Z"},
    {"stage":"hr_partner","approver":"Jordan Reyes (HR Partner)","decision":"approved","note":"Comp structure consistent with sales career ladder.","timestamp":"2026-04-17T10:15:00Z"}
  ]$$::jsonb,
  $${"considered":"yes","reasonNotPursued":"Reviewed open roles in adjacent segments; none have transferable mid-market relationships. No internal swap available."}$$::jsonb,
  $${"businessNeed":"yes","strategicAlignment":"yes","budgetAvailable":"yes","workloadImpact":"yes","internalCandidate":"no","skillsRequired":"yes","employeeImpact":"yes","executiveApproval":"yes"}$$::jsonb,
  'consider_backfilling'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO headcount_request (
  id, request_type, role_title, department, manager, justification,
  employment_type, level, salary_min, salary_max, start_date, urgency, status, created_at,
  history, departure, decision_tree, decision_outcome, override_justification
) VALUES (
  'HC-1039', 'sga_backfill', 'Junior Graphic Designer', 'Marketing', 'Noah Patel',
  $$Support brand refresh and event collateral output. Could potentially be absorbed by contractor pipeline.$$,
  'full_time', 'L2', 55000, 68000, '2026-06-15', 'low', 'rejected', '2026-03-22T08:40:00Z',
  $$[
    {"stage":"senior_leader","approver":"Morgan Tate (Senior Leader)","decision":"approved","note":"Within department allocation but flagging contractor-first review.","timestamp":"2026-03-24T11:00:00Z"},
    {"stage":"hr_partner","approver":"Jordan Reyes (HR Partner)","decision":"rejected","note":"Decision tree flagged 'consider alternatives'. Pursue contractor pipeline first; revisit after brand refresh scope lands.","timestamp":"2026-03-27T15:30:00Z"}
  ]$$::jsonb,
  $${"departingEmployee":"Lee R.","reason":"career_change"}$$::jsonb,
  $${"businessNeed":"yes","strategicAlignment":"no","alternativesConsidered":"no","budgetAvailable":"yes","workloadImpact":"no","skillsRequired":"no","employeeImpact":"no","executiveApproval":"no"}$$::jsonb,
  'consider_alternatives',
  $$Manager requested override for brand refresh timing. Did not clear senior leadership.$$
) ON CONFLICT (id) DO NOTHING;

INSERT INTO headcount_request (
  id, request_type, role_title, department, manager, justification,
  employment_type, level, salary_min, salary_max, start_date, urgency, status, created_at,
  history, departure
) VALUES (
  'HC-1038', 'direct_labor_backfill', 'Bindery Operator', 'Production - Phoenix', 'Priya Raman',
  $$Backfill for retiring operator. Critical to maintain finishing throughput on long-run jobs.$$,
  'full_time', 'L2', 48000, 58000, '2026-05-20', 'medium', 'approved', '2026-04-05T10:00:00Z',
  $$[
    {"stage":"plant_manager","approver":"Pat Halverson (Plant Manager)","decision":"approved","note":"Retirement was planned. Posting cleared.","timestamp":"2026-04-07T09:30:00Z"},
    {"stage":"hr_partner","approver":"Jordan Reyes (HR Partner)","decision":"approved","note":"Posted internally and externally. TA engaged.","timestamp":"2026-04-09T14:10:00Z"}
  ]$$::jsonb,
  $${"departingEmployee":"Eddie S.","reason":"retirement"}$$::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO out_of_process_request (
  id, type, manager, department, subject, context, status, created_at
) VALUES (
  'OOP-204', 'temp_conversion', 'Marcus Lee', 'Operations',
  $$Alex W. (temp via Aerotek, 7 mo.)$$,
  $$Temp has been performing at the Coordinator II level for 7 months. Manager wants to convert to FTE. Comp gap: temp rate $28/hr → FTE band $58–68K base.$$,
  'pending_hr_review', '2026-04-22T13:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO out_of_process_request (
  id, type, manager, department, subject, context, status, created_at, reviewer, review_note, reviewed_at
) VALUES (
  'OOP-203', 'reclassification', 'Sasha Klein', 'Sales',
  $$Inside Sales Rep → Sales Consultant$$,
  $$Two ISRs have grown into full-cycle ownership of mid-market accounts. Reclass would update title, FLSA review, and bring comp band in line with peers.$$,
  'approved', '2026-04-10T09:00:00Z',
  'Jordan Reyes (HR Partner)',
  $$FLSA review confirmed exempt eligibility. Internal equity reviewed. Approved.$$,
  '2026-04-14T16:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO out_of_process_request (
  id, type, manager, department, subject, context, status, created_at
) VALUES (
  'OOP-202', 'opportunistic', 'Devon Marsh (CRO)', 'Sales',
  $$Director of Strategic Accounts (passive candidate)$$,
  $$Strong passive candidate surfaced through CEO network. Not in current staffing plan; would require labor-neutral offset.$$,
  'pending_hr_review', '2026-04-26T11:00:00Z'
) ON CONFLICT (id) DO NOTHING;
