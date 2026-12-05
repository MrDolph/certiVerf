/* CertiVerf V2.2 institution governance add-on. V1 functions and contracts untouched. */
const CV22_GOV_ABI = [
  'function owner() view returns (address)',
  'event RegistrationRequested(address indexed wallet)',
  'function nextInstitutionId() view returns (uint256)',
  'function institutionIdOf(address) view returns (uint256)',
  'function isActiveIssuer(address) view returns (bool)',
  'function requests(address) view returns (string name,string acronym,string website,bool exists)',
  'function getInstitution(uint256) view returns (tuple(string name,string acronym,string website,address currentWallet,uint8 status))',
  'function requestRegistration(string,string,string)',
  'function approveRegistration(address)',
  'function rejectRegistration(address)',
  'function setSuspended(uint256,bool)',
  'function revokeInstitution(uint256)'
];
const CV22_GOV_STATUS = ['Unknown', 'Active', 'Suspended', 'Revoked'];
let cv22ReadProvider;
function cv22Reader() {
  if (!cv22ReadProvider) {
    const request = new ethers.FetchRequest(RPC_URL);
    request.timeout = 120000;
    request.preflightFunc = async current => { await window.CVTransport.ready(); return current; };
    cv22ReadProvider = new ethers.JsonRpcProvider(request, AMOY_ID, { batchMaxCount: 1 });
  }
  return cv22ReadProvider;
}
function cv22GovRead() { return new ethers.Contract(CV22_REGISTRY, CV22_GOV_ABI, cv22Reader()); }
function cv22GovWrite() { return new ethers.Contract(CV22_REGISTRY, CV22_GOV_ABI, signer); }
function cv22Node(tag, txt) { const n = document.createElement(tag); if (txt !== undefined) n.textContent = String(txt); return n; }
function cv22Message(id, message, error = false) { const el = document.getElementById(id); el.textContent = message; el.className = 'tx-st show ' + (error ? 'tx-error' : 'tx-success'); }
function cv22Fee() { return { gasLimit: 500000, maxPriorityFeePerGas: ethers.parseUnits('65', 'gwei'), maxFeePerGas: ethers.parseUnits('70', 'gwei') }; }
let cvUnifiedAuth = null, cvUnifiedEpoch = 0;
function cvUnifiedAllowed(action, version) {
  const a = cvUnifiedAuth;
  if (!a || a.wallet !== userAddress || a.admin || !a.known) return false;
  if (version === 'v1') return a.legacy && !a.restricted;
  return action === 'issue' ? a.active : a.current && [1,2].includes(a.status);
}
function cvUnifiedRender(a) {
  const el = id => document.getElementById(id);
  const show = (id, yes) => { el(id).style.display = yes ? 'block' : 'none'; };
  show('instGate',false); show('instContent',true); show('regCard',false);
  show('cv22InstitutionCard',true); show('instSteps',false);
  show('cv22InstitutionRequest',a.known && !a.admin && !a.id && !a.pending);
  const issue = ['v2.2','v1'].filter(v=>cvUnifiedAllowed('issue',v));
  const revoke = ['v2.2','v1'].filter(v=>cvUnifiedAllowed('revoke',v));
  for (const [id, versions] of [['issueVersion',issue],['revokeVersion',revoke]]) {
    const select=el(id), old=select.value;
    for(const opt of select.options) opt.disabled=!versions.includes(opt.value);
    if(versions.length && !versions.includes(old)) select.value=versions[0];
    if(id==='issueVersion' && select.value!==old) cvIssueVersionChanged();
  }
  show('issueCard',issue.length>0); show('revokeCard',revoke.length>0);
  show('histCard',!a.admin && a.known && (a.legacy || a.current));
  const label = a.admin ? 'NUC Admin' : !a.known ? 'Status unavailable' : a.id ? (a.current ? CV22_GOV_STATUS[a.status] || 'Unknown' : 'Historical wallet') : a.legacy ? 'Registered — Legacy' : a.pending || a.legacyPending ? 'Pending approval' : 'Not registered';
  // Authority identity takes precedence over historical institution associations.
  const identity = a.admin ? null : a.inst || a.legacyData || a.pending;
  const name = identity && (identity.name ?? identity[0]);
  const acr = identity && (identity.acronym ?? identity[1]);
  el('walletRole').textContent = a.admin ? label : (a.active || (a.legacy && !a.restricted && a.known)) ? (acr || label) : label;
  el('instTitle').textContent = a.admin ? 'Institution Portal' : name || (label==='Not registered'?'Register Your Institution':label);
  el('instSub').textContent = a.admin ? 'Connect an institution wallet to issue certificates.' : 'Unified institution registration and certificate management';
  el('instStatBadge').className = 'badge '+(!a.admin && (a.active || (a.legacy && !a.restricted && a.known)) ? 'b-green' : 'b-gray');
  el('instStatBadge').textContent = label;
  el('instStatDesc').textContent = a.admin ? 'NUC authority wallet' : a.active ? 'Approved by NUC — no additional registration required' : label;
  el('instStatBody').textContent = a.admin ? 'This is the NUC authority wallet. Use the NUC portal for governance, or switch to your institution wallet to manage certificates.' : name ? name+' ('+acr+')' : label;
  el('cv22InstitutionStatus').textContent = !a.known ? 'Registry status could not be confirmed. Refresh before continuing.' : a.admin ? 'Authority wallets cannot register as institutions.' : (a.id ? 'V2.2 institution #'+a.id+' — '+label+'. ' : a.pending ? 'V2.2 request awaiting NUC approval. ' : a.legacy ? 'Legacy institution recognised. Apply below to upgrade to V2.2. ' : 'Submit one V2.2 registration request below. ') + 'Legacy V1: '+(a.legacy?'registered':a.legacyPending?'pending':'not registered')+'.';
  if(!a.admin && a.legacyData && !a.id && !a.pending) for(const [i,id] of ['cv22ReqName','cv22ReqAcronym','cv22ReqWebsite'].entries()) if(!el(id).value) el(id).value=a.legacyData[i];
}
async function cv22InstitutionRefresh(route=false) {
  if (!userAddress || !provider) return;
  const wallet=userAddress, epoch=++cvUnifiedEpoch;
  const a={wallet,known:false,admin:false,legacy:false,legacyPending:false,id:0n,status:0,current:false,active:false,restricted:true};
  cvUnifiedAuth=a; cvUnifiedRender(a);
  const legacy=new ethers.Contract(REGISTRY_ADDR,REG_ABI,cv22Reader()), reg=cv22GovRead();
  const results=await Promise.allSettled([
    (async()=>{const owner=await legacy.owner(); a.admin ||= owner.toLowerCase()===wallet.toLowerCase(); a.legacy=await legacy.isRegistered(wallet); if(a.legacy) a.legacyData=await legacy.getInstitution(wallet); else {try{await legacy.getPendingInstitution(wallet);a.legacyPending=true;}catch{}}})(),
    (async()=>{const owner=await reg.owner(); a.admin ||= owner.toLowerCase()===wallet.toLowerCase(); a.id=await reg.institutionIdOf(wallet); if(a.id>0n){a.inst=await reg.getInstitution(a.id);a.status=Number(a.inst.status);a.current=a.inst.currentWallet.toLowerCase()===wallet.toLowerCase();a.active=a.current && a.status===1 && await reg.isActiveIssuer(wallet);}else{const req=await reg.requests(wallet);if(req.exists)a.pending=req;}})()
  ]);
  if(epoch!==cvUnifiedEpoch || wallet!==userAddress)return;
  a.known=results.every(r=>r.status==='fulfilled'); a.restricted=!!a.id && (!a.current || a.status!==1);
  isOwner=a.admin; isReg=a.legacy; instData=a.legacyData||null; cvUnifiedAuth=a;
  if(route){if(a.admin && a.known)showAdmin();else{for(const id of ['adminContent','cv22AdminCard','cv22PendingCard','cv22RegisteredCard','regInstCard','statsCard','nucStorageCard'])document.getElementById(id).style.display='none';document.getElementById('adminGate').style.display='none';document.getElementById('adminDenied').style.display='block';}}
  cvUnifiedRender(a);
}
async function cv22SubmitRequest() {
  if (!cvUnifiedAuth?.known || cvUnifiedAuth.wallet !== userAddress || cvUnifiedAuth.admin || cvUnifiedAuth.id || cvUnifiedAuth.pending) return cv22Message('cv22InstitutionSt','Registration is not available for this wallet.',true);
  const name = document.getElementById('cv22ReqName').value.trim(), acr = document.getElementById('cv22ReqAcronym').value.trim(), web = document.getElementById('cv22ReqWebsite').value.trim();
  if (!name || !acr) return cv22Message('cv22InstitutionSt', 'Name and acronym are required.', true);
  if (!signer) return cv22Message('cv22InstitutionSt', 'Connect institution wallet.', true);
  try {
    cv22Message('cv22InstitutionSt', 'Confirm V2.2 registration request in wallet...');
    const tx = await cv22GovWrite().requestRegistration(name, acr, web, cv22Fee()); await tx.wait();
    cv22Message('cv22InstitutionSt', 'V2.2 request confirmed. NUC can now approve this wallet.'); await cv22InstitutionRefresh();
  } catch (e) { cv22Message('cv22InstitutionSt', e.shortMessage || e.reason || e.message, true); }
}
// Incremental event index. Only publicly visible wallet addresses and a scan checkpoint
// are cached. A short rewind accommodates minor chain reorganisations.
const CV22_SCAN_START = window.CERTIVERF_CONFIG.active.institutionBlock;
const CV22_PAGE_SIZE = 20;
let cv22QueueState = { wallets: [], page: 0, loading: false, scanError: null };
let cv22InstitutionsState = { rows: [], page: 0, loading: false };
let cv22RefreshPromise = null;
function cv22CacheKey() { return 'certiverf:v22:governance:80002:' + CV22_REGISTRY.toLowerCase(); }
function cv22LoadCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(cv22CacheKey()) || 'null');
    if (raw && Number.isSafeInteger(raw.block) && raw.block >= CV22_SCAN_START - 1 && Array.isArray(raw.wallets))
      return { block: raw.block, wallets: new Set(raw.wallets.filter(w => ethers.isAddress(w)).map(w => w.toLowerCase())) };
  } catch (e) { console.warn('[CertiVerf] Governance cache unavailable', e); }
  return { block: CV22_SCAN_START - 1, wallets: new Set() };
}
function cv22SaveCache(state) {
  try { localStorage.setItem(cv22CacheKey(), JSON.stringify({ block: state.block, wallets: [...state.wallets] })); }
  catch (e) { console.warn('[CertiVerf] Governance checkpoint could not be saved', e); }
}
function cv22RenderPages(out, rows, state, headers, makeRow, empty) {
  out.replaceChildren();
  if (!rows.length) { out.appendChild(cv22Node('p', empty)); return; }
  const pages = Math.ceil(rows.length / CV22_PAGE_SIZE);
  state.page = Math.max(0, Math.min(state.page, pages - 1));
  const table = cv22Node('table'); table.className = 'hist-tbl';
  const thead = cv22Node('thead'), head = cv22Node('tr');
  for (const h of headers) head.appendChild(cv22Node('th', h));
  thead.appendChild(head); table.appendChild(thead);
  const body = cv22Node('tbody');
  for (const item of rows.slice(state.page * CV22_PAGE_SIZE, (state.page + 1) * CV22_PAGE_SIZE)) body.appendChild(makeRow(item));
  table.appendChild(body);
  const scroll = cv22Node('div'); scroll.style.overflowX = 'auto'; scroll.appendChild(table); out.appendChild(scroll);
  if (pages > 1) {
    const nav = cv22Node('div'); nav.style.cssText = 'display:flex;gap:12px;align-items:center;justify-content:flex-end;margin-top:12px;flex-wrap:wrap';
    const prev = cv22Node('button', 'Previous'); prev.className = 'btn btn-ghost btn-sm'; prev.disabled = state.page === 0;
    prev.onclick = () => { state.page--; state.render(); };
    const label = cv22Node('span', `Page ${state.page + 1} of ${pages} · ${rows.length} records`);
    const next = cv22Node('button', 'Next'); next.className = 'btn btn-ghost btn-sm'; next.disabled = state.page >= pages - 1;
    next.onclick = () => { state.page++; state.render(); };
    nav.append(prev, label, next); out.appendChild(nav);
  }
}
function cv22PendingRow(r) {
  const row = cv22Node('tr'); row.dataset.cv22Wallet = r.wallet;
  row.appendChild(cv22Node('td', r.name + ' (' + r.acronym + ')'));
  const walletCell = cv22Node('td', r.wallet); walletCell.style.overflowWrap = 'anywhere'; row.appendChild(walletCell);
  const actions = cv22Node('td');
  if (cv22QueueState.authorized) {
    for (const approve of [true, false]) {
      const btn = cv22Node('button', approve ? 'Approve' : 'Reject');
      btn.className = 'btn ' + (approve ? 'btn-green' : 'btn-danger') + ' btn-sm'; btn.style.marginRight = '8px';
      btn.onclick = () => cv22AdminDecision(r.wallet, approve); actions.appendChild(btn);
    }
  } else actions.textContent = 'View only — V2.2 authority wallet required';
  row.appendChild(actions); return row;
}
function cv22RenderPending() {
  const out = document.getElementById('cv22AdminPending'); if (!out) return;
  const rows = cv22QueueState.rows || [];
  out.replaceChildren();
  if (!rows.length) {
    const empty = cv22Node('div'); empty.className = 'empty';
    const icon = cv22Node('span', cv22QueueState.complete ? '✅' : '📋'); icon.className = 'ei'; icon.setAttribute('aria-hidden', 'true');
    empty.append(icon, cv22Node('p', cv22QueueState.complete ? 'No pending applications at this time.' : 'Awaiting registry synchronisation.'));
    out.appendChild(empty); return;
  }
  for (const r of rows) {
    const el = cv22Node('div'); el.className = 'pend-row';
    const info = cv22Node('div'); info.className = 'pend-info';
    info.append(cv22Node('h3', r.name + ' (' + r.acronym + ')'));
    if (r.website) info.append(cv22Node('p', r.website));
    const addr = cv22Node('div', r.wallet); addr.className = 'pend-addr'; info.append(addr);
    const actions = cv22Node('div'); actions.className = 'pend-acts';
    if (cv22QueueState.authorized) for (const approve of [true, false]) {
      const btn = cv22Node('button', approve ? '✓ Approve' : '✗ Reject');
      btn.className = 'btn ' + (approve ? 'btn-green' : 'btn-danger') + ' btn-sm';
      btn.onclick = () => cv22AdminDecision(r.wallet, approve); actions.append(btn);
    } else actions.textContent = 'View only';
    el.append(info, actions); out.append(el);
  }
}
function cv22RenderInstitutions() {
  const out = document.getElementById('cv22AdminInstitutions'); if (!out) return;
  cv22InstitutionsState.render = cv22RenderInstitutions;
  cv22RenderPages(out, cv22InstitutionsState.rows, cv22InstitutionsState,
    ['ID', 'Institution', 'Current wallet', 'Status', 'NUC action'], r => {
      const row = cv22Node('tr');
      for (const v of [r.id, r.name + ' (' + r.acronym + ')', r.wallet, CV22_GOV_STATUS[r.status]]) row.appendChild(cv22Node('td', v));
      const action = cv22Node('td');
      if (cv22InstitutionsState.authorized && (r.status === 1 || r.status === 2)) {
        const toggle = cv22Node('button', r.status === 1 ? 'Suspend' : 'Reactivate'); toggle.className = 'btn btn-ghost btn-sm'; toggle.onclick = () => cv22AdminStatus(r.id, r.status === 1); action.appendChild(toggle);
        const revoke = cv22Node('button', 'Revoke'); revoke.className = 'btn btn-danger btn-sm'; revoke.style.marginLeft = '6px'; revoke.onclick = () => cv22AdminRevoke(r.id); action.appendChild(revoke);
      } else action.textContent = '—'; row.appendChild(action); return row;
    }, cv22InstitutionsState.complete ? 'No institutions registered in V2.2 yet.' : 'Registered institution synchronisation incomplete.');
}
// Alchemy free tier: ten inclusive blocks per request, 500 per cycle.
let cv22ScanTimer;
const cv22Sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function cv22ScanVisible() {
  return !!provider && !!userAddress && cvNucSection === 'applications' && document.getElementById('cvNucVersion')?.value !== 'v1' && !document.getElementById('cv22PendingCard')?.classList.contains('cv-nuc-hidden');
}
function cv22ScheduleScan(delay) {
  clearTimeout(cv22ScanTimer);
  if (cv22ScanVisible()) cv22ScanTimer = setTimeout(() => { if (cv22ScanVisible()) cv22LoadPending(); }, delay);
}
async function cv22ScanLogs(reg, onProgress) {
  const state = cv22LoadCache(), reader = cv22Reader(), latest = await reader.getBlockNumber();
  const iface = new ethers.Interface(CV22_GOV_ABI), topic = iface.getEvent('RegistrationRequested').topicHash;
  const wallet = userAddress;
  const running = () => cv22ScanVisible() && userAddress === wallet;
  let from = Math.max(CV22_SCAN_START, state.block + 1), size = 10, retries = 0;
  // Rewind only when caught up, not at each historical batch boundary.
  if (from > latest) from = Math.max(CV22_SCAN_START, latest - 11);
  const end = Math.min(latest, from + 499);
  await onProgress(state, latest, true);
  while (from <= end && running()) {
    const to = Math.min(end, from + size - 1);
    let logs;
    try { logs = await reader.getLogs({address:CV22_REGISTRY,topics:[topic],fromBlock:from,toBlock:to}); }
    catch(e) {
      const msg = [e.message,e.shortMessage,e.info?.error?.message,e.error?.message].join(' ');
      if (/block range|block span|too many results|response size/i.test(msg) && size > 1) { size=Math.max(1,Math.floor(size/2)); continue; }
      if (/429|rate limit|too many requests|compute units|timeout|timed out|RPC request failed/i.test(msg) && retries < 3) {
        const delay=5000*2**retries++;
        const status=document.getElementById('cv22QueueProgress');
        if(status)status.textContent='RPC busy — retrying in '+delay/1000+' seconds; checkpoint '+state.block;
        await cv22Sleep(delay);continue;
      }
      throw Error('Event scan stopped at block '+from+': '+(e.shortMessage||e.message));
    }
    retries=0;
    const oldCount=state.wallets.size;
    for(const log of logs){const parsed=iface.parseLog(log);if(parsed)state.wallets.add(parsed.args.wallet.toLowerCase());}
    state.block=Math.max(state.block,to);cv22SaveCache(state);from=to+1;
    await onProgress(state,latest,state.wallets.size!==oldCount || logs.length>0);
    await cv22Sleep(1000);
  }
  return {complete:from>latest,checkpoint:state.block,latest};
}
// Graph discovery; contract state remains authoritative.
async function cv22GraphApplicants() {
  const query = async q => {
    const response = await fetch(GRAPH_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:q}),signal:AbortSignal.timeout(20000)});
    const json=await response.json();
    if(!response.ok||json.errors?.length||!json.data)throw Error('Subgraph query unavailable');
    return json.data;
  };
  const meta=(await query('{ _meta { block { number } hasIndexingErrors } }'))._meta;
  const block=Number(meta?.block?.number);
  if(meta?.hasIndexingErrors!==false||!Number.isSafeInteger(block)||block<CV22_SCAN_START)throw Error('Subgraph indexing incomplete');
  const wallets=new Set();let cursor='';
  for(;;){
    const filter=cursor?', where: {id_gt: "'+cursor+'"}':'';
    const data=await query('{ v22RegistrationRequesteds(first: 500, orderBy: id, orderDirection: asc, block: {number: '+block+'}'+filter+') { id wallet } }');
    const rows=data.v22RegistrationRequesteds;
    if(!Array.isArray(rows))throw Error('Invalid subgraph response');
    for(const row of rows){if(!ethers.isAddress(row.wallet))throw Error('Invalid indexed wallet');wallets.add(row.wallet.toLowerCase());}
    if(rows.length<500)break;
    const next=rows[rows.length-1].id;
    if(typeof next!=='string'||!/^0x[0-9a-f]+$/i.test(next)||next===cursor)throw Error('Invalid pagination cursor');
    cursor=next;
  }
  return {wallets,block};
}
async function cv22LoadPending() {
  const out=document.getElementById('cv22AdminPending');
  if(!out||!cv22ScanVisible()||cv22QueueState.loading)return;
  clearTimeout(cv22ScanTimer);cv22QueueState.loading=true;cv22QueueState.complete=false;cv22QueueState.authorized=false;
  const wallet=userAddress, running=()=>cv22ScanVisible()&&userAddress===wallet;
  let status=document.getElementById('cv22QueueProgress');
  if(!status){status=cv22Node('p');status.id='cv22QueueProgress';status.style.cssText='font-size:12px;color:#63728a;margin:8px 0';out.parentNode.insertBefore(status,out);}
  status.textContent='Discovering applications via The Graph…';cv22RenderPending();
  try{
    const indexed=await cv22GraphApplicants();if(!running())return;
    const reg=cv22GovRead(), owner=await reg.owner();if(!running())return;
    cv22QueueState.authorized=owner.toLowerCase()===wallet.toLowerCase();
    const candidates=new Set([...indexed.wallets,...(cv22QueueState.rows||[]).map(r=>r.wallet.toLowerCase())]);
    let checked=0,failed=0;
    for(const addr of candidates){
      if(!running())return;
      try{
        const req=await reg.requests(addr);if(!running())return;
        const rows=(cv22QueueState.rows||[]).filter(r=>r.wallet.toLowerCase()!==addr);
        if(req.exists)rows.push({wallet:addr,name:req.name,acronym:req.acronym,website:req.website});
        cv22QueueState.rows=rows.sort((a,b)=>a.name.localeCompare(b.name));
      }catch(e){failed++;console.warn('[CertiVerf] Applicant status read failed',addr,e.shortMessage||e.message);}
      checked++;status.textContent='Checking applicant wallets '+checked+' / '+candidates.size+' · indexed block '+indexed.block.toLocaleString();cv22RenderPending();
      await cv22Sleep(150);
    }
    if(!running())return;
    const latest=await cv22Reader().getBlockNumber();if(!running())return;
    const lag=Math.max(0,latest-indexed.block);
    cv22QueueState.complete=!failed&&lag===0;cv22RenderPending();
    status.textContent=(failed?'Partial results · '+failed+' status checks failed. ': '')+(cv22QueueState.rows||[]).length+' pending application(s) · indexed through '+indexed.block.toLocaleString()+' · '+lag+' blocks behind chain head. '+(lag?'Recent requests may not yet be indexed. ':'')+'Automatic refresh in 60 seconds.';
    if(!cv22QueueState.complete&&!(cv22QueueState.rows||[]).length)out.textContent='No pending applications confirmed among indexed wallets; synchronisation is not fully current.';
  }catch(e){if(running()){status.textContent='Application discovery unavailable; previous results retained. Automatic retry in 60 seconds.';console.warn('[CertiVerf] Graph application discovery',e);}}
  finally{cv22QueueState.loading=false;cv22ScheduleScan(60000);}
}
async function cv22AdminRefresh() {
  if (cv22RefreshPromise) return cv22RefreshPromise;
  cv22RefreshPromise = (async () => {
    const authority = document.getElementById('cv22AdminAuthority');
    const progress = document.getElementById('cv22RegisteredProgress');
    if (!provider || !userAddress) return;
    cv22InstitutionsState.complete = false; progress.textContent = "Loading registered institutions…";
    try {
      const reg = cv22GovRead(), owner = await reg.owner();
      const authorized = owner.toLowerCase() === userAddress.toLowerCase();
      authority.textContent = 'V2.2 authority: ' + owner + ' | Connected: ' + userAddress + '. ' + (authorized ? 'Authorised to approve.' : 'Read-only: switch to the V2.2 authority wallet for approvals.');
      cv22InstitutionsState.authorized = authorized;
      const count = Number(await reg.nextInstitutionId());
      if (!Number.isSafeInteger(count) || count < 1) throw new Error("Invalid institution counter");
      let incomplete = false;
      const previous = new Map(cv22InstitutionsState.rows.map(r => [r.id, r]));
      const ids = Array.from({ length: Math.max(0, count - 1) }, (_, i) => i + 1);
      for (let i = 0; i < ids.length; i += 2) {
        const results = await Promise.allSettled(ids.slice(i, i + 2).map(async id => {
          const inst = await reg.getInstitution(id);
          return { id, name: inst.name, acronym: inst.acronym, wallet: inst.currentWallet, status: Number(inst.status) };
        }));
        for (let j = 0; j < results.length; j++) { if (results[j].status === 'fulfilled') previous.set(ids[i + j], results[j].value); else incomplete = true; }
      }
      cv22InstitutionsState.rows = [...previous.values()].sort((a, b) => a.id - b.id);
      cv22InstitutionsState.complete = !incomplete;
      progress.textContent = incomplete ? "Partial results — some institution reads failed. Refresh to retry." : `${cv22InstitutionsState.rows.length} registered institution(s) loaded from blockchain.`;
      cv22RenderInstitutions();
      if (incomplete) authority.textContent += ' Registered institution list incomplete; refresh to retry.';
    } catch (e) { progress.textContent = 'Registered institution synchronisation failed; previous results may be stale.'; cv22InstitutionsState.authorized = false; cv22RenderInstitutions(); authority.textContent = 'Registered institution lookup failed: ' + (e.shortMessage || e.message); console.warn('[CertiVerf] V2.2 institutions refresh:', e); }

  })();
  try { return await cv22RefreshPromise; } finally { cv22RefreshPromise = null; }
}
function cv22ApplyConfirmedDecision(wallet, approved) {
  // Update only the affected record. Do not clear or rescan the pending queue.
  cv22QueueState.rows = (cv22QueueState.rows || []).filter(r => r.wallet.toLowerCase() !== wallet.toLowerCase());
  cv22RenderPending();
}
async function cv22AdminLookup() {
  const addr = document.getElementById('cv22AdminWallet').value.trim(), out = document.getElementById('cv22AdminLookupResult'); out.replaceChildren();
  if (!ethers.isAddress(addr)) { out.textContent = 'Enter a valid Ethereum wallet address.'; return; }
  try {
    const reg = cv22GovRead(), id = await reg.institutionIdOf(addr), req = await reg.requests(addr), owner = await reg.owner();
    const authorized = owner.toLowerCase() === userAddress.toLowerCase();
    if (id > 0n) {
      const inst = await reg.getInstitution(id), active = await reg.isActiveIssuer(addr);
      out.appendChild(cv22Node('p', 'V2.2 institution #' + id + ': ' + inst.name + ' (' + inst.acronym + '); status ' + CV22_GOV_STATUS[Number(inst.status)] + '. ' + (active ? 'Active issuer.' : 'Not an active issuer.'))); return;
    }
    if (req.exists) {
      out.appendChild(cv22Node('p', 'Pending V2.2 request: ' + req.name + ' (' + req.acronym + '), ' + req.website));
      if (authorized) {
        const approve = cv22Node('button', 'Approve V2.2'); approve.className = 'btn btn-green btn-sm'; approve.onclick = () => cv22AdminDecision(addr, true); out.appendChild(approve);
        const reject = cv22Node('button', 'Reject V2.2'); reject.className = 'btn btn-danger btn-sm'; reject.style.marginLeft = '8px'; reject.onclick = () => cv22AdminDecision(addr, false); out.appendChild(reject);
      }
      return;
    }
    out.textContent = 'No V2.2 registration or pending request for this wallet. The institution must submit a V2.2 request from its own wallet.';
  } catch (e) { out.textContent = 'Lookup error: ' + (e.shortMessage || e.message); }
}

/* Accessible in-page confirmation dialog; wallet confirmation remains in MetaMask. */
function cv22Confirm(message, destructive = false) {
  const wallet = userAddress, activeSigner = signer;
  return cvDialog(message, { title: destructive ? 'Confirm sensitive action' : 'Confirm NUC decision', action: 'Continue to MetaMask', destructive }).then(ok => ok && wallet === userAddress && activeSigner === signer);
}
async function cv22AdminDecision(addr, approve) {
  if (!await cv22Confirm((approve ? 'Approve' : 'Reject') + ' V2.2 application for ' + addr + '?', !approve)) return;
  try {
    cv22Message('cv22AdminSt', 'Confirm V2.2 decision in wallet...');
    const reg = cv22GovWrite(); const tx = approve ? await reg.approveRegistration(addr, cv22Fee()) : await reg.rejectRegistration(addr, cv22Fee()); await tx.wait();
    cv22Message('cv22AdminSt', 'V2.2 ' + (approve ? 'approval' : 'rejection') + ' confirmed on-chain.'); cv22ApplyConfirmedDecision(addr, approve); if (approve) cvApiFetch('/api/v22/storage/sync', { method: 'POST' }).catch(() => { }); if (approve) { try { const id = Number(await reg.institutionIdOf(addr)); if (id > 0) { const inst = await reg.getInstitution(id); const record = { id, name: inst.name, acronym: inst.acronym, wallet: inst.currentWallet, status: Number(inst.status) }; cv22InstitutionsState.rows = [...cv22InstitutionsState.rows.filter(r => r.id !== id), record].sort((a, b) => a.id - b.id); cv22RenderInstitutions(); } } catch (e) { console.warn('[CertiVerf] Approved institution row update:', e); } } if (document.getElementById('cv22AdminWallet').value.trim()) await cv22AdminLookup();
  } catch (e) { cv22Message('cv22AdminSt', e.shortMessage || e.reason || e.message, true); }
}
async function cv22AdminStatus(id, suspend) {
  if (!await cv22Confirm((suspend ? 'Suspend' : 'Reactivate') + ' V2.2 institution #' + id + '?', suspend)) return;
  try { const tx = await cv22GovWrite().setSuspended(id, suspend, cv22Fee()); await tx.wait(); cv22Message('cv22AdminSt', 'V2.2 status updated.'); const r = cv22InstitutionsState.rows.find(r => r.id === id); if (r) { r.status = suspend ? 2 : 1; cv22RenderInstitutions(); } }
  catch (e) { cv22Message('cv22AdminSt', e.shortMessage || e.message, true); }
}
async function cv22AdminRevoke(id) {
  if (!await cv22Confirm('PERMANENTLY revoke V2.2 institution #' + id + '? This cannot be undone by reactivation.', true)) return;
  try { const tx = await cv22GovWrite().revokeInstitution(id, cv22Fee()); await tx.wait(); cv22Message('cv22AdminSt', 'V2.2 institution revoked.'); const r = cv22InstitutionsState.rows.find(r => r.id === id); if (r) { r.status = 3; cv22RenderInstitutions(); } }
  catch (e) { cv22Message('cv22AdminSt', e.shortMessage || e.message, true); }
}
/* Preserve V1 role detection and V1 dashboard; add V2.2 panels only. */
const cv22OriginalShowAdmin = showAdmin;
showAdmin = function (...args) { cv22OriginalShowAdmin(...args); for (const id of ['cv22AdminCard', 'cv22PendingCard', 'cv22RegisteredCard']) document.getElementById(id).style.display = 'block'; cv22AdminRefresh(); };
const cv22OriginalShowInstitution = showInstitution;
showInstitution = function () { return cv22InstitutionRefresh(true); };

/* Stage 6B: presentation only; existing registry actions remain independent. */
let cvNucSection = 'overview';
const cvNucGroups = { overview: ['cvNucOverview', 'cv22AdminCard'], applications: ['cv22PendingCard', 'cvNucLegacyPending'], institutions: ['cv22RegisteredCard', 'regInstCard', 'cv22AdminCard'], storage: ['nucStorageCard'], statistics: ['statsCard'] };
function cvNucTab(section) {
  if (!cvNucGroups[section]) return;
  cvNucSection = section;
  const selector = document.getElementById('cvNucVersion');
  let combined = selector.querySelector('option[value="combined"]');
  if (!combined) { combined = document.createElement('option'); combined.value = 'combined'; combined.textContent = 'V1 & V2.2'; selector.appendChild(combined); }
  if (section !== 'institutions' && selector.value === 'combined') selector.value = 'all';
  combined.hidden = section !== 'institutions';
  combined.disabled = section !== 'institutions';
  const version = selector.value;
  document.getElementById('cvNucFilter').hidden = !['applications', 'institutions'].includes(section);
  for (const id of new Set(Object.values(cvNucGroups).flat())) {
    const node = document.getElementById(id);
    let visible = cvNucGroups[section].includes(id);
    if (['cv22PendingCard', 'cv22RegisteredCard'].includes(id) && version === 'v1') visible = false;
    if (id === 'cvNucLegacyPending' && version === 'v22') visible = false;
    if (section === 'institutions') {
      if (id === 'cv22RegisteredCard' && version === 'combined') visible = false;
      if (id === 'regInstCard' && version === 'v22') visible = false;
    }
    node.classList.toggle('cv-nuc-hidden', !visible);
  }
  document.getElementById('cvNucLegacyLookup').classList.add('cv-nuc-hidden');
  for (const b of document.querySelectorAll('[data-nuc-tab]')) b.setAttribute('aria-pressed', String(b.dataset.nucTab === section));
  cvNucMetrics();
  if (section === 'institutions' && version !== 'v22') loadRegistered();
  if (cv22ScanVisible()) cv22ScheduleScan(0); else clearTimeout(cv22ScanTimer);
}
function cvNucMetrics() {
  const out = document.getElementById('cvNucMetrics'); if (!out) return;
  const rows = window._statsData;
  const total = i => Array.isArray(rows) ? rows.reduce((n, r) => n + Number(r[i] || 0), 0) : '—';
  const metrics = [['V2.2 institutions', cv22InstitutionsState.complete ? cv22InstitutionsState.rows.length : '—'], ['Indexed certificates', total(5)], ['Valid certificates', total(6)], ['Revoked certificates', total(7)]];
  out.replaceChildren(); for (const [label, value] of metrics) { const item = cv22Node('div'); item.append(cv22Node('span', label), cv22Node('strong', value)); out.append(item); }
}
async function cvNucLookup() {
  const addr = document.getElementById('cv22AdminWallet').value.trim();
  const out = document.getElementById('cvNucLegacyResult'); out.replaceChildren();
  if (!ethers.isAddress(addr)) { await cv22AdminLookup(); return; }
  // Read-only legacy lookup, avoiding interpolated registry strings in HTML.
  const wallet = userAddress;
  await Promise.allSettled([cv22AdminLookup(), (async () => {
    try {
      const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, provider); let message;
      if (await reg.isRegistered(addr)) { const d = await reg.getInstitution(addr); message = 'V1 registered: ' + d[0] + ' (' + d[1] + ')'; }
      else { message = 'V1: no confirmed registration. Check Applications for pending requests.'; }
      if (wallet === userAddress && addr === document.getElementById('cv22AdminWallet').value.trim()) out.textContent = message;
    } catch (e) { if (wallet === userAddress) out.textContent = 'V1 lookup unavailable.'; }
  })()]);
}
async function cvNucRefresh() {
  const b = document.getElementById('cvNucRefresh'); if (b.disabled) return; b.disabled = true;
  try { const tasks = { overview: [cv22AdminRefresh, loadStats], applications: [cv22LoadPending, loadPending], institutions: [cv22AdminRefresh, loadRegistered], storage: [loadNucStorage], statistics: [loadStats] }; await Promise.allSettled(tasks[cvNucSection].map(f => f())); cvNucMetrics(); } finally { b.disabled = false; }
}
const cvNucPreviousShowAdmin = showAdmin;
showAdmin = function (...args) { cvNucPreviousShowAdmin(...args); cvNucTab('overview'); };
const cvNucPreviousStats = loadStats;
loadStats = async function (...args) { try { return await cvNucPreviousStats(...args); } finally { cvNucMetrics(); } };
const cvNucPreviousRegistryRefresh = cv22AdminRefresh;
cv22AdminRefresh = async function (...args) { try { return await cvNucPreviousRegistryRefresh(...args); } finally { cvNucMetrics(); } };
