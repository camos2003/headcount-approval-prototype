// Server-backed persistence for the Zustand store. Replaces the old
// localStorage backend: the client's persist middleware now reads/writes the
// whole app state here (see lib/state-storage.ts), and this route maps that
// state onto the real Mongo collections in the `hr` database.
//
// GET  → assemble { state: { requests, outOfProcess, notifications }, version }
//        from the three collections. Seeds them from lib/seed on first run
//        (all empty), so a fresh Cosmos database comes up populated.
// PUT  → replace each collection with the client's current arrays.
//
// SECURITY: this route is currently UNAUTHENTICATED. Until the Entra/oauth2-proxy
// gate ships (see ENGINEERING-BRIEF-AUTH-AUDIT.md), do not expose it publicly with
// real HR data. Errors are never serialized to the response and driver errors are
// redacted before logging (the Mongo URI carries the password).

import { NextRequest, NextResponse } from "next/server";
import { getDb, COLLECTIONS, redactMongoError } from "@/lib/mongo";
import { ensureSchema } from "@/lib/migrate";
import {
  SEED_REQUESTS,
  SEED_OUT_OF_PROCESS,
  SEED_NOTIFICATIONS,
} from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PERSIST_VERSION = 0;

// Defensive bound on a single client push. The whole dataset is dozens of docs;
// anything past this is malformed or abusive.
const MAX_DOCS_PER_COLLECTION = 5000;

// Drop Mongo's _id so the payload round-trips cleanly back through PUT.
function strip<T>(docs: T[]): T[] {
  return docs.map((d) => {
    const { _id, ...rest } = d as Record<string, unknown>;
    return rest as T;
  });
}

// Validate a client-supplied slice: must be an array within bounds, and every
// doc must be a plain object (no array/primitive) with no Mongo operator keys
// ($-prefixed / dotted) that could poison later queries.
function validateSlice(
  value: unknown,
  name: string,
  requireId: boolean,
): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    throw new BadRequest(`${name} must be an array`);
  }
  if (value.length > MAX_DOCS_PER_COLLECTION) {
    throw new BadRequest(`${name} exceeds ${MAX_DOCS_PER_COLLECTION} docs`);
  }
  for (const doc of value) {
    if (doc === null || typeof doc !== "object" || Array.isArray(doc)) {
      throw new BadRequest(`${name} contains a non-object entry`);
    }
    for (const k of Object.keys(doc as object)) {
      if (k.startsWith("$") || k.includes(".")) {
        throw new BadRequest(`${name} contains an illegal key: ${k}`);
      }
    }
    if (requireId && typeof (doc as { id?: unknown }).id !== "string") {
      throw new BadRequest(`${name} entry is missing a string id`);
    }
  }
  return value as Record<string, unknown>[];
}

class BadRequest extends Error {}

export async function GET() {
  try {
    // Defensive: ensure collections + indexes exist even if the boot-time
    // migration (instrumentation.ts) didn't run or failed. Cached → cheap.
    await ensureSchema();
    const db = await getDb();
    const [requests, outOfProcess, notifications] = await Promise.all([
      db.collection(COLLECTIONS.requests).find().toArray(),
      db.collection(COLLECTIONS.outOfProcess).find().toArray(),
      db.collection(COLLECTIONS.notifications).find().toArray(),
    ]);

    // First run against a fresh cluster: seed the collections.
    if (requests.length === 0 && outOfProcess.length === 0 && notifications.length === 0) {
      await Promise.all([
        SEED_REQUESTS.length
          ? db.collection(COLLECTIONS.requests).insertMany(structuredClone(SEED_REQUESTS))
          : null,
        SEED_OUT_OF_PROCESS.length
          ? db.collection(COLLECTIONS.outOfProcess).insertMany(structuredClone(SEED_OUT_OF_PROCESS))
          : null,
        SEED_NOTIFICATIONS.length
          ? db.collection(COLLECTIONS.notifications).insertMany(structuredClone(SEED_NOTIFICATIONS))
          : null,
      ]);
      return NextResponse.json({
        state: {
          requests: SEED_REQUESTS,
          outOfProcess: SEED_OUT_OF_PROCESS,
          notifications: SEED_NOTIFICATIONS,
        },
        version: PERSIST_VERSION,
      });
    }

    return NextResponse.json({
      state: {
        requests: strip(requests),
        outOfProcess: strip(outOfProcess),
        notifications: strip(notifications),
      },
      version: PERSIST_VERSION,
    });
  } catch (e) {
    console.error("[state:GET] failed:", redactMongoError(e));
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "invalid_json" }, { status: 400 });
    }

    const state = (body as { state?: Record<string, unknown> })?.state ?? {};
    let requests: Record<string, unknown>[];
    let outOfProcess: Record<string, unknown>[];
    let notifications: Record<string, unknown>[];
    try {
      requests = validateSlice(state.requests ?? [], "requests", true);
      outOfProcess = validateSlice(state.outOfProcess ?? [], "outOfProcess", true);
      notifications = validateSlice(state.notifications ?? [], "notifications", false);
    } catch (e) {
      // Validation messages are safe (no secrets) and help the client.
      return NextResponse.json(
        { error: e instanceof BadRequest ? e.message : "invalid_body" },
        { status: 400 },
      );
    }

    await ensureSchema();
    const db = await getDb();

    // Replace-all per collection. Volume is tiny; sequential for simplicity.
    const reqCol = db.collection(COLLECTIONS.requests);
    await reqCol.deleteMany({});
    if (requests.length) await reqCol.insertMany(strip(requests));

    const oopCol = db.collection(COLLECTIONS.outOfProcess);
    await oopCol.deleteMany({});
    if (outOfProcess.length) await oopCol.insertMany(strip(outOfProcess));

    const ntfCol = db.collection(COLLECTIONS.notifications);
    await ntfCol.deleteMany({});
    if (notifications.length) await ntfCol.insertMany(strip(notifications));

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[state:PUT] failed:", redactMongoError(e));
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
