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
