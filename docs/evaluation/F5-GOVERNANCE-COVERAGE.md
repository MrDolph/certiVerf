# Governance and lifecycle coverage — 4 December 2026

All automated lifecycle results below are local Hardhat tests with synthetic institutions. They do not imply live Amoy governance or wallet UI tests. The complete local suite passed 83 tests; 17 are V2.2 tests. Five V2.2 tests were added in this batch. No existing deployment changed.

| Behaviour | V2.2 evidence | Scope |
|---|---|---|
| Suspension blocks new issuance, preserves previous validity | Existing V2.2 test | Local |
| Suspended issuer can revoke with committed reason | Existing V2.2 test | Local |
| Reinstatement restores issuance, preserves provenance | Added test | Local |
| Replacement requires predecessor revocation | Existing V2.2 test | Local |
| Rotation retains institution ID and prior validity | Existing V2.2 test | Local |
| Old wallet cannot manage; successor revokes/replaces with predecessor linkage | Added test | Local |
| Rotation preserves suspension until explicit reinstatement | Added test | Local |
| Revoked institution certificates become invalid | Existing V2.2 test | Local |
| Revoked institution cannot manage, rotate or reinstate | Added test | Local |
| Outsider cannot manage certificate | Added test | Local |
| Authority cannot register as institution or rotate into it | Existing V2.2 tests | Local |
| V1 contract read/hash/issuer compatibility | Previous live regression | Amoy read-only |
| V1 matching/different/no-PDF/unknown-ID verification functions | Four frontend-function checks | Amoy read-only + synthetic DOM, local PDF |

Evidence: [governance](f5-governance-2026-12-04.json), [V1 verification functions](f5-v1-frontend-2026-12-04.json). Sources: `test/CertiverfV2_2.test.js`, `evaluation/f5-v1-frontend.cjs`. Reproduction commands are recorded in the JSON and F5 checkpoint.

## Boundaries and remaining work

The Superseded enum is present, but current replacement requires revocation and verification prioritises Revoked. Tests establish replacement linkage and revoked predecessor status; no distinct Superseded-state outcome is claimed. Do not change contracts or addresses merely to obtain that label.

Actual V1 browser observation was requested using the existing matched local PDF; synthetic DOM checks do not replace that observation. Broader NUC/browser governance integration, cross-institution and full authority-transition edge cases are not exhaustively established by this batch. Live revocation, suspension and rotation are optional scope decisions requiring explicit approval; local evidence must remain labelled local.

## V1 browser follow-up
The user supplied two screenshots of the same successful V1 record/PDF match. Actual browser positive-case compatibility is now evidenced; earlier pending notes are historical. The record differs from automated frontend-function checks. Academic consistency remains NOT CHECKED. [Safe evidence summary](f5-v1-browser-2026-12-04.json); raw screenshots contain legacy personal details and remain private/local.
