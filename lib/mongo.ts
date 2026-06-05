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
        "comes from the headcount-mongo Key Vault secret via akv2k8s.",
    );
  }
  if (!global._hcMongo) {
    global._hcMongo = new MongoClient(uri).connect();
  }
  return global._hcMongo;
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
} as const;
