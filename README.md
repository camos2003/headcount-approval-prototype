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
