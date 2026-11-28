'use strict';
const {DatabaseSync}=require('node:sqlite');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
function openPrivateRegister({filename=path.join(__dirname,'private','institution-records.sqlite'),keyHex=process.env.CERTIVERF_RECORD_KEY}={}) {
  if(!/^[0-9a-fA-F]{64}$/.test(keyHex||'')) throw Error('CERTIVERF_RECORD_KEY must be a 32-byte hexadecimal secret');
  const key=Buffer.from(keyHex,'hex');
  fs.mkdirSync(path.dirname(filename),{recursive:true,mode:0o700});
  const db=new DatabaseSync(filename);
  db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS certificate_records (institution_registry TEXT NOT NULL, institution_id TEXT NOT NULL, certificate_registry TEXT NOT NULL, certificate_id TEXT NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, ciphertext BLOB NOT NULL, PRIMARY KEY(certificate_registry,certificate_id)); CREATE INDEX IF NOT EXISTS institution_records_scope ON certificate_records(institution_registry,institution_id);');
  function scope(s){if(!/^0x[0-9a-fA-F]{40}$/.test(s.institutionRegistry||'')||! /^[1-9][0-9]*$/.test(String(s.institutionId)))throw Error('Invalid institution scope');return [s.institutionRegistry.toLowerCase(),String(s.institutionId)];}
  function identity(r){if(!/^0x[0-9a-fA-F]{40}$/.test(r.certificateRegistry||'')||!/^0x[0-9a-fA-F]{64}$/.test(r.certificateId||''))throw Error('Invalid certificate identity');return [r.certificateRegistry.toLowerCase(),r.certificateId.toLowerCase()];}
  const aad=(a)=>Buffer.from(JSON.stringify(['certiverf-register-v1',...a]));
  const fields=['studentName','studentId','programme','degreeClass','completionYear','email'];
  function save(s,r){const a=[...scope(s),...identity(r)];const data={};for(const f of fields){const v=r[f]??'';if(typeof v!=='string'||v.length>1024)throw Error('Invalid metadata field: '+f);data[f]=v;}for(const f of fields.slice(0,5))if(!data[f].trim())throw Error('Missing '+f);if(!/^\d{4}$/.test(data.completionYear))throw Error('Invalid completion year');const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(aad(a));const ciphertext=Buffer.concat([cipher.update(JSON.stringify(data),'utf8'),cipher.final()]);const result=db.prepare('INSERT INTO certificate_records VALUES (?,?,?,?,?,?,?) ON CONFLICT(certificate_registry,certificate_id) DO NOTHING').run(...a,iv,cipher.getAuthTag(),ciphertext);return result.changes===1;}
  function list(s){const a=scope(s);return db.prepare('SELECT * FROM certificate_records WHERE institution_registry=? AND institution_id=? ORDER BY certificate_id').all(...a).map(r=>{const d=crypto.createDecipheriv('aes-256-gcm',key,r.iv);d.setAAD(aad([...a,r.certificate_registry,r.certificate_id]));d.setAuthTag(r.tag);return {...JSON.parse(Buffer.concat([d.update(r.ciphertext),d.final()]).toString('utf8')),certificateRegistry:r.certificate_registry,certificateId:r.certificate_id};});}
  return {save,list,close:()=>db.close()};
}
module.exports={openPrivateRegister};
