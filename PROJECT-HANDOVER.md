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
