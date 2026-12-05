# Render API-only mode — prepared 2026-12-05

The user requested that Render stop serving the frontend. A targeted change to
`server.cjs` introduces `CERTIVERF_SERVE_FRONTEND`:

- `false`: no frontend, PDF/OCR asset or root-page routes are registered. Remaining
  non-API paths return JSON HTTP 404. Existing private-path blocks remain 403.
- `true` or unset: retain combined hosting for local development.
- Other values, including an explicit empty value, fail startup rather than
  accidentally enable frontend serving.

`render.yaml` prepares the string value `false` for Render. This has not yet been
applied to the deployed service. After approved source publication, merge that
one environment variable into the existing Render service and deploy once. Do
not replace the service's environment variables, recreate a service or apply the
old duplicate Blueprint proposal.

The GitHub Pages frontend and its packaged OCR assets are unchanged:
https://mrdolph.github.io/certiVerf/v22/

API paths, exact-origin CORS, wallet authentication, Neon data and existing RPC
configuration are unchanged. `/api/health` remains available. This removes the
duplicate frontend entry point; it does not make the API private, replace access
control or guarantee any change to security-provider classifications.

Working directory: `C:\DevCorner\certiverf`.

```text
node evaluation/api-only.cjs
```

25 local checks passed against the actual static-routing block in isolated
Express servers. They cover frontend/asset rejection, private-path blocking, API
GET/POST routing, Pages-origin CORS, JSON API 404s, local combined compatibility
and invalid configuration. No private database, live RPC or hosted service was
used by these tests. Safe evidence: docs/evaluation/api-only-2026-12-05.json.

After deployment, verify Render root and former asset URLs return 404 while
health, CORS, read-only RPC and private unauthenticated rejection still work.
Verify the Pages frontend and its OCR assets remain available. Do not report this
mode live before those checks pass. No data migration or frontend republishing is
required. A separately approved setting change to `true` can restore combined
hosting without changing the database.


## Live checkpoint — 2026-12-05

Approved source 68b68d2 is deployed as dep-dc9v2fu8bjmc738drhig. Render now has
CERTIVERF_SERVE_FRONTEND=false and serves no frontend or OCR assets. Root and
former public asset paths return JSON HTTP 404; this is intentional, not an
unhealthy API. Private path blocks remain HTTP 403. The API is still publicly
reachable where designed, and private-register requests without authentication
return HTTP 401. All 26 live checks passed; GitHub Pages frontend assets remain
available. Neon aggregate counts before/after are equal; no data migration was
performed. Earlier preparation/pending paragraphs describe historical status.

Read-only live verification from C:\DevCorner\certiverf:

```text
node evaluation/api-only-live.cjs
```

Evidence: docs/evaluation/api-only-live-2026-12-05.json. No new browser wallet/OCR
run was performed; the frontend publishing branch was unchanged.


## Render project information page prepared — 2026-12-05
User requested an explanatory Render root page in place of JSON 404. Prepared backend-info.html and a root-only HTML route in hosted mode, with restrictive CSP, no scripts/forms/wallet UI, and links to GitHub Pages V2.2, legacy V1, authenticated Neon administration, configured GraphQL endpoint and development source. App/OCR assets remain denied; local combined mode retained. Actual isolated routing checks passed 26/26, including root content/headers, asset rejection, private paths, API GET/POST/CORS and invalid mode handling. Evidence docs/evaluation/project-info-2026-12-05.json. No live deployment or remote link availability claim; current live root remains the prior JSON 404 until approved publication/deployment. No environment, data, contract or Pages changes. Next: approval to commit/push to feature/certiverf-v2 and deploy the existing free Render service, then run updated live checks.


## Render information page live — 2026-12-05
User explicitly approved push/deployment. Runtime cf3ea1537a488da5a790f5b39e3523f60adc0621 pushed to feature/certiverf-v2 and deployed to existing free service srv-dc9ed50jo6nc73cblh5g as dep-dca4jndg1s2s73ahttlg (live). All 27 live HTTP checks passed: root information HTML/CSP, former frontend/OCR assets and direct backend-info.html denied, private paths protected, API health/exact-origin CORS/preflight/read-only Amoy proxy and unauthenticated register rejection preserved; Pages assets available. Safe evidence docs/evaluation/project-info-live-2026-12-05.json. No environment changes, migration, database audit, Pages republish, paid resource or blockchain transaction. External Neon/subgraph destinations were not availability-tested. Next remains hosted correspondence/fresh-token academic comparison and expiry/replay evidence.
