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
