// Server-backed persistence for the Zustand store. Replaces the old
// localStorage backend: the client's persist middleware now reads/writes the
// whole app state here (see lib/state-storage.ts), and this route maps that
// state onto the real Mongo collections in the `hr` database.
//
// GET  → assemble { state: { requests, outOfProcess, notifications }, version }
//        from the three collections. Seeds them from lib/seed on first run
//        (all empty), so a fresh Cosmos database comes up populated.
// PUT  → replace each collection with the client's current arrays. Small data
//        set (dozens of docs), so a delete-all + insert is fine and keeps the
//        client as the source of truth (same semantics the localStorage blob
//        had, now shared + durable).

import { NextRequest, NextResponse } from "next/server";
import { getDb, COLLECTIONS } from "@/lib/mongo";
import {
  SEED_REQUESTS,
  SEED_OUT_OF_PROCESS,
  SEED_NOTIFICATIONS,
} from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PERSIST_VERSION = 0;

// Drop Mongo's _id so the payload round-trips cleanly back through PUT.
function strip<T>(docs: T[]): T[] {
  return docs.map((d) => {
    const { _id, ...rest } = d as Record<string, unknown>;
    return rest as T;
  });
}

export async function GET() {
  const db = await getDb();
  const [requests, outOfProcess, notifications] = await Promise.all([
    db.collection(COLLECTIONS.requests).find().toArray(),
    db.collection(COLLECTIONS.outOfProcess).find().toArray(),
    db.collection(COLLECTIONS.notifications).find().toArray(),
  ]);

  // First run against a fresh cluster: seed the collections.
  if (
    requests.length === 0 &&
    outOfProcess.length === 0 &&
    notifications.length === 0
  ) {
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
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const state = body?.state ?? {};
  const requests = state.requests ?? [];
  const outOfProcess = state.outOfProcess ?? [];
  const notifications = state.notifications ?? [];

  const db = await getDb();
  // Replace-all per collection. Sequential to keep it simple; volume is tiny.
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
}
