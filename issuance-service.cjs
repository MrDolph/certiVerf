'use strict';
const crypto = require('node:crypto');
const policy = require('./issuance-policy.js');
// Injected dependencies keep evaluation isolated from live inventories and keys.
function createIssuanceService({ ethers, certificates, storage, certificateRegistry, keyHex }) {
    const zero = ethers.ZeroHash, isId = v => /^0x[\da-f]{64}$/i.test(v || '');
    const fail = message => { throw Object.assign(Error(message), { status: 409 }); };
    function logical(scope, ref) {
        if (!/^[\da-f]{64}$/i.test(keyHex || '')) throw Error('Issuance key unavailable');
        return '0x' + crypto.createHmac('sha256', Buffer.from(keyHex, 'hex')).update(JSON.stringify(['certiverf-credential-v2', scope.institutionRegistry.toLowerCase(), scope.institutionId, certificateRegistry.toLowerCase(), policy.reference(ref)])).digest('hex');
    }
    async function correction(scope, id) {
        if (!isId(id)) fail('Select an existing certificate to correct.');
        const v = await certificates.verifyCertificate(id), c = v.record;
        if (String(c.institutionId) !== scope.institutionId) fail('Certificate belongs to another institution.');
        const r = await storage().verificationRecord(scope, { certificateRegistry, certificateId: id });
        if (!r || !policy.matches(r, c, ethers)) fail('Import the original final PRIVATE.json before correcting this certificate.');
        if ((await certificates.latestByInstitutionAndLogicalId(c.institutionId, c.logicalId)).toLowerCase() !== id.toLowerCase()) fail('A replacement already exists. Select the latest record.');
        return { record: r, logicalId: c.logicalId, revoked: c.revoked, certificateId: id, credentialReference: r.credentialReference || 'LEGACY-' + id.toLowerCase() };
    }
    async function preflight(scope, r) {
        const ref = policy.reference(r.credentialReference);
        if (!ref || ref.length > 160 || /[\x00-\x1f\x7f]/.test(ref)) fail('Issuance details are incomplete. Reopen the issue form and check the required fields.');
        if (!isId(r.docHash) || !isId(r.supersedes)) fail('Invalid document or correction identifier.');
        let parent, logicalId, historicalRevokedCount = 0;
        if (r.supersedes !== zero) {
            parent = await correction(scope, r.supersedes);
            if (ref !== policy.reference(parent.credentialReference)) fail('The correction link changed. Select Correct/reissue on the original record again.');
            logicalId = parent.logicalId;
        } else logicalId = logical(scope, ref);
        for (const item of await storage().list(scope)) {
            if (item.certificateRegistry.toLowerCase() !== certificateRegistry.toLowerCase() || item.certificateId.toLowerCase() === r.supersedes.toLowerCase()) continue;
            const previous = await storage().verificationRecord(scope, item);
            if (!previous) fail('A private record has no storage reference. Repair/import it before issuing.');
            // Ancestors in the same correction chain deliberately reuse their reference.
            const v = await certificates.verifyCertificate(item.certificateId);
            if (String(v.record.institutionId) !== scope.institutionId || !policy.matches(previous,v.record,ethers)) fail('A saved record could not be verified. Repair/import it before issuing.');
            if (parent && v.record.logicalId.toLowerCase() === logicalId.toLowerCase()) continue;
            // Older portal releases could issue the same award under independent
            // logical IDs. Revoked copies remain history, never retroactively linked.
            if (parent && policy.sameAward(previous,parent.record)) {
                if (v.record.revoked) { historicalRevokedCount++; continue; }
                fail('Another active record exists for this award. Select that record to correct, or resolve the duplicate record statuses first.');
            }
            const reason = policy.duplicate(r, previous); if (reason) fail(reason);
        }
        const latest = await certificates.latestByInstitutionAndLogicalId(scope.institutionId, logicalId);
        if (latest.toLowerCase() !== r.supersedes.toLowerCase()) fail('This credential already has a record. Select its latest record and use Correct/reissue.');
        return { commitmentVersion: 'abi-v2', credentialReference: ref, logicalId, supersedes: r.supersedes, predecessorRevoked: parent ? parent.revoked : null,
            sameDocument:!!parent && r.docHash.toLowerCase() === parent.record.docHash.toLowerCase(), historicalRevokedCount };
    }
    async function validLogical(scope, r, c) {
        if (!r.commitmentVersion) return true;
        if (r.commitmentVersion !== 'abi-v2' || !isId(r.logicalId) || !isId(r.supersedes) || !r.credentialReference || r.credentialReference.length > 160 || /[\x00-\x1f\x7f]/.test(r.credentialReference) || policy.reference(r.credentialReference) !== r.credentialReference) return false;
        if (r.supersedes === zero) return logical(scope, r.credentialReference) === c.logicalId;
        const old = await certificates.verifyCertificate(r.supersedes);
        const saved = await storage().verificationRecord(scope, { certificateRegistry, certificateId: r.supersedes });
        return !!saved && policy.matches(saved, old.record, ethers) && old.record.revoked && String(old.record.institutionId) === scope.institutionId && old.record.logicalId === c.logicalId &&
            policy.reference(saved.credentialReference || 'LEGACY-' + r.supersedes.toLowerCase()) === r.credentialReference;
    }
    return { correction, preflight, validLogical };
}
function mountIssuanceRoutes(app, { express, sessions, privateScope, service, registryMatches }) {
    for (const action of ['correction', 'preflight']) app.post('/api/v22/register/issuance/' + action, express.json({ limit: '16kb' }), async (req, res) => {
        res.set('Cache-Control', 'no-store');
        const token = /^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization') || '')?.[1], session = sessions.get(token);
        if (!session || session.expires <= Date.now()) return res.sendStatus(401);
        const fields = action === 'correction' ? ['certificateId'] : ['studentName', 'studentId', 'programme', 'degreeClass', 'completionYear', 'credentialReference', 'docHash', 'supersedes'];
        const r = req.body;
        if (Object.keys(req.query).length || !r || Array.isArray(r) || Object.keys(r).length !== fields.length || fields.some(k => typeof r[k] !== 'string' || !r[k].trim() || r[k].length > 1024)) return res.sendStatus(400);
        if (action === 'preflight' && !/^\d{4}$/.test(r.completionYear)) return res.sendStatus(400);
        try {
            const authorized = async () => {
                const scope = await privateScope(session.wallet);
                return scope && scope.institutionId === session.scope.institutionId && scope.institutionRegistry === session.scope.institutionRegistry && sessions.get(token) === session && session.expires > Date.now() ? scope : null;
            };
            const scope = await authorized(); if (!scope) return res.sendStatus(403);
            if (!await registryMatches(scope)) return res.sendStatus(503);
            const result = await service()[action](scope, action === 'correction' ? r.certificateId : r);
            if (!await authorized()) return res.sendStatus(403);
            if (action === 'correction') result.record = Object.fromEntries(['studentName', 'studentId', 'programme', 'degreeClass', 'completionYear', 'email'].map(k => [k, result.record[k]]));
            return res.json(result);
        } catch (e) { return res.status(e.status === 409 ? 409 : 503).json({ error: e.status === 409 ? e.message : 'Issuance checks unavailable. No transaction has been submitted.' }); }
    });
}
module.exports = { createIssuanceService, mountIssuanceRoutes };
