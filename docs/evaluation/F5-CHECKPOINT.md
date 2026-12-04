# F5 evidence checkpoint — 4 December 2026

This is a partial live integration checkpoint, not a claim that all F5 tests passed. Historical checkpoint sections in the root documents describe earlier states; this matrix records the consolidated state at publication.

| Case | Result | Evidence type | Evidence |
|---|---|---|---|
| Live preflight and two explicit storage syncs | 6 checks passed | Agent HTTP/RPC/filesystem checks | [Preflight](f5-preflight-2026-12-04.json) |
| LASUSTECH synthetic issuance | 4 audit checks passed | Agent read-only chain/receipt/SQLite/inventory checks | [Issuance](f5-issued-2026-12-04.json) |
| Original PDF and six-field academic match | Expected results observed | User screenshot | [Original PDF](f5-browser-2026-12-04.json) |
| Different PDF and identifier-only lookup | Expected mismatch / not checked | User screenshots | [Variants](f5-verification-variants-2026-12-04.json) |
| Wallet disconnected | Valid public lookup; academic match | User report, then screenshots | [Report](f5-wallet-free-2026-12-04.json), [Screenshots](f5-correspondence-2026-12-04.json) |
| Request/tracking | Pending, approved, token-issued states and successful academic comparison | User screenshot sequence | [Correspondence](f5-correspondence-2026-12-04.json) |
| Token reuse attempt | Rejected; consistent with single-use enforcement | User-sequence screenshot; generic error limits cause attribution | [Retry](f5-token-retry-2026-12-04.json) |
| Initial expiry attempt | Rejected; expiry cause unconfirmed | Screenshot with changed certificate identifier and generic error | [Initial attempt](f5-expiry-attempt-2026-12-04.json) |
| Corrected fresh-unused-token expiry test | Passed — user reported | Confirmation after exact-certificate and 16-minute-wait instructions; no exact timing evidence | [Confirmation](f5-token-expiry-2026-12-04.json) |

Confirmed issuance used 243,774 gas, fee 0.01369766106 POL, block 54566449. Receipt evidence is in the issuance JSON. Issuance latency was not instrumented. Different-PDF testing used another synthetic document, not a demonstrated edit of the original. Explicit syncs do not establish scheduled callback execution. These results do not establish holder identity.

## Reproduction

Working directory: `C:/DevCorner/certiverf` (Git Bash: `/c/DevCorner/certiverf`). Commands below are executable with existing dependencies and the existing server running on port 8085:

```bash
node --check evaluation/f5-preflight.cjs
node --check evaluation/f5-issued.cjs
node evaluation/f5-preflight.cjs
node evaluation/f5-issued.cjs
```

Optional `node evaluation/f5-preflight.cjs --sync` requests two normal derived-inventory syncs. It writes local derived storage, not blockchain state. The issuance audit expects exactly one LASUSTECH inventory record and the original synthetic fixture; it stops if inventory becomes ambiguous. Network access to the existing Graph endpoint is required for receipt discovery. No wallet keys or private exports are needed. The scripts are checkpoint-specific evidence tools, not a general test runner.

## Evidence handling

JSON summaries and scripts are versioned. Original screenshots and raw results remain under ignored `evaluation-results/` on this workstation; they are not backed up by the GitHub push. One screenshot contains a token. Publish screenshots only after a separate redaction review. Public summaries omit token values, private tracking credentials and requester names. Preserve original evidence unchanged.

## Remaining evaluation

Unknown certificate ID, academic mismatch, wrong tracking credential, V1 backward compatibility and governance/lifecycle coverage remain to be completed or reconciled with existing evidence. Prefer isolated synthetic tests for revocation/replacement, suspension/reinstatement and rotation; live mutations require explicit approval. Stronger timed expiry/replay evidence can supplement the qualified results above. No new issuance is needed to preserve this checkpoint.

## Read-only regression follow-up — 4 December 2026

[Seven checks passed](f5-regression-2026-12-04.json), zero failed. Unknown identifiers revert with the expected preserved ABI reason in V1, active V2.2 and previous V2.2. An existing V1 certificate remains valid with issuer/docHash matching its stored reference. Existing request access rejects random incorrect and missing tracking credentials with HTTP 403. RPC rejects the disallowed transaction-submission method with empty params (HTTP 400); no transaction payload was supplied.

Working directory `C:/DevCorner/certiverf`: `node evaluation/f5-regression.cjs`. Reads the existing server RPC, existing compiled ABI artifacts, public derived inventory reference and one request ID using read-only SQLite; no academic record or stored secret decrypted/read. Results do not establish browser error rendering, V1 original-PDF matching, all legacy certificates or academic mismatch. A fresh-token browser comparison changing only graduation year from 2023 to 2022 has been requested; outcome pending.

## Academic mismatch diagnostic
User live attempt returned generic token rejection; live mismatch remains unresolved. Seven isolated tests executing actual server/frontend functions passed, including fresh-token changed-year mismatch and preserving the token during input edits. These synthetic results do not establish the live cause. See [diagnostic evidence](f5-academic-isolated-2026-12-04.json). No production patch made.

## Live academic mismatch confirmed
The user corrected the earlier report and supplied a screenshot: submitted graduation year 2022 mismatches reference 2023, the other five fields match, and overall academic outcome is mismatch. This live negative case passed; the previous investigation is closed without an application patch. Earlier observations remain historical; their token rejection cause is not inferred. See [live screenshot evidence](f5-academic-mismatch-2026-12-04.json).

## V1 and governance coverage follow-up
V1 current frontend verification/rendering functions passed four cases using live readonly RPC and local matching PDF in synthetic DOM. Actual V1 browser observation is separate and pending. Full local Hardhat suite passed 83 tests, including five new V2.2 lifecycle cases. See [coverage matrix](F5-GOVERNANCE-COVERAGE.md), [governance evidence](f5-governance-2026-12-04.json) and [V1 evidence](f5-v1-frontend-2026-12-04.json). No live governance mutation or Superseded-state result is claimed.

## V1 browser follow-up
The user supplied two screenshots of the same successful V1 record/PDF match. Actual browser positive-case compatibility is now evidenced; earlier pending notes are historical. The record differs from automated frontend-function checks. Academic consistency remains NOT CHECKED. [Safe evidence summary](f5-v1-browser-2026-12-04.json); raw screenshots contain legacy personal details and remain private/local.
