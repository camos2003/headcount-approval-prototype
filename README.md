# Headcount Approval Portal

> [!IMPORTANT]
> **Live on the dev environment.** Deployed to AKS (namespace `dev-hr`) at **https://headcount.pfl.dev**, behind Microsoft Entra SSO, with data persisted in **Azure Cosmos DB for MongoDB**. It currently runs with **synthetic seed data** — treat it as Confidential (HR) as real data is added. Run locally without a database and it falls back to seed data (see [Running locally](#running-locally)).

A program that routes manager requests for new headcount through Vomela's hiring approval flow. Routing varies by request type (Direct Labor, SG&A backfill, Growth / Net New) and runs through stages like Plant Manager, HR Partner, Senior Leader, Segment President, CRO, and CEO.

Built with Next.js (App Router) + Tailwind, persisted to Azure Cosmos DB for MongoDB via the `/api/state` route, and gated by Entra SSO (oauth2-proxy). Deployed to AKS via Bitbucket Pipelines on the shared `citizen-dev-app-pipeline` template.

---

## What's in the app

- **Dashboard** — Clickable status cards (In review / Approved / Rejected) that drill down into a filtered list, with "In review" grouping requests by the stage they're waiting on
- **New request** — Manager submission form with role basics, comp band, start date, justification, and urgency, plus a decision tree for SG&A and Growth roles
- **Request detail** — Full approval timeline with Approve / Reject actions, approver notes, and "days in stage" indicators
- **Approval queue** — Filtered by stage so each approver sees only what's waiting on them
- **Out-of-process requests** — Track requests created outside the normal flow
- **Reset demo data** — One-click reset in the sidebar so you can re-walk the flow

Seeded with sample requests covering every status: pending at each stage, approved, and rejected.

---

## Running locally

```bash
git clone https://bitbucket.org/pfllink/headcount-approval-process.git
cd headcount-approval-process
npm install
npm run dev
```

Then open http://localhost:3000. Requires [Node.js](https://nodejs.org) (LTS).

Without a database connection the app runs on **sample seed data** — fine for UI, form, and routing changes (your edits won't persist on refresh). To exercise the real save path locally, copy `.env.example` to `.env.local` and set `MONGODB_URI` to a dev Cosmos connection string (ask Engineering). See [`.env.example`](./.env.example) for the variable details.

> **Folder name note:** a fresh clone creates `headcount-approval-process` (the Bitbucket repo name); existing machines may have it as `headcount-approval-design`. Same project, either way.

## How it's deployed

- **Source of truth:** Bitbucket — `pfllink/headcount-approval-process`. (The old GitHub `camos2003/headcount-approval-prototype` repo is retired.)
- **Pipeline:** Bitbucket Pipelines on the shared `citizen-dev-app-pipeline` template — builds the image (Azure ACR), then `helm upgrade` deploys to AKS.
- **Environment:** AKS cluster `aks`, namespace `dev-hr`. Live at **https://headcount.pfl.dev** (public ingress, gated by Entra SSO via oauth2-proxy).
- **Publishing a change:** open a pull request; merging to `main` runs the pipeline and deploys. For small fixes, pushing to `main` deploys directly.
- **Rolling back:** revert the offending commit and push (the pipeline redeploys the previous state), or have SRE roll back the Helm release / redeploy a prior image. (No longer Vercel.)
- **Database & secrets ops:** see [`OPS-COSMOS-SETUP.md`](./OPS-COSMOS-SETUP.md).

---

## What's built, and what's still ahead

**Built:** the full user experience and approval routing; **Entra SSO authentication**; a **persistent database** (Azure Cosmos DB for MongoDB) behind the `/api/state` route; CI/CD to AKS via Helm + Bitbucket Pipelines.

**Still ahead** (scope as the app moves to real HR data and a production environment):

- Email / Slack notifications to approvers (today notifications are in-app only)
- HRIS integration (Workday, Paycom, ADP, etc.)
- Audit export, reporting, budget ties, org-chart-based routing
- Per-role views (manager vs. approver vs. HRBP) and app-layer authorization on `/api/state` (today the route trusts the SSO gate at the ingress)
- Promotion from `dev-hr` to a production environment with real data

See [`headcount-approval-architecture.pdf`](./headcount-approval-architecture.pdf) and [`ENGINEERING-BRIEF-AUTH-AUDIT.md`](./ENGINEERING-BRIEF-AUTH-AUDIT.md) for architecture and the auth audit.

---

## Stack

- Next.js 16 (App Router), TypeScript
- Tailwind CSS + shadcn/ui-style components
- Zustand store persisted via the `/api/state` route → Azure Cosmos DB for MongoDB
- Entra SSO (oauth2-proxy) enforced at the ingress
- Lucide icons
- Deployed on AKS via Helm + Bitbucket Pipelines

---

## Ownership

| Field | Value |
|-------|-------|
| **Owner** | Chuck Amos — People Analytics — chuck.amos@vomela.com |
| **Backup maintainer** | Joe Mies — joe.mies@vomela.com |
| **What this app does** | Routes manager headcount requests through Vomela's multi-level approval chain (Plant Manager → HR Partner → Senior Leader → Segment President → CRO / CEO, varying by request type: Direct Labor Backfill, SG&A Backfill, Growth / Net New). |
| **Who depends on it** | Hiring managers, HR Partners, and all leadership in the approval chain. |
| **Impact if unavailable** | Pre-production (dev environment, synthetic data). Managers fall back to email-based approval if unavailable. No revenue impact. |
| **How to deploy** | Push / merge to `main` on Bitbucket (`pfllink/headcount-approval-process`) → Bitbucket Pipelines builds and `helm upgrade` deploys to AKS `dev-hr`. See [How it's deployed](#how-its-deployed). |
| **How to roll back** | Revert the commit and push (the pipeline redeploys the previous state), or have SRE roll back the Helm release / redeploy a prior image. (No longer Vercel.) |
| **Known failure modes** | If `MONGODB_URI` / the `headcount-mongo` secret is missing or Cosmos is unreachable, `/api/state` returns 500 and the UI falls back to seed data (writes don't persist). SSO / oauth2-proxy misconfiguration blocks access at the ingress. |
| **Escalation** | If neither owner nor backup is available, contact the Vomela Engineering team. |
| **Last reviewed** | 2026-06-19 |

---

## Data Inventory

> Required for P1-08 (PII & Regulated Data Identification). The app now persists data in Azure Cosmos DB for MongoDB; today the `hr` database holds **synthetic seed data only**. This inventory documents what will be present when the app handles real data in production.

| Field | Location in code | Data class | Contains real PII? | Retention notes |
|-------|-----------------|------------|--------------------|-----------------|
| `manager` | `HeadcountRequest.manager` | Confidential | Yes — employee name | Retain per Vomela data retention policy; purge with request record |
| `salaryMin` / `salaryMax` | `HeadcountRequest.salaryMin/Max` | Confidential | No — comp band, not individual salary | Retain per Vomela data retention policy |
| `departure.departingEmployee` | `DepartureInfo.departingEmployee` | Confidential | Yes — employee name | Retain per Vomela data retention policy; purge with request record |
| `departure.reason` | `DepartureInfo.reason` | Confidential | Indirect — departure reason tied to named employee | Retain per Vomela data retention policy |
| `decisionTree.internalCandidateDetails` | `DecisionTreeAnswers.internalCandidateDetails` | Confidential | Yes — employee name + title | Retain per Vomela data retention policy; purge with request record |
| `roleTitle` / `department` / `level` | `HeadcountRequest` | Internal | No — org structure data | Standard retention |
| `justification` | `HeadcountRequest.justification` | Confidential | May reference employees by name | Retain per Vomela data retention policy |
| `history[].approver` | `ApprovalAction.approver` | Internal | Yes — approver name (from Azure AD in production) | Audit log — retain per Vomela audit retention policy (typically longer than operational data) |
| `history[].note` | `ApprovalAction.note` | Confidential | May reference employees by name | Audit log — retain per Vomela audit retention policy |
| `outOfProcess[].subject` | `OutOfProcessRequest.subject` | Confidential | Yes — employee name or role title | Retain per Vomela data retention policy |

**Data handling decisions:**
- Salary data (`salaryMin`/`salaryMax`) is stored because the approval workflow requires leadership to see comp band before approving headcount. Access will be restricted to authenticated users in the approver chain only (see Engineering Brief).
- Employee names in departure and internal-candidate fields are collected because routing logic requires knowing the departing/internal employee. The minimum-necessary principle is satisfied — no additional PII fields are collected.
- Audit log entries (approval history) intentionally retain actor identity for compliance purposes and are subject to a longer retention window than operational data.

*Review trigger: revisit this inventory if new fields are added to `lib/types.ts`, or if the app integrates with an HRIS (ADP, Workday, Paycom).*
