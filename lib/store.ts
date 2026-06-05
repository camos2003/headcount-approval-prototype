"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { serverStateStorage } from "./state-storage";
import {
  HeadcountRequest,
  ApprovalStage,
  OutOfProcessRequest,
  Notification,
  TA_PARTNERS,
  IT_PARTNERS,
  initialStatus,
  nextStatus,
  stageForStatus,
} from "./types";
import {
  SEED_REQUESTS,
  SEED_OUT_OF_PROCESS,
  SEED_NOTIFICATIONS,
} from "./seed";

// Placeholder approver names by stage. talent_acquisition is retained for
// orphan-safety (any legacy localStorage data still at pending_talent_acquisition
// will render with this label) — TA is no longer in any active routing chain.
const APPROVER_BY_STAGE: Record<ApprovalStage, string> = {
  plant_manager: "Pat Halverson (Plant Manager)",
  hr_partner: "Jordan Reyes (HR Partner)",
  senior_leader: "Morgan Tate (Senior Leader)",
  segment_president: "Casey Whitfield (Segment President)",
  talent_acquisition: "Sam Okafor (Talent Acquisition)",
  functional_leader: "Riley Brennan (Functional Leader)",
  cro: "Devon Marsh (CRO)",
  ceo: "Alex Donovan (CEO)",
};

type NewRequestInput = Omit<
  HeadcountRequest,
  "id" | "status" | "createdAt" | "history"
>;

type NewOutOfProcessInput = Omit<
  OutOfProcessRequest,
  "id" | "status" | "createdAt" | "reviewer" | "reviewNote" | "reviewedAt"
>;

type Store = {
  requests: HeadcountRequest[];
  outOfProcess: OutOfProcessRequest[];
  notifications: Notification[];
  createRequest: (input: NewRequestInput) => string;
  approve: (id: string, note?: string) => void;
  reject: (id: string, note?: string) => void;
  createOutOfProcess: (input: NewOutOfProcessInput) => string;
  decideOutOfProcess: (
    id: string,
    decision: "approved" | "rejected",
    note?: string,
  ) => void;
  markNotificationRead: (id: string) => void;
  dismissNotification: (id: string) => void;
  reset: () => void;
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      requests: SEED_REQUESTS,
      outOfProcess: SEED_OUT_OF_PROCESS,
      notifications: SEED_NOTIFICATIONS,

      createRequest: (input) => {
        const id = `HC-${1043 + Math.floor(Math.random() * 200)}`;
        const newReq: HeadcountRequest = {
          ...input,
          id,
          status: initialStatus(input.requestType),
          createdAt: new Date().toISOString(),
          history: [],
        };
        set({ requests: [newReq, ...get().requests] });
        return id;
      },

      approve: (id, note) => {
        set((state) => {
          const fanout: Notification[] = [];
          const requests = state.requests.map((r) => {
            if (r.id !== id) return r;
            const stage = stageForStatus(r.status);
            if (!stage) return r;
            const next = nextStatus(r.requestType, stage);
            const ts = new Date().toISOString();
            const updated: HeadcountRequest = {
              ...r,
              status: next,
              history: [
                ...r.history,
                {
                  stage,
                  approver: APPROVER_BY_STAGE[stage],
                  decision: "approved",
                  note,
                  timestamp: ts,
                },
              ],
            };

            // Final-approval fan-outs — when this approval is the LAST in
            // the chain (next === "approved"). Two recipient classes fire
            // independently; the SG&A flow triggers both on the same
            // approval event.
            if (next === "approved") {
              // IT — fires on EVERY request type's final approval.
              // Provisioning context: laptop / accounts / accesses.
              fanout.push(
                ...IT_PARTNERS.map(
                  (p): Notification => ({
                    id: `NTF-${p.id}-${id}`,
                    kind: "it_final_approval",
                    requestId: id,
                    recipientId: p.id,
                    recipientName: p.name,
                    recipientEmail: p.email,
                    title: `Provision new hire — ${r.roleTitle}`,
                    message: `${r.roleTitle} (${r.department}) approved. Submitted by ${r.manager}. Start date: ${r.startDate}. Prep laptop / accounts / accesses.`,
                    createdAt: ts,
                    read: false,
                    dismissed: false,
                  }),
                ),
              );

              // TA — additionally fires only on SG&A backfill final approval.
              // Sourcing context: open the requisition.
              if (r.requestType === "sga_backfill") {
                fanout.push(
                  ...TA_PARTNERS.map(
                    (p): Notification => ({
                      id: `NTF-${p.id}-${id}`,
                      kind: "sga_final_approval",
                      requestId: id,
                      recipientId: p.id,
                      recipientName: p.name,
                      recipientEmail: p.email,
                      title: `SG&A backfill approved — ${r.roleTitle}`,
                      message: `${r.roleTitle} (${r.department}) submitted by ${r.manager} cleared final approval. Open the requisition when ready.`,
                      createdAt: ts,
                      read: false,
                      dismissed: false,
                    }),
                  ),
                );
              }
            }

            return updated;
          });
          return {
            requests,
            notifications: [...fanout, ...state.notifications],
          };
        });
      },

      reject: (id, note) => {
        set({
          requests: get().requests.map((r) => {
            if (r.id !== id) return r;
            const stage = stageForStatus(r.status);
            if (!stage) return r;
            return {
              ...r,
              status: "rejected",
              history: [
                ...r.history,
                {
                  stage,
                  approver: APPROVER_BY_STAGE[stage],
                  decision: "rejected",
                  note,
                  timestamp: new Date().toISOString(),
                },
              ],
            };
          }),
        });
      },

      createOutOfProcess: (input) => {
        const id = `OOP-${201 + Math.floor(Math.random() * 200)}`;
        const newReq: OutOfProcessRequest = {
          ...input,
          id,
          status: "pending_hr_review",
          createdAt: new Date().toISOString(),
        };
        set({ outOfProcess: [newReq, ...get().outOfProcess] });
        return id;
      },

      decideOutOfProcess: (id, decision, note) => {
        set({
          outOfProcess: get().outOfProcess.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: decision,
                  reviewer: APPROVER_BY_STAGE.hr_partner,
                  reviewNote: note,
                  reviewedAt: new Date().toISOString(),
                }
              : r,
          ),
        });
      },

      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        }));
      },

      dismissNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, dismissed: true } : n,
          ),
        }));
      },

      reset: () =>
        set({
          requests: SEED_REQUESTS,
          outOfProcess: SEED_OUT_OF_PROCESS,
          notifications: SEED_NOTIFICATIONS,
        }),
    }),
    {
      // v3: TA removed from sga_backfill routing chain; notifications slice added.
      name: "headcount-store-v3",
      // Persistence moved from localStorage → Cosmos (MongoDB) via /api/state.
      // Hydration is async now: first paint shows the seed initial state, then
      // the store rehydrates from the server. Only the data slices are persisted.
      storage: createJSONStorage(() => serverStateStorage),
      partialize: (state) => ({
        requests: state.requests,
        outOfProcess: state.outOfProcess,
        notifications: state.notifications,
      }),
    },
  ),
);
