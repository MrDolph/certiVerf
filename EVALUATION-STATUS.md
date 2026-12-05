# CertiVerf — Evaluation status
Checkpoint 2026-12-04. Recorded conversation evidence, not a fresh repository audit.

| Stage | Status | Evidence / next action |
|---|---|---|
| Contract regression | Recorded pass | 78 passing, Dec 1; locate raw output |
| F1/F2 | Results require review | Inspect saved run summaries; do not infer metrics |
| F2A | Results require review | Inspect seed and frontend evidence |
| F3/F3B | Results require review | Inspect hash and OCR outcomes |
| F4 | Recorded pass | 15 checks passed in temporary database |
| F4.1 manual recovery | Recorded pass | Two corrupt inventories preserved and regenerated |
| F4.1 automated resilience | Pending verification | Inspect installed server, backups, isolated tests and sustained sync |
| F5 registration/discovery/approval | Substantially demonstrated | User confirmed applications discovered and approved; collect transaction evidence |
| F5 unified recognition | Pending regression | LASUSTECH V2.2-only case |
| F5 remaining workflows | Pending evidence | Follow roadmap |

## F1/F2 dataset and scripts
1,000 synthetic certificates: AFUT, AUI, NOUN, OAU, UNILAG, YABATECH 100 each; FCET, LASU, LASUSTECH, LAUTECH, OOU 80 each. No official participation implied. Scripts: evaluation/certiverf-f1-f2.cjs, f2a-seed.cjs, f2a-frontend.cjs. Local Hardhat runs are not live Amoy/IPFS measurements. Inspect run.json, credentials.csv/jsonl and summary.json.

## F3
240 samples, 30 each: original, name, programme, classification, year, institution, scan, resaved. Scripts evaluation/f3-verify.cjs, f3b-ocr.cjs, f3b-candidate.cjs. OCR assists academic claim comparison; it is not cryptographic authentication. Do not claim accuracy until actual outputs are inspected.

## F4 observed database benchmark
Script evaluation/f4-database.cjs; results evaluation-results/f4-database-2026-12-02T17-05-51-753Z/. Temporary database, not production workload.

| Records | Mean write ms | Mean read ms | p95 write ms | p95 read ms | Bytes |
|---:|---:|---:|---:|---:|---:|
|10|4.208040|1.014130|7.8549|1.2482|40960|
|100|3.300228|0.353673|5.9237|0.719|159744|
|500|2.152151|0.323729|3.3249|0.7458|655360|
|1000|3.480638|0.503179|8.035|1.2184|1273856|

15 checks passed, covering schema/integrity, insertion/decryption, duplicate handling, scope isolation, storage linkage, encrypted payloads, request operations/isolation, reopen persistence, wrong key, backup recovery, ciphertext tampering and benchmarks. Verify raw report for exact test IDs.

## F4.1 observed incident
Dec 4 diagnosis: provisionStorage JSON.parse failure. AFUT, NOUN, UNILAG valid; AUI and OAU each 477 bytes, all null, no BOM. Original files renamed inventory.corrupt-<timestamp>.json. Both regenerated valid JSON, 477 bytes, IDs AUI 5/OAU 3, zero legacy records/unmatched/V2.2 records/references, indexed_verified, no_indexed_issuance. Historical-only data recovery cannot be guaranteed. Root cause unknown. Verify backup files inventory.json.last-good.json and isolated automatic recovery before closure.

## F5 evidence
YABATECH registration request independently confirmed pending; Graph returned 12 request events, 11 unique wallets, indexed block 54497520, no indexing errors. User confirmed discovery and approvals. LASUSTECH active V2.2 institution #9 previously displayed unregistered due to V1-only UI check. Correction prepared; verify live. No new issuance result claimed here.

## Evaluation record template
| Test ID | Objective | Environment | Preconditions | Expected | Actual | Status | Duration | Tx hash/gas | Evidence path | Limitations/correction |
|---|---|---|---|---|---|---|---|---|---|---|
| TBD | | | | | | Pending | | | | |

Preserve raw evidence; report missing data explicitly. Never invent measurements.

## Measured follow-up — 2026-12-04
- F4.1 isolated: **11 passed, 0 failed**. Includes null-filled/malformed quarantine, valid/invalid backup, identity mismatch, write validation, legacy schema, unsafe destination, repeated server provisioning with historical preservation, and institution failure isolation. `docs/evaluation/f41-2026-12-04.json`.
- F4 rerun: **15 passed, 0 failed**; fresh measurements in `docs/evaluation/f4-2026-12-04.json`. Earlier benchmark table remains the December 2 run, not the new measurements.
- Contract regression: **78 passing (10s)**, exit 0, local Hardhat with existing compiled artifacts (`--no-compile`); no Amoy transactions.
- Syntax: server.cjs, storage-resilience.cjs, scripts.js, nuc-v22.js, cv22-workspace.js and private-register.cjs passed.
- Existing raw summaries: F1/F2 two 1,000/1,000 runs; F2A two 1,000/1,000 local seeds; F3 240/240 expected byte outcomes. OCR baseline 72/1,200 correct; candidate 1,182/1,200 correct (98.5%), four incorrect, 14 missing. Candidate-to-current-app equivalence not established.
- Live storage backup creation, sustained sync and LASUSTECH browser regression: **not run**. No new F5 pass claimed.

## Frontend publication checks — 2026-12-04
Existing unified frontend changes reviewed for publication. JavaScript syntax, diff whitespace, eight synthetic issuer authorization scenarios, suspended V2.2 revocation, wallet mismatch, required markup and script order passed. This is static/synthetic evidence only; LASUSTECH live recognition and F5 end-to-end remain pending.

## F5 live preflight — measured 2026-12-04
- **6 checks passed, 0 failed** using running localhost:8085 and its configured RPC proxy. Evidence: docs/evaluation/f5-preflight-2026-12-04.json.
- Served HTML/scripts matched disk. Chain 80002; all four configured V1/V2.2 contract addresses have bytecode.
- LASUSTECH: institution #9, Active, current wallet activeIssuer=true, legacyRegistered=false. Independent read-only chain evidence.
- 11 inventories and 11 backups validated, byte-for-byte matches across initial snapshot and two successful explicit syncs. Indexed discovery blocks: 54565985, 54566051, 54566084. No deliberate corruption or scheduled-cycle observation.
- User browser report: LASUSTECH appeared. Issuance-version controls and hidden registration form pending confirmation.
- Encrypted issuance, receipt, SQLite linkage, employer flow and remaining governance/V1 regressions remain pending; no end-to-end F5 pass claimed.

User follow-up confirmed exact live authorisation text: LASUSTECH #9 Active, Legacy V1 not registered, no additional registration required. Recognition regression is supported by user-observed UI plus independent chain reads; dropdown options are not independently observed. Next proposed synthetic case LASUSTECH-TEST-2026-0001 uses existing manifest/PDF with verified SHA-256; one encrypted upload/Amoy issuance requires approval before execution.

## F5 LASUSTECH synthetic issuance — 2026-12-04
User reported successful issuance. Independent read-only audit: **4 passed, 0 unconfirmed**.
- On-chain institution #9 certificate valid; docHash equals LASUSTECH-TEST-2026-0001 PDF SHA-256.
- Verified inventory reference, 4050-byte encrypted payload record, matching last-good backup. No fresh gateway retrieval/decryption performed.
- One encrypted SQLite academic row and one encrypted reference persist for the certificate/scope; no PII decrypted or printed.
- Receipt status 1, block 54566449, gasUsed 243774, effective gas price 56.19 gwei, fee 0.01369766106 POL. Issuance latency not instrumented.
- Evidence: docs/evaluation/f5-issued-2026-12-04.json (certificate/transaction identifiers included). Initial sandbox network failure preserved separately; same-endpoint permitted retry succeeded.
Public browser verification variants, private recovery, employer correspondence and remaining governance/V1 regressions still require evidence.

## Browser evidence — 2026-12-04
Browser screenshot evidence supports original synthetic PDF verification: Valid blockchain record, exact registered SHA-256 match, six fields extracted and all six academic fields matched. Overall verdict VALID RECORD — EXACT PDF MATCH. This is user-supplied visual evidence, not an independently automated browser run. Token issuance/reuse/expiry, disconnected-wallet verification, altered-PDF and no-PDF tests remain unverified. Evidence docs/evaluation/f5-browser-2026-12-04.json.

## Verification variants — 2026-12-04
Two user screenshot cases passed expected behaviour: (1) LASUSTECH-TEST-2026-0002.pdf against 0001 certificate: blockchain valid, PDF mismatch; (2) same certificate identifier without PDF: blockchain valid, document not checked. Document-integrity FAILED in case 1 is the expected negative-test result, not a framework test failure. Both academic outcomes are NOT CHECKED. Earlier original-PDF case plus these establish three basic browser variants, not all F5 cases. Evidence docs/evaluation/f5-verification-variants-2026-12-04.json.

## Wallet-free verification — 2026-12-04
User confirms public verification works after disconnecting the wallet. Record as passed based on user report, without claiming an independently observed browser run or screenshot. Evidence: docs/evaluation/f5-wallet-free-2026-12-04.json. Next: employer–institution correspondence and single-use token tests. No application changes, transactions, commits or pushes performed.

## Request and tracking evidence — 2026-12-04
User screenshots support positive request/tracking flow: pending request visible on both sides, approved state, token collection/issuance screen and successful academic match for all six fields while wallet disconnected. Disconnected public lookup now has screenshot evidence beyond earlier user report. Token single-use and 15-minute labels are UI declarations, not experimental proof of replay/expiry enforcement. No completed message exchange/payment shown. Evidence docs/evaluation/f5-correspondence-2026-12-04.json; originals private/ignored.

## Token retry evidence — 2026-12-04
User screenshot following consumed-token retry instruction shows Comparison unavailable or token invalid/used; academic consistency is NOT CHECKED, with blockchain record still Valid and wallet disconnected. Record as rejected retry consistent with single-use enforcement, qualified because generic message/hidden token do not independently prove same-token replay or backend cause. Token expiry is not demonstrated. Evidence docs/evaluation/f5-token-retry-2026-12-04.json; original retained in ignored evaluation-results/f5-token-retry-2026-12-04. No code, database, transaction or publication action.

## Reported expiry attempt — 2026-12-04
User reports expiry test completed; screenshot shows generic comparison/token rejection. Expiry remains qualified/unconfirmed: certificate identifier differs from earlier test, token binding/unused state and issuance/attempt timestamps are not evidenced. Preserve screenshot and ask only for certificate-binding confirmation and times, never token contents. Evidence docs/evaluation/f5-expiry-attempt-2026-12-04.json. No application change, transaction, commit or push.

## Token expiry confirmation — 2026-12-04
Fresh unused token expiry: PASSED — user reported. User confirms corrected procedure after instructions to bind token to exact certificate and leave unused at least 16 minutes. Expected expired-token rejection reported successful. No exact issuance/attempt times, new screenshot or backend expiry code supplied, so no independently measured expiry duration claimed. Evidence docs/evaluation/f5-token-expiry-2026-12-04.json.

## Consolidated publication checkpoint — 2026-12-04
The user authorised committing/pushing the accumulated F5 scripts, safe evidence summaries and checkpoint documentation to feature/certiverf-v2. See docs/evaluation/F5-CHECKPOINT.md for current outcomes and remaining work; earlier pending/uncommitted entries are historical. Two script syntax checks, nine JSON parse checks, available screenshot hash checks and Git exclusion of token-containing evidence passed before publication. Raw screenshots/results stay local and ignored; GitHub publication does not back them up. No application/contract changes or live transactions are part of this publication.

## Read-only regression — 2026-12-04
F5 contract/API negative regression: 7 passed, 0 failed. V1/active V2.2/previous V2.2 unknown IDs reverted with expected preserved reasons; one existing V1 record valid with docHash/issuer match; wrong/missing tracking credentials denied (403); transaction method denied by read-only RPC allowlist (400, no payload). Academic mismatch browser result and V1 PDF/browser compatibility remain pending. Evidence docs/evaluation/f5-regression-2026-12-04.json.

## Academic mismatch diagnostic — 2026-12-04
Live academic mismatch remains UNRESOLVED: user observed generic comparison/token rejection after year change. Do not mark mismatch passed. Isolated actual server/frontend diagnostics: 7 passed, 0 failed; fresh edited-year token returns mismatch and consumed token replay rejects; field input preserves token. Includes match, expiry, wrong binding and consumed-on-dependency-failure coverage. Synthetic results do not establish the live failure cause. Evidence docs/evaluation/f5-academic-isolated-2026-12-04.json.

## Academic mismatch confirmed — 2026-12-04
Live academic mismatch: PASSED — user screenshot evidence. Year changed 2023 -> 2022, only graduation year mismatched; name, matriculation number, programme, degree classification and institution matched; overall academic content mismatch. User explicitly corrects earlier failure report. Earlier unresolved entry is superseded; no application defect or patch. Evidence docs/evaluation/f5-academic-mismatch-2026-12-04.json.

## V1 and lifecycle batch — 2026-12-04
Local governance/lifecycle suite: 83 passed, zero failed, 11s; 17 V2.2 tests including five additions. Existing artifacts, explicit local hardhat network; no Amoy writes. V1 current frontend functions plus actual result renderer: four checks passed using live read-only contract record and locally matched PDF in synthetic DOM. Not a real browser run. Actual browser observation pending. Coverage and limits docs/evaluation/F5-GOVERNANCE-COVERAGE.md. No distinct Superseded verdict claimed; replacement linkage and predecessor Revoked verified.

## V1 browser confirmed — 2026-12-04
V1 live browser matching-PDF case: PASSED — user screenshot evidence. V1 historical registry selected, blockchain Valid, exact PDF match, overall VALID RECORD — EXACT PDF MATCH. Academic consistency correctly NOT CHECKED. Two screenshots show same positive case; count once. Legacy personal details omitted from public summary. Evidence docs/evaluation/f5-v1-browser-2026-12-04.json. This supersedes earlier pending-browser notes.

## Supervisor/thesis reconciliation — 2026-12-04
Supervisor E1-E7 package is not fully satisfied by completed F5. E1 partial (83 tests plus historical Nov 30 coverage; no inspected Slither/Mythril report); E2 partial (1000 PDFs/11 simulated identities/local metrics; concurrency/repeated live observations absent); E3 partial (240 samples but exact requested edits/controls need reconciliation); E4 absent (user confirms no ethics/data); E5 cost sensitivity absent; E6 file recovery not full dependency outages; E7 controlled baseline absent. Details docs/thesis-review/SUPERVISOR-REVISION-AUDIT.json. No new experimental pass claimed by assessment. Synthetic packing equality is encoding ambiguity, not a cryptographic collision or live exploit.

## Bounded conclusion, organisation and hosting — 2026-12-04
Hosting preparation: five isolated mounted-data persistence tests passed (SQLite reopen, JSONL/map paths, explicit filename override, server manifests/backups); 11 storage resilience tests and 15 temporary DB checks passed again. Local live data untouched; public hosting not yet tested. Initial Render list-workspaces auth requested retry twice; subsequent call succeeded. Render YAML parsed and branch/mount/secret placeholders/autoDeploy off checked locally, not yet validated by Render. User defers stakeholder evaluation; do not mark E4/supervisor package complete.

## Publication approval — 2026-12-04
User explicitly approved committing/pushing the tested accumulated changes to feature/certiverf-v2. This approval covers source/tests/safe evidence/hosting preparation, not paid Render resource application, migration of private data or changes to main. Earlier uncommitted/pending-publication notes are historical after this commit. Syntax and JSON/hash checks passed; private files and archived raw evidence verified ignored. Public deployment remains pending.

## Render native plan — 2026-12-04
Render provisioning preflight did not complete: native planning failed need_payment_info. Blueprint record created only; no service, persistent disk or public endpoint established. No test or deployment success claimed.

## Requested Render project — 2026-12-04
User selected existing Render project mrdofCodexBE (prj-d1249pk9c44c73fu6rqg), confirmed in existing workspace; environment ID evm-d1249pk9c44c73fu6rr0. Replanning existing Blueprint exs-dc9e57mq1p3s73dafmv0 again failed need_payment_info; no sync/service/disk/deployment. Project selection does not bypass billing. Target placement not yet implemented by top-level-services Blueprint; verify existing-project/environment association before apply and preserve unrelated services. User needs to add payment privately in Render; do not create ephemeral substitute that silently loses SQLite data.

## Free hosting correction — 2026-12-04
User explicitly chose Render $0 web service. Prepared local render.yaml plan free, removed paid disk and uses /tmp/certiverf-demo. Existing local SQLite/inventory remain authoritative and untouched. Clarification pending on disposable hosted-data acceptance; do not deploy free service as durable full-database hosting or silently migrate local data. No paid resources requested. Previous billing blocker came from starter+disk proposal, not proof free hosting needs payment. Local free config not yet pushed/applied.

## Free demo authorised — 2026-12-04
User accepted free disposable hosted-data demonstration and instructed deployment. Use free compute, no paid disk, feature branch, no local database migration or new blockchain transaction. Publish corrected configuration; private environment settings must be supplied securely in Render, never exposed in chat/Git. Target project mrdofCodexBE retained; no unrelated resources changed.

## Free native plan and Apply check — 2026-12-04
Free configuration committed/pushed 53393dd. Existing Blueprint plan now succeeds: sync exe-dc9ea3bm8hqs7394gul0, service proposal certiverf-v22-6pm0, free compute/no disk. User reports private settings entered and Apply clicked. Two native get_blueprint checks still return status created/resources=[] and list_services shows no CertiVerf service. Do not claim deployed or create duplicates. Requested current sync-page status/error (no credentials). Project placement remains unconfirmed; resume with existing Blueprint/sync IDs.

## Direct free service created — 2026-12-04
Created free Node service certiverf-v22, srv-dc9ed50jo6nc73cblh5g, URL https://certiverf-v22.onrender.com, feature branch, autoDeploy off, no disk. Do not approve older Blueprint plan (would create duplicate). Initial dep-dc9ed5gjo6nc73cbllsg built successfully but startup failed missing RPC/Pinata settings; audit also reported two high-severity dependency advisories (not auto-fixed). User reports saving private settings/moving to target project, but no environmentId/new deploy observed. Triggered one manual deploy to pick up saved settings; live status not yet established. No private values read or printed, local DB untouched.

## Free service startup settings — 2026-12-04
Manual follow-up dep-dc9eea8n74is73duc2p0 also update_failed: build successful but same missing RPC/Pinata startup guard. No live URL verification yet. Need actual service Environment values for AMOY_RPC_URL and PINATA_JWT; asked user to confirm only names/presence, never values. Do not retry repeatedly without config change. Earlier user report of saved settings is not corroborated by runtime; project placement also unconfirmed. Current service remains free, no local data transferred.


## Optional Neon storage integration — 2026-12-05
User approved starting Neon persistence while retaining combined Render frontend/backend. Added optional postgres-storage.cjs and explicit CERTIVERF_STORAGE_BACKEND=postgres selection; SQLite remains default. Async server callers, encrypted scoped records/references/request history, durable inventory/mapping documents, transactional record-reference save/token collection, optimistic request revisions and atomic expiring single-use grants implemented. Verified-TLS pool; encrypted startup key check; no silent SQLite fallback. Login sessions remain transient. Local synthetic embedded PostgreSQL 16/16 and actual route bodies with synthetic chain/auth responses 9/9 passed. Existing SQLite 15/15, storage resilience 11/11, mounted-path 5/5 and academic diagnostics 7/7 passed. A first academic diagnostic run failed because its VM omitted the new helper; updated harness then passed 7/7; raw failure evidence preserved. See docs/operations/NEON-INTEGRATION.md and docs/evaluation/neon-storage-preparation-2026-12-05.json. Neon account/project not confirmed; live TLS, Render restart/browser tests and private-data migration pending. No existing data touched, .env changed, contracts/network altered, commit/push or deployment performed. Earlier Render API check reported dep-dc9egd7avr4c73b20e80 live, superseding startup-failure notes; HTTP verification was unavailable. User chose to leave service placement unchanged. Next: confirm Neon Free project, privately configure connection for a synthetic live test, then review publication/deployment and separately approve any private transfer. Do not switch Render storage yet.


## Neon live synthetic checkpoint — 2026-12-05
Neon installed/connected. Confirmed Free organization, no prior project; created certiverf (patient-mouse-15289424), Frankfurt, 0.25 CU. Explicit custom suspension attempt rejected HTTP 412; retried once with account defaults after confirming no project existed. Production br-frosty-water-bgkbtpjo remains untouched (zero application tables by read-only catalog check). Synthetic branch br-small-tooth-bgo2ndwk: actual pg/storage module 7/7 live checks passed, including verified client TLS, encrypted records/references, scoped reads, transactional request/token collection, concurrent single-use consumption and reconnect persistence. Pooled endpoint 1/1 verified TLS/read-only SQL check passed; no pooled CRUD or Render restart claim. See docs/evaluation/neon-live-2026-12-05.json and docs/operations/NEON-INTEGRATION.md. Earlier test guard rejected pooled-vs-direct endpoint, and a backend pg_stat_ssl assertion failed despite verified client TLS; fixed test interpretation, never weakened TLS. Raw retained under ignored evaluation-results. Credentials handled only in memory/stdin with echo disabled, no .env write or private transfer. render.yaml prepared for PostgreSQL and private DATABASE_URL, not applied. Render remains on prior disposable SQLite; no commit/push/deployment. Next approval: publish reviewed changes to feature/certiverf-v2 and update existing Render service (never old duplicate Blueprint); production starts empty, and private-data transfer requires separate approval.


## Neon publication approved — 2026-12-05
User explicitly approved committing and pushing the reviewed Neon integration and safe evidence to feature/certiverf-v2. This publication includes the optional PostgreSQL backend, synthetic/live evaluation scripts, prepared Render configuration and checkpoint documentation. Existing test evidence: 63 local checks, 7 live synthetic direct-connection checks, 1 pooled read-only connection check passed. Credentials, databases and raw evaluation output remain excluded. The latest approval is commit/push only; do not infer approval to change Render environment settings, trigger deployment or transfer private records. Existing Render service remains on previous configuration until separately authorised activation. Earlier pending-publication notes are historical after the approved push succeeds.


## Separate static frontend preparation — 2026-12-05
User chose GitHub Pages frontend with Render API/Neon after the hosted wallet phishing warning and visible Render spin-up. Prepared public API configuration, backend readiness UI/shared health check, RPC preflight, explicit-origin CORS and same-origin static OCR/PDF assets. Local build preserves main V1 index/scripts/styles byte-for-byte (main verified 0d8eb8d5e32563f243476d0e429c1895d28a27dc), with V2.2 under v22/; 36 public files plus manifest, no private/backend data. Proposed dedicated publishing branch codex/certiverf-pages; main untouched, branch not created. Local hosting/CORS/build checks 14/14 and academic diagnostics 7/7 passed; health-only spin-up retries are bounded to 85 seconds, with no automatic write retry. Evidence docs/evaluation/frontend-hosting-2026-12-05.json; plan docs/operations/STATIC-FRONTEND.md. Cold-start API latency remains, but frontend need not wait to render; no periodic keep-alive or write retries. MetaMask warning cause/removal not established; no instruction to bypass protections. No commit/push, Pages setting change, Render update, private migration or blockchain transaction in this phase. Earlier Neon source was committed/pushed as 4150412; Render still awaits PostgreSQL activation. Next approval is reviewed publication/hosting changes; live Pages wallet, OCR, CORS and persistence checks remain outstanding.


## Static publication and backend activation approved — 2026-12-05
User approved committing/pushing the prepared split, publishing V2.2 alongside preserved V1, and updating the existing Render backend to Neon. Scope includes the dedicated public-only codex/certiverf-pages branch and exact Pages origin CORS setting; no main changes, paid services, private-record transfer or blockchain writes. Previously measured 14 hosting and 7 academic checks passed. Publication/deployment outcomes will be recorded after verification.


## Split hosting live and wallet confirmed — 2026-12-05
Published source 56d9605 to feature/certiverf-v2 and public-only artifact b790b3a to codex/certiverf-pages. GitHub Pages now serves https://mrdolph.github.io/certiVerf/v22/; V1 root index/scripts/styles verified byte-for-byte against unchanged main 0d8eb8d5e32563f243476d0e429c1895d28a27dc. Native GitHub tools lack Pages administration; existing Git credential helper was used in process memory for authenticated GitHub-only REST requests (no credentials printed/persisted). Source selection confirmed, explicit Pages build queued after selection alone left old build active; public endpoint now HTTP 200. Existing free Render service srv-dc9ed50jo6nc73cblh5g activated with Neon production pooled DATABASE_URL, postgres selector and exact Pages origin CORS, preserving existing RPC/Pinata/record key. Deploy dep-dc9ub1jm8hqs739n70r0 live; intentional redeploy dep-dc9ubsjm8hqs739n96e0 live. Startup encryption marker unchanged across redeploy; durable config/inventory/mapping counts retained (inventory 3 to 4 during normal public reconciliation). All 18 automated live static-hash/API/CORS/Amoy checks passed. User reports no MetaMask warning on Pages and both Institution/NUC recognised; user-reported, no independently observed browser run or transactions. Evidence docs/evaluation/public-hosting-2026-12-05.json. Private local records/SQLite/IPFS unchanged and not migrated; hosted academic comparison of existing records still requires approved transfer. Browser OCR and full hosted correspondence/token lifecycle remain untested for this release. No paid resource, contract redeployment or blockchain write. Earlier pending deployment/publication instructions are superseded by this checkpoint.


## Private record migration completed — 2026-12-05
User explicitly approved transferring existing local private records to Neon. Verified read-only SQLite integrity; created consistent SQLite backup plus hash-verified inventory/mapping snapshots in ignored .local-archive/neon-migration-1796467248048. All source tables retained in SQLite backup; residual holder_bindings row remains local only and was not activated. Added operator-only snapshot/dry-run/apply/verify tooling with scope-bound AES-GCM re-encryption, verified TLS, read-only dry runs, serializable transaction, reviewed-plan digest, revision guards, encrypted target backup, no deletes and post-import verification. Synthetic embedded 14/14 and isolated live Neon 14/14 checks passed. Initial live test COUNT type mismatch was a harness issue; corrected before transfer. Production name-only mapping conflict safely resolved by retaining hosted canonical wallet/code/name and encrypting local variant as history; authority conflicts remain blocked. Production apply inserted 18 documents, updated 5 inventory/mapping documents and retained 3 exact matches, representing all 26 source entries: 4 academic records, 4 storage references, 6 requests, 8 inventory rows, 4 mappings. Fresh read-only verification matched 26/26 with zero changes outstanding. Local logical data unchanged and encrypted target backup hash verified. Existing IPFS references/request identities preserved; old in-memory grants not transferred/reactivated. User confirms LASUSTECH private details visible on hosted Pages portal; user-reported, not independently observed. Evidence docs/evaluation/neon-migration-2026-12-05.json. Hosted Neon is now authoritative for hosted work; local SQLite is an intact snapshot and future local changes do not auto-sync. No .env/key/RPC/address changes, paid resource, redeploy or blockchain transaction. New migration code/evidence remain local pending explicit commit/push approval. Next evaluation: fresh-token hosted academic comparison and full correspondence/expiry/replay evidence.

Post-migration access-control check: hosted private-register GET without authentication returned HTTP 401; no private response body read.


## Migration publication approved — 2026-12-05
User explicitly approved committing/pushing the operator migration tools, safe verification summary and continuation documentation to feature/certiverf-v2. Private backups, SQLite, credentials and raw results remain excluded. Earlier publication-pending statements are historical after this approved push succeeds. This publication does not authorise another migration, hosted deployment or blockchain transaction.


## Render API-only preparation — 2026-12-05
User requested removal of frontend serving from Render. Added explicit CERTIVERF_SERVE_FRONTEND switch: false registers no static/OCR/root routes and returns JSON 404 for remaining non-API paths; local default true retains combined hosting; invalid/empty setting fails closed. Existing API routes, CORS, protected-path denial, wallet authentication and Neon/RPC configuration are unchanged. render.yaml prepares false. Actual routing block tested in isolated Express servers: 25/25 passed (assets, API GET/POST, CORS, private paths, local compatibility, invalid settings). Evidence docs/evaluation/api-only-2026-12-05.json; guide docs/operations/API-ONLY.md. No live deployment, data changes, migration, commits/pushes or transactions in this phase. Prior migration publication completed as de7261e. Next: explicit approval for this source publication and existing-service deployment, then live API-only/Pages checks. Removing duplicate UI is not a replacement for API authentication or evidence of security-provider reclassification.


## Render API-only publication/deployment approved — 2026-12-05
User approved committing/pushing the tested API-only change and deploying it to the existing free Render service. Merge only CERTIVERF_SERVE_FRONTEND=false, retaining existing database/RPC/Pinata/key settings. Previous local tests 25/25 passed. No static Pages republish or private-data migration is needed. Record live verification after deployment; this approval does not authorise blockchain transactions or paid resources.


## Render API-only live — 2026-12-05
User approved publication and deployment. Source 68b68d2 pushed to feature/certiverf-v2; merged only CERTIVERF_SERVE_FRONTEND=false into existing free Render service, preserving all other environment settings. Deploy dep-dc9v2fu8bjmc738drhig live. Actual HTTP checks 26/26 passed: Render root/frontend/OCR assets JSON 404, protected paths 403, API health 200, exact Pages CORS/preflight 204, unapproved origin 403, existing Amoy RPC chain 80002 and unauthenticated private register 401 without reading private data. Pages UI/PDF worker/WASM still HTTP 200. Neon aggregate counts unchanged (4 records, 4 references, 6 requests, 8 inventory, 4 mapping, config/migration markers each 1); counts are not a row-level integrity re-audit. Evidence docs/evaluation/api-only-live-2026-12-05.json. Local unset mode retains combined frontend; hosted UI is exclusively Pages for normal access. No Pages republish, migration, key/RPC/address change, paid resources or blockchain transaction. Earlier API-only-prepared/pending statements are superseded. Live verification script and checkpoint evidence included in the approved publication scope.


## Render project information page prepared — 2026-12-05
User requested an explanatory Render root page in place of JSON 404. Prepared backend-info.html and a root-only HTML route in hosted mode, with restrictive CSP, no scripts/forms/wallet UI, and links to GitHub Pages V2.2, legacy V1, authenticated Neon administration, configured GraphQL endpoint and development source. App/OCR assets remain denied; local combined mode retained. Actual isolated routing checks passed 26/26, including root content/headers, asset rejection, private paths, API GET/POST/CORS and invalid mode handling. Evidence docs/evaluation/project-info-2026-12-05.json. No live deployment or remote link availability claim; current live root remains the prior JSON 404 until approved publication/deployment. No environment, data, contract or Pages changes. Next: approval to commit/push to feature/certiverf-v2 and deploy the existing free Render service, then run updated live checks.


## Project information page commit approved — 2026-12-05
User explicitly approved committing the tested Render information page and accompanying routing checks/evidence/documentation to feature/certiverf-v2. Push and deployment remain pending separate approval. Existing 26/26 isolated routing checks passed; no new runtime, data or environment changes.


## Render information page live — 2026-12-05
User explicitly approved push/deployment. Runtime cf3ea1537a488da5a790f5b39e3523f60adc0621 pushed to feature/certiverf-v2 and deployed to existing free service srv-dc9ed50jo6nc73cblh5g as dep-dca4jndg1s2s73ahttlg (live). All 27 live HTTP checks passed: root information HTML/CSP, former frontend/OCR assets and direct backend-info.html denied, private paths protected, API health/exact-origin CORS/preflight/read-only Amoy proxy and unauthenticated register rejection preserved; Pages assets available. Safe evidence docs/evaluation/project-info-live-2026-12-05.json. No environment changes, migration, database audit, Pages republish, paid resource or blockchain transaction. External Neon/subgraph destinations were not availability-tested. Next remains hosted correspondence/fresh-token academic comparison and expiry/replay evidence.


## Authority wallet identity correction prepared — 2026-12-05
User screenshot showed NUC Admin role alongside UNILAG in the institution card, following reported historical registration with the authority wallet. Read-only synthetic execution reproduced authority role plus legacy institution name; issuance/history/registration were already hidden. User approved targeted correction. Renderer now gives authority identity precedence over legacy/V2.2/pending associations, shows NUC portal/institution-wallet guidance, avoids institutional approved styling and skips authority registration prefill. No historical records or permissions changed. Five isolated actual-renderer scenarios passed (legacy-associated authority, V2.2-associated authority, switch to active V2.2-only institution, V1 recognition/prefill, unknown wallet). Initial harness omitted the existing status constant; corrected harness then passed. Syntax/diff checks passed. Safe evidence docs/evaluation/authority-identity-2026-12-05.json. Not committed, pushed or republished; hosted browser confirmation pending. Next approval: source publication and public-only Pages rebuild preserving V1 root; no backend deployment or blockchain transaction required.


## Authority identity publication approved — 2026-12-05
User approved source commit/push and GitHub Pages publication of the targeted authority identity correction. Five renderer checks passed again; public allowlist build verified 36 asset hashes and unchanged V1 main snapshot. Only v22/nuc-v22.js differs from the prior public assets; manifest updated. No Render deployment, environment change or blockchain transaction authorised/needed. Live publication verification follows.


## Authority identity correction published — 2026-12-05
Approved source ff50135 pushed to feature/certiverf-v2 and public artifact 1089a5d to codex/certiverf-pages. Public HTTP hashes passed 4/4: corrected v22/nuc-v22.js and unchanged V1 root index/scripts/styles match manifest. First check saw preceding cached release; subsequent check confirmed new script. Five isolated renderer scenarios passed. Evidence docs/evaluation/authority-identity-live-2026-12-05.json. No Render deployment, data alteration or blockchain transaction. User browser confirmation remains pending: refresh Pages, connect NUC wallet in Institution Portal and confirm authority guidance with no UNILAG institution identity; then check ordinary institution wallet.


## Quiet backend warm-up prepared — 2026-12-05
User requested removal of yellow box on application refresh. Identified frontend-transport.js starting notice shown on every remote health check. Targeted change keeps health checks/cold-start retries silent; terminal unavailability still displays Retry, and retry hides the notice while reconnecting. No timeout, RPC, write-retry, authentication or backend changes. Updated actual-helper hosting suite passed 15/15, covering silent pending/success, failure/retry recovery, shared readiness, no write retries, CORS and public build/V1 preservation. Syntax passed. Evidence docs/evaluation/quiet-warmup-2026-12-05.json. Prepared locally only; commit/push/Pages publication need approval. Hosted release unchanged.


## Quiet warm-up commit approved — 2026-12-05
User explicitly approved committing the tested quiet-loading change, hosting regression update and safe evidence to feature/certiverf-v2. Existing 15/15 checks passed. Push and GitHub Pages publication remain pending separate approval; hosted application still uses the preceding transport script.


## Quiet warm-up published — 2026-12-05
User approved push/publication. Source 977eb8f pushed to feature/certiverf-v2; artifact 9fa8330 pushed to codex/certiverf-pages. Public build changes only v22/frontend-transport.js plus manifest; 36-file comparison preserved all other assets. Four live HTTP hash checks passed for updated transport and unchanged V1 root index/scripts/styles. Existing 15 isolated hosting checks passed. Evidence docs/evaluation/quiet-warmup-live-2026-12-05.json. Normal remote health checks/warm-up no longer display startup notice; terminal unavailability/Retry retained. Cold-start latency remains. No browser refresh observation, Render deployment, environment/data change or blockchain transaction. Next: user hard refresh confirms absence of normal yellow startup banner.
