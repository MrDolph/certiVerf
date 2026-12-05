# Neon storage integration — 2026-12-05

The user selected Neon Free for persistent hosted data, retaining the combined
frontend/backend on Render. Local SQLite and existing institutional records stay
in place. No private data transfer, publication, paid resources, contract writes
or changes to the RPC provider are included in this preparation.

## Implemented preparation

`postgres-storage.cjs` is an opt-in asynchronous storage module. Requiring it does
not open a connection. The server selects it only with
`CERTIVERF_STORAGE_BACKEND=postgres`; the default remains `sqlite`. It uses
parameterised PostgreSQL queries and verified TLS with a small connection pool.
Errors during initialisation do not print connection strings.

The server awaits database initialisation before listening and does not fall
back to SQLite if PostgreSQL initialisation fails. An encrypted key marker rejects
an incorrect record encryption key at startup. Database failure messages do not
expose database error details through the newly integrated storage paths.

The module provides encrypted academic records and storage references,
institution-scoped request history with optimistic revision checks, encrypted
inventory/mapping documents, and atomic consumption of expiring academic grants.
Record/reference saves and request-to-token collection each use a database
transaction. Collection rollback, concurrent collection, grant expiry cleanup
and a 1,000 active grant cap are implemented. Authentication sessions remain
transient; users reauthenticate after server restart.
AES-256-GCM binds ciphertext to record kind, identity and institution scope. Its
versioned ciphertext envelope differs from SQLite; a migration must decrypt and
re-encrypt through the supported interfaces, not copy encrypted rows blindly.
The existing record encryption key must be retained privately and backed up.

`pg` is a runtime dependency. `@electric-sql/pglite` is a development-only test
dependency and is omitted from the Render production install.

## Observed evidence

Run from `C:\DevCorner\certiverf`:

```powershell
node evaluation/postgres-storage.cjs
node evaluation/postgres-routes.cjs
```

The safe summary records current synthetic results and raw evidence paths.
Storage checks use disk-backed embedded PostgreSQL (PGlite), including
close/reopen recovery, concurrent grant consumption and transaction rollback.
Route checks execute actual server handler bodies with synthetic blockchain and
authentication responses, and an actual embedded PostgreSQL database.
Safe summary: `docs/evaluation/neon-storage-preparation-2026-12-05.json`.
These are local SQL/crypto and isolated route results, not live Neon, TLS
handshake, Render restart, browser lifecycle or migration results.

## Required before switching Render

1. Review publication/deployment approval for the prepared feature-branch work.
   The Free project is now created and live synthetic tests passed; see below.
   Keep its connection URL/password private.
3. Prepare a dry-run migration manifest with counts and verification; retain all
   existing local files and IPFS references. Obtain approval before transferring
   private records. An empty hosted database will not contain the existing
   academic comparison references automatically.
4. Review publication and deployment separately. Set the backend selector and
   add DATABASE_URL privately in Render only when ready. It must never enter Git,
   browser code, evaluation output or chat. No wallet private key is needed.
5. Verify synthetic record, request, inventory and consumed-token state after a
   Render restart/redeploy. Only then claim persistent hosted integration.

Neon is connected to the agent; Render has not yet been switched. Existing Render
data remains disposable. The latest
previously observed Render deployment was reported `live` by its API
(`dep-dc9egd7avr4c73b20e80`); independent HTTP verification was unavailable in the
agent environment. The user opted to leave project placement unchanged.

## Live Neon checkpoint — 2026-12-05

Confirmed one Free organization and no pre-existing projects. Created project
`certiverf` (`patient-mouse-15289424`) in `aws-eu-central-1` with 0.25 CU maximum.
The first attempt explicitly setting suspend timeout was rejected (HTTP 412);
confirmed no project existed before retrying with account defaults. No paid plan
or billing change was requested. Retain provider-controlled suspension settings.

- Production branch: `br-frosty-water-bgkbtpjo` (`production`). Read-only catalog
  check confirms zero CertiVerf application tables; no production writes made.
- Isolated test branch: `br-small-tooth-bgo2ndwk` (`integration-20261205`).
- Actual `pg` driver/storage module tests: 7/7 passed on a direct connection in
  retained synthetic schema `cv_eval_1796464132706_f09763`.
- Pooled endpoint: 1/1 verified client TLS/read-only SQL check passed. This is not
  a pooled CRUD benchmark or Render test.
- Raw evidence: `evaluation-results/neon-live-1796464144611/summary.json` and
  `evaluation-results/neon-pool-1796464233150/summary.json`, both ignored.
- Safe summary: `docs/evaluation/neon-live-2026-12-05.json`.

Credentials were retrieved into orchestration memory and passed through stdin
with terminal echo disabled, never through command arguments, .env or Git.
Synthetic encryption keys are public fixture values, never suitable for real
institutional records. A first endpoint-guard attempt rejected the returned pooled
URL because the test expected direct. A subsequent test incorrectly treated
pg_stat_ssl as the client socket and failed; diagnostics showed the actual client
socket encrypted and certificate-authorized while the backend view reported
false. The test now verifies the actual client socket and records both facts.
TLS certificate verification was never disabled.

Prepared Render settings: `CERTIVERF_STORAGE_BACKEND=postgres` and private
`DATABASE_URL` for the production branch; preserve existing RPC, Pinata and record
encryption key settings. No Render environment updates applied. Do not apply the
old Blueprint proposal; it would create a duplicate service. After approval,
publish only to feature/certiverf-v2, update the existing service, and verify
restart persistence using synthetic records. Production will initially be empty;
private local data transfer needs its own approved backup/migration procedure.

## Sources checked

- https://neon.com/docs/guides/node
- https://node-postgres.com/features/queries
- https://node-postgres.com/features/ssl
- https://neon.com/docs/introduction/plans

Free-tier quotas are provider-controlled and must be checked before deployment.
Track storage/compute/egress; maintain independent backups. PostgreSQL durability
does not replace certificate verification or backups.


## Activated on Render — 2026-12-05

The approved source and static release have been published. The existing free
Render service now uses the production branch through a pooled URL, with the
existing encryption key preserved. The URL was securely passed directly from
Neon to Render; no .env file was changed. Initial activation and intentional
redeploy both reached live status. A read-only query confirmed the same encrypted
startup marker before/after redeploy. Public-derived inventory/mapping documents
remain durable. No private academic rows or correspondence history were copied
from the PC. Earlier not-connected/pending statements are historical; remaining
work is approved private-data migration and full hosted workflow evaluation.
Evidence: docs/evaluation/public-hosting-2026-12-05.json.


## Private migration completed — 2026-12-05

The user-approved transfer is now complete: 4 academic records, 4 references,
6 requests, 8 inventory entries and 4 mappings are represented in Neon. All 26
source associations verified through a fresh read-only connection. Local source
data and backups are preserved; old tokens and obsolete holder bindings were
not activated. User confirms saved LASUSTECH details are visible in the hosted
portal (user report). Earlier private-migration-pending notes are historical.
Use the hosted portal for new work: local SQLite does not automatically sync.
See docs/evaluation/neon-migration-2026-12-05.json and PRIVATE-DATA-MIGRATION.md.
