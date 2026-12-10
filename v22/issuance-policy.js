/* Shared browser/server policy. Legacy records keep their original commitments. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.CVIssuancePolicy = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const extra = ['commitmentVersion', 'logicalId', 'credentialReference', 'supersedes'];
    const referenceFields = ['encryptedCid', 'ciphertextHash', 'salt', 'docHash', ...extra];
    const normalize = value => String(value || '').normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
    const name = value => normalize(value).replace(/[,\.]/g, ' ').split(/\s+/u).filter(Boolean).sort().join(' ');
    const reference = value => normalize(value).toUpperCase();
    function sameAward(a, b) {
        return !!name(a.studentName) && name(a.studentName) === name(b.studentName) &&
            ['studentId','programme','completionYear'].every(k => normalize(a[k]) && normalize(a[k]) === normalize(b[k]));
    }
    function automaticReference(r, ethers) {
        // Internal award key, never a new form requirement. Corrections retain
        // their predecessor's key even when these academic fields are corrected.
        return 'AUTO-' + ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
            ['string', 'string', 'string', 'string'],
            ['certiverf-award-key-v1', normalize(r.studentId), normalize(r.programme), normalize(r.completionYear)]
        )).slice(2).toUpperCase();
    }
    function commitments(r, ethers) {
        const encode = (types, values) => ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(types, values));
        if (!r.commitmentVersion) return {
            identity: ethers.keccak256(ethers.solidityPacked(['string', 'string', 'bytes32'], [r.studentName, r.studentId, r.salt])),
            logical: ethers.keccak256(ethers.solidityPacked(['string', 'string', 'bytes32'], [r.studentId, r.completionYear, r.salt])),
            metadata: encode(['string', 'string', 'string', 'string', 'string', 'bytes32', 'bytes32'], [r.programme, r.degreeClass, r.completionYear, r.email, r.encryptedCid, r.ciphertextHash, r.salt])
        };
        if (r.commitmentVersion !== 'abi-v2') throw Error('Unsupported commitment version');
        return {
            identity: encode(['string', 'string', 'string', 'bytes32'], ['certiverf-identity-v2', r.studentName, r.studentId, r.salt]),
            logical: r.logicalId,
            metadata: encode(['string', 'string', 'string', 'string', 'string', 'string', 'bytes32', 'bytes32', 'bytes32', 'string', 'bytes32'],
                ['certiverf-metadata-v2', r.programme, r.degreeClass, r.completionYear, r.email, r.encryptedCid, r.ciphertextHash, r.salt, r.logicalId, r.credentialReference, r.supersedes])
        };
    }
    function matches(r, c, ethers) {
        try {
            const v = commitments(r, ethers), same = (a, b) => typeof a === 'string' && a.toLowerCase() === String(b).toLowerCase();
            return same(v.identity, c.identityCommitment) && same(v.logical, c.logicalId) && same(v.metadata, c.metadataCommitment) && same(r.docHash, c.docHash) &&
                (!r.commitmentVersion || same(r.supersedes, c.supersedes));
        } catch { return false; }
    }
    function pdfComparison(claims, r, institution) {
        const labels = { studentName: 'Graduate name', studentId: 'Matriculation number', programme: 'Degree programme', degreeClass: 'Degree classification', completionYear: 'Graduation year', institution: 'Institution' };
        return Object.entries(labels).map(([key, label]) => {
            const actual = claims[key];
            const matched = key === 'institution' ? [institution.name, institution.acronym].some(v => normalize(v) && normalize(v) === normalize(actual)) :
                (key === 'studentName' ? name(actual) === name(r[key]) : normalize(actual) === normalize(r[key]));
            const uncertain = claims._evidence?.uncertainFields?.includes(key);
            return { key, label, status: !normalize(actual) ? 'not checked' : uncertain ? 'review required' : matched ? 'matched' : 'mismatch' };
        });
    }
    function pdfReview(results) {
        return { blocked:results.some(r => r.status === 'mismatch'),
            matched:results.filter(r => r.status === 'matched'),
            unchecked:results.filter(r => ['not checked','review required'].includes(r.status)) };
    }
    function duplicate(r, previous) {
        if (r.docHash.toLowerCase() === previous.docHash?.toLowerCase()) return 'This PDF is already registered. Select Correct/reissue on the existing record.';
        if (previous.credentialReference && reference(r.credentialReference) === reference(previous.credentialReference)) return 'This award already has a record. Use Correct/reissue.';
        if (normalize(r.studentId) === normalize(previous.studentId) && normalize(r.programme) === normalize(previous.programme) && normalize(r.completionYear) === normalize(previous.completionYear))
            return 'This student, programme and year already have a record. Use Correct/reissue.';
        return '';
    }
    return { extra, referenceFields, normalize, reference, sameAward, automaticReference, commitments, matches, pdfComparison, pdfReview, duplicate };
});
