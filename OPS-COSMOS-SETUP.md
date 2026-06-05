# Ops Handoff — Azure Cosmos DB for MongoDB (headcount-approval-process)

**Audience:** SRE / DBA provisioning persistence for the Headcount Approval Portal.
**Data classification:** Confidential (HR / headcount). 🔴 Tier 3 under the
Citizen Developer Governance Framework — handle accordingly.
**App contract:** the app reads `MONGODB_URI` + `MONGODB_DB=hr` from the k8s
Secret `headcount-mongo` (key `connection-string`) in namespace `dev-hr`.

---

## What exists today

| Thing | Value |
|---|---|
| Cosmos Mongo (vCore) cluster | `zzzz` (RG `global-storage`) — **shared** cluster |
| Cluster host | `zzzz.global.mongocluster.cosmos.azure.com` |
| Target database | `hr` (dedicated to this app) |
| App user | `hr_admin` — scoped to `hr` only |
| Citizen-dev Key Vault | `ctzndv` (RG `citizen-dev`) |
| AKS namespace | `dev-hr` (dev cluster `aks` / RG `dev-k8s`) |

> The cluster is **shared** (`global-storage`). Isolation for HR data is therefore
> *logical* (dedicated db + db-scoped user), not physical. See "Isolation model"
> for what that guarantees and the dedicated-cluster upgrade path.

---

## Isolation model — sensitive HR data must not intersect anything else

Isolation rests on three legs. All three must hold.

1. **Dedicated database.** HR data lives in its own `hr` database — never as
   extra collections inside a shared db. Collections: `headcountRequests`,
   `outOfProcessRequests`, `notifications`, `approvalAudit`.

2. **Strictly db-scoped app user.** `hr_admin` holds **only** `dbOwner@hr`.
   It must NOT hold any cluster-wide role — no `root`, `readWriteAnyDatabase`,
   `dbAdminAnyDatabase`, `userAdminAnyDatabase`, `clusterAdmin`. With only
   `dbOwner@hr`, the credential is authoritatively unable to read or write any
   other database on the cluster.

3. **No cross-db accounts elsewhere (audit this).** Logical isolation is only
   as strong as the *weakest* account on the shared cluster. If any other user
   has an `*AnyDatabase` or `root` role, it can read `hr`. Before going live,
   confirm no third-party user holds cross-db roles:
   ```javascript
   use admin
   db.system.users.find({}, { user: 1, roles: 1 })   // review every roles[] for AnyDatabase/root
   ```
   The only legitimate cross-db identity is the cluster admin (`mongoadmin`),
   which is **break-glass / ops only** and is never put in the app's connection
   string.

4. **Network.** Restrict the cluster to the AKS VNet — Cosmos vCore firewall /
   private endpoint, public network access disabled. The app reaches it from
   inside `dev-k8s`; nothing external needs the data plane.

**Stronger option (if HR sensitivity / compliance demands physical isolation):**
provision a **dedicated** Cosmos Mongo vCore cluster for HR instead of using
`zzzz`. Same setup below, just its own cluster — eliminates leg #3 entirely
(no other tenants on the cluster). Recommended if HR data moves beyond
synthetic/dev.

---

## Secret flow

```
Cosmos (zzzz)            Key Vault (ctzndv)           AKS dev-hr
  hr_admin@hr   ──conn──►  secret:                ──►  akv2k8s          ──► Secret/headcount-mongo
  dbOwner@hr     string    headcount-mongo-connstring   AzureKeyVaultSecret    key: connection-string
                                                          (controller MI: get)        │
                                                                                      ▼
                                                                        Deployment env MONGODB_URI
```

The connection string is the ONLY secret. It never lands in git, in the pipeline,
or in values files — it flows Key Vault → akv2k8s → pod env.

---

## Step 1 — Database, user, collections (run once)

Tool: **`mongosh`** (the MongoDB Shell) driven from the command line with
`--eval` — one shell command per operation, no interactive JS session or script
file. This is the only command-line path for native Mongo users on Cosmos vCore:
`az cosmosdb mongocluster` manages the *cluster* (create/firewall/etc.) but has
**no** user subcommand, and there is no ARM/REST API for SCRAM users — user and
index creation must go over the Mongo wire protocol, which `mongosh` speaks.

Install (one-time, if not present): `brew install mongosh` (mac) /
`apt-get install -y mongodb-mongosh` (Debian/Ubuntu).

Hold the cluster-admin connection in a shell var so it isn't echoed or pasted
repeatedly (not stored anywhere):

```sh
export ADMIN_CONN='mongodb+srv://mongoadmin:<adminpwd>@zzzz.global.mongocluster.cosmos.azure.com/?tls=true&authMechanism=SCRAM-SHA-256&retrywrites=false'
```

```sh
# 1) App user, scoped to `hr` ONLY. dbOwner = read/write + DDL on hr, nothing else.
#    NO AnyDatabase / root (see isolation model). Users live in admin.
mongosh "$ADMIN_CONN" --quiet --eval 'db.getSiblingDB("admin").runCommand({createUser:"hr_admin",pwd:"<openssl rand -base64 24>",roles:[{role:"dbOwner",db:"hr"}]})'

# 2) Collections + indexes — createIndex creates the collection on first touch,
#    so these double as collection creation (unique business id + query paths).
mongosh "$ADMIN_CONN" --quiet --eval 'db.getSiblingDB("hr").headcountRequests.createIndex({id:1},{unique:true})'
mongosh "$ADMIN_CONN" --quiet --eval 'db.getSiblingDB("hr").headcountRequests.createIndex({status:1})'
mongosh "$ADMIN_CONN" --quiet --eval 'db.getSiblingDB("hr").outOfProcessRequests.createIndex({id:1},{unique:true})'
mongosh "$ADMIN_CONN" --quiet --eval 'db.getSiblingDB("hr").notifications.createIndex({recipientEmail:1,read:1})'
mongosh "$ADMIN_CONN" --quiet --eval 'db.getSiblingDB("hr").approvalAudit.createIndex({request_id:1,created_at:-1})'
```

If the vCore tier rejects `dbOwner`, swap the role in the step-1 command for
`{role:"readWrite",db:"hr"}` (enough for app CRUD; the index commands above still
create the collections).

**Resulting app connection string** (note `authSource=admin`):
```
mongodb+srv://hr_admin:<pwd>@zzzz.global.mongocluster.cosmos.azure.com/hr?authSource=admin&tls=true&authMechanism=SCRAM-SHA-256&retrywrites=false&maxIdleTimeMS=120000
```

## Step 2 — Store the connection string in Key Vault

```sh
az keyvault secret set \
  --vault-name ctzndv \
  --name headcount-mongo-connstring \
  --value 'mongodb+srv://hr_admin:<pwd>@zzzz.global.mongocluster.cosmos.azure.com/hr?authSource=admin&tls=true&authMechanism=SCRAM-SHA-256&retrywrites=false&maxIdleTimeMS=120000'
```

## Step 3 — Mirror into the namespace with akv2k8s

The chart expects a Secret named `headcount-mongo` with key `connection-string`
in `dev-hr`. Create the `AzureKeyVaultSecret` that produces it:

```yaml
apiVersion: spv.no/v2beta1
kind: AzureKeyVaultSecret
metadata:
  name: headcount-mongo
  namespace: dev-hr
spec:
  vault:
    name: ctzndv
    object:
      name: headcount-mongo-connstring
      type: secret
  output:
    secret:
      name: headcount-mongo          # matches mongo.existingSecret in CI/helm/values.yaml
      dataKey: connection-string     # matches mongo.secretKey
      type: Opaque
```

Prereq: the akv2k8s controller's managed identity needs **get** on secrets in
`ctzndv`. If the synced Secret never appears, that grant is the usual cause.

## Step 4 — Verify

```sh
# Secret materialized in the namespace
kubectl -n dev-hr get secret headcount-mongo

# App reaches Cosmos (after deploy) — should be Running, not CrashLoopBackOff
kubectl -n dev-hr get pods -l app.kubernetes.io/component=web

# Data plane sanity (as hr_admin) — collections present, seed loaded on first run
mongosh "<the hr_admin connection string>" --eval 'db.headcountRequests.countDocuments()'
```

The app seeds the collections from `lib/seed.ts` on first request if `hr` is empty.

---

## Rotation

```sh
# 1) New password on the user
mongosh "<admin connstring>" --eval 'db.getSiblingDB("admin").updateUser("hr_admin",{pwd:"<new>"})'
# 2) Update the Key Vault secret (new version)
az keyvault secret set --vault-name ctzndv --name headcount-mongo-connstring --value '<new connstring>'
# 3) akv2k8s re-syncs the namespace Secret automatically; restart the app to pick it up
kubectl -n dev-hr rollout restart deploy/headcount-approval-process-web
```

## Ownership

| Role | Who |
|---|---|
| App owner | Chuck Amos (chuck.amos@vomela.com) |
| Backup / infra | kzombro@pfl.com |
| Cluster admin (`mongoadmin`) | SRE — break-glass only, never in app config |
