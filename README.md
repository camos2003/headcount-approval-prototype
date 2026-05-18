# Headcount Approval Portal — Prototype

> [!IMPORTANT]
> **Demo data only.** This is a clickable prototype for stakeholder review. Data lives in each visitor's browser via `localStorage` — there is no backend, no authentication, and no saved records. Use the **Reset demo data** button in the sidebar to re-walk the flow at any time.

A working demo of a program that routes manager requests for new headcount through Vomela's hiring approval flow. Routing varies by request type (Direct Labor, SG&A backfill, Growth / Net New) and runs through stages like Plant Manager, HR Partner, Senior Leader, Segment President, CRO, and CEO.

Built with Next.js + Tailwind. No backend required for the prototype — demo data is stored in the browser so anyone can click through a full approval flow.

---

## What's in the prototype

- **Dashboard** — Clickable status cards (In review / Approved / Rejected) that drill down into a filtered list, with "In review" grouping requests by the stage they're waiting on
- **New request** — Manager submission form with role basics, comp band, start date, justification, and urgency, plus a decision tree for SG&A and Growth roles
- **Request detail** — Full approval timeline with Approve / Reject actions, approver notes, and "days in stage" indicators
- **Approval queue** — Filtered by stage so each approver sees only what's waiting on them
- **Out-of-process requests** — Track requests created outside the normal flow
- **Reset demo data** — One-click reset in the sidebar so you can re-walk the flow

Seeded with sample requests covering every status: pending at each stage, approved, and rejected.

---

## Share it with your client

### Option 1 — One-click deploy to a public URL (recommended)

This gives you a live link like `headcount-approval-prototype.vercel.app` to send the client.

1. Click this button:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fcamos2003%2Fheadcount-approval-prototype&project-name=headcount-approval-prototype&repository-name=headcount-approval-prototype)

2. Sign in with GitHub, accept the defaults, and click **Deploy**
3. Copy the URL Vercel gives you and share it

Every new commit to `main` auto-redeploys. Free tier is plenty for a client demo.

### Option 2 — Run locally on your laptop for a walkthrough

```bash
git clone https://github.com/camos2003/headcount-approval-prototype.git
cd headcount-approval-prototype
npm install
npm run dev
```

Then open http://localhost:3000.

Requires [Node.js](https://nodejs.org) (LTS).

### Option 3 — Temporary tunnel for a quick demo

With `npm run dev` running, in a second terminal:

```bash
npx localtunnel --port 3000
```

Share the URL it gives you. Works only while your laptop and dev server are running.

---

## What this prototype is (and isn't)

**It is:** a clickable demonstration of the user experience, approval routing, and data model. Good for scoping conversations, stakeholder buy-in, and sign-off on the workflow.

**It isn't:** production-ready. Missing pieces the client should expect to scope next:

- Authentication and real users (currently anyone sees all requests)
- Persistent database (data lives in each visitor's browser)
- Email / Slack notifications to approvers
- HRIS integration (Workday, Paycom, ADP, etc.)
- Audit export, reporting, budget ties, org-chart-based routing
- Role-based views (manager vs. approver vs. HRBP)

See [`headcount-approval-architecture.pdf`](./headcount-approval-architecture.pdf) for a one-page architecture & hosting brief intended for internal IT review.

---

## Stack

- Next.js 14 (App Router), TypeScript
- Tailwind CSS + shadcn/ui-style components
- Zustand + `localStorage` for demo state
- Lucide icons

---

## Ownership

| Field | Value |
|-------|-------|
| **Owner** | Chuck Amos — People Analytics — chuck.amos@vomela.com |
| **Backup maintainer** | Joe Mies — joe.mies@vomela.com |
| **What this app does** | Routes manager headcount requests through Vomela's multi-level approval chain (Plant Manager → HR Partner → Senior Leader → Segment President → CRO / CEO, varying by request type: Direct Labor Backfill, SG&A Backfill, Growth / Net New). |
| **Who depends on it** | Hiring managers, HR Partners, and all leadership in the approval chain. |
| **Impact if unavailable** | Low (prototype / pre-production). In production: managers fall back to email-based approval. No revenue impact. |
| **How to deploy** | See [Share it with your client](#share-it-with-your-client) above — one-click Vercel deploy or `npm run dev` locally. |
| **How to roll back** | On Vercel: Deployments tab → select previous deployment → Promote to Production. |
| **Known failure modes** | `localStorage` is unavailable in some private/incognito browsing modes — app will load but state will not persist between page refreshes. |
| **Escalation** | If neither owner nor backup is available, contact the Vomela Engineering team. |
| **Last reviewed** | 2026-05-17 |

---

## Data Inventory

> Required for P1-08 (PII & Regulated Data Identification). All fields below are currently populated with **fake demo data only**. This inventory documents what will be present when the app handles real data in production.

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
