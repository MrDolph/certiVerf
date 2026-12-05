'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const os = require('node:os'), vm = require('node:vm'), { execFileSync } = require('node:child_process');
const { corsPolicy } = require('../cors-policy.cjs');
const { buildPages } = require('../operations/build-pages.cjs');
const root = path.resolve(__dirname, '..'), checks = [];
const helper = fs.readFileSync(path.join(root, 'frontend-transport.js'), 'utf8');
async function check(name, run) { await run(); checks.push({ name, status: 'passed' }); }
function browser({ origin = 'https://mrdolph.github.io', apiOrigin = 'https://certiverf-v22.onrender.com', fetch } = {}) {
  const elements = {};
  const node = () => ({ children: [], setAttribute() {}, append(child) { this.children.push(child); if (child.id) elements[child.id] = child; }, replaceChildren() { this.children=[]; } });
  let clock=Date.now();
  const context = { URL, Date:{now:()=>clock}, setTimeout:(fn,delay)=>{clock+=delay;queueMicrotask(fn);}, AbortSignal, Promise, document: { currentScript: { src: origin+'/certiVerf/v22/frontend-transport.js' }, readyState: 'loading', addEventListener() {}, body: node(), createElement: node, getElementById: id => elements[id] },
    window: { location: { origin }, CERTIVERF_DEPLOYMENT: { apiOrigin } }, fetch };
  vm.createContext(context); vm.runInContext(helper, context);
  return { ...context.window, elements };
}
function cors(origin, method = 'POST', headers = {}) {
  let next = false;
  const result = { headers: {}, set(k,v) { this.headers[k]=v; }, vary() {}, sendStatus(status) { this.status=status; } };
  corsPolicy('https://mrdolph.github.io')({ method, get: key => ({ origin, host: 'certiverf-v22.onrender.com', ...headers })[key] }, result, () => { next=true; });
  return { ...result, next };
}
async function main() {
  await check('Page remains available while concurrent API calls share one backend-start request', async () => {
    const requests=[]; let release;
    const b=browser({ fetch: async (url, init) => { requests.push({ url, init }); if (url.endsWith('/api/health')) return new Promise(resolve => { release=resolve; }); return { ok: true }; } });
    const first=b.cvApiFetch('/api/v22/requests/create',{ method:'POST',body:'synthetic' });
    const second=b.cvApiFetch('/api/v22/register/records');
    assert.equal(requests.length,1); assert.equal(b.elements.cvBackendStatus,undefined);
    release({ ok:true,json:async()=>({status:'ok'}) }); await Promise.all([first,second]);
    assert.equal(requests.length,3); assert.equal(b.elements.cvBackendStatus,undefined);
    assert.equal(requests[1].init.credentials,'omit');
  });
  await check('Failed or non-JSON health response blocks API submission and permits a user retry', async () => {
    let calls=0;
    const b=browser({ fetch: async () => { calls++; return {ok:true,json:async()=>{throw Error('Synthetic spin-up HTML');}}; } });
    await assert.rejects(b.cvApiFetch('/api/v22/requests/create',{method:'POST'}));
    assert.ok(calls>0&&calls<15); assert.equal(b.elements.cvBackendStatus.hidden,false);
    assert.ok(b.elements.cvBackendStatus.children.some(n=>n.textContent==='Retry'));
  });
  await check('Manual retry hides failure notice while reconnecting and leaves it hidden on success', async () => {
    let recovered=false,release;
    const b=browser({fetch:async()=>recovered?new Promise(resolve=>{release=resolve;}):{status:403,ok:false}});
    await assert.rejects(b.CVTransport.ready());assert.equal(b.elements.cvBackendStatus.hidden,false);
    recovered=true;const retry=b.CVTransport.ready();assert.equal(b.elements.cvBackendStatus.hidden,true);
    release({ok:true,json:async()=>({status:'ok'})});await retry;assert.equal(b.elements.cvBackendStatus.hidden,true);
  });
  await check('Spin-up HTML is retried only for health; waiting write is submitted once after readiness', async () => {
    let health=0,writes=0;
    const b=browser({fetch:async url=>{if(url.endsWith('/api/health')){health++;return health===1?{ok:true,json:async()=>{throw Error('Synthetic spin-up HTML');}}:{ok:true,json:async()=>({status:'ok'})};}writes++;return {ok:true};}});
    await b.cvApiFetch('/api/v22/requests/create',{method:'POST'});assert.equal(health,2);assert.equal(writes,1);
  });
  await check('Failed write is never automatically retried', async () => {
    let writes=0;
    const b=browser({ fetch: async url => { if(url.endsWith('/api/health'))return {ok:true,json:async()=>({status:'ok'})}; writes++; throw Error('Synthetic write response lost'); } });
    await assert.rejects(b.cvApiFetch('/api/v22/academic-compare',{method:'POST'})); assert.equal(writes,1);
  });
  await check('Same-origin local mode works without a backend health round-trip', async () => {
    const calls=[]; const b=browser({origin:'http://localhost:8085',apiOrigin:'',fetch:async url=>{calls.push(url);return {ok:true};}});
    await b.cvApiFetch('/api/health'); assert.equal(calls.length,1); assert.equal(calls[0],'http://localhost:8085/api/health');
  });
  await check('OCR URLs stay on the frontend subpath and reject traversal; API paths cannot exfiltrate to arbitrary URLs', async () => {
    const b=browser({fetch:async()=>{throw Error('Network not expected');}});
    assert.equal(b.cvAssetUrl('/ocr-assets/pdf.worker.mjs'),'https://mrdolph.github.io/certiVerf/v22/ocr-assets/pdf.worker.mjs');
    assert.equal(b.cvAssetUrl('/ocr-assets'),'https://mrdolph.github.io/certiVerf/v22/ocr-assets');
    assert.throws(()=>b.cvAssetUrl('/ocr-assets/../private')); assert.throws(()=>b.CVTransport.apiUrl('https://example.invalid'));
  });
  await check('CORS permits the exact Pages origin and bearer-header preflight without enabling credential cookies', async () => {
    const r=cors('https://mrdolph.github.io','OPTIONS',{'access-control-request-method':'POST','access-control-request-headers':'authorization, content-type'});
    assert.equal(r.status,204); assert.equal(r.headers['Access-Control-Allow-Origin'],'https://mrdolph.github.io'); assert.equal(r.headers['Access-Control-Allow-Credentials'],undefined);
    assert.equal(cors('https://mrdolph.github.io').next,true);
  });
  await check('CORS denies unapproved, null and lookalike origins and unsupported preflights', async () => {
    for(const origin of ['https://mrdolph.github.io.example.invalid','https://example.invalid','null'])assert.equal(cors(origin).status,403);
    assert.equal(cors('https://mrdolph.github.io','OPTIONS',{'access-control-request-method':'DELETE'}).status,403);
    assert.equal(cors('https://mrdolph.github.io','OPTIONS',{'access-control-request-method':'POST','access-control-request-headers':'x-unapproved'}).status,403);
    assert.throws(()=>corsPolicy('*')); assert.throws(()=>corsPolicy('https://mrdolph.github.io/certiVerf'));
  });
  await check('CORS preserves same-host requests and authenticated non-browser API clients', async () => {
    assert.equal(cors('https://certiverf-v22.onrender.com').next,true); assert.equal(cors(undefined).next,true);
  });
  await check('Express API serves allowed cross-origin requests and rejects unapproved origins before handlers', async () => {
    const express=require('express'), app=express(); let reached=0;
    app.use('/api',corsPolicy('https://mrdolph.github.io'));
    app.post('/api/synthetic',express.json(),(req,res)=>{reached++;res.json({received:req.body.synthetic});});
    const server=app.listen(0,'127.0.0.1');
    await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
    const url='http://127.0.0.1:'+server.address().port+'/api/synthetic';
    try {
      const preflight=await fetch(url,{method:'OPTIONS',headers:{Origin:'https://mrdolph.github.io','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});
      assert.equal(preflight.status,204); assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),'https://mrdolph.github.io');
      const denied=await fetch(url,{method:'POST',headers:{Origin:'https://example.invalid','Content-Type':'application/json'},body:'{"synthetic":true}'});
      assert.equal(denied.status,403); assert.equal(reached,0);
      const accepted=await fetch(url,{method:'POST',headers:{Origin:'https://mrdolph.github.io','Content-Type':'application/json'},body:'{"synthetic":true}'});
      assert.equal(accepted.status,200); assert.equal((await accepted.json()).received,true); assert.equal(reached,1);
    } finally { await new Promise(resolve=>server.close(resolve)); }
  });
  await check('Actual RPC provider preflight waits for backend readiness without changing its RPC destination', async () => {
    const {ethers}=require('ethers'); let preflight;
    const context={ethers:{FetchRequest:ethers.FetchRequest,JsonRpcProvider:class {constructor(request){preflight=request.preflightFunc;this.request=request;}}},RPC_URL:'https://certiverf-v22.onrender.com/api/rpc',AMOY_ID:80002,window:{CVTransport:{ready:async()=>{context.readyCalls++;}}},readyCalls:0};
    const source=fs.readFileSync(path.join(root,'nuc-v22.js'),'utf8');vm.createContext(context);
    vm.runInContext(source.slice(source.indexOf('let cv22ReadProvider;'),source.indexOf('function cv22GovRead()')),context);
    const provider=vm.runInContext('cv22Reader()',context);
    assert.equal(provider.request.url,context.RPC_URL); assert.equal(provider.request.timeout,120000);
    const request=provider.request.clone(); assert.equal(await preflight(request),request); assert.equal(context.readyCalls,1);
  });
  const output=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'certiverf-pages-')),'public');
  const manifest=buildPages({output});
  await check('Public build preserves all three V1 root files byte-for-byte from main', async () => {
    for(const name of ['index.html','scripts.js','styles.css']) {
      const expected=execFileSync('git',['-c','safe.directory='+root.replace(/\\/g,'/'),'show',manifest.legacyCommit+':'+name],{cwd:root});
      assert.deepEqual(fs.readFileSync(path.join(output,name)),expected);
    }
  });
  await check('Static artifact includes OCR/PDF workers, WASM and fonts without backend code or private data', async () => {
    const names=manifest.files.map(x=>x.name);
    for(const name of ['v22/index.html','v22/ocr-assets/worker.min.js','v22/ocr-assets/tesseract-core-lstm.wasm','v22/ocr-assets/pdf.worker.mjs','v22/ocr-assets/eng.traineddata.gz'])assert.ok(names.includes(name));
    assert.ok(names.some(x=>x.startsWith('v22/ocr-assets/standard_fonts/')));
    assert.ok(!names.some(x=>/private|\.env|\.sqlite|server\.cjs|evaluation-results|postgres-storage/.test(x)));
    assert.ok(fs.readFileSync(path.join(output,'v22/deployment-config.js'),'utf8').includes('https://certiverf-v22.onrender.com'));
  });
  await check('Build refuses to overwrite existing artifacts', async () => { assert.throws(()=>buildPages({output}),/empty/); });
  const result={date:new Date().toISOString(),passed:checks.length,checks,legacyCommit:manifest.legacyCommit,artifact:output,
    scope:'Synthetic browser transport and CORS checks, public artifact build; no deployment, wallet connection, live CORS or MetaMask warning resolution demonstrated'};
  const evidence=path.join(root,'evaluation-results','frontend-hosting-'+Date.now());fs.mkdirSync(evidence,{recursive:true});fs.writeFileSync(path.join(evidence,'summary.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({passed:checks.length,evidence,artifact:output,files:manifest.files.length}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
