'use strict';
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {DatabaseSync}=require('node:sqlite');
const {openPrivateRegister}=require('../private-register.cjs');
const root=path.resolve(__dirname,'..');
const addr=n=>'0x'+n.toString(16).padStart(40,'0');
const hash=n=>'0x'+n.toString(16).padStart(64,'0');
const scope={institutionRegistry:addr(1),institutionId:'1'}, other={...scope,institutionId:'2'};
const record=n=>({certificateRegistry:addr(2),certificateId:hash(n),studentName:'Synthetic Student '+n,studentId:'TEST-'+n,programme:'Information Technology',degreeClass:'Distinction',completionYear:'2026',email:'test'+n+'@example.org'});
const reference=n=>({...record(n),encryptedCid:'synthetic-reference-'+n,ciphertextHash:hash(n+10000),salt:hash(n+20000),docHash:hash(n+30000)});
const keyHex=crypto.randomBytes(32).toString('hex');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'certiverf-f4-'));
const filename=path.join(tmp,'test.sqlite');
const open=(file=filename,key=keyHex)=>openPrivateRegister({filename:file,keyHex:key});
const raw=(file,fn)=>{const db=new DatabaseSync(file);try{return fn(db)}finally{db.close()}};
const tests=[], metrics=[]; let reg;
function test(name,fn){const start=performance.now();try{fn();tests.push({name,status:'passed',ms:performance.now()-start});console.log('PASS',name)}catch(e){tests.push({name,status:'failed',ms:performance.now()-start,error:e.message});console.error('FAIL',name,e.message)}}
function stats(a){const s=[...a].sort((a,b)=>a-b);return {mean:a.reduce((x,y)=>x+y,0)/a.length,p95:s[Math.ceil(.95*s.length)-1],min:s[0],max:s.at(-1)}}
try{
 reg=open();
 if(process.argv.includes('--check')){assert.equal(raw(filename,d=>d.prepare('PRAGMA integrity_check').get().integrity_check),'ok');assert.equal(typeof reg.verificationRecord,'function');console.log('F4 preflight passed; temporary database only.');}
 else {
 test('Schema and integrity',()=>{raw(filename,d=>{assert.equal(d.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(d.prepare('PRAGMA journal_mode').get().journal_mode,'wal');assert.deepEqual(d.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r=>r.name),['certificate_records','storage_references','verification_requests'])})});
 test('Insert and decrypt ten records',()=>{for(let n=1;n<=10;n++)assert.equal(reg.save(scope,record(n)),true);assert.equal(reg.list(scope).length,10);assert.equal(reg.list(scope)[0].studentName,record(1).studentName)});
 test('Duplicate prevention',()=>{assert.equal(reg.save(scope,{...record(1),studentName:'Changed'}),false);assert.equal(reg.list(scope)[0].studentName,record(1).studentName)});
 test('Institutional query isolation',()=>{assert.equal(reg.list(other).length,0);assert.equal(reg.save(other,record(11)),true);assert.equal(reg.list(other).length,1);assert.equal(reg.list(scope).length,10)});
 test('Storage linkage and scoped retrieval',()=>{reg.saveReference(scope,reference(1));assert.equal(reg.verificationRecord(scope,record(1)).docHash,reference(1).docHash);assert.equal(reg.verificationRecord(other,record(1)),null);assert.equal(reg.verificationRecord(scope,record(2)),null)});
 test('Encrypted payload inspection',()=>{raw(filename,d=>{const r=d.prepare('SELECT iv,tag,ciphertext FROM certificate_records WHERE certificate_id=?').get(hash(1));assert.equal(r.iv.length,12);assert.equal(r.tag.length,16);assert.equal(Buffer.from(r.ciphertext).includes(Buffer.from(record(1).studentName)),false);assert.equal(Buffer.from(r.ciphertext).includes(Buffer.from(record(1).email)),false)})});
 test('Verification request create/update/read/isolation',()=>{const id='synthetic-request', secret=crypto.createHash('sha256').update('synthetic-secret').digest('hex');reg.requestWrite(scope,id,secret,{status:'pending'},true);assert.equal(reg.requestGet(id).data.status,'pending');reg.requestWrite(scope,id,secret,{status:'approved'});assert.equal(reg.requestGet(id).data.status,'approved');assert.equal(reg.requestList(other).length,0);assert.equal(reg.requestList(scope).length,1)});
 test('Persistence after reopen',()=>{reg.close();reg=open();assert.equal(reg.list(scope).length,10);assert.equal(reg.verificationRecord(scope,record(1)).docHash,reference(1).docHash)});
 test('Wrong key rejection',()=>{const wrong=open(filename,crypto.randomBytes(32).toString('hex'));try{assert.throws(()=>wrong.list(scope))}finally{wrong.close()}});
 test('Backup and recovery',()=>{const backup=path.join(tmp,'backup.sqlite');raw(filename,d=>d.exec('VACUUM INTO '+"'"+backup.replaceAll("'","''")+"'"));const restored=open(backup);try{assert.equal(restored.list(scope).length,10);assert.equal(restored.verificationRecord(scope,record(1)).docHash,reference(1).docHash);assert.equal(restored.requestList(scope).length,1)}finally{restored.close()}});
 test('Ciphertext tamper rejection',()=>{raw(filename,d=>{const r=d.prepare('SELECT ciphertext FROM certificate_records WHERE certificate_id=?').get(hash(1));const b=Buffer.from(r.ciphertext);b[0]^=1;d.prepare('UPDATE certificate_records SET ciphertext=? WHERE certificate_id=?').run(b,hash(1))});assert.throws(()=>reg.list(scope))});
 for(const size of [10,100,500,1000])test('Benchmark '+size,()=>{const file=path.join(tmp,'bench-'+size+'.sqlite'), b=open(file), writes=[], reads=[];try{for(let n=1;n<=size;n++){let t=performance.now();assert.equal(b.save(scope,record(n)),true);b.saveReference(scope,reference(n));writes.push(performance.now()-t)}for(let n=1;n<=size;n++){let t=performance.now();const r=b.verificationRecord(scope,record(n));reads.push(performance.now()-t);assert.equal(r.studentId,record(n).studentId)} }finally{b.close()}const bytes=['','-wal','-shm'].reduce((sum,s)=>sum+(fs.existsSync(file+s)?fs.statSync(file+s).size:0),0);metrics.push({size,write:stats(writes),read:stats(reads),bytes});});
 const out=path.join(root,'evaluation-results','f4-database-'+new Date().toISOString().replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});
 const summary={passed:tests.filter(t=>t.status==='passed').length,failed:tests.filter(t=>t.status==='failed').length,benchmarks:metrics};
 fs.writeFileSync(path.join(out,'run.json'),JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,scope:'isolated synthetic database; module-level evaluation',sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'private-register.cjs'))).digest('hex')},null,2));
 fs.writeFileSync(path.join(out,'tests.jsonl'),tests.map(t=>JSON.stringify(t)).join('\n')+'\n');fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));
 fs.writeFileSync(path.join(out,'performance.csv'),'records,write_mean_ms,write_p95_ms,read_mean_ms,read_p95_ms,bytes_after_close\n'+metrics.map(m=>[m.size,m.write.mean,m.write.p95,m.read.mean,m.read.p95,m.bytes].join(',')).join('\n')+'\n');console.log(JSON.stringify(summary,null,2));console.log('Results:',out);if(summary.failed)process.exitCode=1;
 }
}finally{if(reg)reg.close();fs.rmSync(tmp,{recursive:true,force:true});}
