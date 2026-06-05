// Pre-start schema migration. Ensures the `hr` database has the expected
// collections and indexes before the app serves traffic. Idempotent and safe
// to call repeatedly — createCollection no-ops if it exists, createIndex is
// idempotent by key+options. Runs once per process (cached promise), invoked
// from instrumentation.ts on server boot and defensively from the API route.
//
// This replaces relying on Cosmos to lazily create collections on first insert,
// and it's where the unique indexes get established BEFORE any seed data lands.

import { getDb, COLLECTIONS } from "./mongo";

type IndexSpec = {
  keys: Record<string, 1 | -1>;
  options: { name: string; unique?: boolean };
};

const SCHEMA: Record<string, IndexSpec[]> = {
  [COLLECTIONS.requests]: [
    { keys: { id: 1 }, options: { name: "uniq_id", unique: true } },
    { keys: { status: 1 }, options: { name: "by_status" } },
  ],
  [COLLECTIONS.outOfProcess]: [
    { keys: { id: 1 }, options: { name: "uniq_id", unique: true } },
  ],
  [COLLECTIONS.notifications]: [
    { keys: { recipientEmail: 1, read: 1 }, options: { name: "by_recipient_read" } },
  ],
  [COLLECTIONS.audit]: [
    { keys: { request_id: 1, created_at: -1 }, options: { name: "by_request_created" } },
  ],
};

let cached: Promise<void> | null = null;

// Ensure runs at most once per process; callers share the same promise.
export function ensureSchema(): Promise<void> {
  if (!cached) cached = run();
  return cached;
}

async function run(): Promise<void> {
  const db = await getDb();
  const present = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
  );

  for (const [name, indexes] of Object.entries(SCHEMA)) {
    if (!present.has(name)) {
      try {
        await db.createCollection(name);
      } catch (e: unknown) {
        // Tolerate a concurrent creator (NamespaceExists) — anything else is real.
        const codeName = (e as { codeName?: string })?.codeName;
        if (codeName !== "NamespaceExists") throw e;
      }
    }
    for (const ix of indexes) {
      await db.collection(name).createIndex(ix.keys, ix.options);
    }
  }
}
