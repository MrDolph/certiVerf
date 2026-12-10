'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const express=require('express');
const {corsPolicy}=require('../cors-policy.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'server.cjs'),'utf8');
const block=source.slice(source.indexOf('// Never expose NUC-controlled'),source.indexOf('storageReady.then('));
async function run(mode){
 const app=express();app.use('/api',corsPolicy('https://mrdolph.github.io'));
 app.get('/api/health',(req,res)=>res.json({status:'ok'}));
 // A synthetic endpoint checks that routing does not consume existing API POSTs.
 app.post('/api/synthetic',express.json(),(req,res)=>res.json({received:req.body.synthetic}));
 app.use('/api',(req,res)=>res.status(404).json({error:'Unknown API route.'}));
 const env=mode===undefined?{}:{CERTIVERF_SERVE_FRONTEND:mode};
 const ctx={app,process:{env},path,__dirname:root};vm.createContext(ctx);vm.runInContext(block,ctx);
 const server=app.listen(0,'127.0.0.1');await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
 const base='http://127.0.0.1:'+server.address().port,checks=[];
 async function check(name,work){await work();checks.push({name,status:'passed'});}
 try{
  if(mode==='false'){
   await check('Hosted root serves project links with restrictive headers and no active UI',async()=>{const r=await fetch(base+'/');assert.equal(r.status,200);assert.ok(r.headers.get('content-type').includes('text/html'));assert.ok(r.headers.get('content-security-policy').includes("default-src 'none'"));const html=await r.text();for(const link of ['https://mrdolph.github.io/certiVerf/v22/','https://console.neon.tech/','https://api.studio.thegraph.com/query/1756477/certiverf/version/latest'])assert.ok(html.includes(link));assert.ok(!/<script\b|<form\b|<iframe\b/i.test(html));});
   for(const url of ['/backend-info.html','/index.html','/issuance-policy.js','/issuance-ui.js','/scripts.js','/styles.css','/deployment-config.js','/frontend-transport.js','/certiverf-v2_2-config.js','/nuc-v22.js','/decrypt-v22.html','/phase3/verify-presented-pdf.html','/ocr-assets/tesseract.min.js','/ocr-assets/pdf.worker.mjs','/ocr-assets/tesseract-core-lstm.wasm','/ocr-assets/eng.traineddata.gz','/ocr-assets/standard_fonts/FoxitSerif.pfb']){
    await check('API-only blocks frontend asset '+url,async()=>{const r=await fetch(base+url);assert.equal(r.status,404);assert.equal((await r.json()).error,'Not found');});
   }
   await check('Private .env and institutional storage remain blocked',async()=>{for(const url of ['/.env','/private/institutions.json','/storage-inventory.cjs']){const r=await fetch(base+url);assert.equal(r.status,403);}});
  }else{
   await check('Default local mode retains the existing frontend',async()=>{const r=await fetch(base+'/');assert.equal(r.status,200);assert.ok((await r.text()).includes('frontend-transport.js'));});
   await check('Default local mode retains local PDF/OCR assets',async()=>{const r=await fetch(base+'/ocr-assets/pdf.mjs');assert.equal(r.status,200);});
  }
  await check('API health and Pages CORS remain available',async()=>{const r=await fetch(base+'/api/health',{headers:{Origin:'https://mrdolph.github.io'}});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'https://mrdolph.github.io');assert.equal((await r.json()).status,'ok');});
  await check('API POST routes remain available',async()=>{const r=await fetch(base+'/api/synthetic',{method:'POST',headers:{Origin:'https://mrdolph.github.io','Content-Type':'application/json'},body:'{"synthetic":true}'});assert.equal(r.status,200);assert.equal((await r.json()).received,true);});
  await check('Unknown API routes still return JSON 404',async()=>{const r=await fetch(base+'/api/unknown');assert.equal(r.status,404);assert.equal((await r.json()).error,'Unknown API route.');});
 }finally{await new Promise(resolve=>server.close(resolve));}
 return checks;
}
(async()=>{const checks=[...await run('false'),...await run(undefined)];for(const setting of ['invalid',''])assert.throws(()=>{const app=express();vm.runInNewContext(block,{app,process:{env:{CERTIVERF_SERVE_FRONTEND:setting}},path,__dirname:root});},/Invalid frontend serving setting/);checks.push({name:'Invalid frontend mode fails closed',status:'passed'});const result={date:new Date().toISOString(),passed:checks.length,checks,scope:'Actual server static-routing block in isolated Express apps; synthetic API endpoints; no private DB, RPC or deployed service changes'};const output=path.join(root,'evaluation-results','api-only-'+Date.now());fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:checks.length,evidence:output}));})().catch(error=>{console.error(error.message);process.exitCode=1;});
