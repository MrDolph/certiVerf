'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');const {PGlite}=require('@electric-sql/pglite');
const {openPrivateRegister}=require('../private-register.cjs');const {openPostgresStorage}=require('../postgres-storage.cjs');
const core=require('../operations/neon-migration-core.cjs');
let stage='synthetic setup';
async function main(){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'certiverf-migration-')),filename=path.join(folder,'source.sqlite');
 const keyHex='83'.repeat(32),scope={institutionRegistry:'0x'+'1'.repeat(40),institutionId:'9'},record={certificateRegistry:'0x'+'2'.repeat(40),certificateId:'0x'+'3'.repeat(64),studentName:'Synthetic Graduate',studentId:'SYNTH-1',programme:'Synthetic Programme',degreeClass:'Synthetic Class',completionYear:'2023',email:'',encryptedCid:'synthetic-cid',ciphertextHash:'0x'+'4'.repeat(64),salt:'0x'+'5'.repeat(64),docHash:'0x'+'6'.repeat(64)};
 const id='7'.repeat(32),hash='8'.repeat(64),wallet='0x'+'9'.repeat(40);
 const register=openPrivateRegister({filename,keyHex});register.save(scope,record);register.saveReference(scope,record);register.requestWrite(scope,id,hash,{certificateId:record.certificateId,status:'approved',createdAt:1,messages:[{from:'Employer',text:'Synthetic enquiry'}]},true);register.close();
 const db=new DatabaseSync(filename);db.exec('CREATE TABLE holder_bindings (id TEXT); INSERT INTO holder_bindings VALUES (\'synthetic obsolete binding\')');db.close();
 const sourceInventory={version:'2.2',recordId:'local-upload',institutionRegistry:scope.institutionRegistry,institutionId:scope.institutionId,certificateRegistry:record.certificateRegistry,cid:record.encryptedCid,ciphertextHash:record.ciphertextHash,status:'uploaded_unconfirmed',originalFileName:'synthetic-original.pdf',size:123};
 const inventoryFile=path.join(folder,'inventory.jsonl'),institutionsFile=path.join(folder,'institutions.json');fs.writeFileSync(inventoryFile,JSON.stringify(sourceInventory)+'\n');fs.writeFileSync(institutionsFile,JSON.stringify([{wallet,code:'SYNTH',name:'Synthetic University'}]));
 const options={filename,inventoryFile,institutionsFile,keyHex},source=core.sourceDocuments(options),sourceHash=crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
 const live=process.argv[2]==='--live';let engine,schema;
 if(live){
  const expectedHost=process.argv[3];if(!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(expectedHost||''))throw Error('Explicit test endpoint required');
  if(process.stdin.isTTY)process.stdin.setRawMode(true);const input=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  const url=await new Promise((resolve,reject)=>{input.once('line',resolve);input.once('close',()=>reject(Error('Secure input missing')));});input.close();if(process.stdin.isTTY)process.stdin.setRawMode(false);process.stdin.pause();
  if(new URL(url).hostname!==expectedHost)throw Error('Synthetic branch target mismatch');
  const {Pool}=require('pg'),{connectionOptions}=require('../postgres-storage.cjs');const config=connectionOptions(url);
  schema='cv_migration_eval_'+Date.now();const setup=new Pool(config);setup.on('error',()=>{});
  try{await setup.query('CREATE SCHEMA '+schema);}finally{await setup.end();}
  engine=new Pool({...config,max:1,options:'-c search_path='+schema});engine.on('error',()=>{});engine.close=()=>engine.end();
 }else engine=new PGlite();
 const store=await openPostgresStorage({pool:engine,keyHex}),checks=[];
 const query=(sql,args)=>engine.query(sql,args),rows=()=>core.readTarget(query);
 async function check(name,run){stage=name;await run();checks.push({name,status:'passed'});}
 try{
  await store.documentWrite('inventory','remote-upload',{...sourceInventory,recordId:'remote-upload',status:'onchain_verified',certificateId:record.certificateId});
  await store.documentWrite('mapping',wallet,{wallet,code:'SYNTH',name:'Synthetic University'});
  await check('Read-only SQLite export decrypts records/references/requests and archives obsolete bindings without migration',async()=>{
   assert.deepEqual(source.counts,{record:1,reference:1,request:1,inventory:1,mapping:1});assert.equal(source.retainedLocalTables.holder_bindings,1);assert.ok(!source.documents.some(x=>x.kind==='holder_bindings'));
  });
  await check('Wrong source key fails without exporting record values',async()=>{assert.throws(()=>core.sourceDocuments({...options,keyHex:'84'.repeat(32)}),/ENCRYPTED_SOURCE_VALIDATION_FAILED/);});
  await check('Wrong target key fails before any write',async()=>{const targetRows=await rows();assert.throws(()=>core.planMigration(source,targetRows,'84'.repeat(32)),/TARGET_KEY_MISMATCH/);});
  await check('Dry run leaves target unchanged and plans private inserts plus safe inventory merge',async()=>{
   const before=core.digest(await rows()),plan=core.planMigration(source,await rows(),keyHex);assert.equal(plan.summary.inserts,3);assert.equal(plan.summary.updates,1);assert.equal(plan.summary.alreadyMatched,1);assert.equal(core.digest(await rows()),before);
  });
  await check('Display-name variants preserve canonical mapping and encrypted local history without duplicate identity',async()=>{
   const target=await rows(),index=target.findIndex(row=>row.kind==='mapping'),row=target[index],doc={kind:row.kind,id:row.id,scope:row.scope,data:{wallet,code:'SYNTH',name:'Canonical Synthetic University'}};
   target[index]={...row,...core.encode(doc,core.keyBytes(keyHex))};
   const plan=core.planMigration(source,target,keyHex),change=plan.changes.find(x=>x.kind==='mapping');assert.equal(change.data.name,'Canonical Synthetic University');assert.equal(change.data.localMigrationSources[0].data.name,'Synthetic University');assert.equal(change.id,wallet);
  });
  await check('Mapping wallet/code authority conflicts remain blocked',async()=>{
   const target=await rows(),index=target.findIndex(row=>row.kind==='mapping'),row=target[index];
   const doc={kind:row.kind,id:row.id,scope:row.scope,data:{wallet,code:'OTHER',name:'Synthetic University'}};target[index]={...row,...core.encode(doc,core.keyBytes(keyHex))};assert.throws(()=>core.planMigration(source,target,keyHex),/MAPPING_CODE_CONFLICT/);
  });
  await check('Existing private scope/content conflict is rejected instead of overwritten',async()=>{
   const doc={...source.documents.find(x=>x.kind==='record'),scope:JSON.stringify([scope.institutionRegistry,'10'])};const encrypted=core.encode(doc,core.keyBytes(keyHex)),targetRows=await rows();assert.throws(()=>core.planMigration(source,[...targetRows,{...doc,...encrypted,revision:1}],keyHex),/EXISTING_PRIVATE_RECORD_CONFLICT/);
  });
  await check('A changed target requires a fresh reviewed plan',async()=>{
   const before=core.digest(await rows());await assert.rejects(core.applyMigration({client:engine,source,keyHex,expectedPlan:'0'.repeat(64)}),/TARGET_CHANGED_REPLAN_REQUIRED/);assert.equal(core.digest(await rows()),before);
  });
  await check('A partial import failure rolls back all inserted and updated rows',async()=>{
   const before=core.digest(await rows()),plan=core.planMigration(source,await rows(),keyHex);let inserts=0;
   const client={query:async(sql,args)=>{if(sql.startsWith('INSERT INTO cv_documents')&&++inserts===2)throw Error('Synthetic import failure');return engine.query(sql,args);}};
   await assert.rejects(core.applyMigration({client,source,keyHex,expectedPlan:plan.planDigest}),/Synthetic import failure/);assert.equal(core.digest(await rows()),before);
  });
  await check('Import verifies every source association in one transaction and backs up only ciphertext',async()=>{
   const plan=core.planMigration(source,await rows(),keyHex);let backedUp=false;
   const result=await core.applyMigration({client:engine,source,keyHex,expectedPlan:plan.planDigest,onBackup:async before=>{backedUp=true;assert.ok(before.every(row=>row.data===undefined));}});
   assert.ok(backedUp);assert.equal(result.verifiedAssociations,5);assert.equal(core.planMigration(source,await rows(),keyHex).changes.length,0);
  });
  await check('Migrated ciphertext works with actual application storage and preserves tracking identity/history',async()=>{
   assert.equal((await store.verificationRecord(scope,record)).studentName,record.studentName);const request=await store.requestGet(id);assert.equal(request.hash,hash);assert.equal(request.data.messages[0].text,'Synthetic enquiry');assert.deepEqual(await store.list({...scope,institutionId:'10'}),[]);
  });
  await check('Inventory merge keeps verified status, original local metadata and one remote record identity',async()=>{
   const inventory=await store.documentList('inventory');assert.equal(inventory.length,1);assert.equal(inventory[0].id,'remote-upload');assert.equal(inventory[0].data.status,'onchain_verified');assert.equal(inventory[0].data.localMigrationSources[0].data.originalFileName,'synthetic-original.pdf');
  });
  await check('Repeat import is idempotent and does not duplicate records or reactivate old tokens',async()=>{
   const plan=core.planMigration(source,await rows(),keyHex);assert.equal(plan.changes.length,0);const result=await core.applyMigration({client:engine,source,keyHex,expectedPlan:plan.planDigest});assert.equal(result.inserts,0);assert.equal(result.updates,0);assert.equal(Number((await engine.query('SELECT COUNT(*) AS count FROM cv_academic_grants')).rows[0].count),0);
  });
  await check('Local SQLite bytes and obsolete binding remain intact',async()=>{
   assert.equal(crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex'),sourceHash);const sourceDb=new DatabaseSync(filename,{readOnly:true});try{assert.equal(sourceDb.prepare('SELECT COUNT(*) AS count FROM holder_bindings').get().count,1);}finally{sourceDb.close();}
  });
 }finally{await engine.close();}
 const result={date:new Date().toISOString(),passed:checks.length,checks,schema,scope:live?'Synthetic SQLite-to-live-Neon migration on isolated test branch/schema; no private data or production changes':'Synthetic SQLite-to-embedded-PostgreSQL migration; no private records, live DB or blockchain touched'};const output=path.join(__dirname,'..','evaluation-results',(live?'neon-migration-live-':'neon-migration-')+Date.now());fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:checks.length,evidence:output}));
}
main().catch(error=>{console.error(JSON.stringify({status:'failed',stage,code:/^[A-Z0-9_]{1,60}$/.test(error.code||'')?error.code:'WITHHELD',privateValuesPrinted:false}));process.exitCode=1;});
