# CertiVerf — Development log
Retrospective checkpoint compiled 2026-12-04 from recorded project discussions. Dates are approximate where not explicitly recorded; verify Git history before treating this as a commit log.

| Date | Change / finding | Status / evidence |
|---|---|---|
| 2026-03-16 | Solidity stack-too-deep and HH1006 node_modules compilation issues addressed | User reported four Solidity files compiled |
| 2026-11 | V2/V2.1/V2.2 governance, continuity, privacy and encrypted storage development | Inspect contracts and tests |
| 2026-11-30 | Holder wallet binding removed by design | Residual table may remain; no deletion authorised |
| 2026-11-30 | F1/F2, F2A, F3 and OCR evaluation runs recorded | Inspect saved outputs before reporting outcomes |
| 2026-12-01 | Hardhat regression | 78 passing reported |
| 2026-12-02 | F4 database evaluation | 15 checks passed; benchmark saved |
| Early Dec 2026 | RPC provider precedence and event provider corrected | .env AMOY_RPC_URL retained; no network changes |
| Early Dec 2026 | Alchemy eth_getLogs range limit diagnosed | 10 blocks supported; larger ranges rejected |
| Early Dec 2026 | Graph application discovery replaces slow historical scanning | User confirmed pending applications visible and approved |
| 2026-12-04 | Standard ABI revert data preserved in RPC proxy | Cross-version verification regression still requires evidence |
| 2026-12-04 | LASUSTECH V2.2-only recognition defect addressed | Unified UI update; validate live |
| 2026-12-04 | Storage sync JSON.parse failure traced to AUI/OAU inventories | Each 477 null bytes; original cause unknown |
| 2026-12-04 | Manual quarantine and regeneration | Both valid JSON, IDs 5 and 3, zero indexed issuance |
| 2026-12-04 | Permanent storage resilience update prepared | Verify installed version, backup creation and automated recovery locally |

## Decisions to preserve
V2.2 primary, V1 compatibility; no duplicate registration; no compulsory student wallet; encrypted private academic records; Graph discovery with on-chain checks; no RPC/network changes without approval; derived inventories recoverable but historical-only records may be lost without backups. Preserve authoritative JSONL and SQLite data.

## Open issues
Original null-byte corruption cause unknown. Automated resilience and historical reconciliation not independently verified on user's Windows environment. F5 end-to-end issuance and remaining workflows need evidence. Exact current Git state unknown.

## New entry template
### YYYY-MM-DD — Title
- Objective and issue:
- Files changed:
- Decision and rationale:
- Commands/tests executed:
- Actual results and evidence paths:
- Limitations and rollback:
- Next action:

### 2026-12-04 — Verified inventory resilience correction
- User approved implementation, tests, commit and push to feature/certiverf-v2. No live transactions authorised or performed.
- Assessment: ad074fb message overstated its RPC-only diff; 11 inventories valid but all last-good backups absent. Manual AUI/OAU incident evidence preserved.
- Added storage-resilience.cjs and integrated validated reads/backups/quarantine and flushed atomic writes into server provisioning; isolated failures by institution. Existing frontend work unchanged. Added ignore rules for private incident directories.
- Working directory: C:/DevCorner/certiverf. Executed: `node evaluation/f41-storage.cjs` (11/11), `node evaluation/f4-database.cjs` (15/15), `node node_modules/hardhat/internal/cli/cli.js test --no-compile` (78 passing, 10s). Syntax checks passed for affected server/helper and existing frontend/private-register JavaScript.
- Evidence: docs/evaluation/f41-2026-12-04.json and docs/evaluation/f4-2026-12-04.json; raw timestamped outputs retained in evaluation-results. Hardhat result observed in tool output; no standalone raw transcript saved.
- Limitations: no live restart or sustained sync test; no directory-fsync/power-loss guarantee; historical-only records require a valid surviving copy; JSONL remains authoritative and is not silently repaired.
- Next: controlled existing-server restart and backup/sync verification, then LASUSTECH recognition F5 test. GitHub publication outcome is reported in the session final response.
- Diff review found the shared writer also handles JSONL reconciliation; added a separate validated JSONL writer and a multi-row regression check. Final F4.1 rerun: 11/11, evidence evaluation-results/f41-storage-2026-12-04T12-33-46.045Z/summary.json.

### 2026-12-04 — Publish existing unified frontend changes
- User explicitly requested committing and pushing index.html, scripts.js and nuc-v22.js to feature/certiverf-v2. Reviewed existing diffs without changing their implementation.
- Changes: unified V1/V2.2 recognition, registry-specific issuance/revocation controls, Graph application discovery with current contract checks, combined institution directory and verification error messages.
- Validation from C:/DevCorner/certiverf: `node --check scripts.js`, `node --check nuc-v22.js`, `git diff --check` passed. Inline Node VM checks passed eight synthetic issuer scenarios, suspended revocation, wallet mismatch, required markup and script order. These checks were observed in session output; no persistent test harness was added.
- No live browser/Amoy workflow run; no contract deployment, credentials, inventory or network changes. Frontend files are included in this publication commit.
