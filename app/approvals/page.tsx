"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import {
  ApprovalStage,
  STAGE_LABELS,
  REQUEST_TYPE_LABELS,
  stageForStatus,
} from "@/lib/types";
import { approverFor, approverContextFor } from "@/lib/routing";
import { useActingUser } from "@/lib/proxy";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowRight, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

// Show all stages that can hold a request — ordered by typical flow.
// Talent Acquisition is intentionally omitted from the queue filters as of
// June 2026: TA is informed via the Notifications surface on SG&A final
// approval, not an approver.
const ALL_STAGES: ApprovalStage[] = [
  "plant_manager",
  "senior_leader",
  "functional_leader",
  "hr_partner",
  "segment_president",
  "cro",
  "ceo",
];

export default function ApprovalsPage() {
  const requests = useStore((s) => s.requests);
  const actingUser = useActingUser();
  const [stage, setStage] = useState<ApprovalStage>("hr_partner");
  // When testing "as" a specific approver, the queue scopes to that person's
  // items by default; "See all" lifts the scope. The manual per-person filter
  // (approverEmail) only applies in the Admin / see-everything view.
  const [showAll, setShowAll] = useState(false);
  const [approverEmail, setApproverEmail] = useState<string | null>(null);
  const scopeToActing = !!actingUser && !showAll;

  const mineAt = (s: ApprovalStage, r: (typeof requests)[number]) =>
    approverFor(s, r).email === actingUser?.email;

  const stageCount = (s: ApprovalStage) =>
    requests.filter(
      (r) => stageForStatus(r.status) === s && (!scopeToActing || mineAt(s, r)),
    ).length;

  const inStage = requests.filter(
    (r) =>
      stageForStatus(r.status) === stage && (!scopeToActing || mineAt(stage, r)),
  );
  // Distinct approvers among the in-stage requests (Admin view only).
  const approvers = scopeToActing
    ? []
    : Array.from(
        new Map(
          inStage.map((r) => {
            const a = approverFor(stage, r);
            return [a.email, a] as const;
          }),
        ).values(),
      );
  const pending =
    !scopeToActing && approverEmail
      ? inStage.filter((r) => approverFor(stage, r).email === approverEmail)
      : inStage;

  function selectStage(s: ApprovalStage) {
    setStage(s);
    setApproverEmail(null); // clear the person filter when switching stage
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Approval queue
        </h1>
        <p className="mt-1 text-muted-foreground">
          Requests waiting on each approval stage. Stages vary by request type
          (Direct Labor, SG&A, Net New).
        </p>
      </div>

      {actingUser && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
          <span>
            {scopeToActing ? (
              <>
                Showing <span className="font-semibold">{actingUser.name}</span>
                ’s queue — requests waiting on them.
              </>
            ) : (
              <>
                Viewing <span className="font-semibold">all</span> requests as{" "}
                {actingUser.name}.
              </>
            )}
          </span>
          <button
            onClick={() => setShowAll((v) => !v)}
            className="rounded-full border border-indigo-300 bg-white px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
          >
            {scopeToActing ? "See all" : "Show only mine"}
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {ALL_STAGES.map((s) => {
          const count = stageCount(s);
          const active = stage === s;
          return (
            <button
              key={s}
              onClick={() => selectStage(s)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-accent",
              )}
            >
              {STAGE_LABELS[s]}
              <Badge
                variant={active ? "outline" : "muted"}
                className={active ? "border-primary-foreground/30" : ""}
              >
                {count}
              </Badge>
            </button>
          );
        })}
      </div>

      {approvers.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Approver:
          </span>
          <button
            onClick={() => setApproverEmail(null)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              approverEmail === null
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-background text-muted-foreground hover:bg-accent",
            )}
          >
            Everyone ({inStage.length})
          </button>
          {approvers.map((a) => {
            const count = inStage.filter(
              (r) => approverFor(stage, r).email === a.email,
            ).length;
            const active = approverEmail === a.email;
            return (
              <button
                key={a.email}
                onClick={() => setApproverEmail(a.email)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-accent",
                )}
              >
                {a.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {pending.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Inbox className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <div className="font-medium">No requests in this queue</div>
              <div className="text-sm text-muted-foreground">
                You're all caught up.
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {pending.map((r) => (
            <Link key={r.id} href={`/requests/detail?id=${r.id}`}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-center justify-between p-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">
                        {r.id}
                      </span>
                      <StatusBadge status={r.status} />
                      <Badge variant="muted">
                        {REQUEST_TYPE_LABELS[r.requestType]}
                      </Badge>
                    </div>
                    <div className="mt-1 font-medium">{r.roleTitle}</div>
                    <div className="mt-0.5 text-sm text-muted-foreground">
                      {r.department} · {r.manager} ·{" "}
                      {formatCurrency(r.salaryMin)}–
                      {formatCurrency(r.salaryMax)} · start{" "}
                      {formatDate(r.startDate)}
                    </div>
                    {(() => {
                      const ctx = approverContextFor(stage, r);
                      return (
                        <div className="mt-1 text-xs">
                          <span className="text-muted-foreground">→ </span>
                          <span className="font-medium text-foreground">
                            {ctx.approver.name}
                          </span>
                          {ctx.scope && (
                            <span className="text-muted-foreground">
                              {" · "}
                              {ctx.scope}
                            </span>
                          )}
                          {ctx.unmapped && (
                            <span className="ml-1 text-amber-700">
                              (no mapping — HR to assign)
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <Button variant="outline" size="sm">
                    Review <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
