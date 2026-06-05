// Mongo client singleton for Azure Cosmos DB for MongoDB (vCore).
//
// Server-only. The connection string comes from MONGODB_URI (injected from the
// `headcount-mongo` Key Vault secret via akv2k8s in the cluster; see CI/helm).
// Format:
//   mongodb+srv://hr_admin:<pwd>@<cluster>.global.mongocluster.cosmos.azure.com/hr
//     ?authSource=admin&tls=true&authMechanism=SCRAM-SHA-256&retrywrites=false&maxIdleTimeMS=120000
//
// `mongodb+srv` is non-direct by default, satisfying the Cosmos "DirectConnection
// = false" rule without extra client options.

import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI;
// Default db is `hr`. The connection string also encodes /hr, but pin it here so
// getDb() is correct even if the URI omits the path.
const DB_NAME = process.env.MONGODB_DB || "hr";

// Cache the client across hot-reloads in dev and across lambda-style invocations
// so we don't open a new pool per request.
declare global {
  // eslint-disable-next-line no-var
  var _hcMongo: Promise<MongoClient> | undefined;
}

function clientPromise(): Promise<MongoClient> {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set — the app cannot reach Cosmos. In-cluster this " +
        "comes from the headcount-mongo Key Vault secret (akv2k8s env-injection).",
    );
  }
  if (!global._hcMongo) {
    global._hcMongo = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 10000,
      maxPoolSize: 10,
    })
      .connect()
      // Don't cache a rejected promise — otherwise one boot-time blip wedges
      // every later request. Clear the cache so the next call reconnects.
      .catch((e) => {
        global._hcMongo = undefined;
        throw e;
      });
  }
  return global._hcMongo;
}

// The Mongo driver embeds the full connection URI (with password) in many
// error messages/stacks. NEVER log a raw driver error — redact through this
// first, and never serialize errors into an HTTP response.
export function redactMongoError(e: unknown): string {
  const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  return msg.replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]*@/gi, "$1***:***@");
}

export async function getDb(): Promise<Db> {
  const client = await clientPromise();
  return client.db(DB_NAME);
}

// Collection names — match the setup run against the cluster.
export const COLLECTIONS = {
  requests: "headcountRequests",
  outOfProcess: "outOfProcessRequests",
  notifications: "notifications",
  audit: "approvalAudit",
} as const;
