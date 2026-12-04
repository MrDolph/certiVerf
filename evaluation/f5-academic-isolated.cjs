'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),server=fs.readFileSync(path.join(root,'server.cjs'),'utf8'),front=fs.readFileSync(path.join(root,'scripts.js'),'utf8');
const id='0x'+'1'.repeat(64),token='2'.repeat(64),scope={institutionId:'9',institutionRegistry:'0xsynthetic'};
const record={studentName:'Synthetic Graduate',studentId:'TEST-1',programme:'Mathematics',degreeClass:'Second Class Upper',completionYear:'2023'};
let clock=100000,mode='normal',handler;
const grants=new Map(),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const ctx={crypto,Date:{now:()=>clock},academicGrants:grants,academicId:x=>/^0x[0-9a-f]{64}$/.test(x),academicFields:[...Object.keys(record),'institution'],academicNormalize:x=>x.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase(),privateScope:async()=>scope,academicReference:async()=>{if(mode==='failure')throw Error('Synthetic dependency failure');return record;},privateRegistry:{getInstitution:async()=>({name:'Synthetic University',acronym:'SU'})},privateCertificates:{verifyCertificate:async()=>({currentlyValid:true,record:{revoked:false}})},express:{json:()=>()=>{}},app:{post:(url,middle,fn)=>handler=fn}};
vm.createContext(ctx);vm.runInContext(server.slice(server.indexOf("app.post('/api/v22/academic-compare'"),server.indexOf('// Stage 7B.4.1C.2:')),ctx);
const grant=()=>grants.set(hash(token),{id,scope,wallet:'synthetic',expires:clock+900000});
async function compare(claims,certificateId=id){const response={statusCode:200,status(n){this.statusCode=n;return this;},sendStatus(n){this.statusCode=n;return this;},json(body){this.body=body;return this;}};await handler({body:{certificateId,claims},get:()=> 'Bearer '+token},response);return response;}
const checks=[];
async function test(name,fn){try{await fn();checks.push({name,status:'passed'});console.log('PASS '+name);}catch(e){checks.push({name,status:'failed',error:e.message});console.log('FAIL '+name);}}
(async()=>{
await test('Fresh token plus changed graduation year returns mismatch',async()=>{grant();const r=await compare({...record,institution:'SU',completionYear:'2022'});assert.equal(r.statusCode,200);assert.equal(r.body.outcome,'mismatch');assert.equal(r.body.fields.completionYear,'mismatch');assert.equal(grants.has(hash(token)),false);});
await test('Consumed mismatch token cannot be reused',async()=>{assert.equal((await compare({...record})).statusCode,403);});
await test('Fresh token with matching claims returns match',async()=>{grant();assert.equal((await compare({...record,institution:'SU'})).body.outcome,'match');});
await test('Expired unused token is rejected',async()=>{grant();clock+=900001;assert.equal((await compare({...record})).statusCode,403);});
await test('Wrong certificate binding rejects without consuming valid token',async()=>{grant();assert.equal((await compare({...record},'0x'+'3'.repeat(64))).statusCode,403);assert.equal(grants.has(hash(token)),true);});
await test('Dependency failure consumes token and returns explicit backend failure',async()=>{grant();mode='failure';const r=await compare({...record});assert.equal(r.statusCode,503);assert.equal(grants.has(hash(token)),false);mode='normal';});
await test('Actual frontend preserves edited year and fresh token through submission',async()=>{
 const fields={};for(const [key,value] of Object.entries({...record,institution:'SU'}))fields['academic-'+key]={value};
 Object.assign(fields,{academicOutcome:{textContent:''},academicCompareBtn:{disabled:false},verifyBtn:{disabled:false},academicToken:{value:token},verifyHash:{value:id},verifyVersion:{value:'v2.2'},cvOcrFile:{files:[{}]}});
 const browser={document:{getElementById:k=>fields[k]},cvOcrBusy:false,cvOcrNeedsReview:true,cvAcademicEpoch:0,cvEvidence:null,cvEvidenceActiveId:null,cvAcademicFields:Object.fromEntries(ctx.academicFields.map(k=>[k,k])),cvOcrEl:k=>fields[k],cvApplyAcademicEvidence:(certificate,data)=>{assert.equal(data.outcome,'mismatch');},fetch:async(url,options)=>{const body=JSON.parse(options.body);assert.equal(body.claims.completionYear,'2022');assert.equal(options.headers.Authorization,'Bearer '+token);const r=await compare(body.claims,body.certificateId);return {ok:r.statusCode===200,json:async()=>r.body};}};
 vm.createContext(browser);vm.runInContext(front.slice(front.indexOf('function cvResetAcademicEvidence()'),front.indexOf('function cvApplyAcademicEvidence(')),browser);vm.runInContext(front.slice(front.indexOf('async function cvCompareAcademic()'),front.indexOf('// Optional institutional correspondence;')),browser);
 fields['academic-completionYear'].value='2022';browser.cvResetAcademicEvidence();assert.equal(fields.academicToken.value,token);grant();await browser.cvCompareAcademic();assert.ok(fields.academicOutcome.textContent.startsWith('Academic content: mismatch'));assert.equal(fields.academicToken.value,'');
});
const report={date:new Date().toISOString(),scope:'Actual server route and frontend functions evaluated with isolated synthetic dependencies; no live HTTP, RPC, database, wallet or token',checks,passed:checks.filter(x=>x.status==='passed').length,failed:checks.filter(x=>x.status==='failed').length};const out=path.join(root,'evaluation-results','f5-academic-isolated-'+new Date().toISOString().replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,failed:report.failed,evidence:out}));process.exitCode=report.failed?1:0;
})().catch(()=>{process.exitCode=1;console.error('Isolated diagnostic stopped');});
