'use strict';
// Real local app + real public Amoy records, clean browser profile, read-only API.
// No .env, wallet extension, private register, signing or transaction submission.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),prior=JSON.parse(fs.readFileSync(path.join(root,'evaluation-results/history-replacements-readonly-20261210.json')));
const base=process.argv[2] || 'http://127.0.0.1:8085/',oldId=prior.predecessorId,latestId=prior.latestReplacementId;
assert.ok(['http://127.0.0.1:8085/','https://mrdolph.github.io/certiVerf/v22/'].includes(base),'Use the existing local or published Pages app');
const apiOrigin=base.startsWith('https:')?'https://certiverf-v22.onrender.com':new URL(base).origin;
for(const id of [oldId,latestId])assert.match(id,/^0x[\da-f]{64}$/i);
async function main(){
 const out=path.join(root,'evaluation-results','live-link-demo-'+Date.now());fs.mkdirSync(out,{recursive:true});
 const profile=path.join(out,'browser-profile'),log=fs.openSync(path.join(out,'browser.log'),'w');
 const browser=spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--disable-gpu','--in-process-gpu','--disable-gpu-sandbox','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1200,1000','about:blank'],{windowsHide:true,stdio:['ignore',log,log]});
 let socket,call,deadline;
 const checks=[],requests=[],errors=[];
 try {
  let port;for(let i=0;i<200;i++){try{const s=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];if(/^\d+$/.test(s)){port=s;break;}}catch(e){if(!['ENOENT','EBUSY','EACCES'].includes(e.code))throw e;}await new Promise(r=>setTimeout(r,100));}
  if(!port)throw Error('Browser port unavailable');
  const target=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let id=0;const pending=new Map();
  call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});
  const allowed=new Set(['eth_chainId','eth_blockNumber','eth_call','eth_getCode','eth_getBlockByNumber','eth_getTransactionReceipt','eth_getLogs','eth_gasPrice','eth_maxPriorityFeePerGas']);
  socket.onmessage=async e=>{const d=JSON.parse(e.data);if(d.id&&pending.has(d.id)){const p=pending.get(d.id);pending.delete(d.id);d.error?p.reject(Error(d.error.message)):p.resolve(d.result);return;}
   if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.text);
   if(d.method==='Fetch.requestPaused'){
    const {request,requestId}=d.params,url=new URL(request.url);let safe=request.method==='GET';
    const headers=Object.fromEntries(Object.entries(request.headers).map(([k,v])=>[k.toLowerCase(),v]));
    if(url.origin===apiOrigin&&url.pathname==='/api/rpc'&&request.method==='OPTIONS'){
     safe=headers.origin===new URL(base).origin&&headers['access-control-request-method']==='POST';
     requests.push({path:url.pathname,method:'OPTIONS',allowed:safe});
    }else if(url.origin===apiOrigin&&url.pathname==='/api/rpc'&&request.method==='POST'){
     try{const q=JSON.parse(request.postData);safe=!Array.isArray(q)&&allowed.has(q.method);requests.push({path:url.pathname,method:q.method,allowed:safe});}catch{safe=false;}
    }else if(url.origin===apiOrigin&&url.pathname.startsWith('/api/'))safe=url.pathname==='/api/health'&&request.method==='GET';
    if(!safe)requests.push({path:url.pathname,method:request.method,allowed:false});
    await call(safe?'Fetch.continueRequest':'Fetch.failRequest',{requestId,...(safe?{}:{errorReason:'BlockedByClient'})}).catch(()=>{});
   }
  };
  deadline=setTimeout(()=>{socket.close();browser.kill();},180000);
  await call('Page.enable');await call('Runtime.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  // Verify a remembered institution role cannot mask the public result.
  await call('Page.addScriptToEvaluateOnNewDocument',{source:"sessionStorage.setItem('selectedRole','institution');sessionStorage.setItem('activeTab','institution');"});
  const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  async function waitRecord(expected){for(let i=0;i<300;i++){const r=await evaluate("({id:document.getElementById('verifyHash')?.value,shown:document.getElementById('certCard')?.style.display==='block',pane:document.getElementById('pane-verify')?.classList.contains('active'),landing:document.getElementById('landingScreen')?.style.display,error:document.getElementById('verifySt')?.textContent||''})");if(r.id===expected&&r.shown&&r.pane&&r.landing==='none')return r;if(i%50===0)console.log('Waiting for public record view…');await new Promise(r=>setTimeout(r,200));}throw Error('Public record did not become visible');}
  const oldUrl=base+'?version=v2.2&hash='+oldId;
  await call('Page.navigate',{url:oldUrl});await waitRecord(oldId);
  const old=await evaluate("({hero:document.getElementById('certHero').textContent,latest:Array.from(document.getElementById('certFields').children).find(n=>n.textContent.includes('Latest replacement certificate'))?.querySelector('a')?.href,wallet:typeof window.ethereum,role:sessionStorage.getItem('selectedRole'),tab:sessionStorage.getItem('activeTab')})");
  assert.match(old.hero,/REVOKED/);assert.equal(new URL(old.latest).searchParams.get('hash'),latestId);checks.push('Original revoked record auto-opens and links to the live latest replacement');
  assert.equal(old.role,'institution');assert.equal(old.tab,'institution');checks.push('Institution preference is preserved while public verification is visible');
  fs.writeFileSync(path.join(out,'original.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true})).data,'base64'));
  await evaluate("Array.from(document.getElementById('certFields').children).find(n=>n.textContent.includes('Latest replacement certificate')).querySelector('a').click()");
  await waitRecord(latestId);
  const latest=await evaluate("({hero:document.getElementById('certHero').textContent,previous:Array.from(document.getElementById('certFields').children).find(n=>n.textContent.includes('Replaces certificate'))?.querySelector('a')?.href,url:location.href})");
  assert.ok(latest.previous);checks.push('Clicking the actual replacement link opens its live public record');
  fs.writeFileSync(path.join(out,'replacement.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true})).data,'base64'));
  const previousId=new URL(latest.previous).searchParams.get('hash');
  await evaluate("Array.from(document.getElementById('certFields').children).find(n=>n.textContent.includes('Replaces certificate')).querySelector('a').click()");
  await waitRecord(previousId);checks.push('Clicking the actual predecessor link opens the earlier record');
  assert.equal(requests.some(r=>!r.allowed),false);checks.push('Browser network guard observed only allowed read-only API methods');
  const report={date:new Date().toISOString(),scope:'Full unmodified '+(base.startsWith('https:')?'published Pages':'local')+' frontend, real public Amoy data, clean isolated browser; no private wallet/register',checks,originalUrl:oldUrl,replacementUrl:latest.url,previousUrl:latest.previous,originalHero:old.hero,replacementHero:latest.hero,requests,errors,preservedRole:true,images:['original.png','replacement.png']};
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:checks.length,evidence:out,originalUrl:oldUrl,replacementUrl:latest.url,replacementHero:latest.hero}));
 }catch(e){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:e.message,checks,requests,errors},null,2));throw e;}
 finally{clearTimeout(deadline);if(socket)socket.close();browser.kill();fs.closeSync(log);}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
