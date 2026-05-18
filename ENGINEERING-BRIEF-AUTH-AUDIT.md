# Engineering Brief — Authentication & Audit Logging
## Headcount Approval Portal

**Requested by:** Chuck Amos, People Analytics  
**Last updated:** 2026-05-17  
**Priority:** P1 Blockers — required before production deployment  
**Estimated scope:** ~2–3 sprint stories (see breakdown below)

---

## Assessment Status

This app passed an Engineering Readiness Assessment on 2026-05-17. The table below shows the full P1 picture — what Chuck resolved before this handoff and what Engineering needs to build.

| P1 Item | Status | Resolved by |
|---------|--------|-------------|
| P1-01 Customer Exposure Gate | ✅ Pass | — Internal users only |
| P1-02 Authentication & Authorization | ❌ **Engineering needed** | — |
| P1-03 Credential & Secret Management | ✅ Pass | — No secrets in codebase |
| P1-04 Data in Transit | ✅ Pass (Justified — J-001) | Chuck — `AssessmentJustifications.md` |
| P1-05 Data at Rest | ✅ Pass (Justified — J-002) | Chuck — `AssessmentJustifications.md` |
| P1-06 Source Control & Branch Protection | ⏳ Pending | Chuck — enabling on GitHub |
| P1-07 Diagnostic Logging & Error Visibility | ✅ Pass | Chuck — `app/error.tsx` + `app/global-error.tsx` added |
| P1-08 PII & Regulated Data Identification | ⏳ Pending | Chuck + HR/Legal — data inventory drafted, sign-off needed |
| P1-09 One-Click Deployment | ✅ Pass | — Vercel deploy button in README |
| P1-10 Environment Targeting | ✅ Pass (N/A) | — Static export |
| P1-11 Regulated Data Retention & Purging | ✅ Pass (Justified — J-003) | Chuck — `AssessmentJustifications.md` |
| P1-12 Commercial Library Licensing | ✅ Pass | — All OSS |
| P1-13 Open-Source License Assessment | ✅ Pass | — All permissive (MIT/Apache/ISC) |
| P1-14 Revenue Pipeline Isolation | ✅ Pass | — Not in revenue-critical path |
| P1-15 HIPAA Applicability | ✅ Pass (N/A) | — No PHI |
| P1-16 Audit Logging | ❌ **Engineering needed** | — |
| P1-17 Application Ownership & Succession | ✅ Pass | Chuck — README updated; backup: Joe Mies (joe.mies@vomela.com) |
| P1-18 Resource Limits & Cost Governance | ✅ Pass (Justified — J-004) | Chuck — `AssessmentJustifications.md` |

**Engineering's scope is P1-02 and P1-16.** Everything else is either passing or has a self-service owner.

---

## Background

The Headcount Approval Portal routes manager headcount requests through Vomela's multi-level approval chain (Plant Manager → HR Partner → Senior Leader → Segment President → CRO → CEO, varying by request type: Direct Labor Backfill, SG&A Backfill, Growth / Net New). The frontend is built in Next.js 14 (TypeScript, Tailwind, Zustand) and compiles to a fully static HTML/JS export — no Node.js runtime in production.

**Two P1 blockers remain that require Engineering:**

1. **P1-02 — No authentication or authorization.** Anyone with the URL can see all headcount requests company-wide and take approval actions as any approver, including CEO-level decisions.
2. **P1-16 — No immutable audit trail.** Approval history currently lives in each user's browser (`localStorage`) — it is not shared, not durable, and not compliance-ready. There is no server-side record of who approved what and when.

These two items are tightly coupled and should be scoped as one project: auth provides authenticated identity; audit logging writes that identity + decision to a server-side table.

---

## What's Already Built (Don't Rebuild)

Before handing off to Engineering, the following relevant work has been completed and committed:

| File | What it does |
|------|-------------|
| `app/error.tsx` | React error boundary — catches component-level crashes, logs to console, shows recovery UI |
| `app/global-error.tsx` | Root-level error boundary — catches crashes in the layout itself |
| `bitbucket-pipelines.yml` | CI pipeline (Bitbucket Cloud) — runs CVE audit (`npm audit --audit-level=high`), lint, and static export build on every PR and push to `main`. Satisfies P2-09. Uses Node 22 LTS image (resolves P2-11 Node 20 EOL flag). |
| `AssessmentJustifications.md` | Justified overrides for 4 N/A false positives (P1-04, P1-05, P1-11, P1-18) |
| `README.md` — Ownership section | Named owner (Chuck Amos) and backup (Joe Mies), succession info, rollback steps |
| `README.md` — Data Inventory section | Full PII field inventory for HR/Legal sign-off |

The app's `lib/types.ts` and `lib/store.ts` are clean and well-typed — the integration surface for auth and audit is well-defined and will not require structural changes to the data model.

---

## What We Need Built

### Story 1 — Azure AD Authentication (SSO)

**User story:** As a Vomela employee, I want to sign in with my existing Microsoft 365 account so I don't need a separate password and so the app knows who I am.

**Technical approach:**
- Integrate [NextAuth.js](https://next-auth.js.org/) with the Azure AD provider
- Register an Azure AD application in the Vomela tenant (Engineering owns this step — requires Azure AD admin access)
- On sign-in, capture: `user.email`, `user.name`, `user.objectId`
- Gate all pages behind authentication — unauthenticated visitors are redirected to the Microsoft SSO login screen
- Note: switching from `output: "export"` (static) to a server-rendered deployment will be required to support NextAuth session handling

**What this unlocks:**
- The app knows *who* is taking an approval action (replaces placeholder approver names like "Pat Halverson (Plant Manager)")
- Enables role-based views in Story 2
- Provides the verified identity needed for audit logging in Story 3

**Files that will need changes:** `app/layout.tsx`, `next.config.js` (remove `output: "export"`), new `app/api/auth/[...nextauth]/route.ts`

---

### Story 2 — Role-Based Access Control (RBAC)

**User story:** As a Plant Manager, I want to see only the requests waiting on my approval — not the entire company's headcount pipeline.

**Technical approach:**
- Define roles in Azure AD (or map Microsoft 365 job titles / security groups to app roles): `manager`, `plant_manager`, `hr_partner`, `senior_leader`, `segment_president`, `functional_leader`, `cro`, `ceo`, `hr_admin`
- Pass the signed-in user's role(s) via the NextAuth session token
- `/approvals` page filters to show only requests at the stage matching the signed-in user's role
- Request detail page hides Approve/Reject buttons unless the signed-in user is the expected approver for the current stage
- HR admins and People Analytics (Chuck) get a read-only view of all requests across all stages

**Files that will need changes:** `app/approvals/page.tsx`, `app/requests/detail/page.tsx`, `lib/store.ts`

---

### Story 3 — Server-Side Persistent Store + Audit Logging

**User story:** As an HR admin, I need an immutable, shared record of every headcount request and every approval decision — who approved it, when, and what note they left — so we can demonstrate compliance and investigate disputes.

**Technical approach:**
- Add a backend data store (options in order of preference):
  - **Azure SQL / Azure Cosmos DB** — preferred if Vomela already has an Azure footprint
  - **Vercel Postgres** — simplest if staying on Vercel (~$20/mo, serverless, no ops overhead)
  - **Supabase** — free tier available, good for low-volume internal tools
- Migrate headcount request data out of `localStorage` and into the database (requests become shared and persistent across all users)
- Audit table schema (append-only — application role has INSERT, no UPDATE or DELETE):
  ```sql
  CREATE TABLE approval_audit (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id  VARCHAR(20)  NOT NULL,   -- e.g. "HC-1057"
    stage       VARCHAR(50)  NOT NULL,   -- e.g. "plant_manager"
    actor_email VARCHAR(255) NOT NULL,   -- from Azure AD session
    actor_name  VARCHAR(255) NOT NULL,
    decision    VARCHAR(10)  NOT NULL,   -- "approved" | "rejected"
    note        TEXT,
    created_at  TIMESTAMPTZ  DEFAULT now()
  );
  ```
- Every call to `approve()` / `reject()` writes a row to this table via a Next.js API route
- HR admins can export the audit log as CSV from an admin-only page

**Files that will need changes:** `lib/store.ts`, new `app/api/approve/route.ts`, new `app/api/reject/route.ts`, new `app/api/requests/route.ts`

---

## Questions for the Scoping Conversation

1. Does Vomela have an existing Azure AD tenant to register the app in? *(Almost certainly yes — same tenant as Microsoft 365 / Outlook.)*
2. Is there a preferred database platform already in use at Vomela? *(Azure SQL, Cosmos DB, or something else — avoids spinning up a new platform.)*
3. What's the target production hosting environment — Vercel, Azure App Service, Azure Static Web Apps + Azure Functions, or something else? *(Matters because `output: "export"` must be removed for NextAuth, which changes the hosting requirements.)*
4. Who will own the Azure AD app registration? *(Requires Azure AD admin rights — typically IT or Engineering.)*
5. Is there a Vomela data residency or sovereignty requirement that would constrain the database region choice?

---

## Rough Sizing

| Story | Engineering Effort |
|-------|-------------------|
| Story 1 — Azure AD SSO | 3–5 days |
| Story 2 — RBAC | 2–3 days |
| Story 3 — Persistent store + audit logging | 3–5 days |
| Testing, deployment, & handoff | 2–3 days |
| **Total** | **~2–3 sprints** |

The app's frontend code is clean, well-typed, and well-documented. Chuck has resolved all self-service P1 items prior to this handoff. Engineering's integration surface is clearly bounded.

---

## Contacts

| Role | Name | Contact |
|------|------|---------|
| Requesting owner | Chuck Amos, People Analytics | chuck.amos@vomela.com |
| Backup maintainer | Joe Mies | joe.mies@vomela.com |
