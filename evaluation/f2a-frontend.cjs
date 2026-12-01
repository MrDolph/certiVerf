'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {ethers}=require('ethers');
const root=process.cwd(),rpc='http://127.0.0.1:8545',port=8086;
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const state=JSON.parse(read('evaluation/f2a-current.json'));
if(!/^evaluation-results[\\/]f2a-[\dTZ-]+$/.test(state.directory))throw Error('Invalid seed directory');
const rows=read(path.join(state.directory,'credentials.jsonl')).trim().split('\n').map(JSON.parse);
const summary=JSON.parse(read(path.join(state.directory,'summary.json')));
if(summary.status!=='completed'||rows.length!==1000||!rows.every(r=>r.passed))throw Error('Incomplete seed');
const p=new ethers.JsonRpcProvider(rpc,31337,{batchMaxCount:1});
const abi=['function verifyCertificate(bytes32) view returns ((address originalIssuer,uint256 institutionId,bytes32 identityCommitment,bytes32 metadataCommitment,bytes32 docHash,bytes32 logicalId,bytes32 supersedes,uint64 issuedAt,uint64 revokedAt,bool revoked,bytes32 revocationReasonCommitment) record,bool currentlyValid,uint8 status)'];
const cert=new ethers.Contract(state.certificateRegistry,abi,p);
const config={chainId:31337,legacy:{institutionRegistry:ethers.ZeroAddress,certificateRegistry:ethers.ZeroAddress},active:{institutionRegistry:state.registry,certificateRegistry:state.certificateRegistry,institutionBlock:0},previousV22Certificate:state.certificateRegistry};
let html=read('index.html'),script=read('scripts.js');
function replace(s,a,b){if(!s.includes(a))throw Error('Frontend source mismatch: '+a.slice(0,80));return s.replace(a,b);}
html=replace(html,'https://cdnjs.cloudflare.com/ajax/libs/ethers/6.7.0/ethers.umd.min.js','/ethers.js');
html=replace(html,'<script src="nuc-v22.js"></script>','<script src="/local-init.js"></script>');
html=html.replace(/Polygon Amoy Testnet/g,'LOCAL EXPERIMENT — NOT OFFICIAL').replace(/<link[^>]*href="https:\/\/fonts.googleapis.com[^>]*>/gs,'');
html=replace(html,'<main>','<main><div class="card" style="padding:16px"><strong>LOCAL EXPERIMENT — TEST CERTIFICATES ONLY</strong><p>Read-only blockchain and PDF verification. No IPFS or institutional authorisation services.</p><a href="/inventory">Browse 1,000 seeded credentials</a></div>');
script=replace(script,'const AMOY_ID = 80002;','const AMOY_ID = 31337;');
script=replace(script,'window.addEventListener("load", async () => {','if(false) window.addEventListener("load", async () => {');
script=script.replace(/Polygon Amoy/g,'local Hardhat');
script=replace(script,'document.getElementById("qrImg").src = qrUrl(url);','// Local demo: no external QR service.');
script=replace(script,'qr.style.display = "flex";','qr.style.display = "none";');
const init=`window.addEventListener('load',()=>{document.body.classList.remove('tab-loading');document.getElementById('landingScreen').style.display='none';document.querySelectorAll('.tab-pane').forEach(e=>e.classList.toggle('active',e.id==='pane-verify'));for(const id of ['headerRight','hamburgerBtn','sidebarDrawer','academicComparePanel']){const e=document.getElementById(id);if(e)e.style.display='none';}cv22SelectVersion('v2.2');document.getElementById('verifyVersion').style.display='none';const h=new URLSearchParams(location.search).get('hash');if(h)document.getElementById('verifyHash').value=h;});`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ethersFile=path.join(path.resolve(path.dirname(require.resolve('ethers')),'..'),'dist','ethers.umd.min.js');
async function main(){
 if((await p.getNetwork()).chainId!==31337n||await p.getCode(state.registry)==='0x'||await p.getCode(state.certificateRegistry)==='0x')throw Error('Local seed unavailable; keep node running');
 for(const r of [rows[0],rows.at(-1)]){const v=await cert.verifyCertificate(r.certificateId);if(v.record.docHash!==r.docHash||!v.currentlyValid)throw Error('Seed does not match running chain');}
 const allowed=new Set(['eth_chainId','net_version','eth_blockNumber','eth_getCode','eth_call','eth_getBlockByNumber']);
 const server=http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; object-src 'none'");
 const send=(type,body,status=200)=>{res.writeHead(status,{'Content-Type':type});res.end(body);};
 try{const u=new URL(req.url,'http://127.0.0.1:8086');if(!['127.0.0.1:8086','localhost:8086'].includes(req.headers.host))return send('text/plain','Invalid host',403);
 if(req.method==='POST'&&u.pathname==='/api/rpc'){if(req.headers.origin&& !['http://127.0.0.1:8086','http://localhost:8086'].includes(req.headers.origin))return send('text/plain','Invalid origin',403);let b='';for await(const c of req){b+=c;if(b.length>65536)return send('text/plain','Too large',413);}const j=JSON.parse(b);if(!allowed.has(j.method)||!Array.isArray(j.params))return send('application/json',JSON.stringify({jsonrpc:'2.0',id:j.id,error:{code:-32601,message:'Read-only local RPC'}}));const r=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(j),signal:AbortSignal.timeout(10000)});return send('application/json',await r.text());}
 if(req.method!=='GET')return send('text/plain','Read only',405);
 if(u.pathname==='/')return send('text/html; charset=utf-8',html);
 if(u.pathname==='/scripts.js')return send('application/javascript',script);
 if(u.pathname==='/local-init.js')return send('application/javascript',init);
 if(u.pathname==='/certiverf-v2_2-config.js')return send('application/javascript','window.CERTIVERF_CONFIG='+JSON.stringify(config)+';window.CERTIVERF_V22_CERT_ADDR=window.CERTIVERF_CONFIG.active.certificateRegistry;');
 if(u.pathname==='/ethers.js')return send('application/javascript',fs.readFileSync(ethersFile));
 if(u.pathname==='/styles.css'||u.pathname==='/certiverf-v2_2-style.css')return send('text/css',read(u.pathname.slice(1)));
 if(u.pathname==='/inventory'){const codes=[...new Set(rows.map(r=>r.code))];const selected=u.searchParams.get('code')||'';const list=rows.filter(r=>!selected||r.code===selected);return send('text/html; charset=utf-8',`<!doctype html><meta charset="utf-8"><title>CertiVerf local inventory</title><link rel="stylesheet" href="/styles.css"><main><h1>CertiVerf — experimental inventory</h1><p>Seed results: 11 institutions, 1,000 issued and verified at seeding. Current validity is checked on the verifier page. Not the authenticated NUC dashboard.</p><p><a href="/">Public verifier</a> | <a href="/inventory">All</a> ${codes.map(c=>` | <a href="?code=${esc(c)}">${esc(c)} (${rows.filter(r=>r.code===c).length})</a>`).join('')}</p><table style="width:100%;text-align:left"><thead><tr><th>Institution</th><th>Test student ID</th><th>Actions</th></tr></thead><tbody>${list.map(r=>`<tr><td>${esc(r.code)}</td><td>${esc(r.studentId)}</td><td><a href="/?hash=${esc(r.certificateId)}">Verify</a> · <a href="/pdf/${r.sequence}">Original test PDF</a></td></tr>`).join('')}</tbody></table></main>`);}
 if(/^\/pdf\/\d+$/.test(u.pathname)){const r=rows.find(r=>r.sequence===Number(u.pathname.split('/').pop()));if(!r)return send('text/plain','Not found',404);const base=path.join(root,'evaluation','dataset'),f=path.resolve(base,r.file);if(!f.startsWith(base+path.sep)||path.extname(f)!=='.pdf')throw Error('Invalid dataset path');return send('application/pdf',fs.readFileSync(f));}
 return send('text/plain','Not available in local experiment',404);
 }catch(e){return send('text/plain','Local experiment request failed',503);}});
 server.listen(port,'127.0.0.1',()=>console.log('Local frontend: http://127.0.0.1:8086/inventory'));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
