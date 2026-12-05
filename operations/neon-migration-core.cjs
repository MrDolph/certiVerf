'use strict';
const crypto=require('node:crypto');
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const canonical=value=>JSON.stringify(sort(value));
function sort(value){if(Array.isArray(value))return value.map(sort);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,sort(value[k])]));return value;}
const digest=value=>crypto.createHash('sha256').update(canonical(value)).digest('hex');
function failure(code){const error=Error(code);error.code=code;return error;}
function keyBytes(keyHex){if(!/^[0-9a-fA-F]{64}$/.test(keyHex||''))throw failure('INVALID_RECORD_KEY');return Buffer.from(keyHex,'hex');}
function decrypt(row,key,aad){try{const d=crypto.createDecipheriv('aes-256-gcm',key,row.iv);d.setAAD(Buffer.from(JSON.stringify(aad)));d.setAuthTag(row.tag);return JSON.parse(Buffer.concat([d.update(row.ciphertext),d.final()]).toString('utf8'));}catch{throw failure('ENCRYPTED_SOURCE_VALIDATION_FAILED');}}
function targetDecode(row,key){return decrypt(row,key,['certiverf-postgres-v1',row.kind,row.id,row.scope]);}
function encode(doc,key){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from(JSON.stringify(['certiverf-postgres-v1',doc.kind,doc.id,doc.scope])));const ciphertext=Buffer.concat([c.update(JSON.stringify(doc.data),'utf8'),c.final()]);return {iv,tag:c.getAuthTag(),ciphertext};}
function validScope(registry,institution){if(!/^0x[0-9a-f]{40}$/.test(registry)||!/^[1-9][0-9]*$/.test(String(institution)))throw failure('INVALID_SOURCE_SCOPE');return JSON.stringify([registry,String(institution)]);}
function validIdentity(registry,id){if(!/^0x[0-9a-f]{40}$/.test(registry)||!/^0x[0-9a-f]{64}$/.test(id))throw failure('INVALID_SOURCE_IDENTITY');return JSON.stringify([registry,id]);}
function sourceDocuments({filename,inventoryFile,institutionsFile,keyHex}){
 const key=keyBytes(keyHex),db=new DatabaseSync(filename,{readOnly:true});const docs=[],counts={record:0,reference:0,request:0,inventory:0,mapping:0},retainedLocalTables={};
 try{
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw failure('SQLITE_INTEGRITY_FAILED');
  const tables=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name));
  for(const [table,kind,domain]of [['certificate_records','record','certiverf-register-v1'],['storage_references','reference','certiverf-storage-v1']]){
   if(!tables.has(table))throw failure('REQUIRED_SOURCE_TABLE_MISSING');
   for(const row of db.prepare('SELECT * FROM '+table+' ORDER BY certificate_registry,certificate_id').all()){
    const scope=validScope(row.institution_registry,row.institution_id),id=validIdentity(row.certificate_registry,row.certificate_id);
    const data=decrypt(row,key,[domain,row.institution_registry,row.institution_id,row.certificate_registry,row.certificate_id]);
    if(kind==='record'){
     for(const f of ['studentName','studentId','programme','degreeClass','completionYear','email'])if(typeof data[f]!=='string'||data[f].length>1024||(f!=='email'&&!data[f].trim()))throw failure('INVALID_ACADEMIC_SOURCE');
     if(!/^\d{4}$/.test(data.completionYear))throw failure('INVALID_ACADEMIC_YEAR');
    }else{
     if(typeof data.encryptedCid!=='string'||!data.encryptedCid)throw failure('INVALID_STORAGE_REFERENCE');
     for(const f of ['ciphertextHash','salt','docHash'])if(!/^0x[0-9a-fA-F]{64}$/.test(data[f]||''))throw failure('INVALID_STORAGE_REFERENCE');
    }
    docs.push({kind,id,scope,data});counts[kind]++;
   }
  }
  if(tables.has('verification_requests'))for(const row of db.prepare('SELECT * FROM verification_requests ORDER BY rowid').all()){
   if(!/^[0-9a-f]{32}$/.test(row.id)||!/^[0-9a-f]{64}$/.test(row.secret_hash))throw failure('INVALID_REQUEST_IDENTITY');
   const scope=validScope(row.registry,row.institution),data=decrypt(row,key,['cv-request-v1',row.id,row.registry,row.institution,row.secret_hash]);
   if(!/^0x[0-9a-fA-F]{64}$/.test(data.certificateId||'')||!Array.isArray(data.messages))throw failure('INVALID_REQUEST_SOURCE');
   docs.push({kind:'request',id:row.id,scope,data:{hash:row.secret_hash,data}});counts.request++;
  }
  if(tables.has('holder_bindings'))retainedLocalTables.holder_bindings=db.prepare('SELECT COUNT(*) AS count FROM holder_bindings').get().count;
 }finally{db.close();}
 const inventory=fs.existsSync(inventoryFile)?fs.readFileSync(inventoryFile,'utf8').split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x)):[];
 for(const row of inventory){
  if(typeof row.recordId!=='string'||!row.recordId||typeof row.cid!=='string'||!row.cid||!['uploaded_unconfirmed','onchain_verified'].includes(row.status))throw failure('INVALID_INVENTORY_SOURCE');
  inventoryScope(row);docs.push({kind:'inventory',id:row.recordId,scope:'global',data:row});counts.inventory++;
 }
 const mappings=fs.existsSync(institutionsFile)?JSON.parse(fs.readFileSync(institutionsFile,'utf8')):[];
 if(!Array.isArray(mappings))throw failure('INVALID_MAPPING_SOURCE');
 for(const row of mappings){if(!/^0x[0-9a-fA-F]{40}$/.test(row.wallet||'')||!/^[A-Z0-9_-]{2,24}$/.test(row.code||'')||typeof row.name!=='string'||!row.name.trim())throw failure('INVALID_MAPPING_SOURCE');docs.push({kind:'mapping',id:row.wallet.toLowerCase(),scope:'global',data:row});counts.mapping++;}
 const ids=new Set();for(const doc of docs){const id=doc.kind+':'+doc.id;if(ids.has(id))throw failure('DUPLICATE_SOURCE_IDENTITY');ids.add(id);}
 return {documents:docs,counts,retainedLocalTables,sourceDigest:digest(docs)};
}
function inventoryScope(row){
 if(row.version==='2.2')return 'v22:'+validScope(row.institutionRegistry,String(row.institutionId))+':'+row.certificateRegistry;
 if(!/^[A-Z0-9_-]{2,24}$/.test(row.institutionCode||'')||!/^0x[0-9a-fA-F]{40}$/.test(row.wallet||''))throw failure('INVALID_INVENTORY_SCOPE');
 return 'v1:'+row.institutionCode+':'+row.wallet.toLowerCase();
}
function inventoryMatch(a,b){
 if(a.cid!==b.cid||inventoryScope(a)!==inventoryScope(b))return false;
 const aId=a.certificateId||a.metaHash,bId=b.certificateId||b.metaHash;
 if(aId&&bId&&aId.toLowerCase()!==bId.toLowerCase())return false;
 for(const f of ['docHash','ciphertextHash'])if(a[f]&&b[f]&&a[f].toLowerCase()!==b[f].toLowerCase())return false;
 return true;
}
const normal=value=>String(value).trim().replace(/\s+/g,' ').toLowerCase();
function planMigration(source,targetRows,keyHex){
 const key=keyBytes(keyHex),marker=targetRows.find(row=>row.kind==='config'&&row.id==='key-check');
 if(!marker)throw failure('TARGET_NOT_INITIALISED');
 try{if(targetDecode(marker,key).version!==1)throw failure('TARGET_KEY_MISMATCH');}catch{throw failure('TARGET_KEY_MISMATCH');}
 const target=new Map(targetRows.filter(row=>['record','reference','request','inventory','mapping'].includes(row.kind)).map(row=>[row.kind+':'+row.id,{...row,data:targetDecode(row,key)}]));
 const original=new Map([...target].map(([id,row])=>[id,canonical(row.data)]));
 const associations=[];let matched=0;
 for(const doc of source.documents){
  let id=doc.kind+':'+doc.id,existing=target.get(id),planned=doc;
  if(doc.kind==='inventory'){
   if(existing&&!inventoryMatch(doc.data,existing.data))throw failure('INVENTORY_IDENTITY_CONFLICT');
   if(!existing){const matches=[...target.values()].filter(row=>row.kind==='inventory'&&inventoryMatch(doc.data,row.data));if(matches.length>1)throw failure('AMBIGUOUS_INVENTORY_MATCH');existing=matches[0];}
   if(existing){
    id='inventory:'+existing.id;
    const equivalent=canonical(doc.data)===canonical(existing.data);
    if(!equivalent){
     const preferLocal=doc.data.status==='onchain_verified'&&existing.data.status!=='onchain_verified';
     const data=preferLocal?{...existing.data,...doc.data}:{...doc.data,...existing.data};data.recordId=existing.id;
     const history=[...(existing.data.localMigrationSources||[])];const previous=history.find(row=>row.sourceRecordId===doc.id);
     if(previous&&canonical(previous.data)!==canonical(doc.data))throw failure('SOURCE_INVENTORY_CHANGED_SINCE_IMPORT');
     if(!previous)history.push({sourceRecordId:doc.id,data:doc.data});data.localMigrationSources=history;
     planned={...doc,id:existing.id,data};
    }else planned={...doc,id:existing.id};
   }
  }else if(doc.kind==='mapping'){
   if(!existing&&[...target.values()].some(row=>row.kind==='mapping'&&row.data.code===doc.data.code))throw failure('MAPPING_CODE_CONFLICT');
   if(existing){
    if(existing.data.code!==doc.data.code)throw failure('MAPPING_CODE_CONFLICT');
    if(existing.data.wallet.toLowerCase()!==doc.data.wallet.toLowerCase())throw failure('MAPPING_WALLET_CONFLICT');
    if(normal(existing.data.name)!==normal(doc.data.name)){
     const history=[...(existing.data.localMigrationSources||[])],previous=history.find(row=>row.sourceId===doc.id);
     if(previous&&canonical(previous.data)!==canonical(doc.data))throw failure('SOURCE_MAPPING_CHANGED_SINCE_IMPORT');
     if(!previous)history.push({sourceId:doc.id,data:doc.data});
     planned={...doc,data:{...existing.data,localMigrationSources:history}};
    }else planned={...doc,data:existing.data};
   }
  }else if(existing&&(existing.scope!==doc.scope||canonical(existing.data)!==canonical(doc.data)))throw failure('EXISTING_PRIVATE_RECORD_CONFLICT');
  if(existing&&existing.scope!==planned.scope)throw failure('TARGET_SCOPE_CONFLICT');
  const current=target.get(id);
  if(current&&canonical(current.data)===canonical(planned.data))matched++;
  target.set(id,{...current,...planned});associations.push({sourceKind:doc.kind,sourceId:doc.id,targetId:planned.id});
 }
 const changes=[];for(const [id,doc]of target){const previous=targetRows.find(row=>row.kind+':'+row.id===id);if(!original.has(id)||original.get(id)!==canonical(doc.data))changes.push({kind:doc.kind,id:doc.id,scope:doc.scope,data:doc.data,expectedRevision:previous?.revision??null});}
 const summary={sourceCounts:source.counts,retainedLocalTables:source.retainedLocalTables,inserts:changes.filter(x=>x.expectedRevision===null).length,updates:changes.filter(x=>x.expectedRevision!==null).length,alreadyMatched:matched,associations:associations.length};
 const planDigest=digest({sourceDigest:source.sourceDigest,changes,associations});
 return {changes,associations,summary,planDigest};
}
async function readTarget(query){return (await query('SELECT * FROM cv_documents ORDER BY kind,id')).rows;}
async function applyMigration({client,source,keyHex,expectedPlan,onBackup=async()=>{}}){
 const query=(sql,args=[])=>client.query(sql,args);
 await query('BEGIN ISOLATION LEVEL SERIALIZABLE');
 try{
  const before=await readTarget(query),plan=planMigration(source,before,keyHex);
  if(plan.planDigest!==expectedPlan)throw failure('TARGET_CHANGED_REPLAN_REQUIRED');
  await onBackup(before);
  const key=keyBytes(keyHex);
  for(const doc of plan.changes){
   const encrypted=encode(doc,key);let result;
   if(doc.expectedRevision===null)result=await query('INSERT INTO cv_documents(kind,id,scope,iv,tag,ciphertext) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(kind,id) DO NOTHING RETURNING id',[doc.kind,doc.id,doc.scope,encrypted.iv,encrypted.tag,encrypted.ciphertext]);
   else result=await query('UPDATE cv_documents SET iv=$4,tag=$5,ciphertext=$6,revision=revision+1 WHERE kind=$1 AND id=$2 AND scope=$3 AND revision=$7 RETURNING id',[doc.kind,doc.id,doc.scope,encrypted.iv,encrypted.tag,encrypted.ciphertext,doc.expectedRevision]);
   if(result.rows.length!==1)throw failure('CONCURRENT_TARGET_CHANGE');
  }
  const after=await readTarget(query),verified=planMigration(source,after,keyHex);
  if(verified.changes.length)throw failure('POST_IMPORT_VERIFICATION_FAILED');
  const operation={kind:'migration',id:'local-snapshot-'+source.sourceDigest,scope:'global',data:{sourceDigest:source.sourceDigest,counts:source.counts,verifiedAssociations:plan.associations.length,at:new Date().toISOString()}};
  const encrypted=encode(operation,key);
  await query('INSERT INTO cv_documents(kind,id,scope,iv,tag,ciphertext) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(kind,id) DO NOTHING',[operation.kind,operation.id,operation.scope,encrypted.iv,encrypted.tag,encrypted.ciphertext]);
  await query('COMMIT');return {...plan.summary,verifiedAssociations:plan.associations.length,planDigest:plan.planDigest};
 }catch(error){await query('ROLLBACK');throw error;}
}
module.exports={sourceDocuments,planMigration,applyMigration,readTarget,targetDecode,encode,keyBytes,digest,canonical};
