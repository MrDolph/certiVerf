# Static frontend and separate backend — 2026-12-05

The user selected GitHub Pages for the frontend after MetaMask warned on the
Render hostname. The intended layout preserves V1 at the site root and adds V2.2
at `https://mrdolph.github.io/certiVerf/v22/`. The backend stays at
`https://certiverf-v22.onrender.com`; Neon remains the selected database.
The split is now live; see the release checkpoint below.

## Prepared implementation

- `deployment-config.js` is public configuration, with no credentials. Its empty
  API origin retains local/combined hosting. The static builder writes the Render
  origin into the built V2.2 copy only.
- `frontend-transport.js` resolves all API calls independently from the frontend
  asset path. An on-demand readiness check starts after the document loads and
  displays an accessible status. Concurrent calls share a bounded (85-second) health-only startup sequence; spin-up HTML and transient errors are retried with backoff. RPC requests
  wait through their ethers preflight hook. There is no background keep-alive
  interval, wallet prompt, automatic transaction or automatic retry of a POST.
- A Render cold start still delays API-dependent features. Separating the hosts
  makes the frontend load independently; it does not eliminate backend latency.
- OCR/PDF workers, WASM, language data and fonts are served from the frontend's
  own subpath. PDFs/images remain processed locally. Browser worker URLs do not
  cross to Render.
- `cors-policy.cjs` permits the explicitly configured frontend origin, with GET,
  POST, Authorization and Content-Type preflights. It rejects other origins and
  does not enable credential cookies or wildcard access. Existing wallet-signed
  authentication and institution scope checks still apply. CORS is not an
  authentication mechanism.
- Render preparation includes
  `CERTIVERF_ALLOWED_ORIGINS=https://mrdolph.github.io`. The backend must be updated
  before the separate frontend will have working cross-origin API access.

## Public artifact

From `C:\DevCorner\certiverf` (PowerShell or Git Bash):

```text
node operations/build-pages.cjs .pages-build/run-20261205
```

The output directory must be empty or absent; existing outputs are never deleted
or overwritten. Use a fresh output path for each later build. `.pages-build` is
ignored and is not a source directory.

The builder takes only three existing public V1 files from `origin/main`, copied
byte-for-byte to the artifact root. Current main was independently checked as
`0d8eb8d5e32563f243476d0e429c1895d28a27dc`. Eleven explicit V2.2 public files and
packaged OCR assets go under `v22/`. No repository-wide copy occurs. Server code,
credentials, SQLite files, evaluation outputs and private records are excluded.
A public manifest records hashes. The test artifact contains 36 files plus its
manifest. Source `main` is unchanged.

Proposed publication: create a dedicated `codex/certiverf-pages` publishing branch
containing only that artifact, then select that branch's root in GitHub Pages.
This requires explicit approval for branch publication and Pages configuration.
Do not change main or point Pages at the feature branch/repository root. First
verify the publishing branch is absent or inspect its existing contents; never
overwrite an existing branch blindly. GitHub's connected tools do not expose a
Pages-settings update; the final source selection may require the user Dashboard.

## Evidence and remaining checks

`node evaluation/frontend-hosting.cjs` passed 14 checks: concurrent warm-up,
unavailable service handling, no write retry, local same-origin compatibility,
frontend OCR paths, origin policy/preflight denial and acceptance, real synthetic
Express requests, actual RPC factory preflight, unchanged V1 build, public-only
OCR build and refusal to overwrite artifacts. The 7 academic comparison
diagnostics also passed after updating their API transport stub.

See `docs/evaluation/frontend-hosting-2026-12-05.json`. These are local/synthetic
checks, not live GitHub Pages, cross-origin Render or browser OCR experiments.

The MetaMask warning is unresolved. Four hosted frontend files previously matched
the repository, and no exact hostname/parent entry was found in the checked
MetaMask public list; that does not prove site safety or identify the provider
that flagged it. Moving hosts does not guarantee removal. Do not ask users to
disable protections or override the warning. Verify wallet connection on the
published Pages address before claiming institutional/NUC hosting readiness.

No source publication, Pages change, Render deployment, RPC replacement, database
transfer or blockchain transaction occurred in this phase. Neon persistence is
prepared/published in commit 4150412 but not enabled on Render yet; its production
branch is empty. Private-data migration remains a separately approved task.


## Live release checkpoint

Source 56d9605 is published on feature/certiverf-v2. The public-only branch
codex/certiverf-pages contains b790b3a. GitHub Pages uses that branch root and
V2.2 is live under /v22/. Main is unchanged. A secure fallback through the existing
Git credential helper allowed the approved Pages REST source update without
printing or storing credentials; the native connector alone could not do it. An
explicit Pages build was needed after selecting the source.

Render is live with Neon PostgreSQL and exact-origin CORS. Public checks passed
18/18. A controlled Render redeploy retained the same database startup marker;
normal public inventory reconciliation continued. User confirmed no phishing
warning on the Pages address and correct Institution/NUC recognition. This is a
user report, not an independent wallet audit. Earlier warning/pending statements
above describe preparation, not the current observed Pages result. No claim is
made that all security providers have removed classifications of the Render URL.

Private records remain local and require a separately approved transfer. Public
certificate status verification uses the existing blockchain records. Hosted
academic-content comparison for existing certificates needs their private
reference records; do not claim these were migrated automatically. Browser OCR
and a complete hosted correspondence/token lifecycle still need live evidence.
See docs/evaluation/public-hosting-2026-12-05.json.


## Private migration completed — 2026-12-05

The user-approved transfer is now complete: 4 academic records, 4 references,
6 requests, 8 inventory entries and 4 mappings are represented in Neon. All 26
source associations verified through a fresh read-only connection. Local source
data and backups are preserved; old tokens and obsolete holder bindings were
not activated. User confirms saved LASUSTECH details are visible in the hosted
portal (user report). Earlier private-migration-pending notes are historical.
Use the hosted portal for new work: local SQLite does not automatically sync.
See docs/evaluation/neon-migration-2026-12-05.json and PRIVATE-DATA-MIGRATION.md.
