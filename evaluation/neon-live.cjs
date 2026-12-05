'use strict';
// Synthetic live test only. Supply a test-branch connection URL over stdin,
// never as a command argument or in a committed file. Does not load .env.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const readline = require('node:readline'), assert = require('node:assert/strict');
const { Pool } = require('pg');
const { openPostgresStorage, connectionOptions } = require('../postgres-storage.cjs');
let stage = 'secure input';
async function main() {
  const expectedHost = process.argv[2];
  if (!expectedHost || !/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(expectedHost)) throw Error('Explicit synthetic branch host required');
  // PTY raw mode disables terminal echo so the credential is not reflected.
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  const connectionString = await new Promise((resolve, reject) => { input.once('line', resolve); input.once('close', () => reject(Error('No secure input received'))); });
  input.close();
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
  process.stdin.pause();
  if (new URL(connectionString).hostname !== expectedHost) throw Error('Test endpoint mismatch');
  const schema = 'cv_eval_'+Date.now()+'_'+crypto.randomBytes(3).toString('hex');
  const config = connectionOptions(connectionString);
  const createPool = (options = '') => {
    const pool = new Pool({ ...config, max: 2, options });
    pool.on('error', () => {}); return pool;
  };
  let pool = createPool();
  let tlsObservation;
  const checks = [], keyHex = crypto.createHash('sha256').update('CertiVerf synthetic evaluation key; NEVER use for private records').digest('hex');
  const scope = { institutionRegistry: '0x'+'1'.repeat(40), institutionId: '9' };
  const record = { certificateRegistry: '0x'+'2'.repeat(40), certificateId: '0x'+'3'.repeat(64),
    studentName: 'Synthetic Graduate', studentId: 'SYNTH-LIVE-1', programme: 'Synthetic Programme', degreeClass: 'Synthetic Class', completionYear: '2023', email: '',
    encryptedCid: 'synthetic-reference-not-an-IPFS-upload', ciphertextHash: '0x'+'4'.repeat(64), salt: '0x'+'5'.repeat(64), docHash: '0x'+'6'.repeat(64) };
  async function check(name, run) { stage=name; await run(); checks.push({ name, status: 'passed' }); }
  try {
    await check('Real PostgreSQL connection uses encrypted, certificate-verified TLS', async () => {
      const client = await pool.connect();
      try {
        tlsObservation={ tlsSocketEncrypted: client.connection.stream.encrypted === true,
          tlsCertificateAuthorized: client.connection.stream.authorized === true,
          postgresBackendReportsSsl: (await client.query('SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()')).rows[0]?.ssl === true };
        assert.equal(client.connection.stream.encrypted, true);
        assert.equal(client.connection.stream.authorized, true);
        // pg_stat_ssl describes the proxy-to-Postgres leg, not this client's
        // verified TLS socket. Preserve that observation without conflating them.
      } finally { client.release(); }
    });
    if (process.argv[3] === '--connection-only') {
      const result={ date: new Date().toISOString(), passed: checks.length, checks, tlsObservation,
        scope: 'Live Neon pooled connection: verified client TLS and read-only SQL only; no schema or record writes',
        limitations: ['Not a pooled CRUD test or Render restart test'] };
      const output=path.join(__dirname, '..', 'evaluation-results', 'neon-pool-'+Date.now());
      fs.mkdirSync(output,{recursive:true}); fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(result,null,2)+'\n');
      console.log(JSON.stringify({passed:checks.length,evidence:output})); return;
    }
    // Random controlled identifier, not user input. Preserve the schema as evidence.
    stage='isolated schema creation'; await pool.query('CREATE SCHEMA '+schema);
    await pool.end(); pool = createPool('-c search_path='+schema);
    stage='application schema initialisation'; let store = await openPostgresStorage({ pool, keyHex });
    await check('Application saves encrypted academic record and IPFS reference atomically', async () => {
      assert.equal(await store.saveBundle(scope, record), true);
      assert.equal((await store.verificationRecord(scope, record)).studentId, record.studentId);
    });
    await check('Wrong institution and wrong encryption key fail closed', async () => {
      assert.deepEqual(await store.list({ ...scope, institutionId: '10' }), []);
      await assert.rejects(openPostgresStorage({ pool, keyHex: '7'.repeat(64) }));
    });
    const id = '8'.repeat(32), hash = '9'.repeat(64), tokenHash = 'a'.repeat(64);
    const grant = { id: record.certificateId, scope, wallet: '0x'+'b'.repeat(40), expires: Date.now()+900000 };
    await check('Persistent request approval and token collection transaction', async () => {
      await store.requestWrite(scope, id, hash, { status: 'approved', certificateId: record.certificateId, messages: [] }, true);
      const request = await store.requestGet(id);
      await store.requestCollect(scope, id, hash, request.revision, tokenHash, grant);
      assert.equal((await store.requestGet(id)).data.status, 'token_issued');
    });
    await check('Real concurrent connections consume a single-use token exactly once', async () => {
      const results = await Promise.all([store.grantConsume(tokenHash, grant.id), store.grantConsume(tokenHash, grant.id)]);
      assert.equal(results.filter(Boolean).length, 1);
    });
    await check('Inventory and mapping documents saved durably', async () => {
      await store.documentWrite('inventory', 'synthetic-upload', { cid: 'synthetic-reference', status: 'uploaded_unconfirmed' });
      await store.documentWrite('mapping', grant.wallet, { code: 'SYNTH', name: 'Synthetic Institution', wallet: grant.wallet });
      assert.equal((await store.documentList('inventory')).length, 1);
    });
    await pool.end(); pool=createPool('-c search_path='+schema);
    store=await openPostgresStorage({ pool, keyHex });
    await check('New connections recover records, requests and inventories; consumed token remains unusable', async () => {
      assert.equal((await store.list(scope)).length, 1);
      assert.equal((await store.references()).length, 1);
      assert.equal((await store.requestGet(id)).data.status, 'token_issued');
      assert.equal((await store.documentList('inventory')).length, 1);
      assert.equal((await store.documentList('mapping')).length, 1);
      assert.equal(await store.grantConsume(tokenHash, grant.id), null);
    });
    const result = { date: new Date().toISOString(), passed: checks.length, checks, schema, tlsObservation,
      scope: 'Live Neon isolated test branch; synthetic data; actual pg driver and storage module; connection reopened, not a Render restart',
      limitations: ['No private data migrated', 'Production branch untouched', 'No Render deployment or restart experiment', 'No live blockchain transactions'] };
    const output=path.join(__dirname, '..', 'evaluation-results', 'neon-live-'+Date.now());
    fs.mkdirSync(output, { recursive: true }); fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify({ passed: checks.length, evidence: output, schema }));
  } finally { await pool.end(); }
}
main().catch(error => { console.error(JSON.stringify({ status: 'failed', stage,
  code: /^[A-Z0-9_]{1,40}$/.test(error.code || '') ? error.code : 'WITHHELD',
  credentialsPrinted: false })); process.exitCode=1; });
