'use strict';
// Isolated application checks: temporary synthetic SQLite/PostgreSQL and mock chain.
// No .env, live server, RPC, Pinata, wallet or persistent project data is opened.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), vm = require('node:vm');
const { ethers } = require('ethers'), express = require('express');
const { PGlite } = require('@electric-sql/pglite');
const { openPrivateRegister } = require('../private-register.cjs'), { openPostgresStorage } = require('../postgres-storage.cjs');
const policy = require('../issuance-policy.js'), { createIssuanceService, mountIssuanceRoutes } = require('../issuance-service.cjs');
const root = path.resolve(__dirname, '..'), source = fs.readFileSync(path.join(root, 'server.cjs'), 'utf8'), front = fs.readFileSync(path.join(root, 'scripts.js'), 'utf8');
const hash = n => ethers.zeroPadValue(ethers.toBeHex(n), 32), addr = n => ethers.getAddress(ethers.zeroPadValue(ethers.toBeHex(n), 20));
const scope = { institutionRegistry: addr(1).toLowerCase(), institutionId: '9' }, certificateRegistry = addr(2), wallet = addr(3), keyHex = '87'.repeat(32), zero = ethers.ZeroHash;
const base = { studentName: 'SYNTHETIC Ada Test', studentId: 'SYNTH-0001', programme: 'Bachelor of Science (Mathematics)', degreeClass: 'Second Class Upper', completionYear: '2023', email: '', docHash: hash(10), salt: hash(11), ciphertextHash: hash(12), encryptedCid: 'synthetic-cid', certificateRegistry };
const checks = [];
async function check(name, fn) { await fn(); checks.push({ name, status: 'passed' }); }
async function main() {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'certiverf-issuance-'));
    const stores = [openPrivateRegister({ filename: path.join(temp, 'synthetic.sqlite'), keyHex }), await openPostgresStorage({ pool: new PGlite(), keyHex })];
    try {
        for (const [i, store] of stores.entries()) {
            const label = i ? 'PostgreSQL' : 'SQLite', chain = new Map(), latest = new Map();
            const certificates = { registry: async () => scope.institutionRegistry, verifyCertificate: async id => { assert.ok(chain.has(id), 'Synthetic record missing'); return { record: chain.get(id), currentlyValid: !chain.get(id).revoked }; }, latestByInstitutionAndLogicalId: async (id, logical) => latest.get(String(id) + ':' + logical) || zero };
            const service = createIssuanceService({ ethers, certificates, storage: () => store, certificateRegistry, keyHex });
            const save = async (r, n, revoked = false) => {
                r = { ...r, certificateId: hash(n) }; const c = policy.commitments(r, ethers);
                chain.set(r.certificateId, { institutionId: 9n, logicalId: c.logical, identityCommitment: c.identity, metadataCommitment: c.metadata, docHash: r.docHash, supersedes: r.supersedes || zero, issuedAt: 1n, revoked }); latest.set('9:' + c.logical, r.certificateId);
                if (i) await store.saveBundle(scope, r); else { store.save(scope, r); store.saveReference(scope, r); }
                return r;
            };
            const request = r => ({ studentName: r.studentName, studentId: r.studentId, programme: r.programme, degreeClass: r.degreeClass, completionYear: r.completionYear, credentialReference: r.credentialReference || 'AWARD-1', docHash: r.docHash, supersedes: r.supersedes || zero });
            const legacy = await save(base, 100);
            await check(label + ': legacy commitment verification is unchanged', async () => assert.ok(policy.matches(await store.verificationRecord(scope, legacy), chain.get(legacy.certificateId), ethers)));
            await check(label + ': duplicate PDF and duplicate academic credential blocked before issuance', async () => {
                await assert.rejects(service.preflight(scope, { ...request(base), studentName: 'Another Graduate', studentId: 'OTHER' }), /PDF is already/);
                await assert.rejects(service.preflight(scope, { ...request(base), docHash: hash(20) }), /student, programme and year/);
            });
            let plan;
            await check(label + ': new logical reference is stable across salt, year and case changes and scoped by institution', async () => {
                const r = { ...request(base), studentId: 'SYNTH-2', credentialReference: 'Award-2', docHash: hash(21) };
                plan = await service.preflight(scope, r);
                const repeat = await service.preflight(scope, { ...r, completionYear: '2024', credentialReference: '  AWARD-2 ' });
                assert.equal(plan.logicalId, repeat.logicalId);
                const other = await service.preflight({ ...scope, institutionId: '10' }, r); assert.notEqual(plan.logicalId, other.logicalId);
            });
            const current = await save({ ...base, ...plan, studentId: 'SYNTH-2', docHash: hash(21) }, 101);
            await check(label + ': versioned references survive encryption and enforce logical/metadata binding', async () => {
                const r = await store.verificationRecord(scope, current), c = chain.get(current.certificateId);
                for (const k of policy.extra) assert.equal(r[k], current[k]);
                assert.ok(policy.matches(r, c, ethers)); assert.ok(await service.validLogical(scope, r, c));
                assert.equal(policy.matches({ ...r, credentialReference: 'OTHER' }, c, ethers), false);
                assert.equal(policy.matches({ ...r, commitmentVersion: undefined }, c, ethers), false);
                assert.equal(await store.verificationRecord({ ...scope, institutionId: '10' }, current), null);
            });
            await check(label + ': duplicate reference blocked even if all academic fields are changed', async () => {
                await assert.rejects(service.preflight(scope, { ...request(current), studentId: 'OTHER', completionYear: '2025', docHash: hash(22) }), /award already has a record/);
            });
            let correction;
            await check(label + ': correction preserves old logical ID and permits the same PDF while still requiring revocation', async () => {
                const old = await service.correction(scope, legacy.certificateId); assert.equal(old.revoked, false);
                const same=await service.preflight(scope, { ...request(base), credentialReference: old.credentialReference, supersedes: legacy.certificateId });
                assert.equal(same.sameDocument,true);assert.equal(same.predecessorRevoked,false);
                correction = await service.preflight(scope, { ...request(base), completionYear: '2024', docHash: hash(23), credentialReference: old.credentialReference, supersedes: legacy.certificateId });
                assert.equal(correction.logicalId, chain.get(legacy.certificateId).logicalId); assert.equal(correction.predecessorRevoked, false);
                await assert.rejects(service.correction({ ...scope, institutionId: '10' }, legacy.certificateId), /another institution/);
            });
            chain.get(legacy.certificateId).revoked = true;
            const replacement = await save({ ...base, ...correction, docHash: hash(23), completionYear: '2024' }, 102);
            await check(label + ': revoked legacy predecessor accepts ABI replacement; stale predecessor rejected', async () => {
                assert.ok(await service.validLogical(scope, replacement, chain.get(replacement.certificateId)));
                assert.ok(policy.matches(await store.verificationRecord(scope, replacement), chain.get(replacement.certificateId), ethers));
                await assert.rejects(service.correction(scope, legacy.certificateId), /replacement already exists/);
                const child = await service.correction(scope, replacement.certificateId); assert.equal(child.logicalId, correction.logicalId);
            });
            await check(label + ': same-PDF metadata correction proceeds past revoked historical duplicates but blocks active copies and unrelated PDF reuse', async () => {
                const older={...base,studentName:'SYNTHETIC Historic Student',studentId:'HISTORY-1',docHash:hash(41),salt:hash(42),degreeClass:'Second Class Lower'};
                const original=await save(older,110,true);
                // Simulate an independent legacy duplicate with a fresh logical salt.
                const historical=await save({...older,salt:hash(43),degreeClass:'Second Class Upper'},111,true);
                const info=await service.correction(scope,original.certificateId);
                const r={...request(original),degreeClass:'Second Class Upper',credentialReference:info.credentialReference,supersedes:original.certificateId};
                const p=await service.preflight(scope,r);
                assert.equal(p.sameDocument,true);assert.equal(p.historicalRevokedCount,1);assert.equal(p.predecessorRevoked,true);
                assert.equal(p.logicalId,info.logicalId);assert.equal(p.supersedes,original.certificateId);
                assert.equal((await store.list(scope)).filter(x=>[original.certificateId,historical.certificateId].includes(x.certificateId)).length,2);
                const replacement=await save({...older,...p,degreeClass:'Second Class Upper',salt:hash(44)},112);
                assert.ok(await service.validLogical(scope,replacement,chain.get(replacement.certificateId)));
                assert.ok(policy.matches(await store.verificationRecord(scope,replacement),chain.get(replacement.certificateId),ethers));
                await assert.rejects(service.correction(scope,original.certificateId),/replacement already exists/);
                const duplicateActive=await save({...older,salt:hash(45)},113,false);
                const next=await service.correction(scope,replacement.certificateId);
                await assert.rejects(service.preflight(scope,{...r,supersedes:replacement.certificateId,credentialReference:next.credentialReference,docHash:hash(46)}),/Another active record/);
                chain.get(duplicateActive.certificateId).revoked=true;
                const unrelated=await save({...older,studentName:'Another Synthetic Graduate',studentId:'UNRELATED',salt:hash(47),docHash:hash(48)},114,true);
                await assert.rejects(service.preflight(scope,{...r,supersedes:replacement.certificateId,credentialReference:next.credentialReference,docHash:unrelated.docHash}),/PDF is already registered/);
                await store.saveReference(scope,{...historical,docHash:hash(99)});
                try{await assert.rejects(service.preflight(scope,{...r,supersedes:replacement.certificateId,credentialReference:next.credentialReference,docHash:hash(49)}),/saved record could not be verified/);}finally{await store.saveReference(scope,historical);}
            });
            await check(label + ': actual record-save and academic-reference functions accept legacy and new encoding, reject tampering/unknown keys', async () => {
                const token = 'a'.repeat(64), routes = {}, session = { wallet, scope, expires: Date.now() + 900000 };
                const ctx = { ethers, issuancePolicy: policy, issuanceService: service, config: { active: { certificateRegistry } }, privateCertificates: certificates, privateRegister: store, hostedStorage: i ? store : null, privateScope: async () => scope, privateSessions: new Map([[token, session]]), queueStorageSync() {}, Date, express, app: { post(url, json, handler) { routes[url] = handler; } } };
                vm.createContext(ctx);
                vm.runInContext(source.slice(source.indexOf("app.post('/api/v22/register/records'"), source.indexOf('// Stage 5D:')), ctx);
                vm.runInContext(source.slice(source.indexOf('async function academicReference('), source.indexOf("app.post('/api/v22/register/academic-grant'")), ctx);
                ctx.academicId = v => /^0x[\da-f]{64}$/i.test(v || '');
                async function call(r) {
                    const fields = ['studentName','studentId','programme','degreeClass','completionYear','email','encryptedCid','ciphertextHash','salt','docHash','certificateId','certificateRegistry', ...(r.commitmentVersion ? policy.extra : [])];
                    const body = Object.fromEntries(fields.map(k => [k, r[k]])), res = { code: 200, status(n) { this.code=n; return this; }, sendStatus(n) { this.code=n; }, json(v) { this.body=v; } };
                    await routes['/api/v22/register/records']({ body, get: () => 'Bearer ' + token }, res); return res;
                }
                assert.equal((await call(current)).code, 200);
                assert.equal((await call(replacement)).code, 200);
                assert.equal((await call({ ...replacement, completionYear: '2030' })).code, 422);
                assert.equal((await call({ ...replacement, commitmentVersion: 'unknown' })).code, 400);
                assert.ok(await ctx.academicReference(current.certificateId, scope));
                assert.ok(await ctx.academicReference(replacement.certificateId, scope));
                assert.equal(await ctx.academicReference(legacy.certificateId, scope), null);
            });
            await check(label + ': actual authenticated routes reject unauthenticated, stale scope and excess fields; never disclose salts or keys', async () => {
                const token = 'b'.repeat(64), session = { wallet, scope, expires: Date.now() + 900000 }, sessions = new Map([[token, session]]), app = express(); let allowed = true;
                mountIssuanceRoutes(app, { express, sessions, privateScope: async () => allowed ? scope : null, service: () => service, registryMatches: async () => true });
                const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
                try {
                    const url = 'http://127.0.0.1:' + server.address().port + '/api/v22/register/issuance/correction';
                    const call = (body, auth = token) => fetch(url, { method: 'POST', headers: { 'Content-Type':'application/json', Authorization: 'Bearer ' + auth }, body: JSON.stringify(body) });
                    assert.equal((await call({ certificateId: current.certificateId }, '')).status, 401);
                    assert.equal((await call({ certificateId: current.certificateId, aes256Key: 'never' })).status, 400);
                    const r = await call({ certificateId: current.certificateId }); assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store');
                    const data = await r.json(); assert.equal(data.record.salt, undefined); assert.equal(data.record.encryptedCid, undefined); assert.equal(data.record.aes256Key, undefined);
                    const pre=await fetch(url.replace('/correction','/preflight'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...request(current),supersedes:current.certificateId})});
                    assert.equal(pre.status,200);const preData=await pre.json();assert.equal(preData.sameDocument,true);assert.equal(preData.predecessorRevoked,false);
                    allowed = false; assert.equal((await call({ certificateId: current.certificateId })).status, 403);
                    allowed = true; session.expires = 0; assert.equal((await call({ certificateId: current.certificateId })).status, 401);
                } finally { await new Promise(resolve => server.close(resolve)); }
            });
        }
        await check('Automatic award key is stable for the same academic award and distinguishes different awards', async () => {
            const a=policy.automaticReference(base,ethers);
            assert.equal(a,policy.automaticReference({...base,studentId:'  '+base.studentId.toLowerCase()+'  ',programme:base.programme.toUpperCase()},ethers));
            assert.notEqual(a,policy.automaticReference({...base,programme:'Different Qualification'},ethers));
            assert.notEqual(a,policy.automaticReference({...base,completionYear:'2024'},ethers));
        });
        await check('ABI encoding removes the packed identity boundary collision', async () => {
            const a = { ...base, studentName:'AB',studentId:'C' }, b = { ...base,studentName:'A',studentId:'BC' };
            assert.equal(policy.commitments(a, ethers).identity, policy.commitments(b, ethers).identity);
            const v2 = { commitmentVersion:'abi-v2', credentialReference:'TEST', logicalId:hash(50), supersedes:zero };
            assert.notEqual(policy.commitments({ ...a,...v2 }, ethers).identity, policy.commitments({ ...b,...v2 }, ethers).identity);
        });
        await check('PDF comparison blocks recognised contradictions and marks missing fields as not checked', async () => {
            const claims = { ...base, studentName:'Ada Test SYNTHETIC', institution:'Synthetic University' }, inst = { name:'Synthetic University', acronym:'SU' };
            assert.ok(policy.pdfComparison(claims, base, inst).every(r => r.status === 'matched'));
            for (const key of ['studentName','studentId','programme','degreeClass','completionYear','institution']) {
                assert.equal(policy.pdfComparison({ ...claims, [key]:'OTHER' }, base, inst).find(r=>r.key===key).status, 'mismatch');
                assert.equal(policy.pdfComparison({ ...claims, [key]:'' }, base, inst).find(r=>r.key===key).status, 'not checked');
            }
        });
        await check('Uncertain extraction needs institution review and cannot erase a certain contradiction', async () => {
            const inst={name:'Synthetic University',acronym:'SU'};
            const r=policy.pdfComparison({...base,institution:'Synthetic University',studentId:'uncertain text',completionYear:'2031',_evidence:{uncertainFields:['studentId']}},base,inst);
            assert.equal(r.find(v=>v.key==='studentId').status,'review required');
            assert.equal(r.find(v=>v.key==='completionYear').status,'mismatch');
            assert.equal(policy.pdfReview(r).blocked,true);
            const missing=policy.pdfComparison({studentName:base.studentName,institution:'Synthetic University'},base,inst);
            const report=policy.pdfReview(missing);assert.equal(report.blocked,false);assert.equal(report.matched.length,2);assert.equal(report.unchecked.length,4);
        });
        const out = path.join(root, 'evaluation-results', 'issuance-workflow-' + Date.now()); fs.mkdirSync(out, { recursive:true }); fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(checks,null,2));
        console.log(JSON.stringify({ passed:checks.length, evidence:out, scope:'isolated synthetic application checks; no live writes' }));
    } finally { for (const store of stores) await store.close(); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
