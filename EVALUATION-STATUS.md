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
