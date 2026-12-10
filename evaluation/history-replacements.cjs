'use strict';
// Actual history helpers against synthetic read-only chain responses. No .env.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),acorn=require('acorn');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'scripts.js'),'utf8');
const names=['cvHistoryChainDetails','cvHistoryIsReplaced','cvHistoryMatchesFilter'];
const nodes=acorn.parse(source,{ecmaVersion:'latest'}).body.filter(n=>n.type==='FunctionDeclaration'&&names.includes(n.id.name));assert.equal(nodes.length,names.length);
const context={};vm.createContext(context);vm.runInContext(nodes.map(n=>source.slice(n.start,n.end)).join('\n'),context);
const id=n=>'0x'+n.toString(16).padStart(64,'0'),zero=id(0),checks=[];
const row={version:'V2.2',registry:'synthetic',certificateId:id(1),institutionId:'9',status:'Revoked'};
const original={institutionId:9n,logicalId:id(10),supersedes:zero,revoked:true,issuedAt:1n};
const successor={institutionId:9n,logicalId:id(10),supersedes:id(1),revoked:false,issuedAt:2n};
function contract(latest=id(2),record=successor){return{latestByInstitutionAndLogicalId:async(i,l)=>{assert.equal(String(i),'9');assert.equal(l,id(10));return latest;},verifyCertificate:async target=>{assert.equal(target,latest);return {record};}};}
async function check(name,fn){await fn();checks.push({name,status:'passed'});}
async function main(){
 let details;
 await check('Revoked predecessor with verified latest successor is classified as replaced while status stays Revoked',async()=>{details=await context.cvHistoryChainDetails(row,original,contract());assert.equal(details.replacementId,id(2));assert.equal(details.replacementVerified,true);assert.equal(context.cvHistoryIsReplaced({...row,...details}),true);assert.equal(row.status,'Revoked');});
 await check('Replacement filter includes the predecessor and Revoked filter continues to include it',async()=>{const c={...row,...details};assert.equal(context.cvHistoryMatchesFilter(c,'Replaced (revoked)'),true);assert.equal(context.cvHistoryMatchesFilter(c,'Revoked'),true);assert.equal(context.cvHistoryMatchesFilter(c,'Valid'),false);});
 await check('Ordinary revoked record without a successor is excluded from replacement filter',async()=>{const d=await context.cvHistoryChainDetails(row,original,contract(id(1)));assert.equal(d.replacementId,'');assert.equal(d.replacementLookupFailed,false);assert.equal(context.cvHistoryIsReplaced({...row,...d}),false);});
 await check('Older independent revoked copies are not inferred to be linked from matching academic fields',async()=>{const d=await context.cvHistoryChainDetails({...row,studentName:'Synthetic',studentId:'TEST'},original,contract(id(1)));assert.equal(context.cvHistoryIsReplaced({...row,...d}),false);});
 await check('A transitive latest successor works without an indexed direct successor',async()=>{const d=await context.cvHistoryChainDetails(row,original,contract(id(3),{...successor,supersedes:id(2)}));assert.equal(d.replacementId,id(3));assert.equal(d.replacementVerified,true);});
 await check('A replacement later revoked still proves replacement history',async()=>{const d=await context.cvHistoryChainDetails(row,original,contract(id(2),{...successor,revoked:true}));assert.equal(d.replacementVerified,true);});
 await check('Cross-institution, cross-logical-ID and missing-predecessor links are rejected',async()=>{for(const record of [{...successor,institutionId:10n},{...successor,logicalId:id(99)},{...successor,supersedes:zero},{...successor,issuedAt:0n}]){const d=await context.cvHistoryChainDetails(row,original,contract(id(2),record));assert.equal(d.replacementVerified,false);assert.equal(d.replacementLookupFailed,true);}});
 await check('Unavailable RPC or empty mapping preserves status without fabricating replacement',async()=>{for(const c of [{latestByInstitutionAndLogicalId:async()=>{throw Error('Synthetic network failure');}},contract(zero)]){const d=await context.cvHistoryChainDetails(row,original,c);assert.equal(d.replacementLookupFailed,true);assert.equal(context.cvHistoryIsReplaced({...row,...d}),false);}assert.equal(row.status,'Revoked');});
 await check('Valid and V1 records are not relabelled as replaced',async()=>{let called=false;const d=await context.cvHistoryChainDetails({...row,status:'Valid'},{...original,revoked:false},{latestByInstitutionAndLogicalId:async()=>{called=true;}});assert.equal(called,false);assert.equal(context.cvHistoryIsReplaced({...row,...d,status:'Valid'}),false);assert.equal(context.cvHistoryIsReplaced({...row,...details,version:'V1'}),false);});
 await check('Unverified or stale replacement IDs cannot produce the derived classification',async()=>{assert.equal(context.cvHistoryIsReplaced({...row,replacementId:id(2)}),false);assert.equal(context.cvHistoryIsReplaced({...row,...details,replacementLookupFailed:true}),false);});
 const out=path.join(root,'evaluation-results','history-replacements-'+Date.now());fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(checks,null,2));console.log(JSON.stringify({passed:checks.length,evidence:out}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
