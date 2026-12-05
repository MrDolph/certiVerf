# Private SQLite to Neon migration — 2026-12-05

The user approved the transfer after the split hosting release. Production Neon
now contains all 26 source associations: four academic records, four encrypted
storage references, six verification requests, eight inventory entries and four
institution mappings. Eighteen new documents were inserted, five inventory or
mapping documents updated, and three existing matches retained. A fresh read-only
connection found zero remaining changes. User confirms saved LASUSTECH details
are visible through the hosted private register; this is user-reported evidence.

Safe summary: `docs/evaluation/neon-migration-2026-12-05.json`.

## What was preserved

- Original local SQLite, WAL/SHM, inventory, mappings, encryption key and .env are
  unchanged. No contract addresses, RPC provider, IPFS pins or references changed.
- A consistent SQLite backup (including the residual holder_bindings table) and
  hash-verified JSONL/mapping copies are kept in the ignored private directory
  `.local-archive/neon-migration-1796467248048`.
- The target rows before import were saved there with ciphertext, IV and tag
  encoded as base64, with a verified hash. Payloads remain encrypted; this is not
  a claim of whole-file encryption. IDs/scopes and backup metadata remain private
  local operational evidence. Never publish the archive.
- SQLite and PostgreSQL use different scope-bound AES-GCM envelopes. Decryption
  and re-encryption occurred only in process memory, over verified TLS. No
  plaintext academic export file or connection-string file was created.
- The record key matched the existing hosted key. Neither the key nor database
  credentials were printed or changed. Backups still need the original key for
  recovery; it remains private.
- Existing tracking IDs, hashed credentials, request history and certificate/IPFS
  associations were retained. Grants held in old process memory were not copied
  or reactivated. The obsolete holder-binding row remains only in local SQLite
  and the backup; it does not enable a student-wallet feature.

## Conflict and transaction rules

`operations/neon-migration-core.cjs` authenticates source ciphertext and target
key marker, validates scopes, and prepares an insert/update plan. Academic,
reference or request conflicts are rejected instead of overwriting live data.
Mapping wallet/code conflicts are rejected. For a display-name-only variant with
the same wallet/code, hosted canonical identity stays unchanged and the local
variant is retained as encrypted history. No duplicate institutional registration
or cross-contract permission is introduced.

Inventory reconciliation retains existing remote IDs and verified status,
preserving local source metadata as encrypted history. Ambiguous matches are
rejected. A serializable transaction rechecks the reviewed plan, makes a target
backup, applies revision-guarded changes, verifies every association and records
an encrypted migration ledger entry. There are no deletes. Any failure rolls
back the SQL transaction; no automatic destructive restore is attempted.

The production dry run initially stopped on a mapping-name difference. The above
preservation rule was tested before application. Synthetic testing passed 14/14
against embedded PostgreSQL and 14/14 against an isolated live Neon schema. An
earlier live harness assertion needed to normalise PostgreSQL COUNT's string
result; this was corrected before production transfer. Tests cover wrong keys,
authority/content conflicts, changed plans, partial-write rollback, application
interoperability, verified inventory preservation, repeat-import idempotence and
unchanged local data.

## Operator commands and secure input

Working directory: `C:\DevCorner\certiverf`.

```text
node operations/migrate-neon.cjs snapshot
```

That command makes a new private snapshot and prints its path and counts only.
For subsequent modes, replace the placeholders below with the verified snapshot
path, the explicit **direct** branch hostname and reviewed plan digest. These are
command templates; do not paste the angle-bracket placeholders literally.

```text
node operations/migrate-neon.cjs dry-run <snapshot-directory> <direct-hostname>
node operations/migrate-neon.cjs apply <snapshot-directory> <direct-hostname> <reviewed-plan-digest>
node operations/migrate-neon.cjs verify <snapshot-directory> <direct-hostname>
```

Connection URLs are passed only through stdin with terminal echo disabled, never
as command arguments. The CLI reads existing local .env configuration without
modifying it. Do not paste a URL into an ordinary echoing console or share it in
chat. The executed transfer used orchestration-memory credential handoff.
Dry-run/verify use read-only transactions. Apply requires the exact reviewed plan;
a changed target requires another dry run. After hosted history has advanced,
never blindly reapply an old snapshot or overwrite the hosted database. Any
conflict or restore requires a separately reviewed operation.

## Cutover

Use the hosted Pages portal for new hosted work. Neon is its authoritative store.
Local SQLite remains an intact independent snapshot; local default development
mode still uses SQLite and does not automatically synchronise changes to Neon.
No application redeployment was needed for this data transfer.

Fresh-token hosted academic comparison and a complete hosted correspondence,
expiry and replay workflow still need release evidence. Record visibility alone
does not prove all those flows. The user approved publication of the migration tooling and safe evidence to
feature/certiverf-v2. Private backups and raw results remain excluded.
