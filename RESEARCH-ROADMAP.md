# CertiVerf — Research roadmap
Checkpoint 2026-12-04. Priorities subject to read-only repository assessment and user approval.

## P0 — Establish baseline
- [ ] Inspect branch, Git status, recent commits, README files, contracts, config and evaluation artifacts.
- [ ] Verify installed resilience patch and unified institution UI.
- [ ] Reconcile actual results with EVALUATION-STATUS.md; identify missing evidence.
- [ ] Present exact next test; wait for approval.

## P1 — Close F4.1 evidence gaps
- [ ] Syntax check server.cjs; validate existing inventories and last-known-good backups without modifying them.
- [ ] Confirm sustained synchronisation and preserved quarantine files.
- [ ] Isolated temporary-file tests: null-filled/malformed JSON, valid/invalid backup, identity mismatch, historical unmatched records, failure isolation, reconstruction without backup, write validation.
- [ ] Record actual outcomes and limitations; do not corrupt live files.

## P2 — F5 live integration
Review existing evidence before new transactions. Use synthetic records; approval required for live operations.
- [ ] Wallet connection and V2.2 authorisation; V1-only/V2.2-only/dual recognition.
- [ ] Select PDF, SHA-256 hash, AES-GCM encryption, encrypted Pinata upload, gateway ciphertext verification.
- [ ] Issue certificate, confirm receipt, record gas/latency, save private SQLite record and synchronise inventory.
- [ ] Public verification, matching PDF, altered PDF, unknown hash, cross-version lookup, revoked/inactive outcomes and genuine RPC failure handling.
- [ ] Academic claim comparison, employer request, institutional response/approval, token generation and single-use consumption.
- [ ] Revocation, replacement/supersession, suspension/reinstatement, wallet rotation and continuity; use isolated test environment where possible.
- [ ] V1 backward compatibility and governance regression.

## P3 — Evidence consolidation
- [ ] Review F1/F2/F2A raw outputs and actual scalability metrics.
- [ ] Review F3/F3B hash and OCR results; calculate supported metrics only.
- [ ] Consolidate F4/F4.1 and F5 evidence with environment, expected/actual outcome, pass/fail, timing, gas, transaction hash, file path and limitations.
- [ ] Preserve raw files; create reproducible summaries and charts. Separate local and Amoy results.

## P4 — Thesis completion
- [ ] Align objectives, research questions and evaluation matrix.
- [ ] Document architecture, actors, data flow, contracts, database, encryption, governance and threat model.
- [ ] Write methodology, results/discussion, limitations, contributions and future work.
- [ ] Update README-V2.md and reproducibility instructions; prepare defence evidence and publication outline.

## Exit criteria
Every claimed result traceable to evidence; unresolved failures disclosed; no fabricated data; user approves final scope and submission materials.

## Assessment reconciliation — 2026-12-04
- [x] Repository/status/configuration and stored result assessment completed.
- [x] Identified missing installed resilience despite earlier commit message.
- [x] Approved targeted resilience correction installed and isolated tests passed (11/11).
- [x] F4 temporary-database regression passed (15/15); local Hardhat regression passed (78).
- [ ] Coordinate live server restart; validate backups and two consecutive scheduled sync cycles.
- [ ] Run LASUSTECH V2.2-only recognition browser/read-only regression; no duplicate registration.
- [ ] Reconcile existing UNILAG encrypted inventory evidence before new synthetic issuance.
- [ ] Complete approved live F5 issuance, academic/employer, governance and V1 regressions with traceable evidence.
- [ ] Consolidate research metrics; distinguish candidate OCR and current application, local timing and Amoy timing.

## Frontend publication follow-up — 2026-12-04
- [x] Review and validate existing frontend changes for user-authorised branch publication.
- [ ] Live browser regression still required for unified directory, Graph applications and LASUSTECH recognition before claiming F5 success.

## Live preflight progress — 2026-12-04
- [x] Running app serves current frontend; no restart necessary.
- [x] Validate all 11 inventories/backups and two explicit sync completions.
- [x] Independently confirm LASUSTECH #9 Active and V2.2-only on current Amoy configuration.
- [x] User confirms LASUSTECH appears in institution portal.
- [ ] Confirm enabled V2.2/disabled V1 issuance and hidden registration form.
- [ ] Scheduled timer-cycle observation remains separate from successful explicit sync tests.
- [ ] Inspect existing synthetic issuance evidence; prepare new synthetic end-to-end issuance case and obtain approval before blockchain writes.

## Issuance progress — 2026-12-04
- [x] User completed one synthetic LASUSTECH V2.2 issuance; do not repeat.
- [x] Independently confirm certificate hash/status, receipt/event/gas, encrypted SQLite persistence and inventory backup linkage.
- [ ] Capture public browser verdicts with original PDF, altered synthetic PDF, no PDF and unknown certificate ID.
- [ ] Confirm private recovery without exposing AES keys/PRIVATE.json.
- [ ] Complete employer request/response/token single-use evidence and governance/V1 regression.

## Browser evidence — 2026-12-04
- [x] Capture user browser evidence of original-PDF match and six-field academic comparison match.
- [ ] Capture altered-PDF and no-PDF outcomes.
- [ ] Verify standard lookup with wallet disconnected.
- [ ] Verify single-use token replay rejection and expiry; screenshot alone does not establish lifecycle.

## Verification variants — 2026-12-04
- [x] Different-PDF browser negative test: valid blockchain record, fingerprint mismatch.
- [x] Identifier-only browser test: valid record, document not checked.
- [ ] Edited-original test remains distinct if required by evaluation matrix.
- [ ] Disconnected-wallet lookup, unknown identifier, academic mismatch, token lifecycle and employer/governance/V1 tests remain outstanding.

## Wallet-free verification — 2026-12-04
- [x] User confirms public verification works with wallet disconnected (user-reported evidence).
- [ ] Next: employer–institution request/response and single-use academic token consumption/replay/expiry evidence.

## Request and tracking evidence — 2026-12-04
- [x] Screenshot evidence: disconnected public lookup, requester/institution pending request, approved request, token issued, disconnected six-field academic match.
- [ ] Reuse consumed token and capture rejection.
- [ ] Separately test expiry enforcement and wrong tracking credential rejection.
- [ ] Message exchange/payment results remain unclaimed.

## Token retry evidence — 2026-12-04
- [x] User-sequence browser evidence: retry following successful token comparison is rejected; academic evidence resets to NOT CHECKED.
- [ ] Strict replay attribution remains qualified by generic error and hidden submitted token.
- [ ] Test expiry separately with a fresh unused token after its actual expiry, preserving issuance/attempt timestamps.

## Reported expiry attempt — 2026-12-04
- [x] Preserve reported expiry-attempt rejection screenshot.
- [ ] Establish expiry attribution with fresh unused token bound to shown certificate and issuance/attempt times; changed certificate identifier is a confounder.

## Token expiry confirmation — 2026-12-04
- [x] Document corrected token-expiry test as user-reported pass.
- [ ] Exact timing/backend expiry evidence remains an optional strengthening of this result, not an independently measured claim.
- [ ] Consolidate completed F5 evidence and remaining governance, V1 compatibility and negative-case requirements before claiming full evaluation completion.

## Consolidated publication checkpoint — 2026-12-04
The user authorised committing/pushing the accumulated F5 scripts, safe evidence summaries and checkpoint documentation to feature/certiverf-v2. See docs/evaluation/F5-CHECKPOINT.md for current outcomes and remaining work; earlier pending/uncommitted entries are historical. Two script syntax checks, nine JSON parse checks, available screenshot hash checks and Git exclusion of token-containing evidence passed before publication. Raw screenshots/results stay local and ignored; GitHub publication does not back them up. No application/contract changes or live transactions are part of this publication.

## Read-only regression — 2026-12-04
- [x] Unknown certificate ID contract/RPC tests in V1 and both V2.2 deployments.
- [x] Existing V1 record read/hash/issuer compatibility (limited contract/API scope).
- [x] Existing tracking request rejects wrong and missing credentials without disclosing request data.
- [ ] Academic mismatch: fresh token, same certificate, change year only (2023 -> 2022), capture result.
- [ ] V1 browser/PDF regression and lifecycle/governance evidence reconciliation remain outstanding.

## Academic mismatch diagnostic — 2026-12-04
- [x] Trace reported changed-year failure; actual server/frontend isolated diagnostics pass 7/7.
- [ ] Resolve live mismatch rejection: clarify fresh unused token/exact binding and first-submission response.
- [ ] Do not patch token policy speculatively or label live mismatch passed.

## Academic mismatch confirmed — 2026-12-04
- [x] Live academic mismatch demonstrated: year 2022 against reference 2023, five other fields matched.
- [x] Close earlier mismatch investigation after user correction; no production patch.
- [ ] Reconcile V1 browser/PDF compatibility and remaining governance/lifecycle evidence before full F5 closure.

## V1 and lifecycle batch — 2026-12-04
- [x] V1 exact/mismatching/no-PDF/unknown-ID function checks with live contract reads: 4/4.
- [x] Add five V2.2 lifecycle/continuity regressions and capture full local suite: 83 passing.
- [x] Reconcile local governance coverage and Superseded-status limitation.
- [ ] Capture actual V1 browser confirmation (requested).
- [ ] Decide thesis scope for additional live governance integration; no live mutations without approval.
- [ ] Consolidate current batch and previous uncommitted regression evidence for publication approval.

## V1 browser confirmed — 2026-12-04
- [x] Actual V1 browser positive case captured: valid record and exact PDF match.
- [ ] Review/consolidate current uncommitted regression, academic mismatch and lifecycle/V1 evidence for authorised publication.
- [ ] Finalise evaluation scope and thesis results matrix; keep local lifecycle evidence distinct from Amoy/browser outcomes.

## Supervisor/thesis reconciliation — 2026-12-04
- [x] Reconcile supervisor review (12 critical, 9 major, presentation, seven evaluation packages) with original thesis/current repository.
- [ ] Prepare ethics/stakeholder instruments; user confirms no approval/data.
- [ ] Review compatible identity-encoding and correction-UI gaps before modifications.
- [ ] Complete source-bound coverage/static analysis, exact tamper controls, controlled load/baselines and isolated dependency outages.
- [ ] Revise thesis around V2.2 and evidence; verify references/policy facts and final Word apparatus.
- [ ] Use docs/thesis-review/COMPLETION-WORK-PACKAGES.json for ordered completion and acceptance criteria. No restart or automatic live redeployment.

## Bounded conclusion, organisation and hosting — 2026-12-04
- [x] Respect user decision to defer stakeholder research and retain honest technical-prototype scope.
- [x] Organise 12 historical backup directories in private checksummed archive without deletion.
- [x] Prepare Render same-origin Node frontend/API with persistent SQLite/storage and retain existing local defaults.
- [x] Test persistent path support (5), resilience (11), DB regression (15); preserve evidence.
- [ ] Authorise commit/push and generate native Render plan; review paid service/disk before applying.
- [ ] Secure consistent data/key migration and public smoke/persistence tests.
- [ ] Conclude thesis with actual technical evidence and explicit deferred stakeholder/security/evaluation limits; no claim all supervisor findings closed.

## Publication approval — 2026-12-04
User explicitly approved committing/pushing the tested accumulated changes to feature/certiverf-v2. This approval covers source/tests/safe evidence/hosting preparation, not paid Render resource application, migration of private data or changes to main. Earlier uncommitted/pending-publication notes are historical after this commit. Syntax and JSON/hash checks passed; private files and archived raw evidence verified ignored. Public deployment remains pending.

## Render native plan — 2026-12-04
- [x] Create Render Blueprint record and attempt native infrastructure planning.
- [ ] User adds Render billing information privately; plan currently failed need_payment_info.
- [ ] Resume existing Blueprint exs-dc9e57mq1p3s73dafmv0, review successful resource/cost plan and obtain apply approval.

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


## Thesis revision plan prepared — 2026-12-05
User approved thesis/review reconciliation and chapter-by-chapter planning. Reopened both supplied Word files read-only; SHA-256 values match prior audit and originals remain unchanged. Prepared separate Word plan, JSON and 29-item CSV response matrix under docs/thesis-review (THESIS-REVISION-PLAN-2026-12-05.json, CertiVerf-Thesis-Revision-Plan-2026-12-05.docx, SUPERVISOR-RESPONSE-PLAN-2026-12-05.csv). Plan covers Chapters 1–5, abstract/front matter/appendices, four proposed bounded technical RQs, evidence rules and writing sequence. Rechecked current source: C6 normal UI correction linkage and C7 adjacent-string identity packing remain open; do not describe all technical requirements/supervisor findings as resolved. Ethics/stakeholder study remains deferred, not satisfied; supervisor acceptance of narrowed scope remains necessary. Local F1/F2/F3 summaries and hosted evidence reviewed without rerunning experiments. JSON/CSV mappings, Word ZIP/XML and unchanged source hashes validated; no rendered Word/PDF layout QA or new external literature/policy verification. No source app/contract/data/deployment changes, commit or push. Next: draft Chapter 3 current design/methodology and build evidence/FR-NFR ledger in a separate revision copy, followed by Chapter 4 results.


## Revised thesis copy created — 2026-12-05
User approved updating the supplied thesis using the revision plan while retaining the original. Created a separate revised working DOCX covering abstract/all five chapters, current V2.2 architecture/privacy/governance, 29 tables, two new non-sensitive diagrams, active contract listings, evidence/source manifests and all 29 supervisor responses. Preserved original thesis/review as hash-identical copies under ignored .local-archive/thesis-revisions-20261205; supplied originals unchanged. A separately named revised copy was saved beside the September thesis on Desktop/NOUN/1-THESIS/Latest on BlockChain_V4 (Dawodu_CertiVerf_Thesis_Revised_V2.2_05-12-2026.docx). Recomputed sample SD from two existing 1000-record local JSONL runs; no new experiments. Fourteen primary source pages/records checked for added standards/method/technical references; inherited literature remains incompletely verified. ZIP/XML, library reopen, five chapters, 29 captioned tables, two diagram/caption pairs, evidence mappings and hashes validated; no connected Word session or installed renderer, so native pagination/field updates and final DOCX/PDF visual QA remain pending. Corrected unsupported performance/fraud/novelty claims; C6 portal correction/C7 identity encoding, missing experiments and deferred ethics/stakeholder research remain explicit, not resolved by writing. Word outputs contain personal authorship/original materials and stay ignored/private; no Git publication, external upload, application change, migration or transaction. Next: author/supervisor review of revised draft, finish literature/citation audit, confirm institutional template and refresh fields/render QA before submission.


## Supervisor-review thesis completed — 2026-12-05
User requested a complete academic manuscript with tables, figures, references and matching in-text citations, rather than an editorial revision report. Produced a separate 72-page Word/PDF supervisor-review thesis: five chapters, formal front matter, one-page abstract, Roman preliminary/Arabic body pagination, three populated native indexes, abbreviations, 29 numbered tables, eight figures, 33 source-checked references and appendices. Replaced inherited unverified literature/bibliography with a cited thematic review, common-criteria matrices, institutional-theory lens and verified technical/standards/policy sources. Removed editing-process notes and moved all 29 supervisor responses into a separate Word document. A workspace-only, hash/signature-verified LibreOffice administrative extraction enabled native rendering; ZIP/XML/reopen, citation presence, caption/bookmark uniqueness and PDF checks passed with no broken references, blank pages or out-of-margin text. Selected title, abstract, contents/lists, results and reference pages visually inspected. Final copies saved with new Supervisor filenames beside original thesis; original September thesis hash remains unchanged and earlier revision retained. Private outputs and QA/ledger scripts remain ignored under .local-archive/thesis-supervisor-20261205. Safe outcome docs/thesis-review/THESIS-SUPERVISOR-OUTCOME-2026-12-05.json. Manuscript completion does not resolve C6/C7, missing experiments or deferred stakeholder/ethics work; these remain explicit limitations and future work, not invented findings. No application/network/data changes, new experiments, commit/push, external upload or submission. Next: author/supervisor substantive review of completed manuscript and feedback-led corrections; retain original/earlier/review versions.


## Thesis screenshot integration — 2026-12-05
User approved adding supplied screenshots. Created separate With_Screenshots Word/PDF thesis: 82 pages, 29 tables, 18 figures (ten new application screenshots), 33 references. Chapter 4 subsection 4.6.1 provides captions/discussion for public/institution/authority interfaces, original/different/no-PDF outcomes, six-field match, year mismatch, approved correspondence and V1 compatibility. Long captures cropped to relevant panels; token-containing capture omitted and V1 personal details excluded. Dashboard counts explicitly snapshot-only; connected wallet, different-PDF and expiry/replay qualifications preserved. Rebuilt three native indexes after imported lists failed initial QA; final figure list includes all ten entries. Final PDF has no broken references, blank pages or out-of-margin text; selected screenshot pages visually inspected. Private sources/crops/scripts/output remain ignored under .local-archive/thesis-screenshots-20261205. Prior thesis versions retained. Safe outcome docs/thesis-review/THESIS-SCREENSHOTS-OUTCOME-2026-12-05.json. No new experiments, application/data changes, publication or transaction. Next: author/supervisor review of screenshot-enhanced manuscript.


## Revocation figure added — 2026-12-05
User confirmed adding UNILAG revoked-status screenshot. Separate With_Revocation Word/PDF now 83 pages, 19 figures, 29 tables, 33 references. Figure 4.13 and discussion identify previously revoked V2.2 certificate, displayed revocation date 28 November 2026; no new transaction independently audited. Original full capture shows disconnected wallet; crop reproduces status/registry panels, with PDF and academic checks not checked. Three native indexes rebuilt; figure list includes 4.13. PDF checks found no blank pages, broken references or margin violations; figure page visually reviewed. Prior versions preserved. Private files remain ignored; safe outcome docs/thesis-review/THESIS-REVOCATION-OUTCOME-2026-12-05.json. No application changes, transactions, commit or push.


## Original references restored — 2026-12-06
User required preservation of all original sources and in-text citations, with only genuine relevant additions. Restored original background and literature review, original conceptual figure/thematic table, and method/technology citations while retaining current V2.2 results and eleven screenshots. All five original reference lists collected: 89 exact textual variants mapped to 80 original author/date groups, with every variant retained in private ledger; 14 separately checked additions give 94 displayed entries. Original sources preserved on user confirmation, not claimed newly independently verified. All 85 original background/literature parenthetical citation groups retained. Repeated self-citation removed; repository retained in reproducibility material. Separate References_Restored Word/PDF: 129 pages, 20 figures, 30 numbered tables. Three indexes rebuilt; final PDF has no broken-reference, blank or margin-violation pages. Private files under .local-archive/thesis-reference-restoration-20261205; originals/earlier versions preserved. No app/data change, experiment, transaction, commit or push. Next: author/supervisor review.


## Thesis caption links corrected — 2026-12-06
User reported unlinked tables/figures. Separate Linked Word/PDF adds 50 caption bookmarks and 57 clickable REF cross-references, including explicit mentions where absent. Native indexes rebuilt with hyperlink tokens. Export checked for REF fields and PDF internal links; safe counts docs/thesis-review/THESIS-LINKS-2026-12-06.json. Original references and earlier copies retained. No app/data/publication changes.


## Arabic translation draft — 2026-12-06
User requested translation of their reformatted Linked Word thesis. Source differs from previous generated file; private hash-verified copy retained unchanged (SHA-256 234f3f90c9897a7f8c4b42276c0246bf176b122abb4282d1f00c4781dc4f65c8). Produced local neural machine-translation draft using downloaded English-Arabic model, without sending thesis text to external translation services. Prose/headings/captions/table text translated with RTL properties; original bibliography, code, identifiers and evidence images retained. 31 tables and 20 figures retained. Rendered PDF and Word generated; cover wording manually corrected after visual inspection. This is NOT a human-reviewed/submission-ready Arabic translation: sample checks found awkward technical phrasing, so bilingual review remains required. Private draft/model/cache/tools under .local-archive. Safe status docs/thesis-review/THESIS-ARABIC-DRAFT-2026-12-06.json. No app/data change, commit, push or transaction. Next: bilingual terminology/prose and comprehensive Arabic layout review.


## Academic prose edit — 2026-12-06
User requested natural academic English in reformatted Linked thesis. Created separate Academic_Prose_Edit Word/PDF with targeted edits to 23 paragraphs: reduced stiff transitions and tightened chapter introductions/interpretation. This is a focused language pass, not an exhaustive rewrite. Citation strings in edited paragraphs asserted unchanged; original bibliography, technical evidence, 31 tables, 20 figures and source file retained. Native fields/indexes refreshed; PDF internal links checked and no broken-reference message detected. Private source/edit ledger under .local-archive/thesis-prose-edit-20261206; safe QA docs/thesis-review/THESIS-PROSE-EDIT-2026-12-06.json. No app/data/publication changes.


## Thesis text cleanup items 1–6 — 2026-12-09
Applied approved replacements to latest user-named Academic_Prose_Edit source in a separate Final_Cleanup DOCX. Deleted old 2.6 gap and old summary paragraph; retained remaining scope discussion, renumbered subsequent Chapter 2 sections, inserted chapter roadmap, narrowed NCVS wording, reconciled nine-cluster and three-technical/one-qualitative wording, replaced missing-matrix assertions with comparison-table pointers, qualified anecdotal motive explanation and shortened repeated DSR passages while retaining technology citations. Original reference list compared exactly unchanged; 31 tables/20 figures retained. Three indexes rebuilt and PDF internal links/no broken-reference messages checked. No new matrix, citation verification item 7, experiments or technical work items 8–9 claimed. Private source/outputs under .local-archive/thesis-cleanup-20261209; safe QA docs/thesis-review/THESIS-CLEANUP-2026-12-09.json. Earlier versions retained; no app/data/publication changes.


## Remaining NCVS and scope wording corrected — 2026-12-09
Applied user-supplied replacements to four paragraphs in separate Final_Consistency DOCX: Chapter 1 NCVS closing sentences, 2.3.10 NCVS technology/gap claim, Nigerian technical-study multi-institution claim and Effiong closing comparison. Three flagged phrases absent. Section 5.5/5.6 targets checked; reference list unchanged, 31 tables/20 figures retained. Three native indexes refreshed in local LibreOffice renderer, PDF links and absence of broken-reference messages checked; no independent Microsoft Word UI check. Safe QA docs/thesis-review/THESIS-CONSISTENCY-2026-12-09.json. Citation accuracy audit and new experiments remain outstanding; no new primary-source verification claimed. Earlier versions preserved, no app/data/publication action.


## Remaining simulated-institution scope claims corrected — 2026-12-09
Applied three user-requested paragraph edits in a new Final_Scope_Corrected DOCX. Reframed Chapter 1 and 2.3.5 contributions as governance/privacy/layered-verification prototype integration, explicitly bounded by synthetic/developer-led evaluation. Also removed unsupported non-cryptographic NCVS characterisation in the same paragraph. Revised write-up searches for multi-institutional/at scale returned no matches. Original reference list unchanged; 31 tables/20 figures retained. Three indexes refreshed using local LibreOffice and PDF navigation/broken-field messages checked; no independent Microsoft Word UI check. Separate private citation worklist prepared for named sources; not a completed citation audit. Safe QA docs/thesis-review/THESIS-SCOPE-FINAL-2026-12-09.json; private source/outputs .local-archive/thesis-scope-final-20261209. No experiments, source verification, application/data changes or publication.


## Word F9 caption-list defect corrected — 2026-12-09
User reported No index entries found on F9. Inspected actual XML: both lists were INDEX fields exported from LibreOffice UserIndex, expecting XE markers rather than caption styles. Directly patched DOCX to native TOC fields with explicit Table Caption/Figure Caption style mappings, hyperlink switches, heading-only contents and updateFields=true. No renderer re-export after fix. Cached list/body text and every other ZIP member except document.xml/settings.xml unchanged; caption styles resolved and counted. This explains why prior populated-PDF checks missed the Word-update defect. Microsoft Word F9 execution remains unavailable; structural field-definition validation is not an observed Word UI pass. Separate Word_Fields_Fixed output; earlier files preserved. Safe QA docs/thesis-review/WORD-CAPTION-FIELDS-2026-12-09.json. Future DOCX exports must retain native caption-style TOC fields and avoid INDEX conversion.


## Word F9 caption-list defect corrected — 2026-12-09
User reported No index entries found on F9. Inspected actual XML: both lists were INDEX fields exported from LibreOffice UserIndex, expecting XE markers rather than caption styles. Directly patched DOCX to native TOC fields with explicit Table Caption/Figure Caption style mappings, hyperlink switches, heading-only contents and updateFields=true. No renderer re-export after fix. Cached list/body text and every other ZIP member except document.xml/settings.xml unchanged; caption styles resolved and counted. This explains why prior populated-PDF checks missed the Word-update defect. Microsoft Word F9 execution remains unavailable; structural field-definition validation is not an observed Word UI pass. Separate Word_Fields_Fixed output; earlier files preserved. Safe QA docs/thesis-review/WORD-CAPTION-FIELDS-2026-12-09.json. Future DOCX exports must retain native caption-style TOC fields and avoid INDEX conversion.


## Microsoft Word native field validation — 2026-12-09
User reported continued failure. Discovered installed Word.Application COM despite no connected document-control sessions. Opened separate repaired copy in hidden Microsoft Word, actually updated all three TOCs/fields, repaginated, saved/closed; reopened and updated again successfully, then exported native PDF. Actual lists contain 30 tables and 20 figures (31/21 paragraphs including trailing paragraph); no No index entries error. This supersedes earlier statements that Word execution was unavailable. New Word_Validated DOCX/PDF retained under .local-archive/word-native-validation-20261209; safe evidence docs/thesis-review/WORD-NATIVE-VALIDATION-2026-12-09.json. Earlier user files preserved; no source/publication/data changes.


## Stale duplicate figure list removed — 2026-12-09
User reported remaining figure-list problem. Full XML inspection identified 19 non-field UserIndex1 paragraphs following the live field, carrying obsolete page numbers. Removed only those static orphan paragraphs in separate Clean_Lists DOCX; previous field-only checks had missed them. Whole visible lists now exactly 30 table entries and 20 unique figure entries, no static duplicates. Word reopened/updated/saved and exported PDF. Read-only native Word check verified all 50 PAGEREF results equal the adjusted page number of their caption bookmarks. Figure-list PDF visually inspected. Main body text from Chapter One onward compared unchanged. Private evidence .local-archive/thesis-lists-clean-20261209; safe QA docs/thesis-review/WORD-LISTS-CLEAN-2026-12-09.json. Earlier versions preserved, no app/data/publication changes.


## Approved objective/evidence review batch — 2026-12-10
User requested execution with output for review first. Used user restructured 10 December DOCX; restored four explicit approved objectives (tamper-evident wording), aligned RQ1–RQ4, objective-method table and Chapter Five, corrected unreachable Superseded explanation. Supplied structure and exact reference list preserved; 31 tables/20 figures retained. Separate review DOCX/PDF updated/saved/reopened in Microsoft Word. New test/CertiverfV2_2Evidence.test.js adds six meaningful cases: four authority lifecycle cases, one packed-boundary diagnostic and one predecessor-status case. Isolated exact npm solc 0.8.20, optimiser 200/viaIR, Hardhat 2.28.0 suite passed 89 cases (83 existing + 6 new); instrumented coverage suite also 89 passing. V2.2 certificate statements 25/26=96.15%, branches 25/34=73.53%; institution statements 39/41=95.12%, branches 45/64=70.31%. Metrics belong to augmented suite; not a security audit. Initial ordinary compilation attempts interrupted before completion; diagnostic run showed slow solcjs compilation and completed. HH5 from directly loading a Hardhat config outside its runtime was a diagnostic-only invocation failure, not a test failure. Historical coverage reports retained; all raw new results isolated .local-archive/evidence-batch-20261210. Root contracts/config/frontend/backend unchanged; no credentials/RPC/data/deployment/transaction/commit/push. C6 correction UI/C7 encoding fixes remain open; no activation of orphan workspace. Slither/Mythril/missing PDF categories/stakeholder/failover not performed. Safe evidence docs/evaluation/authority-encoding-coverage-2026-12-10.json and docs/thesis-review/OBJECTIVES-EVIDENCE-REVIEW-2026-12-10.json. Separate Word review report contains new measurements for approval before integrating into thesis.


## Local issuance/correction implementation — 2026-12-10
User approved urgent local implementation with output for review. Added visible Correct/reissue history action, protected predecessor/reference prefill, separate permanent revocation then linked replacement guidance, local PDF text/OCR six-field checks before encryption/upload, authenticated scoped duplicate/latest-predecessor preflight and recheck, and versioned domain-tagged ABI commitments for new records. Stable private award references derive institution-scoped HMAC logical identifiers using the existing record key; corrections retain older logical IDs. Existing legacy encoding remains supported. SQLite/PostgreSQL extend encrypted reference JSON without schema migration; backend still excludes PDF keys. Public verification links predecessor and latest replacement while preserving Revoked verdict. New public assets included in allowlists; V1 Pages root remains unchanged by public build.
Measured 139 checks passed: 20 isolated workflow/storage/route, 18 real-browser PDF.js/OCR/form (wallet/upload/chain/register simulated), 16 PostgreSQL, 9 route, 7 academic, 15 SQLite, 11 resilience, 15 hosting/build and 28 API-only routing. Syntax and diff checks passed. Sandbox renderer startup and two synthetic browser harness defects were corrected before successful final run; existing PostgreSQL route test end-anchor bug also corrected. Safe evidence docs/evaluation/issuance-correction-2026-12-10.json; guide docs/operations/CORRECTION-WORKFLOW.md; ignored screenshot/raw results under evaluation-results/issuance-browser-1796905579636.
C6/C7 now implemented and locally evidenced; hosted publication/acceptance remains pending. Direct authorised contract calls bypass portal content checks; duplicate checks depend on available private records; two transactions remain non-atomic. No contracts, addresses, RPC, environment, live data, thesis document, paid resource, deployment, transaction, commit or push changed. Next: review local preview, obtain explicit source/Pages/backend publication approval, deploy compatible backend before Pages, then separately authorised hosted acceptance/correction. Preserve all pre-existing thesis edits and untracked evidence.


## Local unlock fix and form simplification — 2026-12-10
User reported local Unlock failure and rejected the added mandatory award-reference burden. Read-only HTTP confirmed existing port8085 server served updated scripts.js but 404 for issuance-policy.js/issuance-ui.js and new preflight route; private records route remained protected401. History renderer called missing correction helper, then generic catch mislabeled display failure. Guarded optional correction action, added stage-aware safe messages, removed visible reference field, and generate internal award key automatically from normal matric/programme/year while preserving predecessor key on correction. Prior mandatory-reference guidance is superseded.
Validation: 21 workflow/SQLite/PostgreSQL/application-route checks, 22 real-browser PDF/OCR/form/actual-Unlock checks including absent correction helper, 15 hosting/build checks and 28 API-only checks passed. Verified old PID1268 was node server.cjs and sole local8085 listener before targeted restart as PID18344 with same workspace and existing environment. Seven live local HTTP checks passed: health/root/assets200 with matching source hashes and no manual reference field; both private records and new preflight protected401. No authenticated private payload read. Safe QA docs/evaluation/local-unlock-simplification-2026-12-10.json; ignored runtime logs/evidence retained. Source syntax/diff checks passed.
Actual user wallet re-unlock still requires browser hard refresh and fresh signature after local restart; do not claim independently observed real-account success. Existing normal inventory sync may run on startup. No .env/RPC/address/contract/private-record edit or migration, hosted deployment, blockchain transaction, commit or push. Preserve prior thesis work and evidence.


## Incomplete printed certificate details supported — 2026-12-10
User explicitly approved replacing the all-six-PDF-fields gate. Missing fields now report Not checked (not found or unreadable), uncertain extraction reports Review required, and recognised contradictions remain blocking. Existing confirmation checkbox names the unchecked/uncertain fields and requires institution-authorised record review before issuance or correction revocation preparation; it clears on changed file/form/wallet or newly required review. No new form input. OCR failure cannot erase text-layer contradictions; low-confidence OCR-only fields need review. Invalid PDF remains rejected. Extraction alone can be cached per immutable File; consent/context is reevaluated each time. Success message separates automatic PDF match count from institution review count; no claim that omitted details were printed or verified from PDF.
Measured 22 isolated workflow/store/route/policy checks, 35 real-browser PDF.js/OCR/application checks and 15 public-build checks passed. Browser cases include partial real PDF (three automatic matches/three institution-reviewed fields), prevented upload before review, successful simulated issuance after review, wrong printed year with other fields absent, blank valid PDF, uncertain OCR, stale review on edits/file changes, correction revocation preparation review, unavailable OCR preserving conflict, and invalid PDF rejection. Four current local HTTP assets/root matched disk with200. Syntax/diff checks and ignored raw evidence exclusions passed. Safe evidence docs/evaluation/incomplete-certificate-review-2026-12-10.json; updated guide docs/operations/CORRECTION-WORKFLOW.md; preview/raw evidence ignored under evaluation-results/issuance-browser-1796908108502.
Local app serves current files without another backend restart; hard-refresh browser. Real-wallet end-to-end acceptance remains user confirmation; browser transactions/storage are simulated. Review acknowledgement is client-side workflow evidence, not a stored/on-chain attestation. No backend/schema, contract, address, RPC, .env, real private-record edit/migration, hosted deployment, blockchain transaction, commit or push. Earlier strict six-field gate instructions are superseded; prior historical evidence retained.


## Same-PDF reissue and revoked historical duplicates — 2026-12-10
User supplied screenshots: editing an unprinted classification on a revoked record hit the preflight requirement for different PDF bytes, with two related revoked rows in history. Removed this overly strict hash-change requirement. Same-PDF correction/reissue is allowed for an explicitly selected predecessor; printed contradictions and unchecked-field review still apply. Preflight now independently checks stored-record commitments/scope before treating other already-revoked copies with matching graduate name/matric/programme/year as historical same-award copies. It retains those copies without merging or retrospective relinking. Independently active copies and unrelated PDF reuse remain blocking; normal new-issue duplicate and latest-predecessor checks remain. Guidance now permits the appropriate unchanged PDF.
Measured24 workflow/store/actual-route checks (SQLite and PostgreSQL, including revoked independent duplicates, active copy rejection, unrelated PDF rejection, tampered history rejection, preserved rows and actual authenticated same-document preflight),36 real-browser PDF/handler checks including same-PDF classification correction,15 public-build checks and7 academic regression checks passed. Seven local HTTP checks passed: health/assets/root200 and disk hashes matched; private routes protected401 without reading private bodies. Syntax/diff and ignored raw-evidence checks passed. Verified sole8085 listener PID18344 was node server.cjs, restarted only that local server as PID5496 with existing .env/workspace; no hosted deployment. Startup normal inventory sync may run; transient sessions require re-unlock. Safe evidence docs/evaluation/same-pdf-reissue-2026-12-10.json; guide docs/operations/CORRECTION-WORKFLOW.md.
User screenshots establish reported UI state, not an independent private/chain audit. Browser wallet/chain/upload/register writes simulated. No live transaction, contract/address/RPC/environment/schema change, real private-record edit/migration, commit or push. Next: local hard refresh, unlock, choose appropriate most recent revoked entry, review details/PDF, then user-controlled replacement transaction if desired. Old revoked rows remain; replacement adds a new linked row. Earlier instructions requiring changed PDF bytes are superseded.


## V2.2 fee omission corrected — 2026-12-10
User RPC error reported1.5gwei tip below25gwei node minimum after classification correction; send payload contained gas limit but no fee caps. V2.2 issue now reads current fees/base through existing configured read-only proxy, uses20% buffer above max(current recommendation,observed25gwei compatibility floor), and caps total fee to cover2xbase+priority or higher RPC recommendations. Checks before encrypted upload and refreshes before gas estimation/submission; explicitly passes both EIP1559 fee caps. Added concise plain-text issuance error mapping, no automatic resend/nonce reset, and wrapping status CSS to prevent raw RPC payload widening the page. Other V1/governance fees unchanged.
Measured11 fee/error/real-ethers-wire-payload checks,40 actual-browser PDF/correction/fee/error regression checks and15 public build checks passed. Real ethers signer uses a synthetic EIP1193 provider; browser wallet/chain/upload/register simulated. Read-only existing local Amoy proxy returned chain80002 with48gwei priority/108gwei max snapshot, above the observed minimum; no wallet/transaction method invoked. Three local scripts/style HTTP200 bodies matched disk. Syntax/diff checks passed. Initial browser attempt hit EBUSY on debugging port file; added bounded startup-file wait and final40-case browser run passed. This startup retry is unrelated to transaction submission. Safe evidence docs/evaluation/issuance-fees-2026-12-10.json; guide updated with Polygon source and limitations.
Local files serve current code without another server restart; hard refresh required. Actual MetaMask/chain acceptance remains user confirmation; no receipt supplied for reported rejection, so do not claim independent on-chain failure/success. Existing private recovery/pins retained. No backend/schema/contract/address/RPC/environment/private-record change, migration, hosted deploy, live transaction, commit or push. Next: user checks MetaMask Activity, then reviews/approves any fresh fee-bearing transaction explicitly.


## Replaced-history filter corrected — 2026-12-10
User screenshot showed empty Superseded filter after reissue; user approved continuation. Contract returns Revoked before its unreachable normal-path Superseded verdict. History now offers Replaced (revoked), derived from current latestByInstitutionAndLogicalId plus target verification (same institution/logical ID, nonzero predecessor/issuance). Raw Revoked verdict remains unchanged and still matches Revoked filter. Rows link to latest successor or earlier predecessor; already-replaced rows omit correction action. CSV appends predecessor/latest fields. Public and unlocked private history both populate the relationship; index lag does not prevent latest lookup. Independent revoked copies are never inferred linked from matching academic data. Failed lookups retain status and warn. Contract enum decoding/statistics unchanged.
Measured10 isolated chain-helper checks,46 actual-browser PDF/correction/fees/history checks and15 public-build checks passed. Browser covers replacement filter, raw verdict, target links, correction-action suppression, ordinary revocation and successor back-link. Read-only existing Amoy proxy independently confirmed the earlier user-selected predecessor is Revoked with a verified latest replacement relationship. No current-successor-validity or transaction-receipt claim made. Two local JS HTTP200 bodies matched disk; syntax/diff checks passed. Safe QA docs/evaluation/history-replacements-2026-12-10.json; guide updated; raw outputs/preview ignored under evaluation-results.
Local hard refresh/unlock required; no further reissue transaction needed for this display issue. No backend/contract/status/enum/address/RPC/environment/schema change, private-record edit, migration, restart, hosted deployment, blockchain transaction, commit or push. Prior pending-user evidence now includes a public read-only replacement relationship, not a full private/browser/receipt audit.


## Live public-link demonstration — 2026-12-10
User explicitly asked to see replacement links live. Found hash lookup was behind selectedRole landing guard and could remain on remembered institution tab. Added cvOpenRequestedLookup before role restoration: opens visible public verification for hash URLs, preserves role/tab preference and skips automatic wallet reconnect. Legacy no-version links remain V1; normal no-hash role/registry behaviour retained. Four isolated navigation cases passed. Full unmodified local frontend in clean real browser against actual public Amoy records passed5 live checks: original Revoked result, latest replacement Valid result, actual forward and back-link clicks, role-preference preservation, and network guard observing read-only methods only (eth_chainId/eth_getCode/eth_call). No runtime exceptions. No mock chain or wallet used in live demo. Final public build15 checks passed with V1 root preserved. After live demo restored normal no-hash registry-selection line; linked path unchanged and4 unit/15 build checks rerun.
Explicitly opened two verification URLs in user default browser for comparison. Raw screenshots/result ignored under evaluation-results/live-link-demo-1796915971207. Safe summary docs/evaluation/live-correction-links-2026-12-10.json; operations guide updated. Valid record/document not checked is correct because no PDF was selected. This is real Amoy data through local app, not a public release. No private-register access, wallet connection/signature, live transaction, contract/address/RPC/environment/schema change, restart, hosted deployment, commit or push.

## Correction release publication approved — 2026-12-10
User explicitly requested GitHub deployment and confirmed the matching update to the existing free Render backend. Scope: targeted application changes, regression scripts, safe evidence and continuation documentation on feature/certiverf-v2; public-only Pages artifact on codex/certiverf-pages, retaining V1 main snapshot and V2.2 /v22/. Existing Render service srv-dc9ed50jo6nc73cblh5g must receive the matching backend before Pages because hosted preflight currently returns404. Retain all existing Neon/environment settings; no migration, paid resource, contract/address/RPC change or blockchain transaction. Untracked thesis documents/review outputs remain excluded.
Fresh prepublication checks passed:24 workflow,11 fees,10 history,4 navigation,15 public-build,28 API-only,9 PostgreSQL-route checks (101 total);10 application/helper syntax checks and8 safe JSON parses. Existing46-case browser and89-test contract evidence remains separately qualified. Hosted health200 and old preflight404 independently observed. Remote feature/main/Pages heads verified against expected58ef09e/0d8eb8d/9fa8330. Deployment results are pending verification; do not infer publication or live readiness from approval. Live-link browser harness now accepts only the existing local app or exact published Pages URL and guards Render API writes.


## Correction release published and verified — 2026-12-10
User approved GitHub publication and matching existing free Render deployment. Runtime source c1a9e65f9bcf3608753c30bbd8e9fd0784efcba8 published on feature/certiverf-v2; public-only Pages artifact 4fce50b3b1973f5bd401ab27f28af3cf72351295 published on codex/certiverf-pages, build built. Existing Render service srv-dc9ed50jo6nc73cblh5g deploy dep-dcdcp39ksfps73a5hcr0 is live on that source. Exact existing Neon/environment settings retained; no migration or paid resources. V1 main0d8eb8d and root index/scripts/styles remain byte-identical to the prior release; main unchanged. The historical V1 RPC reference is retained only in its unchanged previously public file; no new private environment values enter changed source or V2.2.
Measured101 fresh local regression checks and5 full-app local link checks passed before publication;17 backend-only checks passed before Pages push. Final56 live HTTP/hash checks passed (38 public asset hashes, manifest, backend information/CSP, frontend rejection, private route401, exact-origin CORS/preflight, rejected foreign origin and configured Amoy chain80002). Clean browser on actual published Pages passed5 forward/back-link, public status, role-preservation and read-only-network checks, with zero runtime exceptions. Original Revoked and latest Valid/document not checked independently observed, without wallet or PDF. Initial hosted browser attempt failed because the test guard blocked RPC CORS OPTIONS; targeted harness correction permits exact-origin preflight while retaining the read-only RPC method allowlist. Application release unchanged; final browser passed. Raw failure log and successful screenshots remain ignored/local.
Safe evidence docs/evaluation/github-correction-release-2026-12-10.json. No wallet signing, live transaction, contract/address/RPC change, database row-level re-audit or private-record transfer. New local-only private records do not auto-sync to Neon: import their final PRIVATE.json explicitly if needed in the hosted portal. Next is user browser hard-refresh/unlock and hosted workflow confirmation with existing records; no new transaction is authorised by this release. Follow-up source commit contains only the corrected evaluation harness, safe evidence and checkpoint documentation; the deployed application remains the runtime commit above. Untracked thesis artifacts are preserved and excluded.
