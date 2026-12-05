'use strict';
// Operator-only migration. Never served by the HTTP application.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),readline=require('node:readline');
const {DatabaseSync,backup}=require('node:sqlite');
const {Pool}=require('pg');
const {connectionOptions}=require('../postgres-storage.cjs');
const core=require('./neon-migration-core.cjs');
const root=path.resolve(__dirname,'..');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function configuration(){return require('dotenv').parse(fs.readFileSync(path.join(root,'.env')));}
function sourcePaths(env){const base=path.resolve(root,env.CERTIVERF_DATA_DIR||'.');return {filename:path.join(base,'private','institution-records.sqlite'),inventoryFile:path.resolve(root,env.CERTIVERF_INVENTORY_FILE||path.join(base,'private','inventory.jsonl')),institutionsFile:path.resolve(root,env.CERTIVERF_INSTITUTIONS_FILE||path.join(base,'private','institutions.json'))};}
async function snapshot(env){
 const source=sourcePaths(env),folder=path.join(root,'.local-archive','neon-migration-'+Date.now());
 fs.mkdirSync(folder,{recursive:true,mode:0o700});
 const db=new DatabaseSync(source.filename,{readOnly:true});
 try{await backup(db,path.join(folder,'source.sqlite'));}finally{db.close();}
 const files=[{name:'source.sqlite',sha256:hash(path.join(folder,'source.sqlite'))}];
 for(const [key,name]of [['inventoryFile','inventory.jsonl'],['institutionsFile','institutions.json']]){
  if(!fs.existsSync(source[key]))continue;
  const before=hash(source[key]);fs.copyFileSync(source[key],path.join(folder,name),fs.constants.COPYFILE_EXCL);
  if(hash(source[key])!==before||hash(path.join(folder,name))!==before)throw Error('Source changed during snapshot');
  files.push({name,sha256:before});
 }
 const exportData=core.sourceDocuments({filename:path.join(folder,'source.sqlite'),inventoryFile:path.join(folder,'inventory.jsonl'),institutionsFile:path.join(folder,'institutions.json'),keyHex:env.CERTIVERF_RECORD_KEY});
 const manifest={date:new Date().toISOString(),files,sourceDigest:exportData.sourceDigest,counts:exportData.counts,retainedLocalTables:exportData.retainedLocalTables};
 fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log(JSON.stringify({snapshot:folder,counts:manifest.counts,retainedLocalTables:manifest.retainedLocalTables,verifiedBackupFiles:files.length}));
}
function loadSnapshot(folder,keyHex){
 folder=path.resolve(folder);const archive=path.join(root,'.local-archive');
 if(!folder.startsWith(archive+path.sep))throw Error('Snapshot must be in private archive');
 const manifest=JSON.parse(fs.readFileSync(path.join(folder,'manifest.json'),'utf8'));
 for(const entry of manifest.files){if(!['source.sqlite','inventory.jsonl','institutions.json'].includes(entry.name)||hash(path.join(folder,entry.name))!==entry.sha256)throw Error('Snapshot verification failed');}
 const source=core.sourceDocuments({filename:path.join(folder,'source.sqlite'),inventoryFile:path.join(folder,'inventory.jsonl'),institutionsFile:path.join(folder,'institutions.json'),keyHex});
 if(source.sourceDigest!==manifest.sourceDigest)throw Error('Snapshot data verification failed');
 return source;
}
async function secretInput(){
 if(process.stdin.isTTY)process.stdin.setRawMode(true);
 const input=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
 const value=await new Promise((resolve,reject)=>{input.once('line',resolve);input.once('close',()=>reject(Error('No secure input')));});
 input.close();if(process.stdin.isTTY)process.stdin.setRawMode(false);process.stdin.pause();return value;
}
async function main(){
 const [mode,folderArg,expectedHost,planArg]=process.argv.slice(2),env=configuration();
 if(mode==='snapshot')return snapshot(env);
 if(!['dry-run','apply','verify'].includes(mode)||!folderArg||!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(expectedHost||''))throw Error('Invalid migration mode or target');
 const folder=path.resolve(folderArg),source=loadSnapshot(folder,env.CERTIVERF_RECORD_KEY);
 const url=await secretInput();if(new URL(url).hostname!==expectedHost||new URL(url).pathname!=='/certiverf')throw Error('Target mismatch');
 const pool=new Pool(connectionOptions(url));pool.on('error',()=>{});const client=await pool.connect();
 let report;
 try{
  if(mode==='apply'){
   if(!/^[0-9a-f]{64}$/.test(planArg||''))throw Error('Reviewed plan digest required');
   report=await core.applyMigration({client,source,keyHex:env.CERTIVERF_RECORD_KEY,expectedPlan:planArg,onBackup:async rows=>{
    const data=rows.map(row=>({...row,iv:Buffer.from(row.iv).toString('base64'),tag:Buffer.from(row.tag).toString('base64'),ciphertext:Buffer.from(row.ciphertext).toString('base64')}));
    const file=path.join(folder,'target-before-apply-'+Date.now()+'.json');fs.writeFileSync(file,JSON.stringify({encoding:'base64',rows:data})+'\n',{flag:'wx',mode:0o600});
    fs.writeFileSync(file+'.sha256',hash(file)+'\n',{flag:'wx',mode:0o600});
   }});
  }else{
   await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
   try{const plan=core.planMigration(source,await core.readTarget((sql,args)=>client.query(sql,args)),env.CERTIVERF_RECORD_KEY);report={...plan.summary,planDigest:plan.planDigest,remainingChanges:plan.changes.length};if(mode==='verify'&&plan.changes.length)throw Error('Migration incomplete');await client.query('COMMIT');}catch(error){await client.query('ROLLBACK');throw error;}
  }
 }finally{client.release();await pool.end();}
 const output={mode,date:new Date().toISOString(),...report,privateValuesPrinted:false};
 fs.writeFileSync(path.join(folder,mode+'-'+Date.now()+'.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx',mode:0o600});console.log(JSON.stringify(output));
}
main().catch(error=>{console.error(JSON.stringify({migration:'failed',code:/^[A-Z0-9_]{1,60}$/.test(error.code||'')?error.code:'DETAILS_WITHHELD',privateValuesPrinted:false}));process.exitCode=1;});
