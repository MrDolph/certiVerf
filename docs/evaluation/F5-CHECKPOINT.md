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
