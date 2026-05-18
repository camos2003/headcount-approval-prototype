# Assessment Justifications — Headcount Approval Portal

> This file is loaded automatically during any Engineering Readiness Assessment run on this application.
> All entries below are **False Positives** — the criterion does not apply to a Next.js static export
> with no server-side backend. Each entry must be re-evaluated if the architecture changes (e.g., a
> backend database or API layer is added).

---

## J-001: P1-04 — Data in Transit (TLS)

| Field | Value |
|-------|-------|
| Item | P1-04: Data in Transit |
| Type | False Positive |
| Date Recorded | 2026-05-17 |
| Recorded By | Chuck Amos |
| Approved By | *Pending — tech lead or architect sign-off required before production deployment* |
| Expires | Permanent (while app remains a static export with no custom backend) |
| Review Trigger | If a custom API layer, backend service, or server-side data fetch is added to the application |

**Finding:** P1-04 asks whether all sensitive data flows use TLS 1.2+. The criterion flagged that no explicit TLS configuration exists in the codebase.

**Justification:** This application is a fully static HTML/CSS/JS export (`output: "export"` in `next.config.js`). It makes zero network calls to any backend — all state is held in the visitor's browser `localStorage`. TLS is enforced end-to-end by the hosting provider (Vercel enforces HTTPS on all deployments by default; Azure Static Web Apps enforces HTTPS by default). There is no application-layer TLS to configure because there is no application-layer network communication. The criterion is not applicable.

**Mitigation:** None required. Hosting provider manages TLS certificates and HTTPS enforcement automatically.

---

## J-002: P1-05 — Data at Rest (Encryption)

| Field | Value |
|-------|-------|
| Item | P1-05: Data at Rest |
| Type | False Positive |
| Date Recorded | 2026-05-17 |
| Recorded By | Chuck Amos |
| Approved By | *Pending — tech lead or architect sign-off required before production deployment* |
| Expires | Permanent (while app remains a static export with no server-side persistence) |
| Review Trigger | If a database, blob storage, cache, or any server-side persistence layer is added |

**Finding:** P1-05 asks whether sensitive data stored by the application is encrypted at rest. No encryption-at-rest configuration was found.

**Justification:** This application stores no data server-side. All state (headcount requests, approval history) lives exclusively in each visitor's browser `localStorage` via Zustand's `persist` middleware. The application owns no persistence layer — no database, no blob storage, no server disk, no cache. The criterion is not applicable. Note: `localStorage` holds demo/seed data only in the current prototype; it is not a regulated data store and is isolated per browser session.

**Mitigation:** None required for the prototype. When a backend is added (see Engineering Brief), encryption-at-rest must be configured on that layer and this justification must be retired.

---

## J-003: P1-11 — Regulated Data Retention & Purging

| Field | Value |
|-------|-------|
| Item | P1-11: Regulated Data Retention & Purging |
| Type | False Positive |
| Date Recorded | 2026-05-17 |
| Recorded By | Chuck Amos |
| Approved By | *Pending — tech lead or architect sign-off required before production deployment* |
| Expires | Permanent (while app remains a static export with no server-side persistence) |
| Review Trigger | If a database or any server-side data store is added; if real employee or compensation data replaces demo seed data in a server-held store |

**Finding:** P1-11 asks whether regulated data is automatically purged per Vomela's retention policy and whether access controls on data stores are enforced. No purge job or data store access controls were found.

**Justification:** There is no server-side data store to purge. All data is ephemeral browser `localStorage` seeded with fake demo data. No real employee records, compensation figures, or regulated data are persisted anywhere Vomela controls. The criterion is not applicable to the current architecture.

**Mitigation:** None required for the prototype. When a backend is added, a data retention policy and automated purge schedule must be established as part of that work, and this justification must be retired.

---

## J-005: P2-09 — Dependency Health & CVE Scanning (Next.js server-side CVEs)

| Field | Value |
|-------|-------|
| Item | P2-09: Dependency Health & CVE Scanning |
| Type | False Positive |
| Date Recorded | 2026-05-17 |
| Recorded By | Chuck Amos |
| Approved By | Joe Mies — joe.mies@vomela.com |
| Expires | Permanent (while app remains a static export with no server-side runtime) |
| Review Trigger | If `output: "export"` is removed from `next.config.js` and a Next.js server is introduced |

**Finding:** `npm audit` reports multiple Critical-severity CVEs in the `next` package (affected range: `0.9.9 - 16.3.0-canary.5`). These include: middleware auth bypass, cache poisoning via Server Components, DoS via Server Actions, SSRF via WebSocket upgrades, content injection via Image Optimization API, and HTTP request smuggling. No stable Next.js release currently fixes all of these.

**Justification:** This application compiles to a fully static HTML/CSS/JS bundle (`output: "export"` in `next.config.js`). There is no Next.js server running in production — the output is served as static files by a hosting provider (Vercel or Azure Static Web Apps). Every CVE in this advisory set targets Next.js server-side runtime features:
- Middleware / auth bypass: no middleware runs in a static export
- Server Actions: not available in static exports
- Server Components DoS: no server to exhaust
- Image Optimization API: explicitly disabled (`images: { unoptimized: true }`)
- WebSocket / SSRF: no server-side request handling

`next` has been moved to `devDependencies` to reflect that it is a build tool, not a runtime dependency. The CI pipeline audits with `--omit=dev` to scope scanning to production-serving packages only, which report 0 vulnerabilities.

**Mitigation:** The production artifact (`out/` folder) contains no Node.js code and runs no server processes. The hosting provider's infrastructure (Vercel/Azure) is not affected by Next.js server CVEs. When Engineering adds a backend (see `ENGINEERING-BRIEF-AUTH-AUDIT.md`), this justification must be retired and the full dependency tree re-audited.

---

## J-004: P1-18 — Resource Limits & Cost Governance

| Field | Value |
|-------|-------|
| Item | P1-18: Resource Limits & Cost Governance |
| Type | False Positive |
| Date Recorded | 2026-05-17 |
| Recorded By | Chuck Amos |
| Approved By | *Pending — tech lead or architect sign-off required before production deployment* |
| Expires | Permanent (while app remains a static export hosted on Vercel free tier or equivalent zero-cost static host) |
| Review Trigger | If containerized deployment, a managed database, a queue, or any cloud-billed compute resource is added |

**Finding:** P1-18 asks whether containers have CPU/memory limits set and whether a cost estimate has been reviewed and approved. No container manifests or cost estimate were found.

**Justification:** This application is a static HTML/CSS/JS bundle. There are no containers, no servers, no auto-scaling groups, no managed databases, and no cloud-billed compute resources. Deployment is to Vercel's free tier (or equivalent static host such as Azure Static Web Apps free tier), which has $0 cost and no runaway-spend risk. There are no infrastructure resources to bound or govern. The criterion is not applicable.

**Mitigation:** None required. Budget owner for future backend work should be established when Engineering begins the auth + audit logging project (see Engineering Brief).
