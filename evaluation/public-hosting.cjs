'use strict';
// Read-only deployment checks. No wallet, credentials, .env or blockchain writes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
async function main(){
 const manifest=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 const origin='https://mrdolph.github.io',site=origin+'/certiVerf/',api='https://certiverf-v22.onrender.com';
 const checks=[];async function check(name,run){try{const actual=await run();checks.push({name,status:'passed',actual});}catch(error){checks.push({name,status:'failed',error:error.message});}}
 const files=['index.html','scripts.js','styles.css','v22/index.html','v22/scripts.js','v22/nuc-v22.js','v22/frontend-transport.js','v22/deployment-config.js','v22/ocr-assets/pdf.mjs','v22/ocr-assets/pdf.worker.mjs','v22/ocr-assets/worker.min.js','v22/ocr-assets/tesseract-core-lstm.wasm','v22/ocr-assets/eng.traineddata.gz','v22/ocr-assets/standard_fonts/FoxitSerif.pfb'];
 for(let start=0;start<files.length;start+=4)await Promise.all(files.slice(start,start+4).map(name=>check('Public artifact hash: '+name,async()=>{
  const expected=manifest.files.find(row=>row.name===name);assert.ok(expected,'Public artifact entry required');
  const response=await fetch(site+name,{signal:AbortSignal.timeout(45000)});assert.equal(response.status,200,'Public asset must return HTTP 200');
  const bytes=Buffer.from(await response.arrayBuffer()),sha256=crypto.createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256,expected.sha256,'Public bytes must match reviewed artifact');return {http:response.status,sha256,bytes:bytes.length,contentType:response.headers.get('content-type')};
 })));
 await check('Allowed-origin API health',async()=>{const r=await fetch(api+'/api/health',{headers:{Origin:origin},signal:AbortSignal.timeout(90000)});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal((await r.json()).status,'ok');return {http:r.status,allowedOrigin:origin};});
 await check('Authorization/content-type preflight',async()=>{const r=await fetch(api+'/api/v22/academic-compare',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),origin);return {http:r.status};});
 await check('Unapproved origin rejection',async()=>{const r=await fetch(api+'/api/health',{headers:{Origin:'https://example.invalid'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);return {http:r.status};});
 await check('Existing Amoy RPC proxy chain',async()=>{const r=await fetch(api+'/api/rpc',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_chainId',params:[]}),signal:AbortSignal.timeout(30000)});assert.equal(r.status,200);assert.equal((await r.json()).result,'0x13882');return {http:r.status,chainId:80002};});
 const result={date:new Date().toISOString(),site:site+'v22/',api,legacyCommit:manifest.legacyCommit,passed:checks.filter(x=>x.status==='passed').length,failed:checks.filter(x=>x.status==='failed').length,checks,
  scope:'Live static asset hashes, V1 preserved bytes, CORS and read-only RPC; no wallet connection or browser OCR run',
  limitations:['MetaMask warning resolution requires user browser confirmation','No private academic records transferred','Browser institutional/NUC and OCR flow still require checks']};
 const output=path.join(__dirname,'..','evaluation-results','public-hosting-'+Date.now());fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:result.passed,failed:result.failed,evidence:output}));process.exitCode=result.failed?1:0;
}
main().catch(()=>{console.error('Public deployment check unavailable; no credentials involved');process.exitCode=1;});
