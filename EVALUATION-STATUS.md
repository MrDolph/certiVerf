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
