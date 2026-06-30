// ---------------------------------------------------------------------------
// Approver resolution — the "who specifically approves THIS request" layer.
//
// Routing stages (lib/types.ts → STAGE_ORDER_BY_TYPE) say WHICH ROLE approves
// each step. This file resolves that role to a SPECIFIC PERSON, based on the
// request's plant (Plant Manager) or segment (HR Partner + Segment President).
// A plant rolls up to a segment, so a Direct Labor request only needs a plant —
// its segment (and therefore its HR Partner) is derived from the plant.
//
// SWAP-READY SEAM: today the plant/segment → person mapping lives in the PLANTS
// and SEGMENTS arrays below (a code registry — edit here, then publish). Later
// it can move to a Cosmos collection or come from ADP without touching any
// caller: keep approverFor() / approverContextFor() and re-point them at the
// new source.
// ---------------------------------------------------------------------------

import { ApprovalStage, HeadcountRequest } from "./types";

export type Approver = { name: string; email: string };

export type Plant = {
  id: string;
  name: string;
  segmentId: string; // plant rolls up to this segment
  manager: Approver;
  backup?: Approver; // covers the primary when out
};

export type Segment = {
  id: string;
  name: string;
  hrPartner: Approver;
  president: Approver;
};

// ===========================================================================
// ⚠️  PLACEHOLDER DATA — REPLACE WITH REAL VOMELA PLANTS, SEGMENTS & PEOPLE.
//
// This is the ONLY file to edit when a plant manager / HR Partner / Segment
// President changes — just ask Claude ("update St. Paul's plant manager to …").
//
// Each email MUST match that person's Microsoft sign-in (Entra) address, so the
// approval queue can show "only mine" once the signed-in identity is wired in.
// Names + emails below are invented stand-ins.
// ===========================================================================
export const SEGMENTS: readonly Segment[] = [
  {
    id: "graphics",
    name: "Graphics",
    hrPartner: { name: "Jordan Reyes", email: "jordan.reyes@vomela.com" },
    president: { name: "Casey Whitfield", email: "casey.whitfield@vomela.com" },
  },
  {
    id: "apparel",
    name: "Apparel",
    hrPartner: { name: "Sam Rivera", email: "sam.rivera@vomela.com" },
    president: { name: "Lee Ashford", email: "lee.ashford@vomela.com" },
  },
  {
    id: "corporate",
    name: "Corporate / Shared",
    hrPartner: { name: "Jordan Reyes", email: "jordan.reyes@vomela.com" },
    president: { name: "Casey Whitfield", email: "casey.whitfield@vomela.com" },
  },
] as const;

export const PLANTS: readonly Plant[] = [
  {
    id: "stp",
    name: "St. Paul",
    segmentId: "graphics",
    manager: { name: "Pat Halverson", email: "pat.halverson@vomela.com" },
    backup: { name: "Robin Cho", email: "robin.cho@vomela.com" },
  },
  {
    id: "phx",
    name: "Phoenix",
    segmentId: "graphics",
    manager: { name: "Dana Brooks", email: "dana.brooks@vomela.com" },
  },
  {
    id: "bna",
    name: "Nashville",
    segmentId: "apparel",
    manager: { name: "Chris Vogel", email: "chris.vogel@vomela.com" },
  },
] as const;

// Default approver per stage — used for the stages not yet plant/segment-scoped
// (Senior Leader, Functional Leader, CRO, CEO), and as the fallback approver
// when a request has no usable plant/segment mapping. Replace as above.
const DEFAULT_APPROVERS: Record<ApprovalStage, Approver> = {
  plant_manager: { name: "Unassigned — Plant Manager", email: "hr-routing@vomela.com" },
  hr_partner: { name: "Jordan Reyes", email: "jordan.reyes@vomela.com" },
  senior_leader: { name: "Morgan Tate", email: "morgan.tate@vomela.com" },
  segment_president: { name: "Casey Whitfield", email: "casey.whitfield@vomela.com" },
  talent_acquisition: { name: "Sam Okafor", email: "sam.okafor@vomela.com" },
  functional_leader: { name: "Riley Brennan", email: "riley.brennan@vomela.com" },
  cro: { name: "Devon Marsh", email: "devon.marsh@vomela.com" },
  ceo: { name: "Alex Donovan", email: "alex.donovan@vomela.com" },
};

const PLANTS_BY_ID: Record<string, Plant> = Object.fromEntries(
  PLANTS.map((p) => [p.id, p]),
);
const SEGMENTS_BY_ID: Record<string, Segment> = Object.fromEntries(
  SEGMENTS.map((s) => [s.id, s]),
);

// Options for the New Request form dropdowns.
export const plantOptions = () => PLANTS.map((p) => ({ id: p.id, name: p.name }));
export const segmentOptions = () =>
  SEGMENTS.map((s) => ({ id: s.id, name: s.name }));

export function plantForRequest(
  req: Pick<HeadcountRequest, "plant">,
): Plant | undefined {
  return req.plant ? PLANTS_BY_ID[req.plant] : undefined;
}

// A request's segment: explicit (SG&A / Growth) or derived from its plant
// (Direct Labor). Returns the Segment record, or undefined if unresolved.
export function segmentForRequest(
  req: Pick<HeadcountRequest, "segment" | "plant">,
): Segment | undefined {
  const segId =
    req.segment ?? (req.plant ? PLANTS_BY_ID[req.plant]?.segmentId : undefined);
  return segId ? SEGMENTS_BY_ID[segId] : undefined;
}

export type ApproverContext = {
  approver: Approver;
  backup?: Approver;
  scope: string | null; // e.g. "St. Paul plant" / "Graphics segment"
  unmapped: boolean; // true when no real mapping was found (fallback in use)
};

// Resolve the specific approver (plus display context) for a stage + request.
export function approverContextFor(
  stage: ApprovalStage,
  req: Pick<HeadcountRequest, "plant" | "segment">,
): ApproverContext {
  switch (stage) {
    case "plant_manager": {
      const p = plantForRequest(req);
      if (p)
        return {
          approver: p.manager,
          backup: p.backup,
          scope: `${p.name} plant`,
          unmapped: false,
        };
      return { approver: DEFAULT_APPROVERS.plant_manager, scope: null, unmapped: true };
    }
    case "hr_partner": {
      const s = segmentForRequest(req);
      if (s)
        return { approver: s.hrPartner, scope: `${s.name} segment`, unmapped: false };
      return { approver: DEFAULT_APPROVERS.hr_partner, scope: null, unmapped: true };
    }
    case "segment_president": {
      const s = segmentForRequest(req);
      if (s)
        return { approver: s.president, scope: `${s.name} segment`, unmapped: false };
      return {
        approver: DEFAULT_APPROVERS.segment_president,
        scope: null,
        unmapped: true,
      };
    }
    default:
      return { approver: DEFAULT_APPROVERS[stage], scope: null, unmapped: false };
  }
}

// Just the person — for history entries and notifications.
export function approverFor(
  stage: ApprovalStage,
  req: Pick<HeadcountRequest, "plant" | "segment">,
): Approver {
  return approverContextFor(stage, req).approver;
}

// Context-free default (no request) — used for out-of-process HR review.
export function defaultApprover(stage: ApprovalStage): Approver {
  return DEFAULT_APPROVERS[stage];
}

// ---------------------------------------------------------------------------
// Roster for the "Act as / View as" tester proxy (see lib/proxy.ts). Every
// person who can appear as an approver, deduped by email, with a display role
// and a group for the picker's optgroups.
// ---------------------------------------------------------------------------
export type ActingUser = {
  name: string;
  email: string;
  role: string;
  group: string;
};

export const PROXY_GROUPS = [
  "Plant Managers",
  "HR Partners",
  "Segment Presidents",
  "Leadership",
] as const;

export function allApprovers(): ActingUser[] {
  const raw: ActingUser[] = [];
  for (const p of PLANTS) {
    raw.push({ ...p.manager, role: `Plant Manager · ${p.name}`, group: "Plant Managers" });
    if (p.backup)
      raw.push({
        ...p.backup,
        role: `Plant Manager backup · ${p.name}`,
        group: "Plant Managers",
      });
  }
  for (const s of SEGMENTS) {
    raw.push({ ...s.hrPartner, role: `HR Partner · ${s.name}`, group: "HR Partners" });
    raw.push({
      ...s.president,
      role: `Segment President · ${s.name}`,
      group: "Segment Presidents",
    });
  }
  raw.push({ ...DEFAULT_APPROVERS.senior_leader, role: "Senior Leader", group: "Leadership" });
  raw.push({
    ...DEFAULT_APPROVERS.functional_leader,
    role: "Functional Leader",
    group: "Leadership",
  });
  raw.push({ ...DEFAULT_APPROVERS.cro, role: "CRO", group: "Leadership" });
  raw.push({ ...DEFAULT_APPROVERS.ceo, role: "CEO", group: "Leadership" });

  // Dedupe by email; a person holding several roles (e.g. one HR Partner across
  // two segments) gets their role labels joined.
  const byEmail = new Map<string, ActingUser>();
  for (const u of raw) {
    const ex = byEmail.get(u.email);
    if (ex) {
      if (!ex.role.includes(u.role)) ex.role += `; ${u.role}`;
    } else {
      byEmail.set(u.email, { ...u });
    }
  }
  return [...byEmail.values()];
}
