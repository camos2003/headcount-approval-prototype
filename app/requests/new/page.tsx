"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { DEPARTMENTS, LEVELS } from "@/lib/seed";
import {
  RequestType,
  REQUEST_TYPE_LABELS,
  REQUEST_TYPE_DESCRIPTIONS,
  DepartureReason,
  DEPARTURE_REASON_LABELS,
  HrApprovalTrigger,
  HR_TRIGGER_LABELS,
  DecisionTreeAnswers,
  evaluateDecisionTree,
  YesNo,
  BonusMode,
} from "@/lib/types";
import {
  plantOptions,
  segmentOptions,
  approverContextFor,
} from "@/lib/routing";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { DecisionTree } from "@/components/decision-tree";
import { Factory, Briefcase, TrendingUp, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const TYPE_ICONS = {
  direct_labor_backfill: Factory,
  sga_backfill: Briefcase,
  growth_net_new: TrendingUp,
};

export default function NewRequestPage() {
  const router = useRouter();
  const createRequest = useStore((s) => s.createRequest);

  const [requestType, setRequestType] = useState<RequestType | null>(null);
  const [tree, setTree] = useState<Partial<DecisionTreeAnswers>>({});
  const [hrTriggers, setHrTriggers] = useState<HrApprovalTrigger[]>([]);
  const [overrideJustification, setOverrideJustification] = useState("");

  const [form, setForm] = useState({
    roleTitle: "",
    department: DEPARTMENTS[0],
    plant: "",
    segment: "",
    manager: "",
    justification: "",
    employmentType: "full_time" as const,
    level: "L3",
    salaryMin: 60000,
    salaryMax: 80000,
    // Bonus is optional. value === 0 means "no bonus" — submit omits the
    // field entirely so the request has no `bonus` property at all.
    bonusMode: "percent" as BonusMode,
    bonusValue: 0,
    startDate: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    urgency: "medium" as const,
    // departure
    departingEmployee: "",
    departureReason: "relocation" as DepartureReason,
    departureTrendNote: "",
    // labor neutral
    laborNeutralConsidered: "no" as YesNo,
    laborNeutralReason: "",
  });

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleTrigger(t: HrApprovalTrigger) {
    setHrTriggers((cur) =>
      cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t],
    );
  }

  const requiresTree =
    requestType === "sga_backfill" || requestType === "growth_net_new";
  const isBackfill =
    requestType === "direct_labor_backfill" || requestType === "sga_backfill";
  const isDirectLabor = requestType === "direct_labor_backfill";
  const usesSegment = requiresTree; // sga_backfill + growth_net_new

  // Live "routes to" preview — same resolver the approvals queue uses.
  const plantRoute =
    isDirectLabor && form.plant
      ? approverContextFor("plant_manager", { plant: form.plant })
      : null;
  const segmentHrRoute =
    usesSegment && form.segment
      ? approverContextFor("hr_partner", { segment: form.segment })
      : null;
  const segmentPresRoute =
    usesSegment && form.segment
      ? approverContextFor("segment_president", { segment: form.segment })
      : null;
  const routingIncomplete =
    (isDirectLabor && !form.plant) || (usesSegment && !form.segment);

  // Decision tree completeness
  const treeComplete = (() => {
    if (!requiresTree) return true;
    const required: (keyof DecisionTreeAnswers)[] = [
      "businessNeed",
      "strategicAlignment",
      "budgetAvailable",
      "workloadImpact",
      "skillsRequired",
      "employeeImpact",
      "executiveApproval",
    ];
    if (!required.every((k) => tree[k])) return false;
    if (tree.strategicAlignment === "no" && !tree.alternativesConsidered)
      return false;
    if (tree.workloadImpact === "yes" && !tree.internalCandidate) return false;
    return true;
  })();

  const treeOutcome =
    requiresTree && treeComplete
      ? evaluateDecisionTree(tree as DecisionTreeAnswers)
      : null;

  const overrideRequired =
    treeOutcome &&
    treeOutcome !== "consider_backfilling" &&
    treeOutcome !== "do_not_backfill";

  const cannotSubmit = Boolean(
    treeOutcome === "do_not_backfill" ||
      !requestType ||
      routingIncomplete ||
      (requiresTree && !treeComplete) ||
      (overrideRequired && overrideJustification.trim().length < 10),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!requestType || cannotSubmit) return;

    const id = createRequest({
      requestType,
      roleTitle: form.roleTitle,
      department: form.department,
      plant: isDirectLabor ? form.plant : undefined,
      segment: usesSegment ? form.segment : undefined,
      manager: form.manager,
      justification: form.justification,
      employmentType: form.employmentType,
      level: form.level,
      salaryMin: form.salaryMin,
      salaryMax: form.salaryMax,
      bonus:
        form.bonusValue > 0
          ? { mode: form.bonusMode, value: form.bonusValue }
          : undefined,
      startDate: form.startDate,
      urgency: form.urgency,
      departure: isBackfill
        ? {
            departingEmployee: form.departingEmployee,
            reason: form.departureReason,
            trendNote: form.departureTrendNote || undefined,
          }
        : undefined,
      laborNeutral:
        requestType === "growth_net_new"
          ? {
              considered: form.laborNeutralConsidered,
              reasonNotPursued: form.laborNeutralReason || undefined,
            }
          : undefined,
      decisionTree: requiresTree
        ? (tree as DecisionTreeAnswers)
        : undefined,
      decisionOutcome: treeOutcome ?? undefined,
      hrTriggers: hrTriggers.length ? hrTriggers : undefined,
      overrideJustification: overrideRequired
        ? overrideJustification
        : undefined,
    });
    router.push(`/requests/detail?id=${id}`);
  }

  // ── Step 1: pick request type ──
  if (!requestType) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">New request</h1>
          <p className="mt-1 text-muted-foreground">
            Per Vomela Rules of Engagement — Hiring (March 2026), pick the
            request type. Each routes through a different approval path.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              "direct_labor_backfill",
              "sga_backfill",
              "growth_net_new",
            ] as RequestType[]
          ).map((t) => {
            const Icon = TYPE_ICONS[t];
            return (
              <button
                key={t}
                onClick={() => setRequestType(t)}
                className="group flex flex-col items-start gap-3 rounded-xl border bg-card p-5 text-left shadow-sm transition-all hover:border-primary hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold">{REQUEST_TYPE_LABELS[t]}</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {REQUEST_TYPE_DESCRIPTIONS[t]}
                  </div>
                </div>
                <div className="mt-auto inline-flex items-center text-xs font-medium text-primary group-hover:underline">
                  Continue <ChevronRight className="h-3 w-3" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const TypeIcon = TYPE_ICONS[requestType];

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <button
            onClick={() => setRequestType(null)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            ← Change request type
          </button>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <TypeIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {REQUEST_TYPE_LABELS[requestType]}
              </h1>
              <p className="text-sm text-muted-foreground">
                {REQUEST_TYPE_DESCRIPTIONS[requestType]}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {/* ── Role basics ── */}
        <Card>
          <CardHeader>
            <CardTitle>Role</CardTitle>
            <CardDescription>What are you hiring for?</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 md:grid-cols-2">
            <Field label="Role title" required>
              <Input
                required
                value={form.roleTitle}
                onChange={(e) => update("roleTitle", e.target.value)}
                placeholder="e.g. Press Operator"
              />
            </Field>
            <Field label="Department">
              <Select
                value={form.department}
                onChange={(e) => update("department", e.target.value)}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </Select>
            </Field>
            <Field label="Hiring manager" required>
              <Input
                required
                value={form.manager}
                onChange={(e) => update("manager", e.target.value)}
                placeholder="Your name"
              />
            </Field>
            <Field label="Level">
              <Select
                value={form.level}
                onChange={(e) => update("level", e.target.value)}
              >
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Employment type">
              <Select
                value={form.employmentType}
                onChange={(e) =>
                  update(
                    "employmentType",
                    e.target.value as typeof form.employmentType,
                  )
                }
              >
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="contract">Contract</option>
              </Select>
            </Field>
            <Field label="Urgency">
              <Select
                value={form.urgency}
                onChange={(e) =>
                  update("urgency", e.target.value as typeof form.urgency)
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </Field>
          </CardContent>
        </Card>

        {/* ── Approval routing ── */}
        <Card>
          <CardHeader>
            <CardTitle>Approval routing</CardTitle>
            <CardDescription>
              {isDirectLabor
                ? "Which plant is this role at? The request routes to that plant's manager."
                : "Which segment owns this role? This routes HR Partner and Segment President review."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 md:grid-cols-2">
            {isDirectLabor ? (
              <Field label="Plant" required>
                <Select
                  value={form.plant}
                  onChange={(e) => update("plant", e.target.value)}
                >
                  <option value="" disabled>
                    Select a plant…
                  </option>
                  {plantOptions().map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <Field label="Segment" required>
                <Select
                  value={form.segment}
                  onChange={(e) => update("segment", e.target.value)}
                >
                  <option value="" disabled>
                    Select a segment…
                  </option>
                  {segmentOptions().map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <div className="flex items-end">
              {isDirectLabor && plantRoute && (
                <RoutesTo
                  unmapped={plantRoute.unmapped}
                  lines={[
                    `Plant Manager: ${plantRoute.approver.name}${
                      plantRoute.scope ? ` · ${plantRoute.scope}` : ""
                    }`,
                    plantRoute.backup
                      ? `Backup: ${plantRoute.backup.name}`
                      : null,
                  ]}
                />
              )}
              {usesSegment && segmentHrRoute && segmentPresRoute && (
                <RoutesTo
                  unmapped={segmentHrRoute.unmapped}
                  lines={[
                    `HR Partner: ${segmentHrRoute.approver.name}`,
                    `Segment President: ${segmentPresRoute.approver.name}`,
                  ]}
                />
              )}
            </div>
          </CardContent>
        </Card>

        {/* ── Comp & timing ── */}
        <Card>
          <CardHeader>
            <CardTitle>Compensation & timing</CardTitle>
            <CardDescription>
              HR will validate against the job architecture and internal equity.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Salary min (USD)">
                <Input
                  type="number"
                  value={form.salaryMin}
                  onChange={(e) => update("salaryMin", Number(e.target.value))}
                />
              </Field>
              <Field label="Salary max (USD)">
                <Input
                  type="number"
                  value={form.salaryMax}
                  onChange={(e) => update("salaryMax", Number(e.target.value))}
                />
              </Field>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Bonus (optional)">
                <div className="flex gap-2">
                  <div className="inline-flex shrink-0 rounded-md border bg-background p-0.5">
                    {(["percent", "flat"] as BonusMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => update("bonusMode", m)}
                        className={cn(
                          "rounded-sm px-3 py-1 text-xs font-medium transition-colors",
                          form.bonusMode === m
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                        aria-pressed={form.bonusMode === m}
                        aria-label={
                          m === "percent" ? "Percent bonus" : "Flat dollar bonus"
                        }
                      >
                        {m === "percent" ? "%" : "$"}
                      </button>
                    ))}
                  </div>
                  <Input
                    type="number"
                    min={0}
                    className="flex-1"
                    value={form.bonusValue || ""}
                    onChange={(e) =>
                      update("bonusValue", Number(e.target.value) || 0)
                    }
                    placeholder={
                      form.bonusMode === "percent" ? "e.g. 15" : "e.g. 10000"
                    }
                  />
                </div>
              </Field>
              <Field label="Target start date">
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => update("startDate", e.target.value)}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* ── Departure analysis (backfills) ── */}
        {isBackfill && (
          <Card>
            <CardHeader>
              <CardTitle>Departure analysis</CardTitle>
              <CardDescription>
                Required for backfills. Helps leadership identify systemic
                turnover patterns before approving.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 md:grid-cols-2">
              <Field label="Departing employee" required>
                <Input
                  required
                  value={form.departingEmployee}
                  onChange={(e) =>
                    update("departingEmployee", e.target.value)
                  }
                  placeholder="First name + last initial"
                />
              </Field>
              <Field label="Departure reason" required>
                <Select
                  value={form.departureReason}
                  onChange={(e) =>
                    update("departureReason", e.target.value as DepartureReason)
                  }
                >
                  {(
                    Object.keys(DEPARTURE_REASON_LABELS) as DepartureReason[]
                  ).map((r) => (
                    <option key={r} value={r}>
                      {DEPARTURE_REASON_LABELS[r]}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="md:col-span-2">
                <Field label="Trend or systemic issue note (optional)">
                  <Textarea
                    rows={2}
                    value={form.departureTrendNote}
                    onChange={(e) =>
                      update("departureTrendNote", e.target.value)
                    }
                    placeholder="Is this an isolated event or part of a pattern? What did exit feedback reveal?"
                  />
                </Field>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── Labor-neutral check (growth) ── */}
        {requestType === "growth_net_new" && (
          <Card>
            <CardHeader>
              <CardTitle>Labor-neutral alternative</CardTitle>
              <CardDescription>
                Per Slide 10 — before approving net-new headcount, consider
                role swaps or reallocation that don't grow the workforce.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Have you considered a labor-neutral alternative (role swap, reallocation)?">
                <div className="flex gap-2">
                  {(["yes", "no"] as YesNo[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() =>
                        update("laborNeutralConsidered", v)
                      }
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium",
                        form.laborNeutralConsidered === v
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background text-muted-foreground hover:bg-accent",
                      )}
                    >
                      {v === "yes" ? "Yes" : "No"}
                    </button>
                  ))}
                </div>
              </Field>
              <Field
                label={
                  form.laborNeutralConsidered === "yes"
                    ? "Why was the alternative not pursued?"
                    : "Why is a labor-neutral approach not feasible?"
                }
              >
                <Textarea
                  rows={3}
                  value={form.laborNeutralReason}
                  onChange={(e) =>
                    update("laborNeutralReason", e.target.value)
                  }
                  placeholder="Explain the gap, e.g. no internal candidate with mid-market sales relationships."
                />
              </Field>
            </CardContent>
          </Card>
        )}

        {/* ── Justification ── */}
        <Card>
          <CardHeader>
            <CardTitle>Business justification</CardTitle>
            <CardDescription>
              Tell leadership why this hire matters and what happens if you
              can't fill it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              required
              rows={5}
              value={form.justification}
              onChange={(e) => update("justification", e.target.value)}
              placeholder="Describe the business impact, what happens if we don't hire, and why now."
            />
          </CardContent>
        </Card>

        {/* ── Decision tree ── */}
        {requiresTree && (
          <Card>
            <CardHeader>
              <CardTitle>Backfill decision tree</CardTitle>
              <CardDescription>
                Required for SG&A backfills and net-new requests. Per the Rules
                of Engagement decision tree (Slide 9).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DecisionTree value={tree} onChange={setTree} />
              {overrideRequired && (
                <div className="mt-5">
                  <Label>
                    Override justification{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The decision tree flagged this request. Document the
                    business reason for proceeding anyway — approvers will see
                    this.
                  </p>
                  <Textarea
                    className="mt-2"
                    rows={3}
                    value={overrideJustification}
                    onChange={(e) => setOverrideJustification(e.target.value)}
                    placeholder="Required when the tree returns 'Consider alternatives' or 'Consider not backfilling'."
                  />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── HR-approval triggers ── */}
        <Card>
          <CardHeader>
            <CardTitle>HR-approval triggers</CardTitle>
            <CardDescription>
              Per Slide 11 — check anything that applies. Any check routes the
              request through HR Partner review.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-2">
            {(Object.keys(HR_TRIGGER_LABELS) as HrApprovalTrigger[]).map(
              (t) => (
                <label
                  key={t}
                  className="flex items-start gap-3 rounded-md border p-3 text-sm hover:bg-accent/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={hrTriggers.includes(t)}
                    onChange={() => toggleTrigger(t)}
                  />
                  <span>{HR_TRIGGER_LABELS[t]}</span>
                </label>
              ),
            )}
          </CardContent>
        </Card>

        <div className="flex justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/")}
          >
            Cancel
          </Button>
          <div className="flex flex-col items-end gap-2">
            {treeOutcome === "do_not_backfill" && (
              <p className="text-xs text-rose-700">
                Cannot submit — executive approval required first.
              </p>
            )}
            <Button type="submit" disabled={cannotSubmit}>
              Submit for approval
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
    </div>
  );
}

function RoutesTo({
  lines,
  unmapped,
}: {
  lines: (string | null)[];
  unmapped?: boolean;
}) {
  return (
    <div
      className={cn(
        "w-full rounded-md border p-3 text-xs",
        unmapped
          ? "border-amber-300 bg-amber-50 text-amber-900"
          : "border-primary/20 bg-primary/5 text-foreground",
      )}
    >
      <div className="font-semibold">
        {unmapped
          ? "⚠ No mapping found — HR will assign an approver"
          : "Routes to"}
      </div>
      {lines.filter(Boolean).map((l, i) => (
        <div key={i} className="mt-0.5 text-foreground/80">
          {l}
        </div>
      ))}
    </div>
  );
}
