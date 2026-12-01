# CertiVerf — Blockchain-Based Academic Certificate Verification

**MSc CIT899 research prototype | National Open University of Nigeria (NOUN)**  
**Author:** Dawodu Fatai Olalekan  
**Development branch:** `feature/certiverf-v2` | **Reference commit:** `c5eec4d` (reported 1 December 2026)

CertiVerf investigates cryptographically verifiable academic credentials in Nigerian higher institutions. It combines institutional governance, certificate lifecycle management, privacy-preserving commitments, document integrity checks, private academic records and experimental OCR-assisted verification. It is a research prototype, not an official NUC service or a production accreditation system.

[Repository](https://github.com/mrdolph/certiVerf/tree/feature/certiverf-v2) · [Historical public portal](https://mrdolph.github.io/certiVerf/)

## Contents

1. [Research scope](#1-research-scope)
2. [Version evolution](#2-version-evolution)
3. [Architecture](#3-architecture)
4. [Repository structure](#4-repository-structure)
5. [V2.2 contracts and data model](#5-v22-contracts-and-data-model)
6. [Installation and configuration](#6-installation-and-configuration)
7. [Datasets](#7-datasets)
8. [Automated tests](#8-automated-tests)
9. [F1–F2 contract experiment](#9-f1f2-contract-experiment)
10. [F2A complete local browser workflow](#10-f2a-complete-local-browser-workflow)
11. [F3 document integrity experiment](#11-f3-document-integrity-experiment)
12. [F3B OCR experiments and integration](#12-f3b-ocr-experiments-and-integration)
13. [Application backend and deployment](#13-application-backend-and-deployment)
    - [Private academic register and database architecture](#131-private-academic-register-and-database-architecture)
    - [SQLite schema](#132-actual-sqlite-schema)
    - [Database configuration](#134-configure-and-initialise-the-database)
    - [Database smoke test](#138-independent-database-smoke-test-proposed-not-a-recorded-result)
14. [Research results and reproducibility](#14-research-results-and-reproducibility)
15. [Troubleshooting](#15-troubleshooting)
16. [Security and limitations](#16-security-and-limitations)
17. [Historical V1 documentation](#17-historical-v1-documentation)

## 1. Research scope

The research addresses institutional authorisation, provenance, document tampering, credential revocation and the exposure of personally identifiable information (PII) in public ledgers. A blockchain record can establish that a particular authorised wallet registered a commitment; it cannot independently establish that the underlying academic award was deserved or that the institution's input was truthful.

Actors: a regulatory authority approves and manages institutions; current authorised institutional wallets issue and manage credentials; public verifiers check blockchain status and document integrity; authorised parties may access private academic comparison workflows. The NUC role is simulated for research purposes.

## 2. Version evolution

| Version | Principal behaviour |
|---|---|
| V1 | Legacy institution registration and certificate records, plaintext academic metadata, SHA-256 PDF hash, IPFS reference and Graph indexing. |
| V2 | Governance and certificate registry redesign; suspension and wallet rotation have continuity limitations demonstrated by tests. |
| V2.1 | Stable institutional identity, improved suspension semantics, key rotation continuity and controlled reissuance. |
| V2.2 | Identity and metadata commitments, committed revocation reasons, authority/institution role separation and explicit lifecycle status. |
| F1–F2 | Isolated contract experiment over 1,000 documents. |
| F2A | Running local chain, seeded inventory and read-only browser verifier. |
| F3 | Exact-byte verification of 240 document variants. |
| F3B/F3C1 | OCR extraction evaluation, candidate integration and academic-evidence synchronisation. |

V1 deployment history is retained below. A source-code implementation does not prove that the corresponding contract or frontend is deployed on Amoy or the public portal.

## 3. Architecture

```mermaid
flowchart TD
 A[Regulatory authority wallet] --> I[InstitutionRegistryV2_2]
 B[Institution wallet] --> I
 B --> C[CertificateRegistryV2_2]
 C --> I
 V[Public verifier] --> C
 V --> H[Local PDF SHA-256 comparison]
 V --> O[Browser OCR: PDF.js and Tesseract]
 B --> S[Application backend]
 S --> P[SQLite private academic register]
 P --> R[Encrypted academic records and storage references]
 P --> Q[Encrypted verification requests]
 S --> D[IPFS / Pinata storage services]
 S --> C
 S --> I
 S --> G[Indexed history / The Graph]
```

The full application and the experimental F2A frontend are distinct. F2A substitutes a localhost configuration, serves a restricted RPC proxy and hides the academic comparison panel. It does not run the authenticated institutional or NUC services. F3B is a separate browser extraction harness, not an authentication service.

## 4. Repository structure

The following is a functional map of inspected source paths and paths established by the supplied repository listing and earlier README. It is not an exhaustive Git tree.

```text
certiverf/
├── contracts/                       # Solidity sources (all versions)
│   ├── InstitutionRegistryV2_2.sol
│   └── CertificateRegistryV2_2.sol
├── test/                            # Hardhat tests
├── certiverf/                       # Legacy Graph subgraph project
│   └── tests/                       # Subgraph tests, separate from Hardhat
├── index.html                       # Portal markup
├── scripts.js                       # Wallet, verification, OCR and evidence UI
├── styles.css
├── nuc-v22.js                       # V2.2 NUC interface
├── certiverf-v2_2-config.js          # Frontend network configuration route/file
├── certiverf-v2_2-style.css
├── server.cjs                       # Application HTTP/API service
├── private-register.cjs             # Private academic register module
├── storage-admin.cjs                # Storage administration
├── storage-inventory.cjs            # Historical storage inventory module
├── hardhat.config.js
├── package.json
├── package-lock.json
├── .gitignore
├── evaluation/
│   ├── certiverf-f1-f2.cjs
│   ├── f2a-seed.cjs
│   ├── f2a-frontend.cjs
│   ├── f2a-current.json             # Generated locally, ignored
│   ├── dataset/
│   │   ├── README.txt
│   │   ├── manifest.csv
│   │   ├── manifest.json
│   │   └── certificates/           # 1,000 PDFs; excluded from Git
│   ├── f3-dataset/
│   │   ├── README.txt
│   │   ├── manifest.json
│   │   └── samples/                # 240 tracked PDF variants
│   ├── f3-verify.cjs
│   ├── f3b-ocr.cjs
│   ├── f3b-candidate.cjs
│   ├── f3b4-integrate.cjs
│   └── f3c1-integrate.cjs
├── evaluation-results/              # Generated locally, ignored
├── private/                         # Sensitive local state, ignored
│   ├── institution-records.sqlite   # Created when private register is enabled
│   ├── institution-records.sqlite-wal # Runtime WAL, when present
│   └── institution-records.sqlite-shm # Runtime shared memory, when present
├── storage/                         # Local institutional storage, ignored
├── artifacts/                       # Generated contract artifacts
└── cache/                           # Hardhat compilation cache
```

Use `git ls-files` for the authoritative tracked tree. Do not confuse the nested Graph project with the repository root. All evaluation commands below run from the root.

## 5. V2.2 contracts and data model

### InstitutionRegistryV2_2

Institution status enum: `Unknown`, `Active`, `Suspended`, `Revoked`. An institution is identified by a stable numeric ID rather than solely by its current wallet. Institution records expose name, acronym, website, current wallet and status. Registration requests contain name, acronym, website and existence flag. Historical wallet mappings preserve provenance; current wallet privileges are checked separately.

| Function | Purpose |
|---|---|
| `requestRegistration(name, acronym, website)` | Submit institutional request |
| `approveRegistration(wallet)` / `rejectRegistration(wallet)` | Authority decision |
| `getInstitution(id)` / `institutionStatus(id)` | Read institutional record/status |
| `institutionIdOf(wallet)` | Resolve stable institutional ID |
| `isActiveIssuer(wallet)` | Determine issuance eligibility |
| `canManageCertificates(wallet, institutionId)` | Determine management eligibility |
| `setSuspended(id, suspended)` | Suspend/reinstate institution |
| `revokeInstitution(id)` | Revoke institution |
| `rotateInstitutionKey(id, newWallet)` | Change authorised wallet while retaining provenance |
| `transferOwnership(next)` / `acceptOwnership()` | Two-step authority transfer |

Authority-only actions are enforced by the contract. Registration, approval, rejection, status changes, ownership transfers and key rotations emit events.

### CertificateRegistryV2_2

```solidity
issueCertificate(bytes32 logicalId, bytes32 identityCommitment,
                 bytes32 metadataCommitment, bytes32 docHash,
                 bytes32 supersedes)
revokeCertificate(bytes32 certificateId, bytes32 reasonCommitment)
verifyCertificate(bytes32 certificateId)
```

Verification returns a certificate record, a current-validity boolean and a status enum (`Valid`, `Revoked`, `Superseded`, `InstitutionRevoked`). Unknown credentials are rejected. The record contains `originalIssuer`, `institutionId`, `identityCommitment`, `metadataCommitment`, `docHash`, `logicalId`, `supersedes`, `issuedAt`, `revokedAt`, `revoked` and `revocationReasonCommitment`. The mapping `latestByInstitutionAndLogicalId` scopes the latest credential to an institution and logical identity. `CertificateIssued` and `CertificateRevoked` events support audit history.

| Lifecycle operation | Expected behaviour |
|---|---|
| Active institution issues | Allowed subject to contract checks |
| Suspended institution issues | Blocked |
| Previously issued credential during suspension | Remains verifiable unless independently invalidated |
| Suspended current issuer revokes | Allowed under management rules |
| Wallet rotation | Original issuer provenance retained; current wallet controls management |
| Revoked institution | Prior credentials flagged; management restricted |
| Replacement | Prior credential must be revoked; link via `supersedes` |
| Duplicate active logical credential | Rejected |
| Revocation | Nonzero reason commitment required |

### Cryptographic construction in the evaluation scripts

The F1–F2 and F2A scripts use a random 32-byte salt per record. The following is the actual experimental construction, not a universal specification for all application issuance paths:

```javascript
const logical = ethers.solidityPackedKeccak256(
  ['string','string','bytes32'], [r.studentId,r.completionYear,salt]);
const identity = ethers.solidityPackedKeccak256(
  ['string','string','bytes32'], [r.studentName,r.studentId,salt]);
const metadata = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
  ['string','string','string','string','string','bytes32','bytes32'],
  [r.programme,r.degreeClass,r.completionYear,r.email,'',ciphertextHash,salt]));
await cert.connect(wallet).issueCertificate(logical,identity,metadata,
  r.docHash,ethers.ZeroHash);
```

`docHash` is SHA-256 of the original PDF bytes. The experimental ciphertext hash is SHA-256 of AES-256-GCM IV, ciphertext and authentication tag concatenated. The random encryption key is not persisted by these experiments; no IPFS upload occurs and the CID field is empty. This is not a recoverable encrypted archive. Salts and commitments are logged in local results; keep them private. Random salts mean a new run will not reproduce identical commitments or credential IDs. A replacement workflow must reuse the intended logical identity, not generate a fresh random logical ID for the same award.

## 6. Installation and configuration

Use Node.js 22.13+ within a Hardhat-supported release (recommended for the modern dependencies and SQLite-based application), npm, Git and a modern browser. Use a Hardhat-supported Node version; record the exact version for experiments. A wallet extension is relevant to the full application, not the F2A read-only verifier.

| Dependency | Declared version |
|---|---|
| Hardhat | 2.28.0 |
| Hardhat toolbox | 6.1.0 |
| dotenv | ^18.0.10 |
| ethers | ^6.17.0 |
| Express | ^5.3.0 |
| Multer | ^2.5.0 |
| PDF.js (`pdfjs-dist`) | ^4.10.38 |
| Tesseract.js | ^6.0.1 |
| English OCR data | 1.0.0 |

### Existing Windows Git Bash checkout

```bash
cd /c/DevCorner/certiverf
git branch --show-current
git status --short
node --version
npm --version
npm ci
npx hardhat --version
npx hardhat compile
```

### New checkout

```bash
git clone --branch feature/certiverf-v2 https://github.com/mrdolph/certiVerf.git
cd certiVerf
# Optional: reproduce the reported source revision in detached HEAD
# git checkout c5eec4d
npm ci
npx hardhat compile
```

`npm ci` uses the committed lockfile. Do not replace it with historical V1 dependency installation commands. Restore the dataset before F1–F2/F2A. Local contract tests do not require a funded wallet, Pinata account or Amoy RPC credentials.

### Hardhat configuration

The inspected `hardhat.config.js` uses Solidity 0.8.20, optimizer enabled with 200 runs, `viaIR: true`, source directory `./contracts`, tests `./test`, cache `./cache`, artifacts `./artifacts`. Amoy is configured with chain ID 80002, `AMOY_RPC_URL` (fallback public RPC) and optional `DEPLOYER_PRIVATE_KEY`. The local experiments require chain ID 31337 and localhost RPC port 8545. Keep the compiler settings fixed when comparing gas usage.

## 7. Datasets

The base manifest contains 1,000 records. Each record requires nonempty strings `institution`, `code`, `studentName`, `studentId`, `programme`, `degreeClass`, `completionYear`, `email`, `file`, `docHash`. Preflight enforces a four-digit year, `@example.org` email, unique IDs and hashes, safe relative PDF paths, PDF magic bytes and exact SHA-256 match.

| Code | Count |
|---|---:|
| UNILAG, AUI, YABATECH, NOUN, AFUT, OAU | 100 each |
| OOU, LASU, LASUSTECH, FCET, LAUTECH | 80 each |
| **Total** | **1,000** |

AFUT is deliberately unexpanded pending confirmation. Programmes and classifications are illustrative; there is no institutional endorsement. QR codes refer to the dataset, not necessarily on-chain IDs.

Restore the original PDF tree from the separately retained dataset archive into `evaluation/dataset/certificates/`, preserving manifest-relative paths. A new clone alone is insufficient. No verified generator or download URL for the exact original PDFs was established. Do not regenerate arbitrary PDFs and expect the hashes to match. Validate before proceeding:

```bash
node evaluation/certiverf-f1-f2.cjs --check
node evaluation/f2a-seed.cjs --check
```

Expected: `Dataset validated: 1000 PDFs, 11 institutions.`

F3 contains 30 base credentials, eight variants each: original, name, programme, classification, year, institution, scan, resaved. Original PDFs are byte-identical; scan is simulated rasterisation, not physical scanning; institution alteration changes the heading only. All 240 samples are tracked in the reported commit. Their presence does not establish experimental success.

## 8. Automated tests

```bash
npx hardhat compile
npx hardhat test
# Optional coverage (separate instrumented run)
npx hardhat coverage
```

The supplied terminal report records **78 passing (8s)**: CertificateRegistryV2 (29), V2.1 governance and continuity (14), V2.2 governance and privacy (12), InstitutionRegistryV2 (23). These are historical observed results, not a new execution at this revision. Re-run after cloning. The nested `certiverf/tests/` TypeScript files are Graph tests and are not counted automatically by the root Hardhat command.

Test coverage includes registration approval/rejection, authorisation, duplicate logical IDs, revocation, suspension/reinstatement, rotation, replacement, authority role separation and commitment privacy. Contract tests do not prove browser OCR accuracy or end-to-end storage security.

## 9. F1–F2 contract experiment

```bash
cd /c/DevCorner/certiverf
node evaluation/certiverf-f1-f2.cjs --check
npx hardhat run evaluation/certiverf-f1-f2.cjs --network hardhat
```

This uses an ephemeral in-process network, not the separately running node. It deploys both V2.2 contracts, uses one authority and eleven institutional signers, requests/approves registration, issues 1,000 credentials sequentially and reads each back. Each result checks validity, status, institution ID, document hash, identity and metadata commitments, logical ID and original issuer. Progress is printed every 50 records. It refuses other networks.

Outputs under `evaluation-results/f1-f2-<timestamp>/`: `run.json`, `institutions.csv`, `credentials.jsonl`, `credentials.csv`, `summary.json`. The summary reports completion status, institution count, recorded issuance receipts, verified count, errors, elapsed time and mean/min/median/p95/max gas, issue time and verification time. `issueMs` measures transaction submission through receipt; `verifyMs` measures the contract read. Neither includes full application, IPFS or public-network latency. A failed run may produce partial evidence; inspect status and errors.

## 10. F2A complete local browser workflow

**Three terminals are required.** Keep the first and third open while using the browser. Use the same repository root in each terminal. Do not run the seed before starting the node.

### Terminal 1 — Start a fresh Hardhat blockchain

```bash
cd /c/DevCorner/certiverf
npx hardhat node --hostname 127.0.0.1
```

RPC: `http://127.0.0.1:8545`, chain ID 31337. Hardhat prints publicly known development keys; never use them on public networks. Leave the terminal running. The seed refuses a chain whose block number is not zero.

### Terminal 2 — Validate and seed

```bash
cd /c/DevCorner/certiverf
node evaluation/f2a-seed.cjs --check
npx hardhat run evaluation/f2a-seed.cjs --network localhost
```

Expected progress: dataset validated, eleven approvals, `50/1000 issued and verified` through `1000/1000 issued and verified`, results directory. These are expected messages, not a claim that a fresh run was executed for this documentation.

The seed checks localhost RPC, chain ID, fresh block zero and at least 12 signers. It creates `evaluation-results/f2a-<timestamp>/` with the same output files as F1–F2. On full success it writes `evaluation/f2a-current.json` containing `directory`, `registry`, `certificateRegistry`. The frontend requires a completed summary and all 1,000 passed records.

### Terminal 3 — Start the experimental frontend

```bash
cd /c/DevCorner/certiverf
node evaluation/f2a-frontend.cjs
```

Expected: `Local frontend: http://127.0.0.1:8086/inventory`.

Open [public verifier](http://127.0.0.1:8086/) or [experimental inventory](http://127.0.0.1:8086/inventory). The inventory supports institution filtering, certificate verification links (`/?hash=<certificateId>`) and original PDF links (`/pdf/<sequence>`). The frontend validates the live contracts and first/last seed records before listening. It rewrites the frontend network configuration in memory; it does not change the tracked application files.

```mermaid
sequenceDiagram
 participant T1 as Terminal 1: Hardhat
 participant T2 as Terminal 2: seed
 participant T3 as Terminal 3: frontend
 participant B as Browser
 T2->>T1: Deploy, register, issue, verify
 T2->>T2: Write results and f2a-current.json
 T3->>T1: Validate chain and seeded records
 B->>T3: Inventory / verification / PDF
 T3->>T1: Restricted read-only RPC
 T1-->>T3: Current record and validity
 T3-->>B: Verification evidence
```

### Manual verification protocol

| Scenario | Expected observation |
|---|---|
| Select institution in inventory | Corresponding seeded records listed |
| Open Verify link | Credential ID prefilled |
| Verify known ID | Valid blockchain record at seed time |
| Present original PDF | SHA-256 matches registered document |
| Present altered/resaved/scanned PDF | Exact-byte hash mismatch if bytes differ |
| Unknown credential ID | No valid registered record |
| Verify without PDF | Blockchain evidence only, not document authenticity |

Record actual UI messages, screenshots and test IDs. The F2A proxy permits only `eth_chainId`, `net_version`, `eth_blockNumber`, `eth_getCode`, `eth_call`, `eth_getBlockByNumber`; it is not a transaction submission service. NUC administration, academic comparison, IPFS upload and institutional issuance are outside this browser harness. The inventory is a seed snapshot; the verifier reads current status.

### Shutdown and repeat

Stop frontend and node with Ctrl+C. Restarting the node destroys the default in-memory chain; old addresses/results do not restore it. Start a fresh node, seed again, then restart frontend. Preserve timestamped results. Do not edit `f2a-current.json` to point to an unrelated run.

## 11. F3 document integrity experiment

```bash
node evaluation/f3-verify.cjs --check
# Keep the completed F2A Hardhat node running:
node evaluation/f3-verify.cjs
```

Preflight validates 240 unique sample paths, 30 per category, original-manifest linkage and sample SHA-256. The live experiment requires the completed F2A seed and reads the current V2.2 registry through localhost. It verifies each original record and compares the presented sample hash with its registered `docHash`. It fails if the live record or seed metadata commitment differs.

Expected outcomes (not measured results): 30 original matches and 210 mismatches, 240 correct decisions. A scan or resaved PDF may be semantically authentic but differ at byte level. Hash mismatch is not itself proof of academic fraud. The five altered categories test specific content changes. Outputs: `evaluation-results/f3-<timestamp>/samples.jsonl` and `summary.json` with total, passed and per-category matches/mismatches. Exit status is nonzero if not all 240 decisions pass.

## 12. F3B OCR experiments and integration

OCR extracts text from documents; it does not authenticate an academic award. The harness scores five fields against expected values: student name, programme, degree class, completion year and institution. Student ID may be extracted by the parser but is not one of these five scored fields. Normalisation uses NFC, trimming, whitespace collapse and lowercasing. For altered variants, expected extraction is the altered value, not the original academic value.

### Current application OCR harness (port 8087)

```bash
node evaluation/f3b-ocr.cjs --check
node evaluation/f3b-ocr.cjs
```

Open `http://127.0.0.1:8087/` and click **Start 240 samples**. Keep the browser tab open. The harness extracts the OCR implementation between source anchors in `scripts.js`, serves local PDF.js/Tesseract assets and processes documents sequentially. It records recognised fields, text, status, elapsed milliseconds and scores. Outputs are under `evaluation-results/f3b-<timestamp>/`, including `results.jsonl` and `summary.json`. A complete run has 1,200 scored fields. Report correct, incorrect, missing and extraction errors separately; do not treat missing fields as correct.

### Historical candidate harness (port 8088)

```bash
node evaluation/f3b-candidate.cjs --check
# Only on the matching historical baseline:
node evaluation/f3b-candidate.cjs
```

Open `http://127.0.0.1:8088/` and start the 240-sample run. The candidate uses a guarded baseline SHA-256; it intentionally refuses modified source. The candidate adds parser patterns and PDF.js standard-font support. It limits input to PDF/JPG/PNG up to 20 MB, PDF to five pages and raster size to approximately six million pixels. It uses local English Tesseract assets. Results are written to `evaluation-results/f3b-candidate-<timestamp>/`. Do not bypass the baseline guard to force a run on the integrated branch.

### Integration scripts — maintenance, not startup

`f3b4-integrate.cjs` checks the historical OCR baseline and server route anchors, then can replace OCR source and add standard-font serving. `f3c1-integrate.cjs` checks source anchors and synchronises academic evidence with the active credential and asynchronous comparison state. Both accept `--check` or `--apply`; apply creates timestamped backups and modifies tracked application files. They are not routine installation commands. The reported current branch contains integrated changes; guards may therefore reject reapplication. Only use `--apply` on the intended pre-integration revision after review. Use `f3b-ocr.cjs` to measure the current application OCR code instead.

Academic comparison in the full application requires authorised reference/commitment validation; extracted text alone cannot establish consistency with an authentic award. The F3B extraction harness does not test the authorised comparison service.

## 13. Application backend and deployment

The full application is distinct from the local experiment. The inspected `server.cjs` defaults to `127.0.0.1:8085` and provides V1/V2.2 Pinata routes, NUC challenge/session and storage overview, restricted RPC, V2.2 private-register challenge/session/records, storage sync, academic grants/comparison and request creation/access. OCR assets and standard fonts are served from installed packages. Administrative source and private records are not intended for static serving.

Known configuration variables from inspected source and historical documentation:

| Variable | Purpose |
|---|---|
| `AMOY_RPC_URL` | Amoy RPC endpoint |
| `DEPLOYER_PRIVATE_KEY` | Optional Hardhat Amoy deployment signer; never commit |
| `PINATA_JWT` | Storage API authentication |
| `PINATA_GATEWAY_URL` | Optional gateway |
| `PORT`, `HOST` | Application bind settings (defaults 8085 and loopback) |
| `CERTIVERF_RECORD_KEY` | Enables private register; exactly 64 hexadecimal characters (32 bytes) |
| `CERTIVERF_INSTITUTIONS_FILE` | Legacy institution mapping path |
| `CERTIVERF_INVENTORY_FILE` | Historical inventory path |

Review the current `.env.example` if present, `server.cjs`, `private-register.cjs` and active frontend configuration before enabling the full service. Do not invent or reuse encryption keys. A complete current environment schema, live V2.2 deployment addresses and deployment command were not verified in this documentation pass. Historical V1 addresses are retained in the appendix, not substituted for V2.2.

```bash
node --check server.cjs
node --check scripts.js
node --check private-register.cjs
# After supplying the required private configuration:
node server.cjs
```

Open `http://127.0.0.1:8085/`. This command is not a replacement for the F2A frontend on 8086. Use authorised test accounts and synthetic documents only. Storage reconciliation uses indexed history and on-chain checks; gateway retrieval is checked against expected bytes. Indexing or gateway failures must be treated as unavailable evidence, not successful verification. Do not expose the prototype publicly without a security review.

### 13.1 Private academic register and database architecture

V2.2 is a hybrid architecture, not a blockchain-only database. The blockchain establishes issuer provenance, lifecycle status and cryptographic commitments. SQLite retains confidential academic metadata and the information needed to validate those commitments. IPFS/Pinata stores encrypted document content in the V2.2 application workflow. Neither a database row nor an OCR result alone proves certificate validity.

| Layer | Data | Responsibility |
|---|---|---|
| Blockchain | Institution ID, certificate ID, original issuer, document hash, logical ID, identity/metadata commitments, lifecycle status | Authoritative on-chain evidence |
| SQLite | Encrypted academic metadata, storage references and verification requests | Confidential retrieval and authorised comparison |
| IPFS/Pinata | Encrypted document bytes in V2.2 | Content-addressed document storage |
| Local evaluation files | Synthetic manifests, receipts, CSV/JSONL and summaries | Research evidence, not the application database |

The implementation is `private-register.cjs`, imported by `server.cjs`. It uses Node's native `node:sqlite` `DatabaseSync`, not an external SQL server. The default file is `private/institution-records.sqlite`. The module creates the parent directory and tables automatically, sets a 5,000 ms busy timeout and enables write-ahead logging (WAL). The application opens the register only when `CERTIVERF_RECORD_KEY` is configured. A database created by the standalone smoke test below is not a populated application register.

### 13.2 Actual SQLite schema

```mermaid
erDiagram
    certificate_records {
        TEXT institution_registry
        TEXT institution_id
        TEXT certificate_registry PK
        TEXT certificate_id PK
        BLOB iv
        BLOB tag
        BLOB ciphertext
    }
    storage_references {
        TEXT institution_registry
        TEXT institution_id
        TEXT certificate_registry PK
        TEXT certificate_id PK
        BLOB iv
        BLOB tag
        BLOB ciphertext
    }
    verification_requests {
        TEXT id PK
        TEXT registry
        TEXT institution
        TEXT secret_hash
        BLOB iv
        BLOB tag
        BLOB ciphertext
    }
    certificate_records ||--o| storage_references : logical_certificate_link
```

The diagram represents a logical relationship, not a declared SQL foreign key. Both certificate tables use the composite primary key `(certificate_registry, certificate_id)`; all columns are NOT NULL. The `institution_records_scope` index covers `(institution_registry, institution_id)` on `certificate_records`. Requests have their own primary key `id`. Registry addresses and institutional identifiers are stored as plaintext scope/index information; the database is **not** fully encrypted at the file level.

| Table | Decrypted payload | Behaviour |
|---|---|---|
| `certificate_records` | `studentName`, `studentId`, `programme`, `degreeClass`, `completionYear`, `email` | Insert-only for an existing certificate key (`ON CONFLICT DO NOTHING`); list by institution scope |
| `storage_references` | `encryptedCid`, `ciphertextHash`, `salt`, `docHash` | Upsert only within matching institutional scope |
| `verification_requests` | Application-supplied request data | Encrypted request creation/update, lookup by ID and scoped listing (up to 200) |

`verificationRecord(scope, record)` retrieves and decrypts both certificate and storage rows; it returns null if either is absent. `counts(registry, certificateRegistry)` returns per-institution certificate-record counts. `references()` enumerates decrypted storage references for internal backend use; it is not a public database endpoint. Scope uses a registry address plus stable positive institution ID, rather than only a wallet address. Certificate identity uses a certificate registry address plus bytes32 certificate ID. The module validates these identifiers, limits academic fields to 1,024 characters, requires the first five academic fields and a four-digit completion year.

### 13.3 Encryption and trust boundary

Each encrypted write uses AES-256-GCM with a fresh random 12-byte IV and authentication tag. The 32-byte key is decoded from a 64-character hexadecimal secret. Associated authenticated data (AAD) binds the ciphertext to its record identity and scope: `certiverf-register-v1` for academic records, `certiverf-storage-v1` for storage references, and `cv-request-v1` for requests (including request ID and secret hash). Authentication failure prevents successful decryption if the ciphertext or bound context is altered. SQL statements use bound parameters for record values.

The database key is distinct from wallet private keys, Pinata credentials, per-document encryption keys and commitment salts. The module does not provide automatic key rotation or recovery. Losing the original key makes existing encrypted payloads inaccessible. The server can decrypt records, so server compromise or key exposure remains a threat. Scope columns, row counts and request identifiers are not hidden by payload encryption. This is not a claim of anonymity, full-file encryption, regulatory compliance or independent security certification.

### 13.4 Configure and initialise the database

Run from the repository root in Git Bash. Use Node.js 22.13+ within a Hardhat-supported release, and confirm the native SQLite module is available:

```bash
cd /c/DevCorner/certiverf
node --version
node -e "require('node:sqlite'); console.log('SQLite available')"
npm ci
```

For a **new** register only, generate a key locally:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit the existing `.env` without overwriting other settings:

```dotenv
CERTIVERF_RECORD_KEY=REPLACE_WITH_64_HEX_CHARACTERS
```

The placeholder is not a valid key. Do not paste the generated secret into GitHub, logs or chat. If a register already exists, retain its original key. Keep a secure separate backup. With the other full-application settings supplied as described above, start:

```bash
node server.cjs
```

Open `http://127.0.0.1:8085/`. Check the terminal for configuration errors. The full application also depends on its configured network, registry addresses and storage credentials; enabling SQLite alone does not configure those services.

```bash
ls -lh private/
```

Expected database: `C:\DevCorner\certiverf\private\institution-records.sqlite`. SQLite may also create `institution-records.sqlite-wal` and `institution-records.sqlite-shm` while active. Do not delete these while the service is running.

### 13.5 Inspect schema and counts without exposing academic data

```bash
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('private/institution-records.sqlite',{readOnly:true}); console.table(db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name\").all()); db.close();"
```

```bash
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('private/institution-records.sqlite',{readOnly:true}); for(const t of ['certificate_records','storage_references','verification_requests']) console.log(t,db.prepare('SELECT COUNT(*) AS total FROM '+t).get().total); db.close();"
```

Three empty tables are normal on initialisation. To populate the application register, use the authorised V2.2 institutional workflow with synthetic data. Confirm on-chain issuance and the subsequent private-record save separately. Do not manually insert plaintext or copy F2A CSV rows into SQLite; that bypasses the application validation workflow.

### 13.6 Backend integration and verification lifecycle

The following routes are present in `server.cjs`; use the application UI to exercise the actual request/session protocol rather than guessing HTTP payloads.

| Method and route | Role |
|---|---|
| POST `/api/v22/register/challenge` | Wallet challenge |
| POST `/api/v22/register/session` | Establish private-register session |
| GET `/api/v22/register/records` | Retrieve scoped academic records |
| POST `/api/v22/register/records` | Save private certificate record |
| POST `/api/v22/register/academic-grant` | Academic comparison authorisation |
| POST `/api/v22/academic-compare` | Authorised academic comparison |
| POST `/api/v22/requests/create` | Create verification request |
| POST `/api/v22/requests/access` | Access verification request |
| POST `/api/v22/register/requests` | Institutional request workflow |
| POST `/api/v22/storage/sync` | Storage synchronisation |

The intended lifecycle is institutional authentication, on-chain issuance, private record/storage reference persistence, and authorised retrieval and commitment validation. Public verification can check blockchain status and presented-document SHA-256 without disclosing private academic data. Academic comparison additionally depends on authorised access to the private reference and commitment consistency. OCR supplies candidate claims, not authoritative records. Missing records, unavailable storage or failed authorisation must not be interpreted as a successful academic match. On-chain transactions and database writes are separate operations; partial failure and reconciliation must be tested.

### 13.7 Database versus Hardhat evaluation

| Capability | F1–F2 / F2A | Full application |
|---|---|---|
| Contract issuance and verification | Yes | Yes, configured network |
| Persistent SQLite register | No | Yes, with key |
| IPFS upload | No | Configured storage workflow |
| Authenticated institutional register | No | Yes |
| Academic comparison and requests | Not exercised | Authorised workflow |

F2A uses the running Hardhat node on 8545 and read-only frontend on 8086. Its 1,000 seeded records are represented by on-chain commitments and local experimental JSONL/CSV, not SQLite rows. F3 checks exact-byte integrity; F3B evaluates extraction. Neither proves database persistence or access control. The reported 78 passing Hardhat tests must not be presented as database integration results.

### 13.8 Independent database smoke test (proposed, not a recorded result)

This test uses a temporary database and random disposable key, with no live network or application data. Run from the repository root:

```bash
node <<'NODE'
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const {openPrivateRegister} = require('./private-register.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'certiverf-db-'));
const filename = path.join(dir, 'test.sqlite');
const keyHex = crypto.randomBytes(32).toString('hex');
const scope = {institutionRegistry:'0x'+'11'.repeat(20),institutionId:'1'};
const record = {certificateRegistry:'0x'+'22'.repeat(20),certificateId:'0x'+'33'.repeat(32),studentName:'Synthetic Student',studentId:'TEST-001',programme:'Test Programme',degreeClass:'First Class',completionYear:'2026',email:'test@example.org'};
let db;
try {
  db = openPrivateRegister({filename,keyHex});
  assert.equal(db.save(scope,record),true);
  assert.equal(db.save(scope,record),false);
  assert.equal(db.list(scope)[0].studentName,record.studentName);
  assert.equal(db.list({...scope,institutionId:'2'}).length,0);
  assert.equal(db.verificationRecord(scope,record),null);
  db.saveReference(scope,{...record,encryptedCid:'synthetic-reference',ciphertextHash:'0x'+'44'.repeat(32),salt:'0x'+'55'.repeat(32),docHash:'0x'+'66'.repeat(32)});
  assert.equal(db.verificationRecord(scope,record).studentId,record.studentId);
  db.close(); db = null;
  db = openPrivateRegister({filename,keyHex});
  assert.equal(db.list(scope).length,1);
  db.close(); db = null;
  db = openPrivateRegister({filename,keyHex:crypto.randomBytes(32).toString('hex')});
  assert.throws(()=>db.list(scope));
  console.log('Database smoke test passed');
} finally {
  if(db) db.close();
  fs.rmSync(dir,{recursive:true,force:true});
}
NODE
```

This checks module-level insert, duplicate handling, scoped retrieval, reference linkage, persistence and wrong-key rejection. It does not test HTTP authorisation, wallet signatures, real IPFS content or on-chain commitment validation. Record actual output before claiming a pass.

### 13.9 Full integration evaluation and operational recovery

| Proposed test | Expected outcome |
|---|---|
| Authorised issuance and private save | On-chain record and matching scoped database record |
| Different institution attempts retrieval | Access denied or no scoped record |
| Unauthorised academic comparison | No private disclosure or successful match |
| Altered academic claim | Inconsistency reported, not an authenticated match |
| Missing storage reference | Academic reference unavailable |
| Restart with original key | Previously saved records readable |
| Wrong key or modified ciphertext (disposable copy only) | Authenticated decryption fails |
| Request creation/access and invalid secret | Only authorised request workflow succeeds |
| Revocation, suspension and rotation | Access and verification follow implemented governance rules |
| Failed private save after issuance | Partial failure identified and reconciled without claiming success |

Back up the database and its key separately, with restricted access. For a simple offline backup, stop the application and all database writers cleanly, then copy the database and any remaining WAL/SHM companions as a consistent set; do not copy only the main file from an active WAL database. Test restoration in an isolated directory with the original key and synthetic or authorised data. Retain the relevant registry configuration and document storage references. No automatic backup or key rotation facility is established by the inspected module.

```bash
git check-ignore -v --no-index private/institution-records.sqlite
git check-ignore -v --no-index .env
```

Keep private databases, sidecars, backups and secrets outside Git. If already tracked, ignoring them does not remove them from history. Review access and retention requirements before using real academic records.

## 14. Research results and reproducibility

### Observed historical Hardhat gas report

| Operation (mean gas) | V2 | V2.1 | V2.2 |
|---|---:|---:|---:|
| Issue certificate | 167,733 | 193,729 | 219,162 |
| Revoke certificate | 30,685 | 36,949 | 59,840 |
| Certificate registry deployment | 583,616 | 683,074 | 741,099 |
| Institution registry deployment | 1,192,556 | 1,458,215 | 1,566,692 |

Source: supplied `npx hardhat test` terminal report, 78 passing tests. Issuance call counts 44/28/9; revocation 7/4/2. These are unequal test workloads, not a controlled causal comparison. Gas units are not currency. V2.2 issuance mean is approximately 30.66% above V2; revocation approximately 95.01% above V2. Attribute differences only after matched-input benchmarking.

### Evidence ledger

| Experiment | Planned sample | Evidence status |
|---|---:|---|
| Hardhat regression | 78 tests in supplied run | Observed passing |
| F1–F2 | 1,000 | Code inspected; actual summary not supplied |
| F2A | 1,000 | User reported browser use; actual run summary not supplied |
| F3 | 240 | Code and sample listing inspected; actual summary not supplied |
| F3B | 240 documents / 1,200 fields | Code inspected; actual OCR results not supplied |
| SQLite module smoke test | Synthetic temporary register | Proposed; not executed |
| Full database/API integration | Authorised synthetic workflows | Proposed; results not supplied |

For each run record `git rev-parse HEAD`, Node/npm/Hardhat versions, OS and hardware, compiler settings, dataset manifest SHA-256, timestamp, chain ID, output directory, run completion status and deviations. Keep raw CSV/JSONL evidence privately backed up; publish only reviewed aggregate results. Use consistent inputs and repeated trials for latency comparisons. Report failure and missing-data rates. Do not claim public-network throughput, production security or academic verification accuracy from isolated local experiments.

Suggested reporting metrics: issuance success = verified / attempted; exact-byte decision accuracy = correct decisions / total; OCR field accuracy = correct / all expected fields; OCR completeness = (correct + incorrect) / all expected fields. Report per-category results and p95 latency where available. Distinguish document integrity from academic metadata consistency.

## 15. Troubleshooting

| Symptom | Action |
|---|---|
| HH1006: node_modules treated as local sources | Keep `paths.sources` at `./contracts`, not repository root. |
| Stack too deep | Retain configured optimizer and `viaIR: true`; recompile. |
| Missing dependencies | Run `npm ci` at repository root. |
| Missing PDF / PDF validation failed | Restore exact original files; check manifest paths and hashes. |
| Refusing non-isolated network | F1–F2 uses `--network hardhat`; F2A uses `--network localhost` on port 8545. |
| Refusing to seed existing chain | Stop node, start fresh, then seed once. |
| Incomplete seed / missing f2a-current.json | Inspect seed summary/errors; complete a fresh seed. |
| Local seed unavailable | Keep the original seeded node running; reseed after restart. |
| Browser 8086 unavailable | Start `node evaluation/f2a-frontend.cjs` in a separate terminal. |
| Frontend source mismatch | Inspect changed source anchors; do not blindly bypass checks. |
| EADDRINUSE | Stop the previous process using the relevant port. |
| Missing OCR asset | Run `npm ci`; verify local PDF.js and Tesseract assets. |
| OCR baseline differs | Use the intended historical revision or current OCR harness. |
| `node:sqlite` unavailable | Use a compatible Node.js release and check native module availability. |
| Invalid `CERTIVERF_RECORD_KEY` | Supply original 64-character hexadecimal key; never replace an existing key blindly. |
| SQLite tables empty after F2A | Expected; F2A does not populate the private register. |
| SQLite decryption fails | Check original key and database integrity; do not overwrite records. |
| Full application unavailable | Check configuration and server logs; port 8085 is distinct from 8086. |

## 16. Security and limitations

Never commit `.env`, funded wallet keys, JWTs, private register keys, SQLite databases, real student records, salts from private records or raw sensitive evaluation output. Keep local services bound to loopback. Public blockchain commitments are not encryption; low-entropy data can be guessed if salts are exposed. V1 plaintext records remain public even after upgrading. IPFS content may persist beyond unpinning. OCR errors, formatting changes and rasterisation can cause missing or incorrect extraction. The authority and institutional data-entry processes remain trust assumptions. This prototype has not been established as independently audited or production-ready.

The reported `.gitignore` excludes the original bulk dataset, generated F2A pointer, evaluation results, backups and regression logs. F3 samples and manifests remain tracked. Verify that all published samples are synthetic and authorised. Back up excluded files outside the repository; Git does not protect ignored data.

## 17. Historical V1 documentation

The following appendix preserves the original README's historical implementation and phase notes. Its commands, addresses, dependency versions, claims and test results describe earlier stages and must not override the current setup above. Historical external comparisons and deployment availability have not been independently revalidated. The personal student identifier is omitted from this public-facing README.

## 1. Project Overview

CertiVerf is a blockchain-based academic certificate verification system designed for the Nigerian higher education context. It addresses the limitations of both manual verification processes and the newly operational National Credential Verification Service (NCVS), which is administratively centralised and lacks cryptographic tamper-evidence.

### Problem Statement

Academic credential fraud is a documented challenge in Nigerian higher institutions. The NCVS, established under the National Education Repository and Databank (NERD) Policy (Official Gazette No. 200, 2025), provides administrative centralisation but is technology-agnostic — a record in the NCVS database can in principle be modified without any cryptographic audit trail.

### Solution

CertiVerf deploys two Solidity smart contracts on the Polygon Amoy public testnet, a role-aware frontend portal, and a decentralised event indexing subgraph via The Graph Protocol. It serves three user types:

| Role | Actor | Capability |
|---|---|---|
| **NUC Admin** | Regulatory authority (NUC) | Approve / reject institution registrations, view statistics |
| **Institution** | NUC-accredited university | Issue, revoke, and track certificates |
| **Public Verifier** | Employer / admissions officer | Verify any certificate — no wallet required |

---

## 2. Live Demo

**Portal URL:** https://mrdolph.github.io/certiVerf/

**Test certificate hash (for verification demo):**
```
0x0ffdf8e50a445961d32e8d85dddcb73106185a8d70345d35dda551b06f030dba
```
Paste this into the Verify Certificate portal to see a live result from the blockchain — or scan the QR code from a mobile device to auto-verify.

**The Graph Subgraph (GraphQL):**
```
https://api.studio.thegraph.com/query/1756477/certiverf/v0.0.1
```

---

## 3. System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         ACTORS                               │
│   NUC Admin Wallet    Institution Wallet    Any Browser      │
└──────────┬───────────────────┬──────────────────┬───────────┘
           │                   │                  │
           ▼                   ▼                  ▼
┌──────────────────────────────────────────────────────────────┐
│       CertiVerf Portal (index.html + scripts.js)             │
│  ┌──────────────────┐  ┌─────────────────┐  ┌────────────┐  │
│  │  Landing Page    │  │ Role Detection  │  │ Session    │  │
│  │  Role Selector   │→ │ (on-chain check)│  │ Storage    │  │
│  └──────────────────┘  └─────────────────┘  └────────────┘  │
│  ethers.js v6 — BrowserProvider (write) / JsonRpcProvider    │
└──────────────────────────────┬───────────────────────────────┘
                               │
              ┌────────────────┴────────────────┐
              ▼                                 ▼
┌─────────────────────┐             ┌───────────────────────┐
│  InstitutionRegistry│◄──checks────│  CertificateRegistry  │
│  .sol               │             │  .sol                 │
└─────────────────────┘             └───────────────────────┘
              │                                 │
              └──────────────┬──────────────────┘
                             ▼
            ┌────────────────────────────────┐
            │  Polygon Amoy Testnet          │
            │  Chain ID: 80002               │
            └────────────────────────────────┘
                   │                    │
        (off-chain storage)    (event indexing)
                   ▼                    ▼
      ┌─────────────────────┐  ┌──────────────────────┐
      │  IPFS via Pinata    │  │  The Graph Protocol  │
      │  Certificate PDFs   │  │  GraphQL Subgraph    │
      └─────────────────────┘  └──────────────────────┘
```

---

## 4. Smart Contracts

### Deployed Addresses — Polygon Amoy Testnet

| Contract | Address | Sourcify |
|---|---|---|
| `InstitutionRegistry.sol` | `0x5416e493590141D710F367afA994F97A58116834` | [View verified source](https://repo.sourcify.dev/80002/0x5416e493590141D710F367afA994F97A58116834/) |
| `CertificateRegistry.sol` | `0x30d5AEa8d649856a7f986d8D41DA314145Ecd6f5` | [View verified source](https://repo.sourcify.dev/80002/0x30d5AEa8d649856a7f986d8D41DA314145Ecd6f5/) |

**Deploying wallet:** `0x44F586b4991B622fC44b31225aAE0B85415EfB6e` (Fatai CertiVerf Wallet — NUC Admin)

### InstitutionRegistry.sol

```
requestRegistration(name, acronym, website)  → any wallet
approveRegistration(wallet)                   → owner only (NUC)
rejectRegistration(wallet)                    → owner only (NUC)
isRegistered(wallet)                          → public view
getInstitution(wallet)                        → public view
getPendingInstitution(wallet)                 → public view
```

### CertificateRegistry.sol

```
issueCertificate(CertificateInput)     → registered institutions only
revokeCertificate(metaHash, reason)    → issuing institution only
verifyCertificate(metaHash)            → public view — FREE, no wallet
getCertificateIssuer(metaHash)         → public view
```

### Certificate Data Model (on-chain)

| Field | Type | Source | Purpose |
|---|---|---|---|
| `metaHash` | `bytes32` | Computed on-chain | Unique identifier (keccak256 of metadata) |
| `docHash` | `bytes32` | Browser SHA-256 | PDF document fingerprint |
| `ipfsCid` | `string` | Institution input | IPFS link to certificate document |
| `institutionName` | `string` | InstitutionRegistry | Official name — NOT user input |
| `institutionAcronym` | `string` | InstitutionRegistry | e.g. UNILAG, OAU, NOUN |
| `programme` | `string` | Institution input | Degree programme |
| `degreeClass` | `string` | Institution input | First Class, Second Class Upper, etc. |
| `studentName` | `string` | Institution input | Graduate's full name |
| `studentId` | `string` | Institution input | Matric / ID number |
| `email` | `string` | Institution input | Graduate's email |
| `completionYear` | `uint256` | Institution input | Year of graduation |
| `issuedAt` | `uint256` | `block.timestamp` | Unix timestamp of issuance |
| `issuer` | `address` | `msg.sender` | Issuing institution's wallet |
| `isValid` | `bool` | System | `false` if revoked |
| `revokeReason` | `string` | Institution input | Reason for revocation |
| `revokedAt` | `uint256` | `block.timestamp` | Timestamp of revocation |

---

## 5. Key Design Decisions

### 5.1 Dual-Hash Scheme — Primary Technical Contribution

**metaHash** — computed ON-CHAIN:
```solidity
bytes32 metaHash = keccak256(abi.encodePacked(
    msg.sender, _input.studentId, _input.programme, _input.completionYear
));
```

**docHash** — computed IN THE BROWSER:
```javascript
const hashBuffer = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
const docHash = '0x' + Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0')).join('');
```

Both stored permanently on-chain. All prior systems reviewed — including ShikkhaChain (Farabi et al., 2025) — store only the IPFS CID without a separate document fingerprint.

### 5.2 No Post-Issuance Modification
Immutability enforced structurally. No update function exists. CertiQ's `updateIpfsHash()` vulnerability is explicitly excluded.

### 5.3 Institution Name from Registry
`institutionName` derived from `registry.getInstitution(msg.sender)` — not user input. Prevents institution identity fraud.

### 5.4 Wallet-Free Public Verification
`ethers.js JsonRpcProvider` — read-only. No MetaMask, no wallet, no gas required for verification.

### 5.5 Two-Contract Architecture
InstitutionRegistry (governance) separated from CertificateRegistry (records). NUC admin role encoded in contract ownership.

---

## 6. Frontend Portal — CertiVerf

Three files: `index.html` (structure), `scripts.js` (logic), `styles.css` (Nigerian green/gold theme).

### Landing Page
Full-screen role selector on first visit. Three cards: Verify Certificate, Institution Portal, NUC Admin. `sessionStorage` remembers chosen role — refresh skips landing. **Change Role** button in header returns to landing.

### NUC Admin Portal
- Pending applications queue (auto-loads)
- Look Up tool with inline Approve/Reject buttons
- Registered Institutions table (The Graph)
- Certificate Statistics — total issued + per-institution breakdown (The Graph)

### Institution Portal
- NUC registration form
- Certificate issuance with auto SHA-256 PDF fingerprinting (Web Crypto API)
- Certificate history (The Graph) with **Valid/Revoked status badge** + **CSV export**
- Certificate revocation with mandatory on-chain reason
- QR code generation after issuance

### Mobile Experience
- **Hamburger sidebar menu (☰)** — on mobile, all wallet controls (connect, disconnect, change role, wallet address, network status) move into a clean slide-in right drawer keeping the header uncluttered
- Responsive landing cards — 1 column on phones, 2 on tablets
- Horizontal-scroll tables on narrow screens
- Touch-friendly button sizing throughout
- Single-column form layout on mobile

### Public Verification Portal
- Wallet-free — JsonRpcProvider
- 🛡️ Animated green shield for VALID / 🚫 Red shake for REVOKED
- Auto-verification from URL `?hash=0x...` — QR scan triggers immediately
- Print / Save PDF

---

## 7. The Graph Subgraph

**GraphQL Endpoint:** `https://api.studio.thegraph.com/query/1756477/certiverf/v0.0.1`

**GraphQL New Endpoint:** `https://api.studio.thegraph.com/query/1756477/certiverf/version/latest`

Indexed entities: `RegistrationRequested`, `RegistrationApproved`, `CertificateIssued`, `CertificateRevoked`

**Example query:**
```graphql
{
  certificateIssueds(
    where: { issuer: "0x44f586b4991b622fc44b31225aae0b85415efb6e" }
    orderBy: issuedAt orderDirection: desc
  ) { metaHash studentName studentId programme issuedAt }
}
```

**Redeploy:**
```bash
cd certiverf && graph auth --studio YOUR_KEY && npm run deploy
```

---

## 8. Technology Stack

| Technology | Version | Role |
|---|---|---|
| Solidity | `^0.8.20` | Smart contract language |
| Polygon Amoy Testnet | Chain ID: 80002 | Deployment blockchain |
| Remix IDE | 2.5.1 | Development and deployment |
| ethers.js | v6 (CDN) | Frontend blockchain library |
| Alchemy | Free tier | Dedicated RPC endpoint |
| MetaMask | Browser extension | Transaction signing wallet |
| IPFS via Pinata | — | Off-chain certificate document storage |
| Sourcify | Decentralised | Smart contract source verification |
| Web Crypto API | Browser native | SHA-256 PDF fingerprinting |
| The Graph Protocol | v0.0.1 | Decentralised blockchain event indexing |
| GitHub Pages | — | Frontend hosting |

---

## 9. Repository Structure

```
certiVerf/
├── index.html                      # Portal HTML structure
├── scripts.js                      # Portal JavaScript logic
├── styles.css                      # Portal styles (Nigerian green/gold)
├── contracts/
│   ├── InstitutionRegistry.sol     # Governance contract
│   └── CertificateRegistry.sol    # Certificate lifecycle contract
├── certiverf/                      # The Graph subgraph
│   ├── schema.graphql              # Entity definitions
│   ├── subgraph.yaml               # Subgraph manifest
│   └── src/                        # Mapping handlers
├── diagrams/
│   ├── use_case_diagram.html
│   ├── sequence_issuance.html
│   └── sequence_verification.html
└── README.md
```

---

## 10. Setup and Deployment Guide

### Prerequisites
- MetaMask installed · Polygon Amoy added (Chain ID: 80002)
- Test POL from [faucet.polygon.technology](https://faucet.polygon.technology)
- Alchemy free account for dedicated RPC

### Gas Settings (always use these)
MetaMask Advanced: Priority Fee = **65 Gwei**, Max Fee = **70 Gwei**  
Gas Limit: **300,000** for most functions · **500,000** for `issueCertificate`

### Load Existing Contracts in Remix
1. Open `InstitutionRegistry.sol` → Compile → **Add Contract** → paste `0x5416e493590141D710F367afA994F97A58116834`
2. Open `CertificateRegistry.sol` → Compile → **Add Contract** → paste `0x30d5AEa8d649856a7f986d8D41DA314145Ecd6f5`

> **CRITICAL:** Never replay saved Remix scenarios with MetaMask/Injected Provider selected — this deploys new contracts on-chain and spends real POL. Always switch to Remix VM before replaying scenarios.

### Deploy to GitHub Pages
```bash
git add . && git commit -m "deploy" && git push
```
GitHub repo → Settings → Pages → Source: main branch → Save.

---

## 11. How to Use Each Portal

### Landing Page
Open the portal. Click your role card. On refresh, your last portal opens automatically. Use **Change Role** in the header to switch roles.

### NUC Admin
Connect deployer wallet → Pending Applications auto-loads → Approve/Reject → view Registered Institutions and Statistics.

### Institution — Registration
Connect institution wallet → fill Name, Acronym, Website → Submit → wait for NUC approval.

### Institution — Issuance
Upload PDF (SHA-256 auto-computed) → upload same PDF to Pinata → paste CID → fill student details → Issue Certificate → copy metaHash + QR code.

### Public Verification
Open portal → click Verify Certificate → paste metaHash or scan QR → result in under 2 seconds.

---

## 12. Test Scenarios and Results

| Test | Scenario | Result |
|---|---|---|
| T-01 | Institution registration request | ✓ RegistrationRequested event emitted |
| T-02 | Duplicate registration | ✓ Reverted: "already pending" |
| T-03 | NUC Admin approves | ✓ RegistrationApproved event emitted |
| T-04 | Certificate issuance | ✓ metaHash `0x0ffdf8...30dba` generated on-chain |
| T-05 | Unregistered wallet attempts issuance | ✓ Reverted: "not a registered institution" |
| T-06 | Public verification of valid certificate | ✓ Full struct returned, isValid: true |
| T-07 | Certificate revocation | ✓ CertificateRevoked event with reason + timestamp |
| T-08 | Verification of revoked certificate | ✓ isValid: false, revokeReason returned |

### Performance

| Metric | Result | Target |
|---|---|---|
| Gas — issueCertificate | 398,016 units | < 0.01 POL |
| Gas — verifyCertificate | FREE (view) | FREE |
| Verification response time | < 2 seconds | < 5 seconds |
| Fraud detection rate | 100% (3/3) | 100% |
| ShikkhaChain comparison | ~1,289,600 gas | CertiVerf is ~3× more efficient |

---

## 13. Known Issues and Learnings

### EVM Stack Too Deep
**Problem:** 8 parameters exceeded the EVM's 16-slot stack limit.  
**Solution:** `CertificateInput` struct — one memory reference, one stack slot. Also reduced gas ~70%.

### Alchemy eth_getLogs Block Range Limit
**Problem:** Alchemy free tier limits `eth_getLogs` to 10 blocks — prevented historical event queries.  
**Solution:** Integrated The Graph Protocol. All event queries now use GraphQL with no block range restrictions.

### Accidental Contract Redeployments
**Problem:** Replaying Remix scenarios with MetaMask selected deploys new contracts on-chain.  
**Solution:** Always switch to Remix VM before replaying. Use Add Contract (not Deploy) to load existing contracts.

### Gas Price Below Minimum
**Problem:** Transactions failed with `gas tip cap below minimum`.  
**Solution:** All write functions include explicit gas overrides (65 Gwei priority, 70 Gwei max). `issueCertificate` uses 500,000 gas limit (actual cost: 398,016).

### MetaMask User Rejection (wallet_requestPermissions)
**Behaviour:** When the user cancels the MetaMask account selector popup, error code `4001` is returned. This is expected Web3 behaviour — not a system error.
**Handling:** The portal catches this silently, resets the Connect Wallet button, and does not log to the console. Genuine errors are still logged.

---

### master vs main Branch
**Problem:** Local `git init` creates `master`; GitHub defaults to `main`.  
**Solution:** `git branch -m master main` then pull with `--allow-unrelated-histories`.

---

### IPFS CID Workflow and Immutability Trade-off
**Design decision:** The system has no post-issuance modification function — immutability is enforced structurally. This means an IPFS CID cannot be retroactively added to a certificate issued without one.

**Correct workflow:** Upload PDF to Pinata first → copy CID → issue certificate with CID included → metaHash and QR generated on-chain → print QR on physical certificate.

**Future enhancement:** For certificates intentionally issued without a CID during prototype testing, a restricted `addIpfsCid()` function could permit one-time CID assignment — only where the field is empty — while continuing to prohibit substitution of an existing CID. This is a recommended next-version enhancement, not a limitation of the current implementation.

---

### IPFS Single-Provider Dependency
**Risk:** Pinata is a private commercial entity. If it ceases operations, document retrieval fails — though on-chain metaHash and docHash evidence survives permanently.

**Recovery:** Because IPFS uses content addressing, re-uploading the same PDF to any IPFS provider anywhere produces the identical CID. No blockchain transactions needed.

**Recommended progression (Chapter 5, Section 5.6.8):**
1. Commercial pinning (Pinata/Infura) — immediate, foreign dependency
2. Dedicated NUC IPFS node — sovereign, within Nigeria
3. Federated model — each of 170 universities runs its own node, NUC holds national backup
4. NITDA national IPFS infrastructure — aligned with the NERD Policy framework

---

## 14. How This Differs from Existing Systems

| Feature | Verifi-Chain (2023) | ShikkhaChain (2025) | CertiQ (n.d.) | **CertiVerf** |
|---|---|---|---|---|
| Dual-hash: metaHash + docHash | ✗ | ✗ | ✗ | **✓** |
| PDF SHA-256 browser fingerprint | ✗ | ✗ | ✗ | **✓** |
| No post-issuance modification | ~ | ~ | ✗ | **✓** |
| Institution name from on-chain registry | ✗ | ✗ | ✗ | **✓** |
| Wallet-free public verification | ✗ | ~ | ~ | **✓** |
| Two-contract architecture | ✗ | ✗ | ✗ | **✓** |
| QR auto-verification (URL, no wallet) | ✗ | ~ (future work) | ~ | **✓** |
| The Graph decentralised event indexing | ✗ | ✗ | ✗ | **✓** |
| Certificate history (unlimited range) | ✗ | ✗ | ✗ | **✓** |
| Certificate statistics per institution | ✗ | ✗ | ✗ | **✓** |
| Role selection landing page | ✗ | ✗ | ✗ | **✓** |
| Nigerian regulatory context (NUC/NCVS) | ✗ | ✗ | ✗ | **✓** |
| Positioned against an operational system | ✗ | ✗ | ✗ | **✓** |
| The Graph decentralised event indexing | ✗ | ✗ | ✗ | **✓** |
| Certificate statistics per institution (NUC dashboard) | ✗ | ✗ | ✗ | **✓** |
| CSV export for institutions and certificates | ✗ | ✗ | ✗ | **✓** |
| Valid/Revoked status in certificate history | ✗ | ✗ | ✗ | **✓** |
| National IPFS infrastructure recommendation (NITDA) | ✗ | ✗ | ✗ | **✓** |
| Mobile sidebar drawer for wallet controls | ✗ | ✗ | ✗ | **✓** |

---

## 15. References

- Akuma, C. F., Garba, E. J., Usman, M., & Kadams, A. A. (2024). *International Journal of Development Mathematics*, *1*(2), 227–236. https://doi.org/10.62054/ijdm/0102.19

- Effiong, M. E. (2020). [Master's thesis, Tallinn University of Technology]. https://digikogu.taltech.ee/et/Download/1fe667ff-d131-432b-b758-061b9d4348d1

- Farabi, A., Khandaker, I., Ahsan, J., Shanto, I. K., Jahan, N., & Khan, M. J. (2025). *arXiv preprint arXiv:2508.05334*. https://arxiv.org/abs/2508.05334

- Federal Republic of Nigeria. (2025). *NERD Regulation, Official Gazette No. 200*. Federal Government Press.

- Hevner, A. R., March, S. T., Park, J., & Ram, S. (2004). *MIS Quarterly*, *28*(1), 75–106. https://doi.org/10.2307/25148625

- Marikkal, A. (n.d.). *CertiQ* [Source code]. https://github.com/AdithyanMarikkal/CertiQ

- Ogbonnia, O. O., & Chiamaka, E. B. (2022). *International Journal of Advances in Engineering and Management*, *4*(11), 264–270. https://doi.org/10.35629/5252-0411264270

- Peffers, K., Tuunanen, T., Rothenberger, M. A., & Chatterjee, S. (2007). *Journal of Management Information Systems*, *24*(3), 45–77.

- Polygon Technology. (2024). *Introducing the Amoy testnet for Polygon PoS*. https://polygon.technology/blog/introducing-the-amoy-testnet-for-polygon-pos

- Rahman, T., Mouno, S. I., Raatul, A. M., Al Azad, A. K., & Mansoor, N. (2023). In *Inventive Communication and Computational Technologies* (pp. 355–366). Springer. https://doi.org/10.1007/978-981-99-5166-6_24

- Rustemi, A., Dalipi, F., Atanasovski, V., & Risteski, A. (2023). *IEEE Access*, *11*, 64,679–64,696. https://doi.org/10.1109/ACCESS.2023.3289598

- Tal, Y., Ramirez, B., & Pohlmann, J. (2018). *The Graph: A decentralized query protocol for blockchain data* [White paper]. https://github.com/graphprotocol/research/blob/master/papers/whitepaper/the-graph-whitepaper.pdf

- The Graph Foundation. (2024). *About The Graph*. https://thegraph.com/docs/en/about/

---

## Licence

This project is developed as an academic thesis prototype at the National Open University of Nigeria and is made publicly available for research and educational purposes.

---

*CertiVerf · Dawodu Fatai Olalekan · [student identifier omitted] · MSc CIT899 · NOUN Lagos Mainland I · 2026*



# Certiverf Phase 4: additive V1-safe presented-PDF verification ## 12/11/2026 ##

## Apply
From `C:\DevCorner\certiverf` (back up existing files first):

1. Copy `index.html` and `scripts.js` from this ZIP into the folder containing your existing `index.html` and `scripts.js` (the repository root in the supplied archive).
2. Run a local static HTTP server, e.g. `npx --yes http-server . -p 8085 -c-1`.
3. Open `http://localhost:8085` and use Public Verification.

## Test
- Enter a real *registered* V1 `metaHash`, upload the original registered PDF, and select Verify. Expect PDF MATCH only if its registered `docHash` is the same SHA-256.
- Use the same `metaHash` with a modified PDF. Expect PDF MISMATCH.
- Use a valid `metaHash` without PDF. The existing blockchain-only verification still works.
- An unregistered metaHash must return not found; do not use a PDF SHA-256 as the metaHash.
- For a certificate registered with placeholder or wrong docHash, the correct result is MISMATCH or INCONCLUSIVE, not MATCH.

## Scope and limitations
- Preserves original CSS, existing tabs, QR, result card and contract addresses.
- Does not change Solidity contracts, deploy V2.1, integrate Pinata automatically, or upload presented PDFs to any backend.
- Existing manual CID entry remains until secure server-side Pinata credentials are available.
- Issuance now requires a PDF and recomputes SHA-256 at submission to avoid the prior hardcoded placeholder docHash.
- The document check validates exact PDF bytes, not student identity or the truthfulness of institution claims.
- `crypto.subtle` requires localhost or HTTPS.
- V1's publicly stored student PII remains a separate privacy issue; use fictitious test data.

## Suggested commit
feat(certiverf): verify presented PDFs against V1 on-chain docHash while preserving portal UI

==========================================================================================================================================================

# Phase 4.1 — Correct combined verification verdict

This is a **minimal logic-only correction** to the Phase 4 patch. It does not alter `index.html`, `styles.css`, Solidity contracts, wallet settings, or deployments.

## Install
1. Back up `C:\DevCorner\certiverf\scripts.js`.
2. Replace only that file with `scripts.js` from this ZIP (in the folder containing your current `index.html`).
3. Run `npx --yes http-server . -p 8085 -c-1` from the application directory, and hard-refresh the local page.

## Expected results
- Valid blockchain record + original matching PDF: `CERTIFICATE VERIFIED`.
- Valid blockchain record + changed PDF: `DOCUMENT VERIFICATION FAILED` (with the PDF mismatch diagnostic).
- Valid blockchain record + no PDF: `BLOCKCHAIN RECORD VALID` (PDF not checked).
- Valid blockchain record + unusable docHash or hash-calculation error: `DOCUMENT VERIFICATION INCONCLUSIVE`.
- Revoked blockchain record: `CERTIFICATE REVOKED`, regardless of PDF match.
- Changing the PDF clears/hides the prior result until Verify is clicked again.

## Validation
`node --check scripts.js` passed. Browser/on-chain integration still requires local testing. No contract or IPFS changes.

## Suggested commit
`fix(verification): align overall certificate verdict with presented-PDF integrity`

=========================================================================================================================================================

# Certiverf Phase 4.2 — automatic Pinata upload (V1-safe)

## Contents
- `index.html` and `scripts.js`: full Phase 4.1-compatible frontend with minimal changes to existing issuance form; original `styles.css` unchanged.
- `server.cjs`: localhost backend, Pinata JWT stays server-side.
- `.env.example`: backend configuration. The existing project `package.json` is deliberately preserved.

## Installation
1. Back up `C:\DevCorner\certiverf\index.html` and `scripts.js`.
2. Copy the files in this ZIP to `C:\DevCorner\certiverf` (do not delete existing files, `styles.css`, contracts, etc.).
3. Run `cd C:\DevCorner\certiverf` then `npm install --no-save express@4 multer@1 ethers@6 dotenv@16`.
4. Copy `.env.example` to `.env`. Set PINATA_JWT, AMOY_RPC_URL and the **deployed V1** InstitutionRegistry address (the same as REGISTRY_ADDR in scripts.js). Do not share JWT or commit .env.
5. Stop the previous `http-server` on port 8085; run `node server.cjs`.
6. Open `http://localhost:8085` and connect an **approved institution** wallet.
7. Select a PDF, complete fields, click Issue Certificate. Sign the *upload challenge* first, wait for Pinata upload + retrieval check, then sign the **separate blockchain issuance transaction**.
8. Verify the issued metaHash with the original PDF; then test a modified PDF and no-PDF lookup.

## Important safeguards / limitations
- No token in browser; server verifies signed challenge, SHA-256 and on-chain institution registration.
- Upload succeeds only if the gateway returns identical bytes. Gateway propagation delay can cause an issuance stop; uploaded Pinata object may remain pinned. Retry if needed.
- This **does not deploy V2.1** or modify the live V1 deployment. V1 contract still exposes plaintext student data on chain; use synthetic demo certificates only.
- PDF is publicly retrievable by CID; do not upload private student data until encryption/access-control design is completed.
- The backend is intended for **local controlled testing**, not production deployment. Before production add HTTPS, persistent nonce store, rate limiting, upload quotas, malware screening, logging policy and secret management.
- A valid signed challenge authenticates a wallet, not the truth of a certificate's claims.
- Original `styles.css` remains untouched; `stuIpfs` is read-only to avoid accidental CID/PDF mismatch.
- Node 20+ required. If `npm install` conflicts with root Hardhat dependencies, install server dependencies in an isolated server package and adjust startup paths rather than forcing peer dependency overrides.

=========================================================================================================================================================

# Certiverf Phase 4.3 — Institutional IPFS Inventory (Stage 1)

## Scope
Incremental backend-only upgrade built on the Phase 4.2 server. **Does not replace your current `scripts.js`, `index.html`, or `styles.css`.** The original interface and working issuance remain unchanged.

New uploads are tagged in Pinata metadata with an NUC-controlled `institution_code`, and recorded in a server-only JSONL inventory after the backend verifies retrieved IPFS PDF bytes against SHA-256. CLI tools list, export and independently download/hash-audit files by institution.

**Important limitations:** This is a prototype operational inventory, not a fully governed production registry. It does NOT confirm that a blockchain issuance transaction succeeded; records are `uploaded_unconfirmed`. It does NOT automatically migrate to a second provider, synchronize pre-existing Pinata files, encrypt PDFs, or provide an NUC admin web dashboard. Do not use real student PDFs until privacy controls are implemented.

## Install on Windows PowerShell

1. Back up your working Certiverf folder (especially `server.cjs`, `.env`, and your current frontend).
2. Extract ZIP; copy only `server.cjs`, `storage-inventory.cjs`, and `storage-admin.cjs` to `C:\DevCorner\certiverf`.
3. Create `C:\DevCorner\certiverf\private` and copy `private\institutions.example.json` to `private\institutions.json`.
4. Edit `private\institutions.json`: one entry per approved institution, with its actual V1 registered wallet. Example AFUT is a TEST mapping; update it if needed.
5. Add to your existing `.env` (keep all existing credentials and RPC settings):
   ```
   CERTIVERF_INSTITUTIONS_FILE=./private/institutions.json
   CERTIVERF_INVENTORY_FILE=./private/inventory.jsonl
   ```
6. Add `private/`, `.env`, and `audit-exports/` to `.gitignore`. Never commit wallet maps or inventories containing sensitive metadata.
7. Stop your current server; restart from project root: `node server.cjs`.
8. Upload a *synthetic* PDF through your unchanged institution portal. Backend checks that the wallet is registered on-chain and mapped to an institution; returns CID as before.
9. In a separate PowerShell window:
   ```
   node storage-admin.cjs list AFUT
   node storage-admin.cjs export AFUT afut-inventory.json
   node storage-admin.cjs audit AFUT audit-exports/AFUT
   ```
   `audit` retrieves every matching CID and compares bytes/size/SHA-256; report at `audit-exports/AFUT/audit-manifest.json`. **This downloads local verified copies, not a second-provider migration.**

## Operational safeguards
- Backend derives institution code from NUC-controlled wallet map; client cannot supply it.
- Pinata `pinataMetadata.keyvalues` includes only institution code, document hash and schema; **not student names, emails or IDs**.
- Inventory appends only after gateway retrieval and SHA-256 verification.
- Institution map and inventory blocked from HTTP static serving under `/private`.
- Existing PDFs are not automatically inventoried; reconcile historic uploads separately.
- JSONL append is suitable for a single local server process. For concurrent production servers, replace with a transactional database, uniqueness constraints, backup/restore and audit logs.
- CID does not guarantee long-term availability. Audit regularly; add independent replica pinning in Stage 2.
- Treat all public IPFS PDF contents as publicly retrievable, regardless of Pinata groups or metadata.

## Next Stage (not included)
- Receipt-confirmed inventory state (`issued`, `revoked`, `failed`), with idempotent reconciliation against Polygon Amoy.
- NUC authenticated dashboard and provider-to-provider migration with verified repinning.
- Backfill historic CIDs, encryption, retention/access policies, and multi-institution governance tests.


=====================
# Certiverf Phase 4.4.1 — integrated NUC storage monitoring

This patch **does not add a separate page**. It extends the existing `pane-admin` in `index.html`, preserving the existing role selection, NUC institution approval, issuance and verification flows.

## Apply (Windows Git Bash)

1. Back up your current `index.html`, `scripts.js`, and `server.cjs` (or commit them before applying).
2. Copy the three files from this ZIP into `C:\DevCorner\certiverf` and overwrite the matching originals. Do not replace any other files.
3. Run `node --check server.cjs` and `node --check scripts.js`.
4. Start the existing local server with `node server.cjs` and open `http://127.0.0.1:8085/`.
5. Choose **NUC Admin**, connect the InstitutionRegistry contract-owner wallet, then click **Refresh** on **Institutional Storage Monitoring**. MetaMask prompts for a one-time authentication signature.
6. Verify existing certificate issuance and verification before committing.

## Security / limitations

- The API verifies a wallet-signed, single-use challenge against the on-chain InstitutionRegistry owner, and requires an expiring bearer session. Tokens are in-memory only and are not saved to browser storage.
- This is a read-only local prototype, not production authentication. Use HTTPS and production-grade rate limiting, persistence and auditing before deployment.
- This page reports **inventory records**, not confirmed blockchain issuance counts. It does not display student names, PDF hashes, CIDs or certificate content.
- Existing `storage/` and `private/` are never modified by this patch.
- For safety, the server blocks direct static access to storage directories and administrative `.cjs` source files. Review broader static serving before exposing this server publicly.
- The backend uses `INSTITUTION_REGISTRY_ADDRESS` and `AMOY_RPC_URL` from `.env`. These must match the contract and chain used by `scripts.js`.


==================
# Certiverf Phase 4.4.2 — safe directory enhancement

Changes: searchable registered institution directory, live V1 registration checks, details view, pending reapplication handling, escaped institution names/websites, removal of fixed gas fees on approval/rejection. Existing NUC portal and design preserved. No V2.1 transaction controls are activated. No server.cjs change.

## Install (Git Bash)
Extract this ZIP to a separate folder. Run `bash patches/install-phase442.sh` from that extracted folder. The installer targets `/c/DevCorner/certiverf`, verifies SHA-256 of all three source files, creates a backup, and refuses to overwrite modified baselines.

## Validate
`node --check scripts.js`
`npx hardhat test`
Open the existing NUC dashboard, connect owner wallet, refresh registered institutions, test search/details and pending applications. Verify existing certificate issuance and public verification remain operational. Do not commit/deploy until browser checks pass.

## Limitations
The Graph first 1,000 approval/request events; not exhaustive pagination. V1 only provides registration status, not suspension/revocation state. Pending applications rely on indexed requests plus live `getPendingInstitution` checks. Existing other HTML rendering paths are not comprehensively security-audited. No deployed V2.1 integration or on-chain deployment.
