"use client";

import {
  DecisionTreeAnswers,
  DecisionOutcome,
  OUTCOME_LABELS,
  YesNo,
  evaluateDecisionTree,
} from "@/lib/types";
import { Input, Textarea } from "@/components/ui/input";
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Step = {
  key: keyof DecisionTreeAnswers;
  label: string;
  question: string;
  followUp?: {
    when: YesNo;
    key: keyof DecisionTreeAnswers;
    question: string;
  };
};

const STEPS: Step[] = [
  {
    key: "businessNeed",
    label: "Business Need",
    question: "Does the role directly support a critical business objective?",
  },
  {
    key: "strategicAlignment",
    label: "Strategic Alignment",
    question: "Does the role align with org priorities and future goals?",
    followUp: {
      when: "no",
      key: "alternativesConsidered",
      question:
        "Have you considered alternatives (restructure, technology, or reallocation)?",
    },
  },
  {
    key: "budgetAvailable",
    label: "Budget & Financial Impact",
    question: "Is there budget available for this position?",
  },
  {
    key: "workloadImpact",
    label: "Workload & Capacity",
    question:
      "If left vacant, will it negatively impact a customer or critical workstream?",
    followUp: {
      when: "yes",
      key: "internalCandidate",
      question: "Is there an internal candidate ready to step in?",
    },
  },
  {
    key: "skillsRequired",
    label: "Skills & Competencies",
    question:
      "Are updated or different skills required to meet the evolving needs of the business?",
  },
  {
    key: "employeeImpact",
    label: "Employee Impact",
    question:
      "Would not backfilling negatively affect morale, quality, or engagement on the team?",
  },
  {
    key: "executiveApproval",
    label: "Executive Approval",
    question: "Has executive approval been obtained or aligned to in advance?",
  },
];

const outcomeStyle: Record<
  DecisionOutcome,
  { tint: string; icon: typeof CheckCircle2 }
> = {
  consider_backfilling: {
    tint: "bg-emerald-50 border-emerald-200 text-emerald-900",
    icon: CheckCircle2,
  },
  consider_alternatives: {
    tint: "bg-pink-50 border-pink-200 text-pink-900",
    icon: HelpCircle,
  },
  consider_not_backfilling: {
    tint: "bg-amber-50 border-amber-200 text-amber-900",
    icon: AlertTriangle,
  },
  do_not_backfill: {
    tint: "bg-rose-50 border-rose-200 text-rose-900",
    icon: XCircle,
  },
};

export function DecisionTree({
  value,
  onChange,
  readOnly = false,
}: {
  value: Partial<DecisionTreeAnswers>;
  onChange?: (next: Partial<DecisionTreeAnswers>) => void;
  readOnly?: boolean;
}) {
  function set<K extends keyof DecisionTreeAnswers>(
    key: K,
    v: DecisionTreeAnswers[K],
  ) {
    if (!onChange) return;
    onChange({ ...value, [key]: v });
  }

  const allAnswered = STEPS.every((s) => {
    const ans = value[s.key];
    if (!ans) return false;
    if (s.followUp && ans === s.followUp.when) {
      return Boolean(value[s.followUp.key]);
    }
    return true;
  });

  const outcome = allAnswered
    ? evaluateDecisionTree(value as DecisionTreeAnswers)
    : null;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground">
        Per Vomela Rules of Engagement, work through each gate top-to-bottom. A
        "No" answer routes to <em>consider alternatives</em> or{" "}
        <em>consider not backfilling</em> before approval continues.
      </div>

      <ol className="space-y-3">
        {STEPS.map((step, idx) => {
          const ans = value[step.key] as YesNo | undefined;
          return (
            <li
              key={step.key}
              className="rounded-lg border bg-card p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {step.label}
                  </div>
                  <div className="mt-0.5 text-sm font-medium">
                    {step.question}
                  </div>
                  <YesNoToggle
                    value={ans}
                    onChange={(v) => set(step.key, v)}
                    readOnly={readOnly}
                  />
                  {step.followUp && ans === step.followUp.when && (
                    <div className="mt-3 rounded-md border border-pink-200 bg-pink-50/60 p-3">
                      <div className="text-xs font-semibold text-pink-900">
                        Follow-up
                      </div>
                      <div className="mt-0.5 text-sm">
                        {step.followUp.question}
                      </div>
                      <YesNoToggle
                        value={value[step.followUp.key] as YesNo | undefined}
                        onChange={(v) =>
                          set(step.followUp!.key, v)
                        }
                        readOnly={readOnly}
                      />
                      {step.followUp.key === "internalCandidate" &&
                        value.internalCandidate === "yes" && (
                          <div className="mt-3">
                            <label className="text-xs font-medium text-pink-900">
                              Candidate name and title{" "}
                              <span className="font-normal text-pink-900/70">
                                (optional)
                              </span>
                            </label>
                            {readOnly ? (
                              <div className="mt-1 text-sm">
                                {value.internalCandidateDetails || (
                                  <span className="italic text-muted-foreground">
                                    Not provided
                                  </span>
                                )}
                              </div>
                            ) : (
                              <>
                                <Input
                                  className="mt-1 bg-background"
                                  value={value.internalCandidateDetails ?? ""}
                                  onChange={(e) =>
                                    set(
                                      "internalCandidateDetails",
                                      e.target.value,
                                    )
                                  }
                                  placeholder="e.g. Jamie Lin — Senior Press Operator"
                                />
                                <div className="mt-1 text-xs text-pink-900/70">
                                  Tip: include both the name <em>and</em>{" "}
                                  current role so approvers know who they'd be
                                  moving.
                                </div>
                              </>
                            )}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {!readOnly && onChange && (
        <div>
          <label className="text-sm font-medium">
            Notes (optional)
          </label>
          <Textarea
            className="mt-1"
            rows={3}
            value={value.notes ?? ""}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Context for approvers — alternatives explored, urgency, dependencies."
          />
        </div>
      )}

      {outcome && <OutcomeBanner outcome={outcome} />}
    </div>
  );
}

function YesNoToggle({
  value,
  onChange,
  readOnly,
}: {
  value: YesNo | undefined;
  onChange: (v: YesNo) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="mt-2 flex gap-2">
      {(["yes", "no"] as YesNo[]).map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            disabled={readOnly}
            onClick={() => onChange(opt)}
            className={cn(
              "rounded-md border px-3 py-1 text-xs font-medium transition-colors",
              active
                ? opt === "yes"
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-rose-500 bg-rose-500 text-white"
                : "border-input bg-background text-muted-foreground hover:bg-accent",
              readOnly && "opacity-90 cursor-default",
            )}
          >
            {opt === "yes" ? "Yes" : "No"}
          </button>
        );
      })}
    </div>
  );
}

export function OutcomeBanner({ outcome }: { outcome: DecisionOutcome }) {
  const { tint, icon: Icon } = outcomeStyle[outcome];
  return (
    <div className={cn("flex items-start gap-3 rounded-lg border p-4", tint)}>
      <Icon className="h-5 w-5 shrink-0" />
      <div>
        <div className="text-sm font-semibold">{OUTCOME_LABELS[outcome]}</div>
        <div className="mt-0.5 text-xs">
          {outcome === "consider_backfilling" &&
            "All gates cleared. Submit for approval."}
          {outcome === "consider_alternatives" &&
            "One or more gates returned 'No'. Document the alternatives explored before continuing."}
          {outcome === "consider_not_backfilling" &&
            "Business need is not clearly established. Reassess scope or timing."}
          {outcome === "do_not_backfill" &&
            "Executive alignment has not been obtained. Submission will not route until secured."}
        </div>
      </div>
    </div>
  );
}
