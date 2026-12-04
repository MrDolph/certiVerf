# CertiVerf — Project handover
**Checkpoint: 4 December 2026 | NOUN MSc Information Technology research**

## Purpose
Development of a blockchain-based framework for academic certificate verification in Nigerian higher institutions. Objectives: authentic issuance and verification, document integrity, regulatory governance, privacy, wallet continuity, revocation/replacement, legacy compatibility, private academic records, employer verification, scalable discovery, storage resilience and reproducible evaluation.

## Environment
Repository `C:\DevCorner\certiverf`, Git Bash `/c/DevCorner/certiverf`, branch `feature/certiverf-v2`, remote `mrdolph/certiVerf`. Node v24.12.0; Hardhat 2.28.0; Solidity 0.8.20 optimizer 200 viaIR; ethers v6; HTML/CSS/JS; Express; SQLite; Polygon Amoy chain 80002; Pinata IPFS; The Graph; Alchemy via AMOY_RPC_URL in .env. Main app http://localhost:8085; local evaluation frontend http://127.0.0.1:8086.

## Architecture evolution
- V1: institution registration/approval, public issuance and verification, SHA-256 PDF hash, IPFS references, revocation, plaintext on-chain academic metadata. Retain for compatibility.
- V2: improved governance and integrity, but wallet rotation and suspension limitations.
- V2.1: stable institution identity, wallet rotation, provenance continuity, suspension/reinstatement and certificate management by authorised successor wallets.
- V2.2: primary architecture; stable numeric IDs, cryptographic commitments, AES-256-GCM encrypted documents, SHA-256 document/ciphertext hashes, revocation commitments, supersession, encrypted institution-scoped SQLite records, academic claim comparison, employer correspondence and storage reconciliation.

## Settled decisions
Recognise V1-only, V2.2-only and dual-registered institutions without requiring duplicate registration. Respect contract-specific issuance permissions. V2.2 is primary registration/governance. LASUSTECH exposed the recognition defect; frontend correction prepared/applied, live regression evidence to verify. Dashboard modes: all versions, V2.2 governance, combined directory, V1 directory. Student wallet binding was removed deliberately; residual holder_bindings table must not be deleted or treated as an active feature. Distinguish blockchain authenticity, PDF integrity, academic claim matching, issuer authorisation and revocation/supersession.

## Files to inspect
README.md, README-V2.md, package.json, hardhat.config.js, index.html, scripts.js, styles.css, nuc-v22.js, server.cjs, private-register.cjs, storage-inventory.cjs, storage-admin.cjs, certiverf-v2_2-config.js, decrypt-v22.html, certiverf-v2_2-style.css, contracts/, test/, evaluation/, evaluation-results/, private/, storage/institutions/, nested certiverf/ subgraph. Verify actual filenames and contents. Do not expose .env.

## Resolved technical issues
Alchemy free-tier eth_getLogs range limit confirmed at 10 blocks. Progressive scanning was too slow. Pending applications now discovered using The Graph endpoint https://api.studio.thegraph.com/query/1756477/certiverf/version/latest, entity v22RegistrationRequesteds, followed by on-chain current-status checks. User confirmed discovery and subsequent approvals. Preserve Graph approach. Server uses .env AMOY_RPC_URL and same event provider; standard Solidity revert data preserved, RPC errors classified without exposing upstream credentials. Do not change network configuration.

## Evaluation checkpoint
78 Hardhat tests passed in recorded Dec 1 run. F1/F2 synthetic 1,000 certificates across 11 institutions; F3 240 samples across eight categories; inspect actual result files before asserting measured outcomes. F4 database evaluation 15 checks passed. F4.1 manual recovery demonstrated: AUI and OAU inventories each contained 477 null bytes; quarantined and regenerated valid 477-byte JSON with institution IDs 5 and 3, zero indexed issuance and zero records. Permanent resilience server update prepared; user considers stage done, but installed code, automated tests, backups and sustained sync require evidence. Original corruption cause unknown. See EVALUATION-STATUS.md for details.

## Next work
Read-only repository assessment first; close remaining F4.1 evidence gaps using isolated tests, then resume F5 live integration. Registration/discovery/approval substantially demonstrated; next candidate is V2.2-only issuer recognition followed by encrypted certificate issuance, IPFS verification, SQLite registration and public verification. Obtain approval before live transactions. Continue employer verification, governance and legacy regression, then consolidate thesis evidence. See RESEARCH-ROADMAP.md.

## First deliverable
Report current branch/status, implementation, evaluation evidence, discrepancies, F4.1 closure criteria, exact next F5 test and prioritised roadmap. No edits during assessment. Follow AGENTS.md.

## Verified follow-up — 4 December 2026
Assessment found HEAD ad074fb described resilience but only changed RPC handling. All 11 inventories parsed; no last-good backups existed. AUI/OAU recovery copies retained 477 null bytes each. Existing frontend modifications were preserved.

Approved correction installs `storage-resilience.cjs`: validated JSON/schema/scope, quarantine, backup recovery, flushed same-directory atomic replacement and per-institution provisioning isolation. Eleven isolated tests pass; F4 rerun passes 15 checks; Hardhat `test --no-compile` passes 78 using existing artifacts on the local network. Evidence: `docs/evaluation/f41-2026-12-04.json` and `docs/evaluation/f4-2026-12-04.json`; original outputs remain under ignored evaluation-results.

Live server was not started or restarted. Therefore live backup creation and sustained sync are still pending. JSONL corruption remains a global sync failure; it is not automatically rewritten. Malformed institution identity markers are preserved and block only that institution. Backups cannot recover historical-only records if all copies are corrupt. File fsync is used; portable Windows directory fsync and complete power-loss guarantees are not claimed.

Next operational task: coordinate restart of the existing server from `C:/DevCorner/certiverf` using `node server.cjs`, inspect backup creation and two successive scheduled sync cycles without corrupting live data. Avoid a second competing process. Next F5 test: connect LASUSTECH wallet, confirm current Active V2.2 institution #9 and independent V1 status, check unified recognition/authorised version controls without submitting transactions, and capture timestamped browser/read-only chain evidence. Review existing UNILAG issuance evidence before authorising another synthetic issuance.

## Frontend publication follow-up — 2026-12-04
User authorised publication of the three pre-existing frontend modifications. They are included in the frontend publication commit after syntax, markup and synthetic authorization checks. Earlier references to those files remaining uncommitted describe the storage-only commit, not this later publication. Live F5 browser evidence remains outstanding.

## Live preflight — 2026-12-04
Existing server already responded on 8085 with the repository frontend; no restart or competing process was needed. New reproducible script: evaluation/f5-preflight.cjs. Run from C:/DevCorner/certiverf: `node evaluation/f5-preflight.cjs --sync`. Six checks passed: served frontend, inventories/backups, chain/contract bytecode, LASUSTECH identity/permissions, two explicit normal syncs.

All 11 backups validated and matched their inventories at each snapshot. Discovery remained indexed_verified; recorded indexed blocks progressed 54565985 -> 54566051 -> 54566084. This establishes successful explicit syncs, not observation of scheduled timer callbacks. Chain 80002 and bytecode at all four configured V1/V2.2 contracts were confirmed through the current server RPC. LASUSTECH #9 is Active, current wallet isActiveIssuer=true, V1 isRegistered=false. User confirmed LASUSTECH appeared in the browser; detailed control/form confirmation is pending. No wallet signing, uploads, SQLite reads or blockchain transactions performed.

Evidence: docs/evaluation/f5-preflight-2026-12-04.json and original evaluation-results/f5-preflight-2026-12-04T12-54-24-786Z/summary.json. New script and documentation updates are not committed by this phase. Next: confirm LASUSTECH version controls/form, inspect existing synthetic issuance evidence, then prepare the exact synthetic encrypted issuance case for transaction approval.

User follow-up confirmed exact live authorisation text: LASUSTECH #9 Active, Legacy V1 not registered, no additional registration required. Recognition regression is supported by user-observed UI plus independent chain reads; dropdown options are not independently observed. Next proposed synthetic case LASUSTECH-TEST-2026-0001 uses existing manifest/PDF with verified SHA-256; one encrypted upload/Amoy issuance requires approval before execution.

## Confirmed LASUSTECH issuance — 2026-12-04
User completed LASUSTECH-TEST-2026-0001 and reported success. Independent `node evaluation/f5-issued.cjs` audit: four checks passed. Certificate 0x1ddbf75fad4c8d3badc5408e30d95a55cd265ee51c6dedb7f04389610be21819 is currently valid, institution #9; on-chain docHash matches the existing synthetic PDF. One scoped encrypted certificate_records row and storage_references row persist (read-only SQL, no decryption). Inventory says onchain_verified, 4050 bytes, verified reference and matching backup. Receipt/event confirmed transaction 0x0114f68f01da42c25b878e515d66ece2093f26e7f63b73c0a608ee4db984cee8 at block 54566449, status 1, gas 243774, fee 0.01369766106 POL. Latency not measured. No new issuance performed by agent.
Evidence docs/evaluation/f5-issued-2026-12-04.json; raw successful audit evaluation-results/f5-issued-2026-12-04T13-07-30-559Z/summary.json. Initial sandbox Graph request was EACCES; preserved initial report marks receipt not confirmed; permitted retry against same endpoint succeeded.
Next: wallet-free browser verification with original PDF, altered synthetic PDF and no PDF; record exact verdicts. Ciphertext upload and key recovery are user-reported/inventory-supported, not independently decrypted by this audit. No private exports requested. Employer workflow and lifecycle regressions remain pending.

## Browser evidence — 2026-12-04
User supplied original-PDF/academic-match screenshot, preserved with hash under evaluation-results/f5-browser-2026-12-04. Six academic fields matched and exact PDF integrity passed for the already audited certificate. Do not repeat issuance. Next capture altered-PDF and no-PDF verdicts, disconnected-wallet standard verification, and token reuse/expiry checks. Avoid claiming holder identity verification.

## Verification variants — 2026-12-04
Preserved two new screenshots under evaluation-results/f5-browser-2026-12-04; evidence index docs/evaluation/f5-verification-variants-2026-12-04.json. Different PDF (0002) yields VALID RECORD — PDF FINGERPRINT MISMATCH; identifier only yields VALID RECORD — DOCUMENT NOT CHECKED. Both retain valid chain status and mark academic consistency not checked. Combined with earlier original match, three verification variants are evidenced. Do not claim edited-original tampering, academic mismatch or wallet-free behaviour from these connected-wallet screenshots. Next: disconnected-wallet standard lookup and unknown identifier, then academic mismatch and token replay/expiry or employer correspondence.

## Wallet-free verification — 2026-12-04
User confirms public verification works after disconnecting the wallet. Record as passed based on user report, without claiming an independently observed browser run or screenshot. Evidence: docs/evaluation/f5-wallet-free-2026-12-04.json. Next: employer–institution correspondence and single-use token tests. No application changes, transactions, commits or pushes performed.

## Request and tracking evidence — 2026-12-04
Preserved nine request/tracking screenshots under ignored evaluation-results/f5-correspondence-2026-12-04. Safe index docs/evaluation/f5-correspondence-2026-12-04.json omits token, requester name and tracking reference. Pending requester view, institutional inbox, approved requester view, token-issued screen and disconnected-wallet all-six-field academic match are evidenced. The final result correctly retains document NOT CHECKED because PDF was used for OCR, not the separate integrity input. Do not repeat completed positive flow. Next: replay rejection using the consumed token; expiry remains a separate test. No message/payment completion inferred.

## Token retry evidence — 2026-12-04
User screenshot following consumed-token retry instruction shows Comparison unavailable or token invalid/used; academic consistency is NOT CHECKED, with blockchain record still Valid and wallet disconnected. Record as rejected retry consistent with single-use enforcement, qualified because generic message/hidden token do not independently prove same-token replay or backend cause. Token expiry is not demonstrated. Evidence docs/evaluation/f5-token-retry-2026-12-04.json; original retained in ignored evaluation-results/f5-token-retry-2026-12-04. No code, database, transaction or publication action.

## Reported expiry attempt — 2026-12-04
User reports expiry test completed; screenshot shows generic comparison/token rejection. Expiry remains qualified/unconfirmed: certificate identifier differs from earlier test, token binding/unused state and issuance/attempt timestamps are not evidenced. Preserve screenshot and ask only for certificate-binding confirmation and times, never token contents. Evidence docs/evaluation/f5-expiry-attempt-2026-12-04.json. No application change, transaction, commit or push.

## Token expiry confirmation — 2026-12-04
Following clarification of exact-certificate binding and fresh unused token with at least 16-minute wait, user confirms the expiry test works and requests documentation. Evidence docs/evaluation/f5-token-expiry-2026-12-04.json. Expiry is passed on user report; exact elapsed time and backend cause were not independently measured. Earlier ambiguous screenshot remains separately qualified rather than relabelled as conclusive. F5 overall is not complete; governance, legacy and remaining negative cases still require consolidation. No publication performed.

## Consolidated publication checkpoint — 2026-12-04
The user authorised committing/pushing the accumulated F5 scripts, safe evidence summaries and checkpoint documentation to feature/certiverf-v2. See docs/evaluation/F5-CHECKPOINT.md for current outcomes and remaining work; earlier pending/uncommitted entries are historical. Two script syntax checks, nine JSON parse checks, available screenshot hash checks and Git exclusion of token-containing evidence passed before publication. Raw screenshots/results stay local and ignored; GitHub publication does not back them up. No application/contract changes or live transactions are part of this publication.
