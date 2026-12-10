'use strict';
// All plaintext extraction stays on the device. This is an issuer consistency
// check, not independent proof that a certificate or its holder is genuine.
let cvCorrection = null, cvIssuanceBusy = false, cvIssuePdfReview = null;
const cvIssuePdfExtractions = new WeakMap();
const cvIssueReviewDefault = 'I have reviewed the selected PDF and confirm these details belong to this graduate and award.';
async function cvAmoyFeeOverrides(reader) {
    // Use only the configured read-only Amoy provider. The observed node minimum
    // is 25 gwei; buffer both it and any higher current recommendation by 20%.
    let fees, block;
    try { [fees,block] = await Promise.all([reader.getFeeData(),reader.getBlock('latest')]); }
    catch { throw Error('Amoy fee estimate unavailable. Check the connection and try again before approving a transaction.'); }
    if (typeof block?.baseFeePerGas !== 'bigint' || block.baseFeePerGas < 0n) throw Error('Amoy base fee unavailable. No transaction request was sent.');
    const valid = value => typeof value==='bigint' && value>0n ? value : 0n;
    const max = (...values) => values.reduce((a,b)=>a>b?a:b,0n), buffer = value => (value*120n+99n)/100n;
    const maxPriorityFeePerGas = buffer(max(25000000000n,valid(fees?.maxPriorityFeePerGas)));
    const maxFeePerGas = max(block.baseFeePerGas*2n+maxPriorityFeePerGas,valid(fees?.maxFeePerGas),buffer(valid(fees?.gasPrice)));
    return { maxPriorityFeePerGas,maxFeePerGas };
}
function cvIssuanceErrorMessage(error) {
    const messages = [error?.error?.message,error?.info?.error?.message,error?.cause?.message,error?.reason,error?.shortMessage,error?.message].filter(v=>typeof v==='string');
    const combined = messages.join(' ');
    if (error?.code==='NONCE_EXPIRED' || /nonce too low|replacement transaction underpriced|replacement fee too low/i.test(combined)) return 'A pending transaction or wallet nonce needs attention. Check MetaMask Activity before trying again.';
    if (/gas tip cap|gas price below minimum|transaction underpriced|tip[^.]*below[^.]*min/i.test(combined)) return 'Amoy rejected the transaction because its gas tip was too low. Check MetaMask Activity before retrying with refreshed fees. No automatic retry was made.';
    if (error?.code==='ACTION_REJECTED' || error?.code===4001 || error?.error?.code===4001) return 'MetaMask request declined. Nothing was retried automatically.';
    if (error?.code==='INSUFFICIENT_FUNDS' || /insufficient funds/i.test(combined)) return 'The Amoy wallet has insufficient testnet gas for this transaction.';
    const concise = [error?.reason,error?.shortMessage,error?.message].find(v=>typeof v==='string' && v.length<=240 && !/could not coalesce|payload=|eth_send|error=|0x[\da-f]{120}/i.test(v));
    return concise || 'The wallet or RPC request failed. Check MetaMask Activity before trying again; nothing was retried automatically.';
}
function cvShowIssueError(message) {
    const status=document.getElementById('issueSt');
    status.className='tx-st show tx-error'; status.textContent='✗ '+message;
}
function cvResetIssuePdfReview() {
    cvIssuePdfReview = null;
    document.getElementById('cvIssueReviewed').checked = false;
    document.getElementById('cvIssueReviewText').textContent = cvIssueReviewDefault;
    document.getElementById('cvIssuePdfStatus').textContent = '';
}
const cvIssueInputIds = ['stuSurname', 'stuFirstName', 'stuOtherNames', 'stuId', 'stuProg', 'stuClass', 'stuYear', 'stuEmail'];
function cvIssueReference() {
    if (cvCorrection) return cvCorrection.credentialReference;
    const get = id => document.getElementById(id).value;
    return CVIssuancePolicy.automaticReference({ studentId:get('stuId'), programme:get('stuProg'), completionYear:get('stuYear') }, ethers);
}
function cvCorrectionHistoryAction(c) {
    if (typeof cvHistoryIsReplaced==='function' && cvHistoryIsReplaced(c)) return '—';
    if (c.version !== 'V2.2' || c.registry?.toLowerCase() !== CV22_CERTIFICATE.toLowerCase() || !c.studentId || !['Valid','Revoked'].includes(c.status)) return '—';
    const button = cvHistoryNode('button', 'Correct/reissue'); button.type = 'button'; button.className = 'btn btn-ghost btn-sm';
    button.onclick = () => cvStartCorrection(c.certificateId);
    return button;
}
function cvIssueSnapshot() {
    return JSON.stringify(cvIssueInputIds.map(id => document.getElementById(id).value));
}
async function cvEnsureIssuer(wallet, activeSigner) {
    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    const chain = await window.ethereum.request({ method: 'eth_chainId' });
    if (wallet !== userAddress || activeSigner !== signer || accounts[0]?.toLowerCase() !== wallet?.toLowerCase() || Number(chain) !== AMOY_ID)
        throw Error('Wallet or network changed. Start the check again.');
}
async function cvIssuanceAccess(wallet, activeSigner) {
    await cvEnsureIssuer(wallet, activeSigner);
    const request = async (endpoint, body, token) => {
        await cvEnsureIssuer(wallet, activeSigner);
        const res = await cvApiFetch('/api/v22/register/' + endpoint, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(120000) });
        const result = await res.json().catch(() => ({}));
        await cvEnsureIssuer(wallet, activeSigner);
        if (!res.ok) throw Error(result.error || 'Institution access unavailable (HTTP ' + res.status + '). Unlock/sign in again.');
        return result;
    };
    const challenge = await request('challenge', { address: wallet.toLowerCase() });
    const signature = await activeSigner.signMessage(challenge.message);
    const session = await request('session', { nonce: challenge.nonce, signature });
    return (endpoint, body) => request('issuance/' + endpoint, body, session.token);
}
function cvCorrectionClear() {
    if (cvIssuanceBusy) return;
    cvCorrection = null;
    document.getElementById('cvCorrectionPanel').hidden = true;
    cvResetIssuePdfReview();
    document.getElementById('issueBtn').textContent = 'Issue certificate on blockchain';
}
async function cvStartCorrection(certificateId) {
    if (cvIssuanceBusy || !cvHistorySession) return;
    const wallet = userAddress, activeSigner = signer;
    const session = cvHistorySession;
    cvIssuanceBusy = true;
    try {
        await cvEnsureIssuer(wallet, activeSigner);
        const res = await cvApiFetch('/api/v22/register/issuance/correction', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.token }, body: JSON.stringify({ certificateId }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw Error(data.error || 'Unlock the private records and try again.');
        await cvEnsureIssuer(wallet, activeSigner);
        if (session !== cvHistorySession) throw Error('Private records were locked. Unlock and try again.');
        cvCorrection = Object.freeze({ ...data, wallet });
        document.getElementById('issueVersion').value = 'v2.2'; cvIssueVersionChanged();
        const parts = data.record.studentName.trim().split(/\s+/u);
        for (const [id, value] of Object.entries({ stuSurname: parts[0], stuFirstName: parts[1] || '', stuOtherNames: parts.slice(2).join(' '), stuId: data.record.studentId, stuProg: data.record.programme, stuClass: data.record.degreeClass, stuYear: data.record.completionYear, stuEmail: data.record.email })) document.getElementById(id).value = value;
        document.getElementById('certPdf').value = ''; document.getElementById('stuIpfs').value = '';
        document.getElementById('issueResult').style.display = 'none';
        cvResetIssuePdfReview();
        document.getElementById('cvCorrectionPanel').hidden = false;
        document.getElementById('cvCorrectionOriginal').textContent = certificateId;
        document.getElementById('cvCorrectionState').textContent = data.revoked ? 'The original is already revoked. Review the details and select the appropriate PDF, then issue its linked replacement. The PDF can stay the same when only the institutional record needs correction.' : 'First review your corrected details and the appropriate PDF. Then revoke the original using the button below. Return here to issue the linked replacement. Revocation is permanent.';
        document.getElementById('cvCorrectionRevoke').hidden = data.revoked;
        document.getElementById('issueBtn').textContent = 'Issue linked replacement';
        document.querySelector('[data-inst-tab="issue"]').click();
        document.getElementById('issueCard').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { await cvDialog(e.message, { title: 'Correction unavailable', action: 'Close' }); }
    finally { cvIssuanceBusy = false; }
}
async function cvCorrectionRevoke() {
    if (!cvCorrection || cvIssuanceBusy) return;
    try {
        // Check the corrected document before inviting an irreversible revocation.
        await cvCheckIssuePdf(undefined, { requireReview:true });
        if (!document.getElementById('cvIssueReviewed').checked) throw Error('Review the corrected PDF and tick the confirmation first.');
        await cvEnsureIssuer(cvCorrection.wallet, signer);
        document.getElementById('revokeVersion').value = 'v2.2';
        document.getElementById('revokeHash').value = cvCorrection.certificateId;
        document.getElementById('revokeReason').value = 'Correction/reissue of this credential';
        document.querySelector('[data-inst-tab="revoke"]').click();
        setSt('revokeSt', 'pending', 'Step 1: revoke this original. Then return to Issue certificate for Step 2: issue the linked replacement. Each step requires its own wallet transaction.');
    } catch (e) { setSt('issueSt', 'error', e.message); }
}
async function cvExtractIssuePdf(file) {
    // File bytes are immutable; cache local extraction only, never a review
    // decision. Form/wallet/file checks and consent are evaluated every time.
    if (!cvIssuePdfExtractions.has(file)) cvIssuePdfExtractions.set(file, cvReadIssuePdf(file));
    try { return await cvIssuePdfExtractions.get(file); }
    catch (e) { cvIssuePdfExtractions.delete(file); throw e; }
}
async function cvReadIssuePdf(file) {
    const lib = await import(cvAssetUrl('/ocr-assets/pdf.mjs'));
    lib.GlobalWorkerOptions.workerSrc = cvAssetUrl('/ocr-assets/pdf.worker.mjs');
    let pdf, worker;
    try {
        pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true, standardFontDataUrl: cvAssetUrl('/ocr-assets/standard_fonts/') }).promise;
        if (pdf.numPages > 5) throw Error('Use a certificate PDF of at most five pages.');
        const pages = [], texts = [];
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i), content = await page.getTextContent(); pages.push(page);
            let text = '', y;
            for (const item of content.items) {
                if (typeof item.str !== 'string') continue;
                const next = item.transform?.[5];
                if (y !== undefined && Math.abs(next - y) > 3) text += '\n';
                text += item.str + (item.hasEOL ? '\n' : ' '); y = next;
            }
            texts.push(text);
        }
        const claims = cvOcrClaims(texts.join('\n'));
        // A present but conflicting text layer must not be silently overridden.
        if (Object.values(claims).every(v => v.trim())) return claims;
        // A valid PDF can legitimately omit academic fields. OCR failures leave
        // those fields unchecked; they must never erase a text-layer conflict.
        try {
        if (!window.Tesseract) await new Promise((resolve, reject) => {
            const s = document.createElement('script'); s.src = cvAssetUrl('/ocr-assets/tesseract.min.js'); s.onload = resolve; s.onerror = () => reject(Error('Local OCR unavailable')); document.head.append(s);
        });
        worker = await Tesseract.createWorker('eng', 1, { workerPath: cvAssetUrl('/ocr-assets/worker.min.js'), corePath: cvAssetUrl('/ocr-assets/tesseract-core-lstm.wasm.js'), langPath: cvAssetUrl('/ocr-assets'), workerBlobURL: false, cacheMethod: 'none' });
        const scans = [], confidence = [];
        for (const page of pages) {
            const base = page.getViewport({ scale: 1 }), v = page.getViewport({ scale: Math.min(2.5, Math.sqrt(6000000 / (base.width * base.height))) });
            const c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height);
            try { await page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; const data=(await worker.recognize(c)).data; scans.push(data.text); confidence.push(Number(data.confidence)||0); }
            finally { c.width = c.height = 0; }
        }
        const scanned = cvOcrClaims(scans.join('\n'));
        // Retain any field already present in the text layer, including mismatches.
        const uncertainFields = Object.keys(claims).filter(k => !claims[k] && scanned[k] && Math.min(...confidence) < 85);
        return { ...Object.fromEntries(Object.keys(claims).map(k => [k, claims[k] || scanned[k]])), _evidence:{ uncertainFields } };
        } catch { return { ...claims, _evidence:{ uncertainFields:[], automaticReadingIncomplete:true } }; }
    } finally { try { if (worker) await worker.terminate(); } catch {} if (pdf) await pdf.destroy(); }
}
function cvIssueClaims() {
    cvStudentNames();
    const ids = { studentName: 'stuName', studentId: 'stuId', programme: 'stuProg', degreeClass: 'stuClass', completionYear: 'stuYear', email: 'stuEmail' };
    return { ...Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, document.getElementById(id).value.trim()])), credentialReference:cvIssueReference() };
}
async function cvCheckIssuePdf(institution, { requireReview=false } = {}) {
    const file = document.getElementById('certPdf').files[0], status = document.getElementById('cvIssuePdfStatus');
    if (!file || !/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024) throw Error('Select a PDF of at most 10 MB.');
    const snapshot = cvIssueSnapshot(), wallet = userAddress;
    if (!institution) {
        const reg = new ethers.Contract(CV22_REGISTRY, CV22_REG_ABI, cv22Reader());
        const id = await reg.institutionIdOf(wallet); institution = await reg.getInstitution(id);
    }
    status.textContent = 'Reading the PDF locally and checking the academic details that can be recognised…';
    let claims;
    try { claims = await cvExtractIssuePdf(file); }
    catch (e) {
        cvResetIssuePdfReview(); status.textContent = 'PDF could not be opened for checking.';
        throw Error(e?.message === 'Use a certificate PDF of at most five pages.' ? e.message : 'Select a valid, unlocked certificate PDF. An invalid or password-protected PDF cannot proceed through manual review.');
    }
    if (wallet !== userAddress || snapshot !== cvIssueSnapshot() || file !== document.getElementById('certPdf').files[0]) throw Error('Details or PDF changed. Check again.');
    const results = CVIssuancePolicy.pdfComparison(claims, cvIssueClaims(), { name: institution.name ?? institution[0], acronym: institution.acronym ?? institution[1] });
    const review = CVIssuancePolicy.pdfReview(results), checkbox=document.getElementById('cvIssueReviewed');
    status.textContent = results.map(r => r.label + ': ' + (r.status==='not checked'?'not checked (not found or unreadable)':r.status)).join('; ');
    if (review.blocked) {
        checkbox.checked = false; cvIssuePdfReview = null;
        document.getElementById('cvIssueReviewText').textContent = cvIssueReviewDefault;
        throw Error('Issuance blocked: a recognised detail in the PDF contradicts the entered information. Resolve the mismatch or select the correct PDF.');
    }
    const fingerprint = JSON.stringify(results);
    const sameReview = cvIssuePdfReview?.file===file && cvIssuePdfReview.snapshot===snapshot && cvIssuePdfReview.wallet===wallet && cvIssuePdfReview.fingerprint===fingerprint;
    if (review.unchecked.length) {
        if (!sameReview) checkbox.checked = false;
        document.getElementById('cvIssueReviewText').textContent = 'I have inspected this PDF and confirmed '+review.unchecked.map(r=>r.label.toLowerCase()).join(', ')+' against the institution’s authorised records. These details have not been automatically confirmed from the PDF.';
        status.textContent += '. Institution review required for '+review.unchecked.length+' field'+(review.unchecked.length===1?'':'s')+'. Missing printed details alone do not prevent issuance.';
    } else document.getElementById('cvIssueReviewText').textContent = cvIssueReviewDefault;
    cvIssuePdfReview = { file, snapshot, wallet, fingerprint };
    if (requireReview && !checkbox.checked) throw Error('Review the unchecked or uncertain details against the institution’s authorised records, then tick the confirmation before continuing.');
    return { file, snapshot, results, matchedCount:review.matched.length, institutionReviewedCount:review.unchecked.length };
}
function cvMountIssuance() {
    const reset = cvResetIssuePdfReview;
    for (const id of [...cvIssueInputIds, 'certPdf']) document.getElementById(id).addEventListener('input', reset);
    document.getElementById('issueVersion').addEventListener('change', () => { if (cvCorrection) { document.getElementById('issueVersion').value = 'v2.2'; cvIssueVersionChanged(); } reset(); });
    if (window.ethereum) window.ethereum.on('accountsChanged', () => {
        cvCorrection = null; document.getElementById('cvCorrectionPanel').hidden = true;
        for (const id of cvIssueInputIds) document.getElementById(id).value = '';
        reset();
    });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cvMountIssuance, { once: true }); else cvMountIssuance();
