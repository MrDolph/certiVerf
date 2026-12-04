# CertiVerf — Codex operating instructions

Read PROJECT-HANDOVER.md, RESEARCH-ROADMAP.md, EVALUATION-STATUS.md and DEVELOPMENT-LOG.md before substantive work. Treat these as a checkpoint dated 2026-12-04, not proof of current repository state. Inspect actual files and Git status first.

## Environment
Windows, Git Bash; repository `C:\DevCorner\certiverf` (`/c/DevCorner/certiverf`); branch `feature/certiverf-v2`; remote `mrdolph/certiVerf`. Node 24.12.0, Hardhat 2.28.0, Solidity 0.8.20 optimizer 200 viaIR, ethers v6, Express, SQLite, Polygon Amoy 80002, Pinata and The Graph. Main server port 8085; local evaluation frontend 8086.

## Non-negotiable constraints
- Preserve existing work and uncommitted changes. No restart or wholesale rewrite.
- No contract redeployment, address changes, live transactions, commits or pushes without explicit approval.
- No network/DNS changes or RPC provider replacement. Use AMOY_RPC_URL from .env; never print secrets, keys or private records.
- Preserve V1 verification and V2.2 privacy. Unified institution recognition does not grant cross-contract permissions. No duplicate registration requirement or compulsory student wallets.
- Never delete SQLite databases, WAL/SHM, historical references, IPFS pins or raw evaluation results. Residual holder_bindings table is not an active feature.
- Use temporary synthetic fixtures for destructive tests; never corrupt live inventories deliberately.
- Keep patches targeted, review diffs, run relevant syntax and regression checks. Separate observed outcomes from expected outcomes. Report failures and limitations.
- Give exact working directories and executable commands; label source illustrations as non-executable. Obtain approval before major changes.

## First task
Read-only assessment: branch/status/log, README files, contracts/config, evaluation scripts/results, storage resilience installation and backup evidence. Report discrepancies and recommend the exact next F5 test. Wait for approval before editing or live transactions.

## Documentation maintenance
After approved work, update DEVELOPMENT-LOG.md with dated changes and evidence, EVALUATION-STATUS.md with measured results, and RESEARCH-ROADMAP.md with remaining tasks. Never mark a test passed without evidence.

## Verified continuation checkpoint — 2026-12-04
- The user approved the targeted F4.1 correction, tests, commit and push to `feature/certiverf-v2`. This does not authorise live blockchain transactions.
- `storage-resilience.cjs` is now required by `server.cjs`; isolated tests: `node evaluation/f41-storage.cjs`.
- Keep pre-existing uncommitted frontend work intact. Recovery/backup directories are private local evidence and must remain excluded from Git.
- Live restart, backup installation and sustained sync remain operational checks; do not describe isolated tests as live F5 completion.
