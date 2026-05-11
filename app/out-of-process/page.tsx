"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import {
  OutOfProcessType,
  OUT_OF_PROCESS_LABELS,
} from "@/lib/types";
import { DEPARTMENTS } from "@/lib/seed";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";
import {
  AlertCircle,
  Check,
  X,
  Plus,
  Inbox,
} from "lucide-react";

export default function OutOfProcessPage() {
  const items = useStore((s) => s.outOfProcess);
  const create = useStore((s) => s.createOutOfProcess);
  const decide = useStore((s) => s.decideOutOfProcess);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    type: "reclassification" as OutOfProcessType,
    manager: "",
    department: DEPARTMENTS[0],
    subject: "",
    context: "",
  });

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    create(form);
    setForm({
      type: "reclassification",
      manager: "",
      department: DEPARTMENTS[0],
      subject: "",
      context: "",
    });
    setShowForm(false);
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Out of Process Hiring
          </h1>
          <p className="mt-1 text-muted-foreground">
            Per Vomela Rules of Engagement (Slide 11) — these requests bypass
            the standard headcount approval flow and route directly to HR for
            review.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "New out-of-process request"}
        </Button>
      </div>

      {/* Context card */}
      <Card className="border-amber-200 bg-amber-50/40">
        <CardContent className="flex items-start gap-3 p-5 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <div className="font-semibold text-amber-900">
              When to use this page
            </div>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-amber-900/80">
              <li>
                <strong>Job reclassifications</strong> — change in title, FLSA,
                or scope of an existing role
              </li>
              <li>
                <strong>Temporary employee conversion</strong> — moving a
                contractor or temp to FTE
              </li>
              <li>
                <strong>Restructuring</strong> — role moves driven by org
                changes (matrix, shared services)
              </li>
              <li>
                <strong>Opportunistic hiring</strong> — strong candidate
                outside the staffing plan
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* New form */}
      {showForm && (
        <Card>
          <CardContent className="p-6">
            <form onSubmit={submit} className="space-y-5">
              <h2 className="font-semibold">New out-of-process request</h2>
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Type" required>
                  <Select
                    value={form.type}
                    onChange={(e) =>
                      update("type", e.target.value as OutOfProcessType)
                    }
                  >
                    {(
                      Object.keys(OUT_OF_PROCESS_LABELS) as OutOfProcessType[]
                    ).map((t) => (
                      <option key={t} value={t}>
                        {OUT_OF_PROCESS_LABELS[t]}
                      </option>
                    ))}
                  </Select>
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
                <Field label="Submitting manager" required>
                  <Input
                    required
                    value={form.manager}
                    onChange={(e) => update("manager", e.target.value)}
                    placeholder="Your name"
                  />
                </Field>
                <Field label="Subject (employee or role)" required>
                  <Input
                    required
                    value={form.subject}
                    onChange={(e) => update("subject", e.target.value)}
                    placeholder="e.g. Alex W. (temp, 7 mo.) or 'ISR → Sales Consultant'"
                  />
                </Field>
              </div>
              <Field label="Context for HR" required>
                <Textarea
                  required
                  rows={4}
                  value={form.context}
                  onChange={(e) => update("context", e.target.value)}
                  placeholder="Why is this needed? What's the comp/title/scope change? What does HR need to know to evaluate?"
                />
              </Field>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Submit for HR review</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* List */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Inbox className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="font-medium">No out-of-process requests</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground">
                    {r.id}
                  </span>
                  <Badge
                    variant={
                      r.status === "approved"
                        ? "approved"
                        : r.status === "rejected"
                          ? "rejected"
                          : "pending"
                    }
                  >
                    {r.status === "pending_hr_review"
                      ? "Pending HR Review"
                      : r.status === "approved"
                        ? "Approved"
                        : "Rejected"}
                  </Badge>
                  <Badge variant="muted">{OUT_OF_PROCESS_LABELS[r.type]}</Badge>
                </div>
                <div className="mt-2 font-medium">{r.subject}</div>
                <div className="mt-0.5 text-sm text-muted-foreground">
                  {r.department} · {r.manager} · {formatDate(r.createdAt)}
                </div>
                <div className="mt-3 rounded-md bg-muted p-3 text-sm">
                  {r.context}
                </div>

                {r.status === "pending_hr_review" ? (
                  <div className="mt-4 space-y-2">
                    <Label>HR review note (optional)</Label>
                    <Textarea
                      rows={2}
                      value={reviewNotes[r.id] ?? ""}
                      onChange={(e) =>
                        setReviewNotes((cur) => ({
                          ...cur,
                          [r.id]: e.target.value,
                        }))
                      }
                      placeholder="Decision reasoning, comp validation, FLSA notes…"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          decide(r.id, "rejected", reviewNotes[r.id])
                        }
                      >
                        <X className="h-4 w-4" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          decide(r.id, "approved", reviewNotes[r.id])
                        }
                      >
                        <Check className="h-4 w-4" /> Approve
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 rounded-md border bg-card p-3 text-xs">
                    <div className="font-semibold">
                      {r.reviewer} ·{" "}
                      <span
                        className={
                          r.status === "approved"
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }
                      >
                        {r.status}
                      </span>
                      {r.reviewedAt && ` · ${formatDate(r.reviewedAt)}`}
                    </div>
                    {r.reviewNote && (
                      <div className="mt-1 text-muted-foreground">
                        {r.reviewNote}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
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
