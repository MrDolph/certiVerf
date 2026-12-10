'use strict';
// Actual server route bodies with synthetic blockchain responses and embedded SQL.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const crypto = require('node:crypto'), vm = require('node:vm'), assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const { openPostgresStorage } = require('../postgres-storage.cjs');
const source = fs.readFileSync(path.join(__dirname, '..', 'server.cjs'), 'utf8');
async function main() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'certiverf-pg-routes-'));
  const keyHex = '91'.repeat(32), id = '0x'+'1'.repeat(64), wallet = '0x'+'2'.repeat(40);
  const scope = { institutionRegistry: '0x'+'3'.repeat(40), institutionId: '9' };
  const record = { studentName: 'Synthetic Graduate', studentId: 'SYNTH-1', programme: 'Synthetic Programme', degreeClass: 'Synthetic Class', completionYear: '2023' };
  let engine = new PGlite(directory), store = await openPostgresStorage({ pool: engine, keyHex });
  const routes = {}, checks = [], sessionToken = '4'.repeat(64);
  const context = { crypto, Date, console, Map, privateRegister: store, hostedStorage: store,
    privateSessions: new Map([[sessionToken, { wallet, scope, expires: Date.now()+900000 }]]),
    privateScope: async address => address === wallet ? scope : null,
    academicReference: async certificateId => certificateId === id ? record : null,
    academicBlockReason: async () => 'Synthetic unavailable',
    privateRegistry: { getInstitution: async () => ({ name: 'Synthetic University', acronym: 'SU', currentWallet: wallet }) },
    privateCertificates: { verifyCertificate: async () => ({ currentlyValid: true, record: { institutionId: 9n, issuedAt: 1n, revoked: false } }) },
    config: { active: { institutionRegistry: scope.institutionRegistry } },
    academicId: value => /^0x[0-9a-f]{64}$/.test(value),
    academicFields: [...Object.keys(record), 'institution'],
    academicNormalize: value => value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase(),
    express: { json: () => () => {} }, app: { use: () => {}, post: (url, middleware, handler) => { routes[url] = handler; } } };
  vm.createContext(context);
  const load = (start, end) => { const a=source.indexOf(start), b=source.indexOf(end,a); if(a<0||b<=a)throw Error('Route source anchors missing'); return vm.runInContext(source.slice(a,b),context); };
  load('const academicGrants=new Map();', "app.use(['/api/v22/register/academic-grant'");
  load("app.post('/api/v22/academic-compare'", '// Stage 7B.4.1C.2:');
  load('const cvReqHash=', "app.use('/api',");
  async function call(url, body, token) {
    const response = { statusCode: 200, status(n) { this.statusCode=n; return this; }, sendStatus(n) { this.statusCode=n; return this; }, json(data) { this.body=data; return this; } };
    await routes[url]({ body, get: () => token ? 'Bearer '+token : '' }, response);
    return response;
  }
  async function check(name, run) { await run(); checks.push({ name, status: 'passed' }); }
  let request, collected;
  try {
    await check('Explicit PostgreSQL selection never opens SQLite or falls back on initialisation failure', async () => {
      let sqliteOpens=0, configured=0;
      const startup={ process: { env: { CERTIVERF_STORAGE_BACKEND: 'postgres' } },
        setDurableStorage: () => { configured++; }, require: name => name === './private-register.cjs'
          ? { openPrivateRegister: () => { sqliteOpens++; } }
          : { openPostgresStorage: async () => { throw Error('Synthetic connection failure'); } } };
      vm.createContext(startup);
      const setup=source.slice(source.indexOf("const { openPrivateRegister }"), source.indexOf('const privateRegistry ='));
      vm.runInContext(setup, startup);
      await assert.rejects(vm.runInContext('storageReady', startup));
      assert.equal(sqliteOpens,0); assert.equal(configured,0);
    });
    await check('Actual startup waits for database readiness and refuses to listen after failure', async () => {
      let resolveReady, calls=0;
      const startup={ storageReady: new Promise(resolve => { resolveReady=resolve; }), queueStorageSync: () => {},
        setInterval: () => ({ unref() {} }), app: { listen: () => { calls++; } },
        PORT: 8085, process: { env: {} }, console: { error() {}, log() {} } };
      vm.createContext(startup);
      const launch=source.slice(source.lastIndexOf('storageReady.then('));
      vm.runInContext(launch,startup); assert.equal(calls,0);
      resolveReady(); await startup.storageReady; await Promise.resolve(); assert.equal(calls,1);
      startup.storageReady=Promise.reject(Error('Synthetic failure')); calls=0;
      await vm.runInContext(launch,startup); assert.equal(calls,0); assert.equal(startup.process.exitCode,1);
    });
    await check('Actual create route awaits persistent request write', async () => {
      const result = await call('/api/v22/requests/create', { certificateId: id, organisation: 'Synthetic Employer', email: 'synthetic@example.invalid', purpose: 'Synthetic evaluation', consent: true });
      assert.equal(result.statusCode, 200); request=result.body;
      assert.equal((await store.requestGet(request.id)).data.status, 'pending');
    });
    await check('Incorrect tracking credential rejected by actual route', async () => {
      assert.equal((await call('/api/v22/requests/access', { id: request.id, action: 'view' }, '5'.repeat(64))).statusCode, 403);
    });
    await check('Actual institution routes list and approve persisted request', async () => {
      const inbox = await call('/api/v22/register/requests', { action: 'list' }, sessionToken);
      assert.equal(inbox.body.requests.length, 1);
      const result = await call('/api/v22/register/requests', { id: request.id, action: 'approve' }, sessionToken);
      assert.equal(result.body.status, 'approved');
    });
    await check('Actual collect route persists request and token atomically', async () => {
      const result = await call('/api/v22/requests/access', { id: request.id, action: 'collect' }, request.secret);
      assert.equal(result.statusCode, 200); assert.equal(result.body.status, 'token_issued'); collected=result.body.token;
      assert.equal((await call('/api/v22/requests/access', { id: request.id, action: 'collect' }, request.secret)).statusCode, 409);
    });
    await check('Actual compare route returns edited-year mismatch and rejects replay', async () => {
      const result = await call('/api/v22/academic-compare', { certificateId: id, claims: { ...record, institution: 'SU', completionYear: '2022' } }, collected);
      assert.equal(result.statusCode, 200); assert.equal(result.body.fields.completionYear, 'mismatch'); assert.equal(result.body.outcome, 'mismatch');
      assert.equal((await call('/api/v22/academic-compare', { certificateId: id, claims: record }, collected)).statusCode, 403);
    });
    await engine.close(); engine=new PGlite(directory); store=await openPostgresStorage({ pool: engine, keyHex });
    context.privateRegister=store; context.hostedStorage=store;
    await check('Actual routes retain tracking history and replay rejection after database reopen', async () => {
      assert.equal((await call('/api/v22/requests/access', { id: request.id, action: 'view' }, request.secret)).body.status, 'token_issued');
      assert.equal((await call('/api/v22/academic-compare', { certificateId: id, claims: record }, collected)).statusCode, 403);
    });
    await check('Hosted storage failure returns generic 503 without academic success', async () => {
      context.hostedStorage={ grantConsume: async () => { throw Error('synthetic database failure'); } };
      const result=await call('/api/v22/academic-compare', { certificateId: id, claims: record }, collected);
      assert.equal(result.statusCode, 503); assert.equal(result.body.outcome, undefined);
    });
  } finally { await engine.close(); }
  const result={ date: new Date().toISOString(), passed: checks.length, checks,
    scope: 'Actual server handler bodies; synthetic blockchain/authentication responses and embedded PostgreSQL; no live RPC or HTTP deployment',
    limitations: ['Not a live Neon TLS test', 'Not a Render restart test', 'No private records transferred'] };
  const output=path.join(__dirname, '..', 'evaluation-results', 'postgres-routes-'+Date.now());
  fs.mkdirSync(output, { recursive: true }); fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({ passed: checks.length, evidence: output }));
}
main().catch(() => { console.error('Synthetic PostgreSQL route evaluation failed; no credentials printed.'); process.exitCode=1; });
