'use strict';
const { referenceFields } = require('./issuance-policy.js');
// Optional hosted persistence. Nothing connects merely by requiring this module.
const crypto = require('node:crypto');

function connectionOptions(connectionString) {
  let url;
  try { url = new URL(connectionString); } catch { throw Error('Invalid PostgreSQL connection configuration'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || !url.pathname.slice(1))
    throw Error('Invalid PostgreSQL connection configuration');
  // pg connection-string SSL options override ssl objects. Remove those options
  // and explicitly require verified TLS; never weaken certificate validation.
  for (const name of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl', 'uselibpqcompat']) url.searchParams.delete(name);
  return { connectionString: url.toString(), ssl: { rejectUnauthorized: true },
    max: 4, connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000,
    application_name: 'certiverf', statement_timeout: 15000 };
}

async function openPostgresStorage({ connectionString = process.env.DATABASE_URL,
  keyHex = process.env.CERTIVERF_RECORD_KEY, pool: suppliedPool } = {}) {
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex || '')) throw Error('CERTIVERF_RECORD_KEY must be a 32-byte hexadecimal secret');
  const key = Buffer.from(keyHex, 'hex');
  const pool = suppliedPool || new (require('pg').Pool)(connectionOptions(connectionString));
  // Pool errors can contain connection details. Log a fixed message only.
  if (!suppliedPool) pool.on('error', () => console.error('Hosted database connection unavailable'));
  const query = (sql, params = []) => pool.query(sql, params);
  async function transaction(run) {
    if (suppliedPool?.transaction) return suppliedPool.transaction(tx => run((sql, params = []) => tx.query(sql, params)));
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await run((sql, params = []) => client.query(sql, params));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  try {
    await query(`CREATE TABLE IF NOT EXISTS cv_documents (
      kind TEXT NOT NULL, id TEXT NOT NULL, scope TEXT NOT NULL,
      iv BYTEA NOT NULL, tag BYTEA NOT NULL, ciphertext BYTEA NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1,
      created_at BIGINT GENERATED ALWAYS AS IDENTITY,
      PRIMARY KEY (kind,id))`);
    await query('CREATE INDEX IF NOT EXISTS cv_documents_scope ON cv_documents(kind,scope)');
    await query(`CREATE TABLE IF NOT EXISTS cv_academic_grants (
      hash TEXT PRIMARY KEY, certificate_id TEXT NOT NULL,
      iv BYTEA NOT NULL, tag BYTEA NOT NULL, ciphertext BYTEA NOT NULL,
      expires_at BIGINT NOT NULL)`);
    await query('CREATE TABLE IF NOT EXISTS cv_limits (id TEXT PRIMARY KEY)');
    await query("INSERT INTO cv_limits(id) VALUES('academic-grants') ON CONFLICT(id) DO NOTHING");
  } catch {
    if (!suppliedPool) await pool.end();
    throw Error('Hosted database initialisation failed');
  }
  const scopeOf = s => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(s?.institutionRegistry || '') || !/^[1-9][0-9]*$/.test(String(s?.institutionId))) throw Error('Invalid institution scope');
    return JSON.stringify([s.institutionRegistry.toLowerCase(), String(s.institutionId)]);
  };
  const certificateOf = r => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(r?.certificateRegistry || '') || !/^0x[0-9a-fA-F]{64}$/.test(r?.certificateId || '')) throw Error('Invalid certificate identity');
    return JSON.stringify([r.certificateRegistry.toLowerCase(), r.certificateId.toLowerCase()]);
  };
  function encode(kind, id, scope, data) {
    const iv = crypto.randomBytes(12), cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(JSON.stringify(['certiverf-postgres-v1', kind, id, scope])));
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), ciphertext];
  }
  function decode(row) {
    if (!row) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, row.iv);
    decipher.setAAD(Buffer.from(JSON.stringify(['certiverf-postgres-v1', row.kind, row.id, row.scope])));
    decipher.setAuthTag(row.tag);
    return JSON.parse(Buffer.concat([decipher.update(row.ciphertext), decipher.final()]).toString('utf8'));
  }
  async function put(kind, id, scope, data, { create = false, revision } = {}) {
    const values = [kind, id, scope, ...encode(kind, id, scope, data)];
    if (revision !== undefined) {
      if (!Number.isSafeInteger(revision) || revision < 1) throw Error('Invalid record revision');
      const result = await query(`UPDATE cv_documents SET iv=$4,tag=$5,ciphertext=$6,revision=revision+1
        WHERE kind=$1 AND id=$2 AND scope=$3 AND revision=$7 RETURNING id`, [...values, revision]);
      if (!result.rows.length) throw Error('Concurrent record update; refresh and retry');
      return true;
    }
    const result = await query(`INSERT INTO cv_documents(kind,id,scope,iv,tag,ciphertext)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(kind,id) ${create ? 'DO NOTHING' :
      'DO UPDATE SET iv=excluded.iv,tag=excluded.tag,ciphertext=excluded.ciphertext,revision=cv_documents.revision+1 WHERE cv_documents.scope=excluded.scope'} RETURNING id`, values);
    return result.rows.length === 1;
  }
  async function get(kind, id, scope) {
    const result = await query('SELECT * FROM cv_documents WHERE kind=$1 AND id=$2' + (scope === undefined ? '' : ' AND scope=$3'), scope === undefined ? [kind, id] : [kind, id, scope]);
    return result.rows[0] || null;
  }
  const fields = ['studentName', 'studentId', 'programme', 'degreeClass', 'completionYear', 'email'];
  function recordData(r) {
    const data = {};
    for (const field of fields) {
      const value = r[field] ?? '';
      if (typeof value !== 'string' || value.length > 1024 || (field !== 'email' && !value.trim())) throw Error('Invalid academic field');
      data[field] = value;
    }
    if (!/^\d{4}$/.test(data.completionYear)) throw Error('Invalid completion year');
    return data;
  }
  async function save(s, r) { return put('record', certificateOf(r), scopeOf(s), recordData(r), { create: true }); }
  async function saveReference(s, r) {
    const data = Object.fromEntries(referenceFields.filter(k => r[k] !== undefined).map(k => [k, r[k]]));
    if (!await put('reference', certificateOf(r), scopeOf(s), data)) throw Error('Reference belongs to another institution');
  }
  async function saveBundle(s, r) {
    const scope = scopeOf(s), id = certificateOf(r), data = recordData(r);
    const reference = Object.fromEntries(referenceFields.filter(k => r[k] !== undefined).map(k => [k, r[k]]));
    return transaction(async tx => {
      const result = await tx("INSERT INTO cv_documents(kind,id,scope,iv,tag,ciphertext) VALUES('record',$1,$2,$3,$4,$5) ON CONFLICT(kind,id) DO NOTHING RETURNING id", [id, scope, ...encode('record', id, scope, data)]);
      if (!result.rows.length) {
        const previous = await tx("SELECT scope FROM cv_documents WHERE kind='record' AND id=$1", [id]);
        if (previous.rows[0]?.scope !== scope) throw Error('Record belongs to another institution');
      }
      const linked = await tx("INSERT INTO cv_documents(kind,id,scope,iv,tag,ciphertext) VALUES('reference',$1,$2,$3,$4,$5) ON CONFLICT(kind,id) DO UPDATE SET iv=excluded.iv,tag=excluded.tag,ciphertext=excluded.ciphertext,revision=cv_documents.revision+1 WHERE cv_documents.scope=excluded.scope RETURNING id", [id, scope, ...encode('reference', id, scope, reference)]);
      if (!linked.rows.length) throw Error('Reference belongs to another institution');
      return result.rows.length === 1;
    });
  }
  async function list(s) {
    const result = await query("SELECT * FROM cv_documents WHERE kind='record' AND scope=$1 ORDER BY id", [scopeOf(s)]);
    return result.rows.map(row => { const [certificateRegistry, certificateId] = JSON.parse(row.id); return { ...decode(row), certificateRegistry, certificateId }; });
  }
  async function references() {
    const result = await query("SELECT * FROM cv_documents WHERE kind='reference' ORDER BY id");
    return result.rows.map(row => { const [institutionRegistry, institutionId] = JSON.parse(row.scope), [certificateRegistry, certificateId] = JSON.parse(row.id); return { institutionRegistry, institutionId, certificateRegistry, certificateId, ...decode(row) }; });
  }
  async function verificationRecord(s, r) {
    const id = certificateOf(r), scope = scopeOf(s);
    const record = await get('record', id, scope), ref = await get('reference', id, scope);
    return record && ref ? { ...decode(record), ...decode(ref) } : null;
  }
  async function counts(registry, certificateRegistry) {
    // Derive counts without decrypting private academic fields.
    const result = await query("SELECT id,scope FROM cv_documents WHERE kind='record'");
    const counts = new Map();
    for (const row of result.rows) {
      const [reg, institutionId] = JSON.parse(row.scope), [certReg] = JSON.parse(row.id);
      if (reg === registry.toLowerCase() && certReg === certificateRegistry.toLowerCase()) counts.set(institutionId, (counts.get(institutionId) || 0) + 1);
    }
    return [...counts].map(([institutionId, records]) => ({ institutionId, records }));
  }
  async function requestWrite(s, id, hash, data, create = false, revision) {
    if (!/^[0-9a-f]{32}$/.test(id) || !/^[0-9a-f]{64}$/.test(hash)) throw Error('Invalid request identity');
    const scope = scopeOf(s);
    if (!create) {
      const previous = await get('request', id, scope);
      if (!previous || decode(previous).hash !== hash) throw Error('Request scope or credential mismatch');
      revision ??= previous.revision;
    }
    if (!await put('request', id, scope, { hash, data }, { create, revision })) throw Error('Request already exists');
  }
  function requestDecode(row) {
    if (!row) return null;
    const [institutionRegistry, institutionId] = JSON.parse(row.scope);
    return { id: row.id, scope: { institutionRegistry, institutionId }, ...decode(row), revision: row.revision };
  }
  async function requestGet(id) { return requestDecode(await get('request', id)); }
  async function requestList(s) {
    const result = await query("SELECT * FROM cv_documents WHERE kind='request' AND scope=$1 ORDER BY created_at DESC LIMIT 200", [scopeOf(s)]);
    return result.rows.map(requestDecode);
  }
  // Inventory events and mappings use the same encrypted durable envelope.
  async function documentWrite(kind, id, data, revision) {
    if (!['inventory', 'mapping'].includes(kind) || typeof id !== 'string' || !id || id.length > 256) throw Error('Invalid durable document');
    return put(kind, id, 'global', data, { revision });
  }
  async function documentList(kind) {
    if (!['inventory', 'mapping'].includes(kind)) throw Error('Invalid durable document kind');
    const result = await query('SELECT * FROM cv_documents WHERE kind=$1 ORDER BY created_at', [kind]);
    return result.rows.map(row => ({ id: row.id, data: decode(row), revision: row.revision }));
  }
  async function issueWith(tx, hash, grant) {
    if (!/^[0-9a-f]{64}$/.test(hash) || !/^0x[0-9a-f]{64}$/.test(grant.id) || !Number.isSafeInteger(grant.expires)) throw Error('Invalid academic grant');
    scopeOf(grant.scope);
    await tx("SELECT id FROM cv_limits WHERE id='academic-grants' FOR UPDATE");
    await tx('DELETE FROM cv_academic_grants WHERE expires_at<=$1', [Date.now()]);
    const count = await tx('SELECT COUNT(*) AS count FROM cv_academic_grants');
    if (Number(count.rows[0].count) >= 1000) throw Error('Academic grant capacity reached');
    const result = await tx('INSERT INTO cv_academic_grants(hash,certificate_id,iv,tag,ciphertext,expires_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(hash) DO NOTHING RETURNING hash', [hash, grant.id, ...encode('grant', hash, grant.id, grant), grant.expires]);
    if (!result.rows.length) throw Error('Academic grant already exists');
  }
  async function grantIssue(hash, grant) { return transaction(tx => issueWith(tx, hash, grant)); }
  async function requestCollect(s, id, hash, revision, tokenHash, grant) {
    const scope = scopeOf(s);
    if (scopeOf(grant.scope) !== scope) throw Error('Academic grant scope mismatch');
    return transaction(async tx => {
      const result = await tx("SELECT * FROM cv_documents WHERE kind='request' AND id=$1 AND scope=$2 FOR UPDATE", [id, scope]);
      const row = result.rows[0], previous = row && decode(row);
      if (!row || row.revision !== revision || previous.hash !== hash || previous.data.status !== 'approved' || previous.data.certificateId !== grant.id)
        throw Error('Request changed or not approved');
      await issueWith(tx, tokenHash, grant);
      const data = { ...previous.data, status: 'token_issued' };
      await tx("UPDATE cv_documents SET iv=$3,tag=$4,ciphertext=$5,revision=revision+1 WHERE kind='request' AND id=$1 AND scope=$2", [id, scope, ...encode('request', id, scope, { hash, data })]);
      return { id, scope: s, hash, data, revision: revision+1 };
    });
  }
  async function grantConsume(hash, certificateId) {
    // One SQL statement consumes a matching, unexpired grant. Parallel requests
    // cannot both succeed, and a consumed grant cannot reappear after restart.
    const result = await query('DELETE FROM cv_academic_grants WHERE hash=$1 AND certificate_id=$2 AND expires_at>$3 RETURNING *', [hash, certificateId, Date.now()]);
    const row = result.rows[0];
    return row ? decode({ ...row, kind: 'grant', id: hash, scope: certificateId }) : null;
  }
  try {
    // Reject a changed encryption key at startup, before serving partial data.
    await put('config', 'key-check', 'global', { version: 1 }, { create: true });
    if (decode(await get('config', 'key-check')).version !== 1) throw Error('Invalid key marker');
  } catch {
    if (!suppliedPool) await pool.end();
    throw Error('Hosted database encryption key validation failed');
  }
  return { save, saveReference, saveBundle, list, references, verificationRecord, counts,
    requestWrite, requestGet, requestList, documentWrite, documentList,
    grantIssue, grantConsume, requestCollect, close: () => suppliedPool ? Promise.resolve() : pool.end() };
}
module.exports = { openPostgresStorage, connectionOptions };
