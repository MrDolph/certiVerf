# Certificate issuance checks and corrections

Prepared locally on 10 December 2026; simplified after local unlock feedback. The local server has been refreshed. Publication and hosted acceptance are pending. No contract redeployment is required for this workflow.

## What “Correct/reissue” means

Suppose an award was issued with graduation year 2022, but the institutional record says 2023. The institution selects **Correct/reissue** on the original record and checks the appropriate PDF. The PDF can remain unchanged if its printed content is already correct; only wrong printed content requires a corrected file. The portal retains that award's internal credential identifier. The institution then approves two separate transactions: revoke the original, and issue a replacement that names the original as its predecessor.

The original remains **Revoked**. The replacement is **Valid**, subject to the normal registry rules. The original is not edited or deleted. Public verification displays **Replaces certificate** on the new record and **Latest replacement certificate** on an older record. The existing contract checks revocation before its Superseded enum; this workflow does not claim a separate Superseded verdict.

If the original is already revoked, only the replacement issuance transaction remains. A certificate already replaced cannot be selected as the next predecessor: select the latest record instead.

## Institution steps

1. Connect the approved institution wallet, open **Issued certificates**, and unlock private records.
2. Select **Correct/reissue** beside the relevant active-registry V2.2 record. If its private record is missing, import the original final PRIVATE.json first.
3. Review the prefilled graduate details, correct the relevant fields, and select the appropriate PDF. CertiVerf retains the original award link automatically; there is no certificate/award-reference field to obtain or fill in.
4. Select **Check PDF against details**. Recognised contradictions must be resolved. Fields absent from, or unreadable in, the PDF are labelled Not checked; uncertain extraction is labelled Review required. Inspect the PDF and check those details against the institution’s authorised records, then tick the confirmation naming those fields. A missing printed field alone does not block issuance.
5. For an unrevoked original, select **Step 1: prepare original revocation**. The portal opens the existing revocation form. Review and approve that separate transaction. Revocation is permanent.
6. Return to **Issue certificate** and select **Issue linked replacement**. Approve the required access/upload signatures and the separate issuance transaction.
7. Keep the downloaded recovery and final PRIVATE.json files securely. They contain the PDF decryption key. Confirm that the private register save succeeded and verify both public records.

If interrupted after revocation, the original stays invalid until a replacement succeeds. Reopen its revoked history row to resume. If a transaction was submitted but its outcome is uncertain, inspect its receipt before retrying. If issuance succeeded but register storage failed, import the final PRIVATE.json; do not issue again.

For a different qualification, use normal issuance with its graduate details and PDF. A student can have more than one legitimate award. CertiVerf creates the internal award key automatically from the normal matriculation, programme and completion-year fields; corrections retain the predecessor’s key even when these fields are corrected.

## What is enforced

- The browser extracts the PDF text locally, falling back to bounded local OCR for missing fields. It compares graduate name, matriculation number, programme, classification, completion year and institution. Recognised conflicts stop issuance before encrypted upload. Missing or uncertain fields require explicit institution review; they are never reported as automatically matched. Names permit reordered words; other comparisons use Unicode, case and whitespace normalisation. The parser is conservative and is not a universal certificate reader. Low-confidence OCR-only fields require review, while recognised text-layer conflicts are retained even if OCR fails. Invalid, oversized or unsupported PDFs remain rejected.
- Authenticated backend checks compare institution-scoped saved records for duplicate PDF hashes, automatically managed internal award keys, and student/programme/year combinations. They verify the latest on-chain predecessor and institution scope. Checks run again before submission.
- New awards use a stable, institution-scoped HMAC logical identifier derived from the private award reference with the existing record key. The browser derives this private reference automatically; institutions do not need a new external number. Concurrent attempts for the same reference share the same logical identifier, so the contract prevents two initial issuances under that identifier. Corrections retain the predecessor's identifier, including for older V2.2 records.
- New identity and metadata commitments use domain-tagged ABI encoding (`abi-v2`), eliminating adjacent packed-string boundaries. Metadata binds the logical identifier, private award reference and predecessor. The backend independently checks the commitments before storage and academic comparisons. Existing records retain their original encoding; their immutable historical commitments are not rewritten.
- Both SQLite and PostgreSQL keep the additional encoding/reference fields in the existing encrypted reference payloads. PDF keys are excluded from backend payloads. No schema migration is required. Retain the existing record key and its secure backups; changing it also affects the derivation of new logical identifiers.

## Limits

These controls improve the approved portal workflow. An authorised issuer can still call the deployed contract directly: the contract receives opaque commitments and cannot inspect a PDF or authenticate a graduate. Browser extraction checks document consistency, not the truth of the award or holder identity. Duplicate checks cover records present in that institution's private register; missing historical records must be imported. Different references for unsaved legacy records cannot be reconciled automatically. The two transactions are not atomic, and there is no automatic write retry.

The local browser evaluation uses real synthetic PDFs, PDF.js and OCR but simulates the wallet, blockchain, Pinata and register writes. It is not a hosted acceptance test or a live correction transaction.

## Validation commands

Run in PowerShell from `C:\DevCorner\certiverf`:

```powershell
node evaluation/issuance-workflow.cjs
node evaluation/issuance-fees.cjs
node evaluation/issuance-browser.cjs
node evaluation/postgres-storage.cjs
node evaluation/postgres-routes.cjs
node evaluation/f5-academic-isolated.cjs
node evaluation/f4-database.cjs
node evaluation/f41-storage.cjs
node evaluation/frontend-hosting.cjs
node evaluation/api-only.cjs
```

The browser harness requires installed Microsoft Edge and permission to start its renderer. It creates a separate temporary browser profile under ignored evaluation results and uses simulated wallet/transaction responses. It does not run the production server or read `.env`.

## Release order after approval

Publish the reviewed source to the feature branch, deploy the existing Render backend with its existing environment, then publish the updated public-only Pages artifact. Deploy the compatible backend before exposing the new form. Preserve V1 at the Pages root. No addresses, RPC provider, database credentials or contracts need changing. Verify hosted private record import, a fresh academic token, and correction links before claiming hosted completion. Any live revocation/issuance requires separate explicit approval.

## Local unlock troubleshooting

If the main page updates while the existing Node server still has its previous static allowlist, new JavaScript modules can return 404. The confirmed 10 December local incident had updated scripts.js but 404 for issuance-policy.js and issuance-ui.js, plus a missing new backend route. Private history rendering called the missing correction helper and the generic catch mislabeled the failure as private access unavailable. History now treats the correction helper as optional, and errors distinguish display failures, expired sessions, wallet/signature problems and unavailable service. Restart the local server after backend/allowlist edits and hard-refresh the browser. A restart invalidates in-memory login sessions, so unlock requires a fresh signature. The current local runtime returns 200 for both supporting scripts and keeps private routes protected with 401 when unauthenticated. Real-wallet re-unlock remains a user confirmation, not an automated claim.

## Certificates with incomplete printed details

Institution records and printed certificate content provide different evidence. The required academic form fields still come from the institution’s authorised records; the PDF need not print every one of them. A certificate showing only the name, programme and institution can therefore proceed after the other details receive explicit institution review. The interface reports three automatically matched fields and three institution-reviewed fields in that example. It does not claim that the PDF confirmed missing details or that extraction proved graduate identity.

The existing review checkbox changes its wording to name unchecked/uncertain fields. A generic tick given before those fields were identified is cleared. Changing the selected PDF, academic details or connected account invalidates review. Both issuance and preparation for correction revocation enforce this review. A clear recognised contradiction cannot be bypassed by ticking the box. A valid PDF that cannot be automatically read can proceed only after explicit review of all unchecked details; unreadability does not establish that a detail is absent.

The review acknowledgement and counts are client-side workflow evidence, not an on-chain or backend-stored attestation. The private academic comparison remains a comparison with institution-authorised records; the independent exact-PDF hash check remains unchanged. Local extraction can be reused in memory for the same immutable File, but review decisions are checked afresh against the current fields, wallet and selected File. No new form input, backend schema or contract change is required.

## Same PDF and historical duplicate records

Correcting an institution-only field, such as a classification not printed on the certificate, does not require changing the PDF bytes. Reissuing an already revoked award can also retain the same PDF. Recognised printed contradictions still block the portal workflow, and missing/uncertain fields still need explicit institutional review.

Earlier releases could issue the same award under separate logical identifiers. During an explicitly selected correction, other verified, already-revoked records matching the predecessor’s graduate name, matriculation number, programme and completion year are retained as historical copies and do not prevent the replacement. Different classifications in these revoked copies are allowed because classification can be the field being corrected. These rows are not merged, removed or retrospectively relinked. The new record links only to the selected predecessor.

An independently active record of the same award remains a conflict. A PDF registered for a different graduate or different award remains blocked, including if that unrelated record is revoked. Normal new issuance still performs its duplicate checks. Existing chain ancestry/latest-predecessor checks still apply; a record that already has a linked replacement cannot be selected again.

When two relevant historical rows are both revoked, select the most recent appropriate row, review the intended academic details and PDF, then issue its linked replacement. Expect the two old revoked rows plus the new valid row in history. No new revocation is needed for the already-revoked predecessor. No live record is automatically merged or repaired.

## Amoy transaction fee rejection

The user-observed RPC rejection reported a 1.5 gwei priority fee against a 25 gwei node minimum. The prior V2.2 issuance path supplied a gas limit but omitted maxPriorityFeePerGas and maxFeePerGas, leaving those values to the wallet. This is a fee/submission failure after the academic checks, not evidence of a classification mismatch.

V2.2 issuance and linked reissuance now obtain EIP-1559 fee data and the latest block base fee through the existing configured read-only RPC proxy. The priority cap is the larger of the current recommendation and the observed 25 gwei minimum, with 20% headroom. The maximum fee covers twice the base fee plus the priority cap and retains higher recommended total/gas-price estimates. The observed minimum is a compatibility floor, not a claim that node requirements can never change. Both caps are provided explicitly during estimation and wallet submission. The existing estimated gas limit plus20% is retained. Fee data is checked before encrypted upload and refreshed after upload before estimation/submission. Missing base-fee data or RPC failure stops the workflow. No fallback provider or external Gas Station request was added to application code.

This follows the use of fresh fee estimates and buffers described in [Polygon’s transaction-underpriced guidance](https://support.polygon.technology/support/solutions/articles/82000906165-how-to-resolve-the-transaction-underpriced-error-). Other existing V1/governance fee settings are outside this targeted patch. MetaMask still requires the user to review and approve the transaction, and a wallet override can change the submitted fees.

An underpriced rejection now has a short plain-text message. Long RPC payloads are omitted from the issuance error display, and status text wraps within the card. There is no automatic transaction retry or nonce reset. After refreshing the local page, inspect MetaMask Activity before retrying; any pending/unknown transaction should be resolved before creating another attempt. Keep recovery files from any previous encrypted upload. Existing uploads/pins are not deleted by this patch. A receipt or independently checked chain state is needed before claiming a particular attempted transaction succeeded or failed on chain.

## Finding replaced records in history

Use **Replaced (revoked)** to find revoked predecessors with a verified on-chain latest replacement. This is a relationship filter, not a new chain verdict. The **Revoked** filter still includes both ordinary revoked records and replaced predecessors. Each replaced row keeps its Revoked status and has **Replaced — view latest** navigation. A successor can show **Replaces earlier record**. A record that already has a replacement no longer offers another correction action; follow the link to the latest record instead.

Replacement lookup reads latestByInstitutionAndLogicalId and verifies the target record’s institution, logical ID, nonzero predecessor and issuance before showing the relationship. The latest successor need not yet appear in the index/private list. Multi-step chains link to the latest successor. Independent historical duplicates are not labelled replaced merely because their academic details match. If lookup fails, status is retained and a warning is shown; a replacement is not inferred. CSV keeps the original status and appends predecessor/latest-replacement columns. Existing contract-status statistics and enum decoding remain unchanged; Superseded is not the normal verdict of the revoke-before-replacement workflow.

## Opening certificate links directly

Certificate URLs now open public verification before the landing screen or remembered role tab. The lookup preserves existing role/tab preferences and skips automatic wallet reconnection. Links without a version retain the legacy V1 interpretation; V2.2 links explicitly include version=v2.2. Normal app opening without a hash keeps its existing role/registry-selection behaviour.

On 10 December a clean browser used the full local app and real public Amoy records to open the earlier revoked certificate, click its latest-replacement link, see the valid replacement, and click back to the preceding record. A network guard allowed only read-only API requests; observed methods were eth_chainId, eth_getCode and eth_call. No wallet or private-register access was involved. This demonstrates real chain data through the local app; it does not publish the current changes to GitHub Pages. Raw screenshots remain ignored local evidence.
