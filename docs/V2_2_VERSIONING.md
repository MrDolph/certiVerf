# CertiVerf V1 / V2.2 coexistence and privacy contract

- **Do not replace V1 addresses.** V1 is immutable historical issuance; V2.2 starts empty and does not migrate registrations or certificates.
- **V1 ID:** `metaHash`, computed in V1 from issuer wallet, student ID, programme and completion year. **V2.2 ID:** `certificateId`, derived from chain ID, registry address, stable institution ID, logical ID, predecessor and commitments. These are not interchangeable.
- Public verification must use an explicit `version` and `chainId`/contract-address allowlist. Do not guess the version from a matching hash or automatically fall back to another registry after a failed validity check.
- For V1, call `verifyCertificate(metaHash)` and interpret `isValid`, with separate document SHA-256 comparison. V1 exposes personal data publicly; show a legacy privacy notice.
- For V2.2, call `verifyCertificate(certificateId)` and interpret `currentlyValid` and `VerificationStatus`. Verify supplied PDF bytes against on-chain `docHash` (SHA-256) and separately validate metadata commitment against canonical authorized metadata.
- `logicalId` and `identityCommitment` must be computed using high-entropy secrets/salts or keyed constructions, not unsalted matric numbers or easily guessed identities. Keep secrets off chain.
- `metadataCommitment` must bind a deterministic canonical encoding of the metadata (and, if used, its encrypted IPFS CID/reference), with explicit encoding version and domain separation. Hashes alone do not make weak personal data anonymous.
- Encrypt sensitive off-chain metadata and documents; control access in the backend; do not expose plaintext in IPFS, URLs, GraphQL events, logs or QR codes. Store keys separately from encrypted data. Implement retention, backups, key rotation and consent/authorization as applicable.
- The Graph is an index, not an authorization source. Query live contract for current status and certificate validity. Index both contract versions separately and preserve historical records.
- V2.2 contract ABI differs from V1 and V2.1; frontend, backend, indexer and QR/verification flows require version-aware integration before production rollout.
- V2.2 cannot revoke V1 institution registrations or V1 certificates. Existing V1 issuance remains possible under V1 rules until operationally retired.
- Governance is owner-only. For real deployments use a properly controlled multisig and independently documented institution key-rotation approvals.
- No contract deployment, data migration, frontend switching or privacy backend is performed by the installation patch.
