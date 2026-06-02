"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import {
  REQUEST_TYPE_LABELS,
  STAGE_LABELS,
  stageForStatus,
  type ApprovalStage,
  type HeadcountRequest,
} from "@/lib/types";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Sprout,
  X,
} from "lucide-react";

type StatusFilter = "pending" | "approved" | "rejected";

const FILTER_LABELS: Record<StatusFilter, string> = {
  pending: "In review",
  approved: "Approved",
  rejected: "Rejected",
};

const VALID_FILTERS: ReadonlyArray<StatusFilter> = [
  "pending",
  "approved",
  "rejected",
];

// Stage order used when grouping the "In review" drill-down.
// Mirrors the typical flow across all request types.
// Note: Talent Acquisition is intentionally omitted — TA is informed via
// in-tool notification on SG&A final approval, not an approver. The enum
// value still exists in lib/types.ts for orphan-safety with legacy data.
const STAGE_GROUP_ORDER: ApprovalStage[] = [
  "plant_manager",
  "senior_leader",
  "functional_leader",
  "hr_partner",
  "segment_president",
  "cro",
  "ceo",
];

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardInner />
    </Suspense>
  );
}

function DashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requests = useStore((s) => s.requests);

  const rawStatus = searchParams.get("status");
  const filter: StatusFilter | null =
    rawStatus && (VALID_FILTERS as readonly string[]).includes(rawStatus)
      ? (rawStatus as StatusFilter)
      : null;

  const setFilter = (next: StatusFilter | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === null) {
      params.delete("status");
    } else {
      params.set("status", next);
    }
    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
  };

  const toggleFilter = (next: StatusFilter) =>
    setFilter(filter === next ? null : next);

  const pending = requests.filter((r) => r.status.startsWith("pending")).length;
  const approved = requests.filter((r) => r.status === "approved").length;
  const rejected = requests.filter((r) => r.status === "rejected").length;

  const visibleRequests = requests.filter((r) => {
    if (filter === null) return true;
    if (filter === "pending") return r.status.startsWith("pending");
    return r.status === filter;
  });

  // Group "In review" by the stage each request is waiting on.
  const groupedByStage =
    filter === "pending"
      ? STAGE_GROUP_ORDER.map((stage) => ({
          stage,
          items: visibleRequests.filter(
            (r) => stageForStatus(r.status) === stage,
          ),
        })).filter((g) => g.items.length > 0)
      : null;

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            All headcount requests across the organization.
          </p>
        </div>
        <Link href="/requests/new">
          <Button>
            <Plus className="h-4 w-4" />
            New request
          </Button>
        </Link>
      </div>

      {/* Ownership-mindset prompt — Slide 3 */}
      <Card className="border-emerald-200 bg-emerald-50/50">
        <CardContent className="flex items-start gap-4 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Sprout className="h-5 w-5" />
          </div>
          <div className="text-sm">
            <div className="font-semibold text-emerald-900">
              Before backfilling, ask…
            </div>
            <p className="mt-1 text-emerald-900/80">
              "When a plant wilts, a gardener doesn't automatically replant the
              same one — they assess what the garden needs now." Has the
              environment changed? Could another part of the system absorb this
              function?
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat
          label="In review"
          value={pending}
          icon={Clock}
          tint="amber"
          active={filter === "pending"}
          onClick={() => toggleFilter("pending")}
        />
        <Stat
          label="Approved"
          value={approved}
          icon={CheckCircle2}
          tint="emerald"
          active={filter === "approved"}
          onClick={() => toggleFilter("approved")}
        />
        <Stat
          label="Rejected"
          value={rejected}
          icon={XCircle}
          tint="rose"
          active={filter === "rejected"}
          onClick={() => toggleFilter("rejected")}
        />
      </div>

      <Card>
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-semibold">
            {filter ? FILTER_LABELS[filter] : "Recent requests"}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {filter
                ? `${visibleRequests.length} of ${requests.length}`
                : `${requests.length}`}
            </span>
          </h2>
          {filter && (
            <button
              onClick={() => setFilter(null)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-3 w-3" />
              Clear filter
            </button>
          )}
        </div>
        <CardContent className="p-0">
          {visibleRequests.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-muted-foreground">
              No requests with this status.
            </div>
          ) : groupedByStage ? (
            <div className="divide-y">
              {groupedByStage.map(({ stage, items }) => (
                <div key={stage}>
                  <div className="flex items-center justify-between bg-muted/40 px-6 py-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Waiting on {STAGE_LABELS[stage]}
                    </div>
                    <Badge variant="muted">{items.length}</Badge>
                  </div>
                  <ul className="divide-y">
                    {items.map((r) => (
                      <RequestRow key={r.id} request={r} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <ul className="divide-y">
              {visibleRequests.map((r) => (
                <RequestRow key={r.id} request={r} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function RequestRow({ request: r }: { request: HeadcountRequest }) {
  return (
    <li>
      <Link
        href={`/requests/detail?id=${r.id}`}
        className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-accent/40"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground">
              {r.id}
            </span>
            <StatusBadge status={r.status} />
            <Badge variant="muted">{REQUEST_TYPE_LABELS[r.requestType]}</Badge>
          </div>
          <div className="mt-1 truncate text-sm font-medium">
            {r.roleTitle}{" "}
            <span className="font-normal text-muted-foreground">
              · {r.department}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {r.manager} · submitted {formatDateTime(r.createdAt)} · start{" "}
            {formatDate(r.startDate)} · {formatCurrency(r.salaryMin)}–
            {formatCurrency(r.salaryMax)}
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </li>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tint,
  active,
  onClick,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tint: "amber" | "emerald" | "rose";
  active: boolean;
  onClick: () => void;
}) {
  const tintMap = {
    amber: "bg-amber-100 text-amber-700",
    emerald: "bg-emerald-100 text-emerald-700",
    rose: "bg-rose-100 text-rose-700",
  };
  const ringMap = {
    amber: "ring-amber-400",
    emerald: "ring-emerald-400",
    rose: "ring-rose-400",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "group rounded-xl text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        active && `ring-2 ring-offset-2 ${ringMap[tint]}`,
      )}
    >
      <Card
        className={cn(
          "transition-shadow group-hover:shadow-md",
          active && "border-transparent",
        )}
      >
        <CardContent className="flex items-center justify-between p-6">
          <div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              {label}
              <ArrowRight
                className={cn(
                  "h-3 w-3 transition-all",
                  active
                    ? "translate-x-0 opacity-100"
                    : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100",
                )}
              />
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-tight">
              {value}
            </div>
          </div>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg ${tintMap[tint]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </CardContent>
      </Card>
    </button>
  );
}
