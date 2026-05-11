"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  HeadcountRequest,
  ApprovalStage,
  OutOfProcessRequest,
  initialStatus,
  nextStatus,
  stageForStatus,
} from "./types";
import { SEED_REQUESTS, SEED_OUT_OF_PROCESS } from "./seed";

// Placeholder approver names by stage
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
  createRequest: (input: NewRequestInput) => string;
  approve: (id: string, note?: string) => void;
  reject: (id: string, note?: string) => void;
  createOutOfProcess: (input: NewOutOfProcessInput) => string;
  decideOutOfProcess: (
    id: string,
    decision: "approved" | "rejected",
    note?: string,
  ) => void;
  reset: () => void;
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      requests: SEED_REQUESTS,
      outOfProcess: SEED_OUT_OF_PROCESS,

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
        set({
          requests: get().requests.map((r) => {
            if (r.id !== id) return r;
            const stage = stageForStatus(r.status);
            if (!stage) return r;
            return {
              ...r,
              status: nextStatus(r.requestType, stage),
              history: [
                ...r.history,
                {
                  stage,
                  approver: APPROVER_BY_STAGE[stage],
                  decision: "approved",
                  note,
                  timestamp: new Date().toISOString(),
                },
              ],
            };
          }),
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

      reset: () =>
        set({
          requests: SEED_REQUESTS,
          outOfProcess: SEED_OUT_OF_PROCESS,
        }),
    }),
    { name: "headcount-store-v2" },
  ),
);
