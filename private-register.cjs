'use strict';
const { referenceFields } = require('./issuance-policy.js');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
function openPrivateRegister({
  filename = path.join(process.env.CERTIVERF_DATA_DIR || __dirname, 'private', 'institution-records.sqlite'),
  keyHex = process.env.CERTIVERF_RECORD_KEY } = {}) {
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex || ''))
    throw Error('CERTIVERF_RECORD_KEY must be a 32-byte hexadecimal secret');
  const key = Buffer.from(keyHex, 'hex');
  fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS certificate_records (institution_registry TEXT NOT NULL, institution_id TEXT NOT NULL, certificate_registry TEXT NOT NULL, certificate_id TEXT NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, ciphertext BLOB NOT NULL, PRIMARY KEY(certificate_registry,certificate_id)); CREATE INDEX IF NOT EXISTS institution_records_scope ON certificate_records(institution_registry,institution_id);');
  function scope(s) { if (!/^0x[0-9a-fA-F]{40}$/.test(s.institutionRegistry || '') || ! /^[1-9][0-9]*$/.test(String(s.institutionId))) throw Error('Invalid institution scope'); return [s.institutionRegistry.toLowerCase(), String(s.institutionId)]; }
  function identity(r) { if (!/^0x[0-9a-fA-F]{40}$/.test(r.certificateRegistry || '') || !/^0x[0-9a-fA-F]{64}$/.test(r.certificateId || '')) throw Error('Invalid certificate identity'); return [r.certificateRegistry.toLowerCase(), r.certificateId.toLowerCase()]; }
  const aad = (a) => Buffer.from(JSON.stringify(['certiverf-register-v1', ...a]));
  const fields = ['studentName', 'studentId', 'programme', 'degreeClass', 'completionYear', 'email'];
  db.exec('CREATE TABLE IF NOT EXISTS storage_references (institution_registry TEXT NOT NULL, institution_id TEXT NOT NULL, certificate_registry TEXT NOT NULL, certificate_id TEXT NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, ciphertext BLOB NOT NULL, PRIMARY KEY(certificate_registry,certificate_id))');
  function saveReference(s, r) {
    const a = [...scope(s), ...identity(r)];
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
    c.setAAD(Buffer.from(JSON.stringify(['certiverf-storage-v1', ...a])));
    const bytes = Buffer.concat([c.update(JSON.stringify(Object.fromEntries(referenceFields.filter(k => r[k] !== undefined).map(k => [k,r[k]]))), 'utf8'), c.final()]);
    db.prepare('INSERT INTO storage_references VALUES (?,?,?,?,?,?,?) ON CONFLICT(certificate_registry,certificate_id) DO UPDATE SET iv=excluded.iv,tag=excluded.tag,ciphertext=excluded.ciphertext WHERE institution_registry=excluded.institution_registry AND institution_id=excluded.institution_id').run(...a, iv, c.getAuthTag(), bytes);
  }
  function references() {
    return db.prepare('SELECT * FROM storage_references').all().map(r => {
      const a = [r.institution_registry, r.institution_id, r.certificate_registry, r.certificate_id];
      const d = crypto.createDecipheriv('aes-256-gcm', key, r.iv); d.setAAD(Buffer.from(JSON.stringify(['certiverf-storage-v1', ...a]))); d.setAuthTag(r.tag);
      return { institutionRegistry: a[0], institutionId: a[1], certificateRegistry: a[2], certificateId: a[3], ...JSON.parse(Buffer.concat([d.update(r.ciphertext), d.final()]).toString('utf8')) };
    });
  }
  function save(s, r) {
    const a = [...scope(s), ...identity(r)];
    const data = {};
    for (const f of fields) {
      const v = r[f] ?? '';
      if (typeof v !== 'string' || v.length > 1024)
        throw Error('Invalid metadata field: ' + f);
      data[f] = v;
    }
    for (const f of fields.slice(0, 5))
      if (!data[f].trim())
        throw Error('Missing ' + f);
    if (!/^\d{4}$/.test(data.completionYear))
      throw Error('Invalid completion year');
    const iv = crypto.randomBytes(12), cipher = crypto.createCipheriv('aes-256-gcm', key, iv); cipher.setAAD(aad(a));
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()]);
    const result = db.prepare('INSERT INTO certificate_records VALUES (?,?,?,?,?,?,?) ON CONFLICT(certificate_registry,certificate_id) DO NOTHING').run(...a, iv, cipher.getAuthTag(), ciphertext);
    return result.changes === 1;
  }
  function list(s) {
    const a = scope(s);
    return db.prepare('SELECT * FROM certificate_records WHERE institution_registry=? AND institution_id=? ORDER BY certificate_id').all(...a).map(r => {
      const d = crypto.createDecipheriv('aes-256-gcm', key, r.iv);
      d.setAAD(aad([...a, r.certificate_registry, r.certificate_id]));
      d.setAuthTag(r.tag);
      return {
        ...JSON.parse(Buffer.concat([d.update(r.ciphertext), d.final()]).toString('utf8')), certificateRegistry: r.certificate_registry, certificateId: r.certificate_id
      };
    });
  }
  function verificationRecord(s,r) {
    const a=[...scope(s),...identity(r)];
    const sql=' WHERE institution_registry=? AND institution_id=? AND certificate_registry=? AND certificate_id=?';
    const row=db.prepare('SELECT * FROM certificate_records'+sql).get(...a);
    const ref=db.prepare('SELECT * FROM storage_references'+sql).get(...a);
    if(!row||!ref)return null;
    function decode(row,associated){const d=crypto.createDecipheriv('aes-256-gcm',key,row.iv);d.setAAD(associated);d.setAuthTag(row.tag);return JSON.parse(Buffer.concat([d.update(row.ciphertext),d.final()]).toString('utf8'));}
    return {...decode(row,aad(a)),...decode(ref,Buffer.from(JSON.stringify(['certiverf-storage-v1',...a])))};
  }
  function counts(registry, certificateRegistry) {
    return db.prepare('SELECT institution_id AS institutionId, COUNT(*) AS records FROM certificate_records WHERE institution_registry=? AND certificate_registry=? GROUP BY institution_id').all(registry.toLowerCase(), certificateRegistry.toLowerCase());
  }
  db.exec('CREATE TABLE IF NOT EXISTS verification_requests (id TEXT PRIMARY KEY, registry TEXT NOT NULL, institution TEXT NOT NULL, secret_hash TEXT NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, ciphertext BLOB NOT NULL)');
  function requestWrite(s,id,hash,data,create=false){
    const a=scope(s), iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key,iv);
    c.setAAD(Buffer.from(JSON.stringify(['cv-request-v1',id,...a,hash])));
    const bytes=Buffer.concat([c.update(JSON.stringify(data),'utf8'),c.final()]);
    if(create)db.prepare('INSERT INTO verification_requests VALUES (?,?,?,?,?,?,?)').run(id,...a,hash,iv,c.getAuthTag(),bytes);
    else db.prepare('UPDATE verification_requests SET iv=?,tag=?,ciphertext=? WHERE id=? AND registry=? AND institution=? AND secret_hash=?').run(iv,c.getAuthTag(),bytes,id,...a,hash);
  }
  function requestDecode(r){if(!r)return null;const d=crypto.createDecipheriv('aes-256-gcm',key,r.iv);d.setAAD(Buffer.from(JSON.stringify(['cv-request-v1',r.id,r.registry,r.institution,r.secret_hash])));d.setAuthTag(r.tag);return {id:r.id,scope:{institutionRegistry:r.registry,institutionId:r.institution},hash:r.secret_hash,data:JSON.parse(Buffer.concat([d.update(r.ciphertext),d.final()]).toString('utf8'))};}
  function requestGet(id){return requestDecode(db.prepare('SELECT * FROM verification_requests WHERE id=?').get(id));}
  function requestList(s){return db.prepare('SELECT * FROM verification_requests WHERE registry=? AND institution=? ORDER BY rowid DESC LIMIT 200').all(...scope(s)).map(requestDecode);}
  return { save, saveReference, references, verificationRecord, list, counts, requestWrite, requestGet, requestList, close: () => db.close() };
}
module.exports = { openPrivateRegister };
