'use strict';
// Embedded PostgreSQL SQL/crypto tests. No .env, network, live DB or records.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const { openPostgresStorage, connectionOptions } = require('../postgres-storage.cjs');
const inventory = require('../storage-inventory.cjs');
const checks = [];
async function check(name, run) { await run(); checks.push({ name, status: 'passed' }); }
async function main() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'certiverf-pg-'));
  const keyHex = '73'.repeat(32), scope = { institutionRegistry: '0x'+'1'.repeat(40), institutionId: '9' };
  const other = { ...scope, institutionId: '10' };
  const record = { certificateRegistry: '0x'+'2'.repeat(40), certificateId: '0x'+'3'.repeat(64),
    studentName: 'Synthetic Graduate', studentId: 'SYNTH-0001', programme: 'Synthetic Programme',
    degreeClass: 'Synthetic Class', completionYear: '2023', email: '', encryptedCid: 'synthetic-cid',
    ciphertextHash: '0x'+'4'.repeat(64), salt: '0x'+'5'.repeat(64), docHash: '0x'+'6'.repeat(64) };
  let engine = new PGlite(directory);
  let store = await openPostgresStorage({ pool: engine, keyHex });
  try {
    await check('TLS always verifies server certificates; connection options do not echo secrets', async () => {
      const options = connectionOptions('postgresql://synthetic:synthetic@db.example.invalid/synthetic?sslmode=require');
      assert.equal(options.ssl.rejectUnauthorized, true);
      assert.equal(new URL(options.connectionString).searchParams.has('sslmode'), false);
      assert.throws(() => connectionOptions('https://invalid'), /configuration/);
    });
    await check('Academic insert, duplicate and institution isolation', async () => {
      assert.equal(await store.save(scope, record), true);
      assert.equal(await store.save(scope, record), false);
      assert.equal(await store.save(other, record), false);
      assert.equal((await store.list(scope))[0].studentName, record.studentName);
      assert.deepEqual(await store.list(other), []);
      await assert.rejects(store.save(scope, { ...record, completionYear: 'invalid' }));
    });
    await check('Encrypted references are scoped and support authenticated comparison inputs', async () => {
      await store.saveReference(scope, record);
      assert.equal((await store.verificationRecord(scope, record)).salt, record.salt);
      assert.equal(await store.verificationRecord(other, record), null);
      await assert.rejects(store.saveReference(other, record));
      assert.equal((await store.references()).length, 1);
      assert.deepEqual(await store.counts(scope.institutionRegistry, record.certificateRegistry), [{ institutionId: '9', records: 1 }]);
    });
    await check('Record-reference transaction rolls back on cross-institution reference conflict', async () => {
      const conflict = { ...record, certificateId: '0x'+'9'.repeat(64) };
      await store.saveReference(other, conflict);
      await assert.rejects(store.saveBundle(scope, conflict));
      assert.equal((await store.list(scope)).length, 1);
      assert.equal(await store.saveBundle(scope, record), false);
    });
    await check('Stored academic values are ciphertext; incorrect key fails closed', async () => {
      const rows = (await engine.query("SELECT * FROM cv_documents WHERE kind='record'")).rows;
      assert.ok(!Buffer.from(rows[0].ciphertext).includes(Buffer.from(record.studentName)));
      await assert.rejects(openPostgresStorage({ pool: engine, keyHex: '74'.repeat(32) }), /key validation/);
    });
    const requestId = '7'.repeat(32), hash = '8'.repeat(64);
    await check('Request history is encrypted, scoped and ordered', async () => {
      await store.requestWrite(scope, requestId, hash, { status: 'pending', messages: [] }, true);
      assert.equal((await store.requestGet(requestId)).data.status, 'pending');
      assert.equal((await store.requestList(scope)).length, 1);
      assert.deepEqual(await store.requestList(other), []);
      await assert.rejects(store.requestWrite(other, requestId, hash, { status: 'approved' }));
      await assert.rejects(store.requestWrite(scope, requestId, '9'.repeat(64), { status: 'approved' }));
    });
    await check('Stale request update rejected instead of overwriting newer history', async () => {
      const before = await store.requestGet(requestId);
      await store.requestWrite(scope, requestId, hash, { status: 'approved', messages: [] }, false, before.revision);
      await assert.rejects(store.requestWrite(scope, requestId, hash, { status: 'pending' }, false, before.revision), /Concurrent/);
      assert.equal((await store.requestGet(requestId)).data.status, 'approved');
    });
    await check('Inventory and mapping documents persist encrypted', async () => {
      await store.documentWrite('inventory', 'synthetic-upload', { cid: 'synthetic-cid', status: 'uploaded' });
      await store.documentWrite('mapping', 'synthetic-wallet', { code: 'SYNTH', name: 'Synthetic Institution' });
      assert.equal((await store.documentList('inventory'))[0].data.cid, 'synthetic-cid');
      await assert.rejects(store.documentList('unrecognised'));
    });
    const grantHash = 'a'.repeat(64), grant = { id: record.certificateId, scope, wallet: '0x'+'b'.repeat(40), expires: Date.now()+900000 };
    await check('Wrong certificate cannot consume an academic token', async () => {
      await store.grantIssue(grantHash, grant);
      assert.equal(await store.grantConsume(grantHash, '0x'+'c'.repeat(64)), null);
    });
    await check('Concurrent same-token submissions allow exactly one consumption', async () => {
      const results = await Promise.all([store.grantConsume(grantHash, grant.id), store.grantConsume(grantHash, grant.id)]);
      assert.equal(results.filter(Boolean).length, 1);
      assert.equal(await store.grantConsume(grantHash, grant.id), null);
    });
    await check('Expired token is rejected', async () => {
      await store.grantIssue('d'.repeat(64), { ...grant, expires: Date.now()-1000 });
      assert.equal(await store.grantConsume('d'.repeat(64), grant.id), null);
    });
    await check('Token collection atomically transitions the approved request and issues one grant', async () => {
      const row = await store.requestGet(requestId);
      row.data.certificateId = record.certificateId;
      await store.requestWrite(scope, requestId, hash, row.data, false, row.revision);
      const current = await store.requestGet(requestId);
      const results = await Promise.allSettled([
        store.requestCollect(scope, requestId, hash, current.revision, 'e'.repeat(64), grant),
        store.requestCollect(scope, requestId, hash, current.revision, 'f'.repeat(64), grant)
      ]);
      assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
      assert.equal((await store.requestGet(requestId)).data.status, 'token_issued');
    });
    await check('Failed grant creation rolls back the request transition', async () => {
      const id = '1'.repeat(32);
      await store.requestWrite(scope, id, hash, { status: 'approved', certificateId: record.certificateId }, true);
      const row = await store.requestGet(id);
      await store.grantIssue('0'.repeat(64), grant);
      await assert.rejects(store.requestCollect(scope, id, hash, row.revision, '0'.repeat(64), grant));
      assert.equal((await store.requestGet(id)).data.status, 'approved');
    });
    await check('Actual inventory module uses durable documents without writing local inventory', async () => {
      inventory.setDurableStorage(store);
      try {
        await inventory.appendInventory({ institutionCode: 'SYNTH', cid: 'synthetic-upload-2', status: 'uploaded_unconfirmed' });
        await store.documentWrite('mapping', grant.wallet, { wallet: grant.wallet, code: 'SYNTH', name: 'Synthetic Institution' });
        assert.equal((await inventory.getInstitution(grant.wallet)).code, 'SYNTH');
        assert.equal((await store.documentList('inventory')).length, 2);
      } finally { inventory.setDurableStorage(null); }
    });
    await engine.close();
    engine = new PGlite(directory);
    store = await openPostgresStorage({ pool: engine, keyHex });
    await check('Database reopen retains records, references, request state and inventories', async () => {
      assert.equal((await store.list(scope)).length, 1);
      assert.equal((await store.references()).length, 2);
      assert.equal((await store.requestGet(requestId)).data.status, 'token_issued');
      assert.equal((await store.documentList('inventory')).length, 2);
      assert.equal((await store.documentList('mapping')).length, 2);
    });
    await check('Database reopen does not resurrect consumed tokens', async () => {
      assert.equal(await store.grantConsume(grantHash, grant.id), null);
    });
  } finally { await engine.close(); }
  const result = { date: new Date().toISOString(), checks, passed: checks.length,
    scope: 'Synthetic embedded PostgreSQL (PGlite); not a Neon network/TLS test or hosted integration result',
    limitations: ['No local/private data migrated', 'Neon account and live restart tests pending', 'Embedded SQL tests do not validate live TLS'] };
  const output = path.join(__dirname, '..', 'evaluation-results', 'postgres-storage-'+Date.now());
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(result, null, 2)+'\n');
  console.log(JSON.stringify({ passed: checks.length, evidence: output }));
}
main().catch(() => { console.error('PostgreSQL synthetic evaluation failed; no connection values printed.'); process.exitCode=1; });
