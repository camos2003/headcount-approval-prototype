"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import {
  STAGE_LABELS,
  STAGE_ORDER_BY_TYPE,
  REQUEST_TYPE_LABELS,
  DEPARTURE_REASON_LABELS,
  HR_TRIGGER_LABELS,
  OUTCOME_LABELS,
  stageForStatus,
  ApprovalStage,
} from "@/lib/types";
import {
  approverContextFor,
  plantForRequest,
  segmentForRequest,
} from "@/lib/routing";
import { useActingUser, useProxy } from "@/lib/proxy";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { DecisionTree, OutcomeBanner } from "@/components/decision-tree";
import {
  formatCurrency,
  formatBonus,
  formatDate,
  formatDateTime,
  daysBetween,
  formatDayCount,
  initials,
} from "@/lib/utils";
import {
  ArrowLeft,
  Check,
  X,
  CircleDot,
  Circle,
  CheckCircle2,
} from "lucide-react";

// Static-export-friendly request detail page.
// The request ID is passed via query parameter (e.g. /requests/detail?id=HC-1043),
// not via dynamic route segment. Dynamic segments can't be enumerated at build
// time for client-created records, so query params are the right shape here.
export default function RequestDetailPage() {
  return (
    <Suspense fallback={null}>
      <RequestDetailInner />
    </Suspense>
  );
}

function RequestDetailInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";

  const request = useStore((s) => s.requests.find((r) => r.id === id));
  const approve = useStore((s) => s.approve);
  const reject = useStore((s) => s.reject);
  const actingUser = useActingUser();
  const setActingUser = useProxy((s) => s.setActingUser);
  const [note, setNote] = useState("");

  if (!request) {
    return (
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="text-muted-foreground">
          {id ? `Request "${id}" not found.` : "No request selected."}
        </div>
      </div>
    );
  }

  const stageOrder = STAGE_ORDER_BY_TYPE[request.requestType];
  const currentStage = stageForStatus(request.status);
  const isTerminal = !currentStage;

  // When did the request enter its current stage?
  // = timestamp of the most recent approval that promoted it,
  //   or createdAt if no approvals yet (still at the first stage).
  // For terminal status, treat the latest history entry as the "decision time".
  const lastAction = request.history[request.history.length - 1];
  const currentStageStartedAt = lastAction
    ? lastAction.timestamp
    : request.createdAt;
  const daysInCurrentStage = daysBetween(currentStageStartedAt);
  const daysToResolve = isTerminal && lastAction
    ? daysBetween(request.createdAt, lastAction.timestamp)
    : null;

  function onApprove() {
    approve(request!.id, note.trim() || undefined, actingUser?.name);
    setNote("");
  }
  function onReject() {
    reject(request!.id, note.trim() || undefined, actingUser?.name);
    setNote("");
  }

  const urgencyTint =
    request.urgency === "high"
      ? "bg-rose-100 text-rose-800"
      : request.urgency === "medium"
        ? "bg-amber-100 text-amber-800"
        : "bg-muted text-muted-foreground";

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <div className="mt-4 flex items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-muted-foreground">
                {request.id}
              </span>
              <StatusBadge status={request.status} />
              <Badge variant="muted">
                {REQUEST_TYPE_LABELS[request.requestType]}
              </Badge>
              <div
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${urgencyTint}`}
              >
                {request.urgency} urgency
              </div>
            </div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              {request.roleTitle}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {request.department} · Submitted by {request.manager} ·{" "}
              {formatDateTime(request.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* ── Approval timeline (per type) ── */}
          <Card>
            <CardContent className="p-6">
              <h2 className="font-semibold">Approval progress</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Routing path for {REQUEST_TYPE_LABELS[request.requestType]}
              </p>
              <ol className="mt-5 space-y-4">
                {stageOrder.map((stage: ApprovalStage, idx: number) => {
                  const action = request.history.find(
                    (h) => h.stage === stage,
                  );
                  const isCurrent =
                    currentStage === stage && request.status !== "rejected";
                  const isComplete =
                    action?.decision === "approved" ||
                    (request.status === "approved" &&
                      idx < stageOrder.length);
                  const isRejected =
                    action?.decision === "rejected" ||
                    (request.status === "rejected" && currentStage === stage);
                  return (
                    <li key={stage} className="flex gap-4">
                      <div className="mt-0.5">
                        {isComplete ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : isRejected ? (
                          <X className="h-5 w-5 text-rose-600" />
                        ) : isCurrent ? (
                          <CircleDot className="h-5 w-5 text-primary" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground/40" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-medium">
                            {STAGE_LABELS[stage]}
                          </div>
                          {isCurrent && (
                            <>
                              <Badge variant="pending">Awaiting decision</Badge>
                              <span className="text-xs text-muted-foreground">
                                {formatDayCount(daysInCurrentStage)} waiting
                              </span>
                            </>
                          )}
                        </div>
                        {action ? (
                          <div className="mt-1 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">
                              {action.approver}
                            </span>{" "}
                            {action.decision} · {formatDate(action.timestamp)}
                            {action.note && (
                              <div className="mt-1.5 rounded-md bg-muted p-3 text-xs">
                                {action.note}
                              </div>
                            )}
                          </div>
                        ) : isCurrent ? (
                          (() => {
                            const ctx = approverContextFor(stage, request);
                            return (
                              <div className="mt-1 text-sm">
                                <span className="text-muted-foreground">
                                  Waiting on{" "}
                                </span>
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
                                {ctx.backup && (
                                  <div className="text-xs text-muted-foreground">
                                    Backup: {ctx.backup.name}
                                  </div>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          <div className="mt-1 text-sm text-muted-foreground">
                            Not yet reached
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>

          {/* ── Justification ── */}
          <Card>
            <CardContent className="p-6">
              <h2 className="font-semibold">Business justification</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground/90">
                {request.justification}
              </p>
            </CardContent>
          </Card>

          {/* ── Departure analysis ── */}
          {request.departure && (
            <Card>
              <CardContent className="p-6">
                <h2 className="font-semibold">Departure analysis</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                  <Detail
                    label="Departing employee"
                    value={request.departure.departingEmployee}
                  />
                  <Detail
                    label="Reason"
                    value={DEPARTURE_REASON_LABELS[request.departure.reason]}
                  />
                </div>
                {request.departure.trendNote && (
                  <div className="mt-3 rounded-md bg-muted p-3 text-xs">
                    <span className="font-medium">Trend note: </span>
                    {request.departure.trendNote}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── Labor-neutral check ── */}
          {request.laborNeutral && (
            <Card>
              <CardContent className="p-6">
                <h2 className="font-semibold">Labor-neutral alternative</h2>
                <p className="mt-2 text-sm">
                  Considered:{" "}
                  <span className="font-medium">
                    {request.laborNeutral.considered === "yes" ? "Yes" : "No"}
                  </span>
                </p>
                {request.laborNeutral.reasonNotPursued && (
                  <div className="mt-3 rounded-md bg-muted p-3 text-xs">
                    {request.laborNeutral.reasonNotPursued}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── Decision tree (read-only) ── */}
          {request.decisionTree && (
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Decision tree</h2>
                  {request.decisionOutcome && (
                    <Badge variant="muted">
                      {OUTCOME_LABELS[request.decisionOutcome]}
                    </Badge>
                  )}
                </div>
                <div className="mt-4">
                  {request.decisionOutcome && (
                    <div className="mb-4">
                      <OutcomeBanner outcome={request.decisionOutcome} />
                    </div>
                  )}
                  <DecisionTree value={request.decisionTree} readOnly />
                </div>
                {request.overrideJustification && (
                  <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs">
                    <div className="font-semibold text-amber-900">
                      Override justification
                    </div>
                    <div className="mt-1 text-amber-900/90">
                      {request.overrideJustification}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── HR triggers ── */}
          {request.hrTriggers && request.hrTriggers.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h2 className="font-semibold">HR-approval triggers</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {request.hrTriggers.map((t) => (
                    <li key={t}>
                      <Badge variant="default">{HR_TRIGGER_LABELS[t]}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* ── Decision panel ── */}
          {!isTerminal &&
            (() => {
              const ctx = approverContextFor(
                currentStage as ApprovalStage,
                request,
              );
              const canAct =
                !actingUser || actingUser.email === ctx.approver.email;
              return (
                <Card>
                  <CardContent className="space-y-4 p-6">
                    <div>
                      <h2 className="font-semibold">
                        {canAct
                          ? `Your decision · ${STAGE_LABELS[currentStage as ApprovalStage]}`
                          : `Waiting on ${ctx.approver.name}`}
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        This stage routes to{" "}
                        <span className="font-medium text-foreground">
                          {ctx.approver.name}
                        </span>
                        {ctx.scope ? ` · ${ctx.scope}` : ""}.{" "}
                        {canAct
                          ? "Approving advances it to the next approver; rejecting closes the request."
                          : `You're viewing as ${actingUser!.name}, so you can't act on this stage.`}
                      </p>
                    </div>

                    {canAct ? (
                      <>
                        <Textarea
                          placeholder="Add a note (optional)"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={onReject}>
                            <X className="h-4 w-4" /> Reject
                          </Button>
                          <Button onClick={onApprove}>
                            <Check className="h-4 w-4" /> Approve
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-end">
                        <Button
                          variant="outline"
                          onClick={() =>
                            setActingUser({
                              name: ctx.approver.name,
                              email: ctx.approver.email,
                              role: `${STAGE_LABELS[currentStage as ApprovalStage]}${
                                ctx.scope ? ` · ${ctx.scope}` : ""
                              }`,
                              group: "",
                            })
                          }
                        >
                          Switch to {ctx.approver.name} to act
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })()}
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-4 p-6">
              <h2 className="font-semibold">Details</h2>
              <Detail label="Level" value={request.level} />
              {plantForRequest(request) && (
                <Detail label="Plant" value={plantForRequest(request)!.name} />
              )}
              {segmentForRequest(request) && (
                <Detail
                  label="Segment"
                  value={segmentForRequest(request)!.name}
                />
              )}
              <Detail
                label="Employment"
                value={request.employmentType.replace("_", "-")}
              />
              <Detail
                label="Comp band"
                value={`${formatCurrency(request.salaryMin)} – ${formatCurrency(
                  request.salaryMax,
                )}`}
              />
              {request.bonus && (
                <Detail label="Bonus" value={formatBonus(request.bonus)} />
              )}
              <Detail
                label="Target start"
                value={formatDate(request.startDate)}
              />
              <Detail
                label="Submitted"
                value={formatDateTime(request.createdAt)}
              />
              {isTerminal ? (
                daysToResolve !== null && (
                  <Detail
                    label="Time to resolve"
                    value={formatDayCount(daysToResolve)}
                  />
                )
              ) : (
                <Detail
                  label={`Time in ${STAGE_LABELS[currentStage as ApprovalStage]}`}
                  value={formatDayCount(daysInCurrentStage)}
                />
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-6">
              <h2 className="font-semibold">Manager</h2>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {initials(request.manager)}
                </div>
                <div>
                  <div className="text-sm font-medium">{request.manager}</div>
                  <div className="text-xs text-muted-foreground">
                    {request.department}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium capitalize">{value}</span>
    </div>
  );
}
