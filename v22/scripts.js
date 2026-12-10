const GRAPH_URL = "https://api.studio.thegraph.com/query/1756477/certiverf/version/latest";
const REGISTRY_ADDR = window.CERTIVERF_CONFIG.legacy.institutionRegistry;
const CERT_ADDR = window.CERTIVERF_CONFIG.legacy.certificateRegistry;
const RPC_URL = window.CVTransport.apiUrl("/api/rpc");
const AMOY_ID = 80002;
const PAGE_URL = window.location.href.split("?")[0];

// Wallets to exclude from the Registered Institutions / Statistics display and CSV exports.
// This is a DISPLAY-ONLY filter — the underlying on-chain approval is untouched.
// Used for cases like the NUC admin wallet being mistakenly approved as an institution;
// once InstitutionRegistry.revokeInstitution() is deployed, this can be phased out in
// favor of properly revoking the wallet on-chain instead of hiding it client-side.
// Note: this is a lowercase array for easier comparison. 
// Use of version latest of The Graph subgraph is required for this to work, as older versions may not have the wallet data in the events.
const HIDDEN_WALLETS = [
    "0x44f586b4991b622fc44b31225aae0b85415efb6e" // NUC admin wallet, mistakenly self-approved as "University of Lagos"
];

const REG_ABI = [
    { "inputs": [], "name": "owner", "outputs": [{ "internalType": "address", "name": "", "type": "address" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "string", "name": "_name", "type": "string" }, { "internalType": "string", "name": "_acronym", "type": "string" }, { "internalType": "string", "name": "_website", "type": "string" }], "name": "requestRegistration", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_wallet", "type": "address" }], "name": "approveRegistration", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_wallet", "type": "address" }], "name": "rejectRegistration", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_wallet", "type": "address" }], "name": "isRegistered", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_wallet", "type": "address" }], "name": "getInstitution", "outputs": [{ "internalType": "string", "name": "name", "type": "string" }, { "internalType": "string", "name": "acronym", "type": "string" }, { "internalType": "string", "name": "website", "type": "string" }, { "internalType": "uint256", "name": "registrationTime", "type": "uint256" }], "stateMutability": "view", "type": "function" },
    { "inputs": [{ "internalType": "address", "name": "_wallet", "type": "address" }], "name": "getPendingInstitution", "outputs": [{ "internalType": "string", "name": "name", "type": "string" }, { "internalType": "string", "name": "acronym", "type": "string" }, { "internalType": "string", "name": "website", "type": "string" }], "stateMutability": "view", "type": "function" },
    { "anonymous": false, "inputs": [{ "indexed": true, "internalType": "address", "name": "wallet", "type": "address" }, { "indexed": false, "internalType": "string", "name": "name", "type": "string" }, { "indexed": false, "internalType": "string", "name": "acronym", "type": "string" }], "name": "RegistrationRequested", "type": "event" },
    { "anonymous": false, "inputs": [{ "indexed": true, "internalType": "address", "name": "wallet", "type": "address" }, { "indexed": false, "internalType": "string", "name": "name", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }], "name": "RegistrationApproved", "type": "event" },
    { "anonymous": false, "inputs": [{ "indexed": true, "internalType": "address", "name": "wallet", "type": "address" }, { "indexed": false, "internalType": "string", "name": "name", "type": "string" }], "name": "RegistrationRejected", "type": "event" }
];

const CERT_ABI = [
    { "inputs": [{ "components": [{ "internalType": "string", "name": "studentName", "type": "string" }, { "internalType": "string", "name": "studentId", "type": "string" }, { "internalType": "string", "name": "programme", "type": "string" }, { "internalType": "string", "name": "degreeClass", "type": "string" }, { "internalType": "uint256", "name": "completionYear", "type": "uint256" }, { "internalType": "string", "name": "email", "type": "string" }, { "internalType": "bytes32", "name": "docHash", "type": "bytes32" }, { "internalType": "string", "name": "ipfsCid", "type": "string" }], "internalType": "struct CertificateRegistry.CertificateInput", "name": "_input", "type": "tuple" }], "name": "issueCertificate", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "bytes32", "name": "_metaHash", "type": "bytes32" }, { "internalType": "string", "name": "_reason", "type": "string" }], "name": "revokeCertificate", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    {
        "inputs": [{ "internalType": "bytes32", "name": "_metaHash", "type": "bytes32" }],
        "name": "verifyCertificate",
        "outputs": [{ "components": [{ "internalType": "bytes32", "name": "metaHash", "type": "bytes32" }, { "internalType": "bytes32", "name": "docHash", "type": "bytes32" }, { "internalType": "string", "name": "ipfsCid", "type": "string" }, { "internalType": "string", "name": "institutionName", "type": "string" }, { "internalType": "string", "name": "institutionAcronym", "type": "string" }, { "internalType": "string", "name": "programme", "type": "string" }, { "internalType": "string", "name": "degreeClass", "type": "string" }, { "internalType": "string", "name": "studentName", "type": "string" }, { "internalType": "string", "name": "studentId", "type": "string" }, { "internalType": "string", "name": "email", "type": "string" }, { "internalType": "uint256", "name": "completionYear", "type": "uint256" }, { "internalType": "uint256", "name": "issuedAt", "type": "uint256" }, { "internalType": "address", "name": "issuer", "type": "address" }, { "internalType": "bool", "name": "isValid", "type": "bool" }, { "internalType": "string", "name": "revokeReason", "type": "string" }, { "internalType": "uint256", "name": "revokedAt", "type": "uint256" }], "internalType": "struct CertificateRegistry.Certificate", "name": "", "type": "tuple" }],
        "stateMutability": "view", "type": "function"
    },
    { "anonymous": false, "inputs": [{ "indexed": true, "internalType": "bytes32", "name": "metaHash", "type": "bytes32" }, { "indexed": true, "internalType": "address", "name": "issuer", "type": "address" }, { "indexed": false, "internalType": "string", "name": "institutionName", "type": "string" }, { "indexed": false, "internalType": "string", "name": "studentName", "type": "string" }, { "indexed": false, "internalType": "string", "name": "studentId", "type": "string" }, { "indexed": false, "internalType": "string", "name": "programme", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "issuedAt", "type": "uint256" }], "name": "CertificateIssued", "type": "event" }
];

let provider, signer, userAddress, isOwner = false, isReg = false, instData = null, computedDocHash = null;
let nucSessionToken = null;

const short = a => a ? a.slice(0, 6) + "..." + a.slice(-4) : "";
const fmtDate = u => {
    if (!u || Number(u) === 0) return "—";
    return new Date(Number(u) * 1000).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" });
};
const qrUrl = d => `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(d)}&margin=10`;

function copyTxt(t) {
    navigator.clipboard.writeText(t).then(() => {
        const b = event.target; const o = b.textContent; b.textContent = "Copied!";
        setTimeout(() => { b.textContent = o }, 1500);
    });
}
function setSt(id, type, msg) {
    const el = document.getElementById(id);
    const ico = type === "pending" ? '<span class="spin">⟳</span>' : type === "success" ? "✓" : "✗";
    el.className = "tx-st show tx-" + type;
    el.innerHTML = ico + " " + msg;
}
function clrSt(id) {
    const el = document.getElementById(id);
    el.className = "tx-st";
    el.innerHTML = "";
}

function switchTab(n) {
    cvLockPrivate();
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
    const pane = document.getElementById("pane-" + n);
    if (pane) pane.classList.add("active");
    sessionStorage.setItem("activeTab", n);
}


// ── LANDING SCREEN ────────────────────────────────────────────────────────
function enterPortal(role) {
    sessionStorage.setItem("selectedRole", role);
    sessionStorage.setItem("activeTab", role);
    const ls = document.getElementById("landingScreen");
    ls.classList.add("fade-out");
    setTimeout(() => { ls.style.display = "none"; }, 350);
    switchTab(role);
    document.body.classList.remove("tab-loading");
    document.getElementById("changeRoleBtn").classList.add("show");
}

function continuePrevious() {
    const role = sessionStorage.getItem("selectedRole") || sessionStorage.getItem("activeTab") || "verify";
    enterPortal(role);
}

function showLanding() {
    cvLockPrivate();
    const ls = document.getElementById("landingScreen");
    ls.style.display = "flex";
    ls.style.opacity = "0";
    setTimeout(() => { ls.style.opacity = "1"; }, 10);
    ls.classList.remove("fade-out");
    sessionStorage.removeItem("selectedRole");
    document.getElementById("changeRoleBtn").classList.remove("show");
    // Show continue option since they have a previous role
    document.getElementById("landingContinue").style.display = "block";
}


// ── MOBILE SIDEBAR ───────────────────────────────────────────────────────
function toggleSidebar() {
    document.getElementById("sidebarDrawer").classList.toggle("open");
    document.getElementById("sidebarOverlay").classList.toggle("show");
    // Always re-sync state when opening
    syncSidebar();
}
function closeSidebar() {
    document.getElementById("sidebarDrawer").classList.remove("open");
    document.getElementById("sidebarOverlay").classList.remove("show");
}

// Keep sidebar in sync with header state
function syncSidebar() {
    const addr = document.getElementById("walletAddr").textContent;
    const role = document.getElementById("walletRole").textContent;
    const netText = document.getElementById("netBadge").textContent;
    const isConnected = addr && addr.length > 0;
    const changeRoleVisible = document.getElementById("changeRoleBtn").classList.contains("show");

    // Network
    document.getElementById("sidebarNet").textContent = netText || "";

    // Wallet
    const sw = document.getElementById("sidebarWallet");
    if (isConnected) {
        sw.style.display = "block";
        document.getElementById("sidebarAddr").textContent = addr;
        document.getElementById("sidebarRoleLabel").textContent = role;
    } else {
        sw.style.display = "none";
    }

    // Buttons
    document.getElementById("sidebarChangeRole").style.display = changeRoleVisible ? "block" : "none";
    document.getElementById("sidebarConnect").style.display = isConnected ? "none" : "block";
    document.getElementById("sidebarConnect").textContent = isConnected ? "Connected" : "Connect Wallet";
    document.getElementById("sidebarDisconnect").style.display = isConnected ? "block" : "none";
}

// Auto-detect MetaMask account or network changes
if (window.ethereum) {
    window.ethereum.on("accountsChanged", async (accounts) => {
    cvLockPrivate();
        if (accounts.length === 0) {
            disconnectWallet();
            document.getElementById("walletPill").classList.remove("show");
            document.getElementById("connectBtn").textContent = "Connect Wallet";
            document.getElementById("connectBtn").disabled = false;
        } else {
            document.getElementById("connectBtn").textContent = "Reconnecting...";
            await connectWallet();
        }
    });
    window.ethereum.on("chainChanged", () => { window.location.reload(); });
}

async function cvOpenRequestedLookup(search = window.location.search) {
    const params=new URLSearchParams(search),hash=params.get('hash');
    if(!hash)return false;
    // Public record links take precedence over a remembered institution tab.
    // Preserve role/tab preferences and never reconnect a wallet for a lookup.
    const previousTab=sessionStorage.getItem('activeTab');
    switchTab('verify');
    if(previousTab===null)sessionStorage.removeItem('activeTab');else sessionStorage.setItem('activeTab',previousTab);
    document.getElementById('landingScreen').style.display='none';
    document.body.classList.remove('tab-loading');
    document.getElementById('changeRoleBtn').classList.add('show');
    cv22SelectVersion(params.get('version')==='v2.2'?'v2.2':'v1');
    document.getElementById('verifyHash').value=hash;
    await runVerify();
    return true;
}
// A public deep link opens verification before role restoration or wallet work.
window.addEventListener("load", async () => {

    if(await cvOpenRequestedLookup())return;

    // Check if user has already chosen a role — skip landing if so
    const selectedRole = sessionStorage.getItem("selectedRole");
    const savedTab = sessionStorage.getItem("activeTab");

    if (selectedRole) {
        // Skip landing, go straight to portal
        document.getElementById("landingScreen").style.display = "none";
        if (savedTab) switchTab(savedTab);
        document.body.classList.remove("tab-loading");
        document.getElementById("changeRoleBtn").classList.add("show");
    } else {
        // Show landing screen explicitly
        document.body.classList.remove("tab-loading");
        document.getElementById("landingScreen").style.display = "flex";
        if (savedTab) {
            document.getElementById("landingContinue").style.display = "block";
        }
        return;
    }

    // Preserve normal (non-link) registry selection behaviour.
    const requestedVersion = new URLSearchParams(window.location.search).get("version");
    cv22SelectVersion(requestedVersion === "v2.2" ? "v2.2" : "v1");

    // FIX 2: Only auto-reconnect if user has NOT explicitly disconnected
    if (window.ethereum && !sessionStorage.getItem("walletDisconnected")) {
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        if (accounts.length > 0) {
            provider = new ethers.BrowserProvider(window.ethereum);
            signer = await provider.getSigner();
            userAddress = await signer.getAddress();
            const net = await provider.getNetwork();
            const nb = document.getElementById("netBadge");
            nb.classList.add("show");
            if (Number(net.chainId) === AMOY_ID) {
                nb.className = "net-badge show ok";
                nb.textContent = "Polygon Amoy ✓";
            } else {
                nb.className = "net-badge show wrong";
                nb.textContent = "Wrong network — switch to Polygon Amoy";
            }
            document.getElementById("walletAddr").textContent = short(userAddress);
            document.getElementById("walletPill").classList.add("show");
            document.getElementById("disconnectBtn").style.display = "block";
            document.getElementById("connectBtn").textContent = "Connected";
            await detectRole();
        }
    }
});

async function connectWallet() {
    cvLockPrivate();
    if (!window.ethereum) {
        await cvDialog("MetaMask is not installed. Install from metamask.io.", {title:"Wallet required", informational:true});
        return;
    }
    // FIX 2: Clear disconnect flag when user manually connects
    sessionStorage.removeItem("walletDisconnected");
    const btn = document.getElementById("connectBtn");
    btn.textContent = "Connecting...";
    btn.disabled = true;
    try {
        provider = new ethers.BrowserProvider(window.ethereum);
        await provider.send("wallet_requestPermissions", [{ "eth_accounts": {} }]);
        await provider.send("eth_requestAccounts", []);
        signer = await provider.getSigner();
        userAddress = await signer.getAddress();
        const net = await provider.getNetwork();
        const nb = document.getElementById("netBadge");
        nb.classList.add("show");
        if (Number(net.chainId) === AMOY_ID) {
            nb.className = "net-badge show ok";
            nb.textContent = "Polygon Amoy ✓";
        } else {
            nb.className = "net-badge show wrong";
            nb.textContent = "Wrong network — switch to Polygon Amoy";
        }
        document.getElementById("walletAddr").textContent = short(userAddress);
        document.getElementById("disconnectBtn").style.display = "block";
        document.getElementById("walletPill").classList.add("show");
        btn.textContent = "Connected";
        await detectRole();
        syncSidebar();
    } catch (e) {
        btn.textContent = "Connect Wallet";
        btn.disabled = false;
        // Silently handle user rejection — not an error
        if (e.code !== 4001 && !e.message?.includes("rejected")) {
            console.error(e);
        }
    }
}

function disconnectWallet() {
    cvLockPrivate();
    ++cvHistoryRun; ++cvStatsRun; window._histData = []; window._statsData = null; document.getElementById("histContent").textContent = "Click Refresh to load your certificate history"; document.getElementById("statsContent").textContent = "Click Refresh to load statistics";
    for (const id of ["cv22AdminCard", "cv22PendingCard", "cv22RegisteredCard", "cv22InstitutionCard"]) { const el = document.getElementById(id); if (el) el.style.display = "none"; }
    // FIX 2: Set flag so auto-reconnect does not fire on next refresh
    sessionStorage.setItem("walletDisconnected", "true");
    provider = null;
    signer = null;
    userAddress = null;
    isOwner = false;
    nucSessionToken = null;
    document.getElementById("nucStorageCard").style.display = "none";
    isReg = false;
    instData = null;
    cvUnifiedAuth = null; ++cvUnifiedEpoch;
    document.getElementById("walletPill").classList.remove("show");
    document.getElementById("connectBtn").textContent = "Connect Wallet";
    document.getElementById("connectBtn").disabled = false;
    document.getElementById("connectBtn").style.display = "block";
    document.getElementById("disconnectBtn").style.display = "none";
    document.getElementById("netBadge").classList.remove("show");
    document.getElementById("instGate").style.display = "block";
    document.getElementById("instContent").style.display = "none";
    document.getElementById("adminGate").style.display = "block";
    document.getElementById("adminContent").style.display = "none";
    document.getElementById("adminDenied").style.display = "none";
    document.getElementById("regInstCard").style.display = "none";
    document.getElementById("statsCard").style.display = "none";
    syncSidebar();
}

async function detectRole() {
    cvLockPrivate();
    ++cvHistoryRun; ++cvStatsRun; window._histData = []; window._statsData = null; document.getElementById("histContent").textContent = "Click Refresh to load your certificate history";
    await cv22InstitutionRefresh(true);
}

function showAdmin() {
    document.getElementById("adminGate").style.display = "none";
    document.getElementById("adminDenied").style.display = "none";
    document.getElementById("adminContent").style.display = "block";
    document.getElementById("regInstCard").style.display = "block";
    document.getElementById("statsCard").style.display = "block";
    document.getElementById("nucStorageCard").style.display = "block";
    loadPending();
    loadRegistered();
    loadStats();
}

let cvDirectoryRun=0;
async function loadRegistered() {
 const el=document.getElementById('registeredList'), run=++cvDirectoryRun;
 if(!el)return;
 const version=document.getElementById('cvNucVersion')?.value||'all';
 const heading=document.querySelector('#regInstCard .card-hdr h2');
 const subtitle=document.querySelector('#regInstCard .card-hdr p');
 if(heading)heading.textContent=version==='v1'?'Registered Institutions (V1)':version==='v22'?'Registered Institutions (V2.2)':'Registered Institutions (V1 & V2.2)';
 if(subtitle)subtitle.textContent=version==='v1'?'V1 institutional directory':version==='v22'?'V2.2 institutional directory':'Unified directory of NUC-approved institutions';
 window._regData=[];
 const warnings=[], legacy=[], active=[];
 el.textContent='Loading registered institutions…';
 const tasks=[];
 if(version!=='v22') tasks.push((async()=>{
  const events=await cvGraphPage('registrationApproveds','wallet');
  const reg=new ethers.Contract(REGISTRY_ADDR,REG_ABI,cv22Reader());
  const wallets=[...new Set(events.map(e=>e.wallet.toLowerCase()))].filter(w=>!HIDDEN_WALLETS.includes(w));
  for(let i=0;i<wallets.length;i+=3) await Promise.all(wallets.slice(i,i+3).map(async wallet=>{try{if(!await reg.isRegistered(wallet))return;const d=await reg.getInstitution(wallet);legacy.push({name:d[0],acronym:d[1],website:d[2],wallet,status:'Active',version:'V1'});}catch{warnings.push('V1 institution read incomplete: '+wallet);}}));
 })().catch(()=>warnings.push('V1 directory discovery unavailable.')));
 if(version!=='v1') tasks.push((async()=>{
  const reg=cv22GovRead(), count=Number(await reg.nextInstitutionId());
  if(!Number.isSafeInteger(count)||count<1||count>10001)throw Error('Invalid counter');
  for(let i=1;i<count;i+=3) await Promise.all(Array.from({length:Math.min(3,count-i)},(_,j)=>i+j).map(async id=>{try{const d=await reg.getInstitution(id);active.push({name:d.name,acronym:d.acronym,website:d.website,wallet:d.currentWallet,status:CV22_GOV_STATUS[Number(d.status)]||'Unknown',version:'V2.2',id});}catch{warnings.push('V2.2 institution read incomplete: '+id);}}));
 })().catch(()=>warnings.push('V2.2 directory unavailable.')));
 await Promise.all(tasks);if(run!==cvDirectoryRun)return;
 const norm=x=>String(x||'').trim().toLowerCase();
 const rows=active.map(r=>({...r}));
 for(const r of legacy){const matches=rows.filter(a=>a.version==='V2.2'&&norm(a.name)===norm(r.name)&&norm(a.acronym)===norm(r.acronym)&&norm(a.wallet)===norm(r.wallet));if(matches.length===1){matches[0].version='V1 & V2.2';if(!matches[0].website)matches[0].website=r.website;}else rows.push(r);}
 rows.sort((a,b)=>a.name.localeCompare(b.name));window._regData=rows;
 el.replaceChildren();for(const w of warnings)el.append(cvHistoryNode('p',w));
 if(!rows.length){el.append(cvHistoryNode('p',warnings.length?'Directory incomplete. Refresh to retry.':'No registered institutions found.'));return;}
 const tools=cvHistoryNode('div');tools.style.cssText='display:flex;justify-content:flex-end;padding:12px 16px 0';const btn=cvHistoryNode('button','⬇ Export CSV');btn.className='btn btn-ghost btn-sm';btn.onclick=exportRegCSV;tools.append(btn);el.append(tools);
 cvHistoryTable(el,['Institution','Acronym','Website','Wallet','Status'],rows.map(r=>{const name=cvHistoryNode('strong',r.name);name.title=r.version;let website=r.website||'—';try{const u=new URL(r.website);if(['https:','http:'].includes(u.protocol)){website=cvHistoryNode('a',r.website);website.href=u.href;website.target='_blank';website.rel='noopener noreferrer';}}catch{}const wallet=cvHistoryNode('span',r.wallet.slice(0,10)+'…'+r.wallet.slice(-6));wallet.title=r.wallet;const status=cvHistoryNode('span',r.status);status.className='badge '+(r.status==='Active'?'b-green':'b-amber');status.title=r.version;return [name,r.acronym,website,wallet,status];}));
}
function exportRegCSV(){const rows=window._regData||[];if(rows.length)downloadCSV('certiverf_registered_institutions_'+(document.getElementById('cvNucVersion')?.value||'all')+'.csv',['Institution','Acronym','Website','Wallet','Status'],rows.map(r=>[r.name,r.acronym,r.website,r.wallet,r.status].map(cvCsvSafe)));}

function showInstitution(isPend = false) {
    for (const id of ["cv22AdminCard", "cv22PendingCard", "cv22RegisteredCard", "adminContent", "regInstCard", "statsCard", "nucStorageCard"]) { const el = document.getElementById(id); if (el) el.style.display = "none"; }
    document.getElementById("instGate").style.display = "none";
    document.getElementById("instContent").style.display = "block";
    document.getElementById("adminGate").style.display = "none";
    document.getElementById("adminDenied").style.display = "block";
    const t = document.getElementById("instTitle"), s = document.getElementById("instSub"),
        badge = document.getElementById("instStatBadge"), desc = document.getElementById("instStatDesc"),
        body = document.getElementById("instStatBody"), steps = document.getElementById("instSteps"),
        regC = document.getElementById("regCard"), issC = document.getElementById("issueCard"),
        revC = document.getElementById("revokeCard"), histC = document.getElementById("histCard");
    if (isReg && instData) {
        t.textContent = instData[0];
        s.textContent = "Registered institution — issue and manage certificates";
        badge.className = "badge b-green"; badge.textContent = "✓ Approved by NUC";
        desc.textContent = "Your institution is approved and active";
        body.innerHTML = `<p style="font-size:.875rem;color:var(--n700)"><strong>${instData[0]}</strong> (${instData[1]}) · ${instData[2]}<br/><span style="color:var(--n500)">Registered on ${fmtDate(instData[3])}</span></p>`;
        steps.innerHTML = `<div class="step"><span class="step-num">1</span><span class="step-text">Fill in graduate details</span></div><span class="step-arrow">→</span><div class="step"><span class="step-num">2</span><span class="step-text">Upload PDF to compute SHA-256 fingerprint</span></div><span class="step-arrow">→</span><div class="step"><span class="step-num">3</span><span class="step-text">Issue on blockchain — receive hash + QR code</span></div>`;
        regC.style.display = "none"; issC.style.display = "block"; revC.style.display = "block"; histC.style.display = "block";
    } else if (isPend) {
        t.textContent = "Registration Pending";
        s.textContent = "Your request awaits NUC review";
        badge.className = "badge b-amber"; badge.textContent = "⏳ Pending";
        desc.textContent = "Awaiting NUC approval";
        body.innerHTML = `<p style="font-size:.875rem;color:var(--n500)">Your registration has been submitted. You will be able to issue certificates once the NUC admin approves your request.</p>`;
        steps.style.display = "none";
        regC.style.display = "none"; issC.style.display = "none"; revC.style.display = "none"; histC.style.display = "none";
    } else {
        t.textContent = "Register Your Institution";
        s.textContent = "Submit a registration request to the NUC. Once approved, you can issue blockchain certificates.";
        badge.className = "badge b-gray"; badge.textContent = "Not Registered";
        desc.textContent = "Submit a registration request below";
        body.innerHTML = `<p style="font-size:.875rem;color:var(--n500)">Complete the form below and submit your registration to NUC for approval.</p>`;
        steps.innerHTML = `<div class="step"><span class="step-num">1</span><span class="step-text">Fill in your institution details</span></div><span class="step-arrow">→</span><div class="step"><span class="step-num">2</span><span class="step-text">Submit request to NUC Admin</span></div><span class="step-arrow">→</span><div class="step"><span class="step-num">3</span><span class="step-text">Once approved — issue certificates</span></div>`;
        regC.style.display = "block"; issC.style.display = "none"; revC.style.display = "none"; histC.style.display = "none";
    }
}

async function doRegister() {
    const name = document.getElementById("regName").value.trim(),
        acr = document.getElementById("regAcronym").value.trim(),
        web = document.getElementById("regWebsite").value.trim();
    if (!name || !acr) { setSt("regSt", "error", "Institution name and acronym are required."); return; }
    const btn = document.getElementById("regBtn"); btn.disabled = true;
    setSt("regSt", "pending", "Submitting registration to blockchain...");
    try {
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, signer);
        const tx = await reg.requestRegistration(name, acr, web, { maxPriorityFeePerGas: ethers.parseUnits('65', 'gwei'), maxFeePerGas: ethers.parseUnits('70', 'gwei'), gasLimit: 400000 });
        setSt("regSt", "pending", "Transaction submitted — awaiting confirmation...");
        await tx.wait();
        setSt("regSt", "success", "Registration submitted! NUC Admin will see your request automatically. Your wallet: " + userAddress);
        await detectRole();
    } catch (e) { setSt("regSt", "error", e.reason || e.message); btn.disabled = false; }
}

// V1: upload on PDF selection. Only a server-verified CID is eligible for issuance.
let cvV1Upload = null;
let cvV1Selection = 0;
async function onPdf(input) {
    const file = input.files[0];
    const selection = ++cvV1Selection;
    cvV1Upload = null;
    computedDocHash = null;
    document.getElementById('stuIpfs').value = '';
    document.getElementById('docHashDiv').style.display = 'none';
    const btn = document.getElementById('issueBtn');
    const isV1 = document.getElementById('issueVersion')?.value !== 'v2.2';
    if (file && isV1) {
        btn.disabled=true;
        const wallet=userAddress, activeSigner=signer;
        const accepted=await cvDialog('V1 uploads this PDF publicly to IPFS. Continue only with non-confidential test data.', {title:'Public PDF upload', action:'Upload PDF', destructive:true});
        if(selection!==cvV1Selection || wallet!==userAddress || activeSigner!==signer || document.getElementById('issueVersion')?.value==='v2.2') return;
        if(!accepted){input.value='';return;}
    }
    if (isV1) btn.disabled = true;
    if (!file) { if (isV1) btn.disabled = false; return; }
    try {
        const hash = await sha256Pdf(file);
        if (selection !== cvV1Selection) return;
        computedDocHash = hash;
        document.getElementById('docHashVal').textContent = hash;
        document.getElementById('docHashDiv').style.display = 'block';
        if (!isV1 || document.getElementById('issueVersion').value !== 'v1') return; // V2.2 remains local-only.
        if (!signer) throw new Error('Connect the approved institution wallet before selecting a PDF for V1.');
        setSt('issueSt', 'pending', 'Uploading PDF to Pinata and verifying its contents… Confirm the wallet signature.');
        const uploaded = await uploadCertificateToPinata(file, hash);
        if (selection !== cvV1Selection || input.files[0] !== file) return;
        if (!uploaded.cid || uploaded.docHash?.toLowerCase() !== hash.toLowerCase())
            throw new Error('Pinata response does not match the selected PDF.');
        cvV1Upload = { file, hash, cid: uploaded.cid };
        document.getElementById('stuIpfs').value = uploaded.cid;
        sessionStorage.setItem(`certiverf_pinata_${hash.toLowerCase()}`, uploaded.cid);
        setSt('issueSt', 'success', `PDF verified on IPFS. CID: ${uploaded.cid}. Ready to issue on blockchain.`);
    } catch (error) {
        if (selection !== cvV1Selection) return;
        cvV1Upload = null;
        setSt('issueSt', 'error', `Pinata upload/verification failed: ${error.message}. Blockchain issuance is blocked.`);
    } finally {
        if (selection === cvV1Selection && isV1 && document.getElementById('issueVersion')?.value !== 'v2.2')
            btn.disabled = !cvV1Upload;
    }
}

// V2.2 uses salted commitments; never upload a plaintext student PDF to public IPFS.
const CV22_REGISTRY = window.CERTIVERF_CONFIG.active.institutionRegistry;
const CV22_CERTIFICATE = window.CERTIVERF_CONFIG.active.certificateRegistry;
const CV22_REG_ABI = ['function isActiveIssuer(address) view returns (bool)', 'function institutionIdOf(address) view returns (uint256)', 'function getInstitution(uint256) view returns ((string name,string acronym,string website,address currentWallet,uint8 status))'];
const CV22_CERT_ABI = ['function issueCertificate(bytes32,bytes32,bytes32,bytes32,bytes32) returns (bytes32)', 'event CertificateIssued(bytes32 indexed certificateId,bytes32 indexed logicalId,uint256 indexed institutionId,address issuer,bytes32 docHash,bytes32 metadataCommitment)'];
function cvIssueVersionChanged() {
    const v = document.getElementById('issueVersion').value;
    for (const id of ['cvIssueChecks']) { const el=document.getElementById(id); if(el)el.hidden=v!=='v2.2'; }
    document.getElementById('issueVersionHint').textContent = v === 'v2.2'
        ? 'V2.2 encrypts the PDF locally. Save the private recovery record.'
        : 'V1 stores graduate details on-chain and uploads the PDF to IPFS. Only use test data.';
    document.getElementById('cvPdfHint').textContent = v === 'v2.2' ? 'PDF fingerprint is calculated locally. Encryption and upload occur on issuance.' : 'Selecting a PDF uploads it publicly after wallet approval.';
    document.getElementById('cvCidHint').textContent = v === 'v2.2' ? 'Encrypted CID appears after verified upload.' : 'Public CID appears after verified upload.';
    document.getElementById('stuIpfs').closest('.field').style.display = '';
    document.getElementById('stuIpfs').value = v === 'v2.2' ? '' : (cvV1Upload?.cid || '');
    document.getElementById('issueBtn').disabled = v === 'v1' && !cvV1Upload;
    if (v === 'v1' && document.getElementById('certPdf').files[0] && !cvV1Upload) { document.getElementById('certPdf').value=''; computedDocHash=null; document.getElementById('docHashDiv').style.display='none'; }
}
function cvStudentNames() {
    const get = id => document.getElementById(id).value.trim();
    const surname = get('stuSurname'), firstName = get('stuFirstName'), otherNames = get('stuOtherNames');
    document.getElementById('stuName').value = [surname, firstName, otherNames].filter(Boolean).join(' ');
    return { surname, firstName, otherNames };
}
function cvPrivatePart(v) { return String(v).normalize('NFC').trim().toUpperCase().replace(/[<>:"/\\|?*\x00-\x1f\x7f\s]+/g, '_').replace(/[. ]+$/g, '').slice(0, 48) || 'UNKNOWN'; }
function cv22SavePrivateRecord(record, filename) {
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function cv22UploadEncrypted(file, hash) {
    const challengeResponse = await cvApiFetch('/api/v22/pinata/challenge', { cache: 'no-store' });
    if (!challengeResponse.ok) throw new Error('V2.2 secure storage backend unavailable.');
    const { nonce } = await challengeResponse.json();
    const address = await signer.getAddress();
    const message = `Certiverf V2.2 encrypted upload\nWallet: ${address}\nNonce: ${nonce}\nCiphertext SHA-256: ${hash}`;
    const signature = await signer.signMessage(message);
    const body = new FormData();
    body.append('file', file, 'certificate.cvfenc');
    for (const [k, v] of Object.entries({ address, nonce, signature, ciphertextHash: hash })) body.append(k, v);
    const response = await cvApiFetch('/api/v22/pinata/upload', { method: 'POST', body });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.verified || !result.cid || result.ciphertextHash?.toLowerCase() !== hash.toLowerCase())
        throw new Error(result.error || 'Encrypted IPFS upload could not be verified.');
    return result;
}
// Stage 3: a fresh wallet proof for each automatic register save.
async function cvSaveInstitutionRecord(record, wallet, issuingSigner) {
    const ensureWallet = async () => {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (Number(await window.ethereum.request({method:'eth_chainId'})) !== AMOY_ID) throw Error('Switch MetaMask to Polygon Amoy');
        if (signer !== issuingSigner || userAddress?.toLowerCase() !== wallet.toLowerCase() || accounts[0]?.toLowerCase() !== wallet.toLowerCase()) throw Error('Wallet changed');
    };
    const post = (endpoint, body, token) => cvApiFetch('/api/v22/register/' + endpoint, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(120000) });
    await ensureWallet();
    const challenge = await post('challenge',{address:wallet.toLowerCase()});
    if (!challenge.ok) throw Error('Private register challenge failed: HTTP '+challenge.status);
    const { nonce, message } = await challenge.json();
    const signature = await issuingSigner.signMessage(message);
    await ensureWallet();
    const session = await post('session', { nonce, signature });
    if (!session.ok) throw Error('Private register authentication failed: HTTP '+session.status);
    const { token } = await session.json();
    await ensureWallet();
    const fields = ['studentName', 'studentId', 'programme', 'degreeClass', 'completionYear', 'email', 'encryptedCid', 'ciphertextHash', 'salt', 'docHash', 'certificateId', 'certificateRegistry'];
    if (record.commitmentVersion === 'abi-v2') fields.push(...CVIssuancePolicy.extra);
    const payload = Object.fromEntries(fields.map(f => [f, record[f]]));
    const response = await post('records', payload, token);
    if (!response.ok) throw Error('Private register save failed: HTTP '+response.status);
    const result = await response.json();
    if (!result.saved) throw Error('Private register save not confirmed');
    await ensureWallet();
    return result;
}

async function cvImportPrivateRecord(file, status) {
    const wallet = userAddress, currentSigner = signer;
    if (!wallet || !currentSigner) throw Error('Connect your institutional wallet first');
    if (!file || file.size > 65536) throw Error('Select a final PRIVATE.json file under 64 KB');
    let record;
    try { record = JSON.parse(await file.text()); } catch { throw Error('Invalid JSON file'); }
    if (record?.version !== 'v2.2' || record.format !== 'certiverf-aes256gcm-v1' || !/^0x[0-9a-fA-F]{64}$/.test(record.certificateId || '')) throw Error('Select the final V2.2 PRIVATE.json, not the RECOVERY file');
    // Earlier V2.2 exports omitted the registry. The server independently verifies
    // the certificate and commitments against its configured active contract.
    if (!Object.prototype.hasOwnProperty.call(record, 'certificateRegistry')) {
        record.certificateRegistry = CV22_CERTIFICATE;
    } else if (typeof record.certificateRegistry !== 'string' || record.certificateRegistry.toLowerCase() !== CV22_CERTIFICATE.toLowerCase()) {
        throw Error('Certificate belongs to a different registry');
    }
    const fields = ['studentName','studentId','programme','degreeClass','completionYear','email','encryptedCid','ciphertextHash','salt','docHash','certificateId','certificateRegistry'];
    if (record.commitmentVersion === 'abi-v2') fields.push(...CVIssuancePolicy.extra);
    if (fields.some(f => typeof record[f] !== 'string' || record[f].length > 1024)) throw Error('Missing or invalid academic metadata');
    const metadata = Object.fromEntries(fields.map(f => [f,record[f]]));
    record = null;
    status.textContent = 'Approve the private register access signature in MetaMask…';
    const result = await cvSaveInstitutionRecord(metadata, wallet, currentSigner);
    return (result.inserted ? 'Imported successfully. Encrypted record saved.' : 'Already imported. No duplicate created.') + (result.storageReferenceSaved ? ' Storage reference saved; automatic verification queued.' : '');
}

function cvMountPrivateImport() {
    const history = document.getElementById('histContent');
    if (!history || document.getElementById('cvPrivateImport')) return;
    const panel = document.createElement('div'); panel.id = 'cvPrivateImport'; panel.style.padding = '16px 20px';
    const button = document.createElement('button'); button.type = 'button'; button.className = 'btn btn-ghost btn-sm'; button.textContent = 'Import record';
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json'; input.hidden = true;
    const status = document.createElement('p'); status.setAttribute('role','status'); status.textContent = ''; button.title='Import final PRIVATE.json; PDF key stays on device.';
    button.onclick = () => { input.value = ''; input.click(); };
    input.onchange = async () => {
        const file = input.files[0]; input.value = ''; if (!file) return;
        const importWallet=userAddress;
        button.disabled = true;
        try { const result=await cvImportPrivateRecord(file,status); if(userAddress===importWallet){status.textContent=result; await loadHistory();} }
        catch(e) { status.textContent = 'Import not confirmed: '+(e?.code === 'ACTION_REJECTED' ? 'Signature declined' : /^Private register .*HTTP \d{3}$|^Connect your institutional wallet first$|^Select .*|^Invalid JSON file$|^Certificate belongs to a different registry$|^Missing or invalid academic metadata$|^Wallet changed$|^Private register save not confirmed$/.test(e.message) ? e.message : 'Wallet or network error'); }
        finally { button.disabled = false; }
    };
    panel.append(button,input,status); history.before(panel);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',cvMountPrivateImport,{once:true}); else cvMountPrivateImport();

async function cvIssueV22() {
    const student = cvStudentNames();
    if (!student.surname || !student.firstName) { setSt('issueSt', 'error', 'Enter surname and first name.'); return; }
    const btn = document.getElementById('issueBtn');
    if (btn.disabled || cvIssuanceBusy) return;
    const get = id => document.getElementById(id).value.trim();
    const name = get('stuName'), id = get('stuId'), prog = get('stuProg'), cls = get('stuClass'), year = get('stuYear'), email = get('stuEmail');
    const pdf = document.getElementById('certPdf').files[0];
    if (!name || !id || !prog || !cls || !/^\d{4}$/.test(year) || !pdf) { setSt('issueSt', 'error', 'Complete all required fields and select a PDF.'); return; }
    if (!signer || !userAddress) { setSt('issueSt', 'error', 'Connect an approved institution wallet.'); return; }
    if (!document.getElementById('cvIssueReviewed').checked) return setSt('issueSt','error','Review the PDF and tick the confirmation before issuing.');
    btn.disabled = true; cvIssuanceBusy = true;
    const issuingWallet = userAddress, issuingSigner = signer;
    const correction = cvCorrection, snapshot = cvIssueSnapshot();
    let submittedHash = null, confirmedId = null;
    const ensure = async () => { await cvEnsureIssuer(issuingWallet,issuingSigner); if(!document.getElementById('cvIssueReviewed').checked || snapshot!==cvIssueSnapshot() || pdf!==document.getElementById('certPdf').files[0] || correction!==cvCorrection || document.getElementById('issueVersion').value!=='v2.2') throw Error('Issuance details changed. Check again before signing.'); };
    try {
        const reg = new ethers.Contract(CV22_REGISTRY, CV22_REG_ABI, cv22Reader());
        if (!(await reg.isActiveIssuer(userAddress))) throw new Error('This wallet is not an active V2.2 institution issuer. NUC must approve it in the V2.2 registry.');
        const institutionId = await reg.institutionIdOf(userAddress);
        const institution = await reg.getInstitution(institutionId);
        const institutionCode = String(institution.acronym ?? institution[1] ?? '').trim();
        if (!institutionCode) throw Error('Institution acronym unavailable.');
        const privatePrefix = [institutionCode, id, student.surname].map(cvPrivatePart).join('-');
        const chain = await provider.getNetwork();
        if (Number(chain.chainId) !== 80002) throw new Error('Switch MetaMask to Polygon Amoy (80002).');
        if (!pdf.name.toLowerCase().endsWith('.pdf') || pdf.size > 10 * 1024 * 1024) throw new Error('Select a PDF of at most 10 MB.');
        await ensure();
        setSt('issueSt', 'pending', 'Checking selected PDF against the academic details…');
        const pdfReview = await cvCheckIssuePdf(institution, { requireReview:true }); await ensure();
        const pdfSummary = pdfReview.matchedCount+' PDF field'+(pdfReview.matchedCount===1?'':'s')+' automatically matched; '+pdfReview.institutionReviewedCount+' confirmed through institution review.';
        const docHash = await sha256Pdf(pdf);
        const request = await cvIssuanceAccess(issuingWallet, issuingSigner);
        const preflightBody = { studentName:name, studentId:id, programme:prog, degreeClass:cls, completionYear:year, credentialReference:cvIssueReference(), docHash, supersedes:correction?.certificateId || ethers.ZeroHash };
        const plan = await request('preflight', preflightBody); await ensure();
        if (correction && !plan.predecessorRevoked) throw Error('Step 1 is still required: revoke the original, then return here to issue the replacement. No replacement transaction submitted.');
        // Fail before uploading another encrypted PDF if fee data is unavailable.
        let feeOverrides = await cvAmoyFeeOverrides(cv22Reader()); await ensure();
        const salt = ethers.hexlify(ethers.randomBytes(32));
        const logicalId = plan.logicalId;
        const identityCommitment = CVIssuancePolicy.commitments({ ...plan, studentName:name, studentId:id, salt, programme:prog, degreeClass:cls, completionYear:year, email, encryptedCid:'pending', ciphertextHash:ethers.ZeroHash }, ethers).identity;
        // Encrypt locally; only ciphertext leaves the browser. No student identifiers in Pinata metadata.
        setSt('issueSt', 'pending', 'Encrypting PDF locally (AES-256-GCM)…');
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const plaintext = await pdf.arrayBuffer();
        const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
        const rawKey = await crypto.subtle.exportKey('raw', key);
        const hex = bytes => '0x' + Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
        const ciphertextHash = hex(await crypto.subtle.digest('SHA-256', ciphertext));
        const encryptedFile = new File([ciphertext], 'certificate.cvfenc', { type: 'application/octet-stream' });
        setSt('issueSt', 'pending', 'Uploading encrypted certificate to Pinata… Approve the wallet signature.');
        await ensure();
        const stored = await cv22UploadEncrypted(encryptedFile, ciphertextHash); await ensure();
        document.getElementById('stuIpfs').value = stored.cid;
        // Commitment binds CID, ciphertext hash and disclosed metadata to the certificate.
        const metadataCommitment = CVIssuancePolicy.commitments({ ...plan, studentName:name, studentId:id, salt, programme:prog, degreeClass:cls, completionYear:year, email, encryptedCid:stored.cid, ciphertextHash }, ethers).metadata;
        const recovery = {
            version: 'v2.2', format: 'certiverf-aes256gcm-v1',
            encryptedCid: stored.cid, ciphertextHash, docHash, iv: hex(iv), aes256Key: hex(rawKey),
            salt, logicalId, identityCommitment, metadataCommitment, commitmentVersion:plan.commitmentVersion, credentialReference:plan.credentialReference, supersedes:plan.supersedes,
            institutionCode, institutionId: String(institutionId), studentSurname: student.surname, studentFirstName: student.firstName, studentOtherNames: student.otherNames, keyId: 'CVF-KEY-' + privatePrefix + '-' + logicalId.slice(2, 26), certificateRegistry: CV22_CERTIFICATE, studentName: name, studentId: id, programme: prog, degreeClass: cls, completionYear: year, email
        };
        // Save recovery material BEFORE submitting the blockchain transaction.
        cv22SavePrivateRecord(recovery, 'CertiVerf-' + privatePrefix + '-' + stored.cid.slice(-12) + '-RECOVERY-PRIVATE.json');
        await ensure();
        // Recheck the latest predecessor and private duplicates immediately before submission.
        const refreshed = await request('preflight',preflightBody); await ensure();
        if(refreshed.logicalId!==logicalId || (correction && !refreshed.predecessorRevoked)) throw Error('Credential state changed. Check again.');
        const cert = new ethers.Contract(CV22_CERTIFICATE, CV22_CERT_ABI, issuingSigner);
        const args = [logicalId, identityCommitment, metadataCommitment, docHash, plan.supersedes];
        feeOverrides = await cvAmoyFeeOverrides(cv22Reader());
        const estimated = await cert.issueCertificate.estimateGas(...args,feeOverrides);
        await ensure();
        setSt('issueSt','pending','Review the transaction in MetaMask. Estimated priority fee: '+ethers.formatUnits(feeOverrides.maxPriorityFeePerGas,'gwei')+' gwei; maximum fee per gas: '+ethers.formatUnits(feeOverrides.maxFeePerGas,'gwei')+' gwei.');
        const tx = await cert.issueCertificate(...args, { ...feeOverrides, gasLimit: estimated * 120n / 100n });
        submittedHash = tx.hash;
        setSt('issueSt', 'pending', 'V2.2 transaction submitted: ' + tx.hash + '. Awaiting confirmation...');
        const receipt = await tx.wait();
        if (!receipt || receipt.status !== 1) throw new Error('Transaction was not confirmed successfully.');
        let certificateId = '';
        for (const log of receipt.logs) { try { const ev = cert.interface.parseLog(log); if (ev?.name === 'CertificateIssued') { certificateId = ev.args.certificateId; break; } } catch { } }
        if (!certificateId) throw new Error('Transaction confirmed but certificate ID could not be extracted. Inspect ' + tx.hash);
        confirmedId = certificateId;
        const record = { ...recovery, certificateId, transactionHash: tx.hash };
        // Receipt may arrive after an account switch. Always retain recovery, never display another wallet’s details.
        cv22SavePrivateRecord(record, 'CertiVerf-' + privatePrefix + '-' + certificateId.slice(2, 14) + '-PRIVATE.json');
        await cvEnsureIssuer(issuingWallet,issuingSigner);
        cvCorrection = null; document.getElementById('cvCorrectionPanel').hidden = true;
        document.getElementById('cvIssueReviewed').checked = false;
        document.getElementById('issueBtn').textContent = 'Issue certificate on blockchain';
        document.getElementById('issuedHash').textContent = certificateId;
        document.getElementById('issueResult').style.display = 'block';
        const qr = document.getElementById('issueQR'); qr.style.display = 'flex';
        document.getElementById('issueQRImg').src = qrUrl(PAGE_URL + '?version=v2.2&hash=' + certificateId);
        setSt('issueSt', 'success', 'V2.2 certificate issued. Encrypted PDF stored on IPFS. Save the downloaded PRIVATE records securely: they contain the only decryption key. Never share them publicly.');
        let privateRecordSaved = false;
        try {
            setSt('issueSt', 'pending', 'Certificate issued successfully. Sign the private register access message to save academic details.');
            await cvSaveInstitutionRecord(record, issuingWallet, issuingSigner);
            privateRecordSaved = true;
            if (signer === issuingSigner && userAddress === issuingWallet) setSt('issueSt', 'success', 'Certificate issued. Private institutional record saved. '+pdfSummary+' Keep the downloaded PRIVATE JSON securely; it contains the PDF decryption key.');
        } catch (error) {
            console.error('Private register save failed:', error.message);
            if (signer === issuingSigner && userAddress === issuingWallet) setSt('issueSt', 'success', 'Certificate issued on-chain, but private register save was not confirmed. Keep the final PRIVATE JSON for later import. Do not reissue.');
        }
        return { success: true, certificateId, transactionHash: tx.hash, privateRecordSaved };
    } catch (e) { const detail = confirmedId ? 'Certificate confirmed: '+confirmedId+'. Keep the final PRIVATE JSON and import it if needed. Do not reissue.' : submittedHash ? 'Transaction submitted: '+submittedHash+'. Check its receipt before retrying; do not issue again while its outcome is unknown.' : cvIssuanceErrorMessage(e); cvShowIssueError(detail); return { success: false, error: detail, submittedHash, confirmedId }; }
    finally { btn.disabled = false; cvIssuanceBusy = false; }
}

async function doIssue(options = {}) {
    if (!cvUnifiedAllowed("issue", document.getElementById("issueVersion").value)) return setSt("issueSt", "error", "Not authorised for this registry.");
    const student = cvStudentNames();
    if (!student.surname || !student.firstName) { setSt('issueSt', 'error', 'Enter surname and first name.'); return; }
    if (document.getElementById('issueVersion')?.value === 'v2.2') return cvIssueV22();
    const diagnostic = options?.diagnostic === true;
    const btn = document.getElementById("issueBtn");
    const resultEl = document.getElementById("issueResult");
    const ipfsField = document.getElementById("stuIpfs");

    let stage = "validation";

    function report(type, message) {
        setSt("issueSt", type, message);
        console.log(`[CERTIVERF][${type.toUpperCase()}] ${message}`);
    }

    function fail(message) {
        report("error", message);
        return {
            success: false,
            stage,
            error: message,
            transactionSubmitted: false
        };
    }

    // Prevent simultaneous issuance attempts.
    if (btn.disabled) {
        return fail("Another certificate issuance is already in progress.");
    }

    const name = document.getElementById("stuName").value.trim();
    const id = document.getElementById("stuId").value.trim();
    const prog = document.getElementById("stuProg").value.trim();
    const cls = document.getElementById("stuClass").value;
    const yr = Number(document.getElementById("stuYear").value);
    const em = document.getElementById("stuEmail").value.trim();
    const pdf = document.getElementById("certPdf").files[0];

    if (!name || !id || !prog || !cls ||
        !Number.isInteger(yr) || yr <= 0) {
        return fail("Complete all required certificate fields.");
    }

    if (!pdf) {
        return fail("Select a certificate PDF before issuance.");
    }

    if (!signer) {
        return fail("Connect your institution wallet first.");
    }

    if (!pdf.name.toLowerCase().endsWith(".pdf") ||
        pdf.type && pdf.type !== "application/pdf") {
        return fail("Only PDF certificate files are accepted.");
    }

    btn.disabled = true;
    resultEl.style.display = "none";

    let transactionSubmitted = false;
    let transactionHash = null;

    try {
        // STEP 1: Calculate PDF SHA-256.
        stage = "pdf-hashing";
        report("pending", "Calculating certificate SHA-256...");

        const dHash = await sha256Pdf(pdf);

        computedDocHash = dHash;

        document.getElementById("docHashVal").textContent = dHash;
        document.getElementById("docHashDiv").style.display = "block";

        // STEP 2: Require the successful, verified upload for this exact File.
        stage = 'pinata-upload';
        if (!cvV1Upload || cvV1Upload.file !== pdf || cvV1Upload.hash.toLowerCase() !== dHash.toLowerCase())
            throw new Error('PDF has not passed Pinata retrieval verification. Select the PDF again and wait for the CID.');
        const ipfs = cvV1Upload.cid;
        ipfsField.value = ipfs;

        // STEP 3: Prepare the issuance transaction.
        stage = "transaction-preparation";

        const cert = new ethers.Contract(CERT_ADDR, CERT_ABI, signer);

        const certificateData = [
            name,
            id,
            prog,
            cls,
            BigInt(yr),
            em,
            dHash,
            ipfs
        ];

        // STEP 4: Estimate gas using the actual certificate data.
        stage = "gas-estimation";
        report("pending", "Estimating blockchain gas. No transaction submitted...");

        const estimatedGas =
            await cert.issueCertificate.estimateGas(certificateData);

        const gasLimit = (estimatedGas * 120n) / 100n;

        const diagnosticResult = {
            success: true,
            stage: "gas-estimation",
            estimatedGas: estimatedGas.toString(),
            suggestedGasLimit: gasLimit.toString(),
            pdfSHA256: dHash,
            pinataCID: ipfs,
            transactionSubmitted: false
        };

        console.table(diagnosticResult);

        // DIAGNOSTIC MODE: stop safely before blockchain submission.
        if (diagnostic) {
            report(
                "success",
                `GAS DIAGNOSTIC SUCCESSFUL | ` +
                `Estimated gas: ${estimatedGas} | ` +
                `Suggested limit: ${gasLimit} | ` +
                `No blockchain transaction submitted.`
            );

            return diagnosticResult;
        }

        // STEP 5: Submit transaction.
        stage = "transaction-submission";

        report(
            "pending",
            `Estimated gas: ${estimatedGas}. ` +
            `Gas limit: ${gasLimit}. Confirm transaction in MetaMask...`
        );

        const tx = await cert.issueCertificate(
            certificateData,
            { gasLimit }
        );

        transactionSubmitted = true;
        transactionHash = tx.hash;

        stage = "transaction-confirmation";
        report(
            "pending",
            `Transaction submitted: ${transactionHash}. Awaiting confirmation...`
        );

        const receipt = await tx.wait();

        if (!receipt || receipt.status !== 1) {
            throw new Error("Certificate issuance transaction reverted.");
        }

        // STEP 6: Extract the certificate metadata hash.
        stage = "receipt-processing";

        let mHash = "";

        for (const log of receipt.logs) {
            try {
                const parsed = cert.interface.parseLog(log);

                if (parsed?.name === "CertificateIssued") {
                    mHash = parsed.args.metaHash;
                    break;
                }
            } catch {
                // Ignore unrelated contract logs.
            }
        }

        document.getElementById("issuedHash").textContent =
            mHash || "Event hash not found; inspect transaction receipt.";

        // STEP 7: Generate verification QR.
        const issueQR = document.getElementById("issueQR");
        issueQR.style.display = "none";

        if (mHash) {
            const verificationLink = PAGE_URL + "?hash=" + mHash;
            const issueQREl = document.getElementById("issueQRImg");

            issueQREl.onerror = () => {
                issueQR.style.display = "none";
            };

            issueQREl.src = qrUrl(verificationLink);
            issueQR.style.display = "flex";
        }

        resultEl.style.display = "block";

        report(
            "success",
            "CERTIFICATE ISSUED SUCCESSFULLY. " +
            `Transaction: ${transactionHash}`
        );

        return {
            success: true,
            stage: "completed",
            metaHash: mHash,
            pdfSHA256: dHash,
            pinataCID: ipfs,
            transactionHash,
            estimatedGas: estimatedGas.toString(),
            gasLimit: gasLimit.toString(),
            transactionSubmitted: true
        };

    } catch (error) {
        console.error(`[CERTIVERF][${stage}]`, error);

        const message =
            error.shortMessage ||
            error.reason ||
            error.message ||
            "Unknown certificate issuance error.";

        report("error", `${stage.toUpperCase()} FAILED: ${message}`);

        return {
            success: false,
            stage,
            error: message,
            transactionSubmitted,
            transactionHash
        };

    } finally {
        btn.disabled = false;
    }
}



async function doRevoke() {
    const h = document.getElementById("revokeHash").value.trim(), r = document.getElementById("revokeReason").value.trim();
    if (!h || !r) { setSt("revokeSt", "error", "Both fields are required."); return; }
    if (!/^0x[0-9a-fA-F]{64}$/.test(h)) { setSt('revokeSt','error','Enter a valid certificate ID.'); return; }
    const version=document.getElementById('revokeVersion').value;
    if (!cvUnifiedAllowed('revoke', version)) return setSt('revokeSt','error','Not authorised for this registry.');
    if (!signer || !userAddress) { setSt('revokeSt','error','Connect your institution wallet.'); return; }
    const dialogWallet=userAddress, dialogSigner=signer;
    if (!await cvDialog(version==='v1'?'This permanently revokes the certificate and publishes the reason.':'This permanently revokes the certificate. Keep the private reason receipt securely.', {title:'Revoke certificate?',action:'Continue to MetaMask',destructive:true})) return;
    if(dialogWallet!==userAddress || dialogSigner!==signer || version!==document.getElementById('revokeVersion').value || h!==document.getElementById('revokeHash').value.trim() || r!==document.getElementById('revokeReason').value.trim()) return;
    const btn = document.getElementById("revokeBtn"); btn.disabled = true;
    setSt("revokeSt", "pending", "Submitting revocation...");
    try {
        const wallet=userAddress, activeSigner=signer;
        let cert, reason=r, receipt=null;
        if(version==='v2.2') {
            cert=new ethers.Contract(CV22_CERTIFICATE,[...CV22_VERIFY_CERT_ABI,'function revokeCertificate(bytes32,bytes32)'],activeSigner);
            const verified=await cert.verifyCertificate(h);
            const reg=new ethers.Contract(CV22_REGISTRY,['function canManageCertificates(address,uint256) view returns (bool)'],cv22Reader());
            if(!await reg.canManageCertificates(wallet,verified.record.institutionId)) throw Error('Not authorised to manage this certificate');
            if(verified.record.revoked) throw Error('Certificate already revoked');
            const salt=ethers.hexlify(crypto.getRandomValues(new Uint8Array(32)));
            reason=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['string','bytes32'],[r,salt]));
            receipt={version:'v2.2',certificateRegistry:CV22_CERTIFICATE,certificateId:h,reason:r,salt,reasonCommitment:reason};
            cv22SavePrivateRecord(receipt,'CertiVerf-revocation-'+h.slice(2,18)+'-PRIVATE.json');
        } else cert=new ethers.Contract(CERT_ADDR,CERT_ABI,activeSigner);
        if(wallet!==userAddress || activeSigner!==signer || Number(await window.ethereum.request({method:'eth_chainId'}))!==AMOY_ID) throw Error('Wallet or network changed');
        const tx = await cert.revokeCertificate(h, reason, { maxPriorityFeePerGas: ethers.parseUnits('65', 'gwei'), maxFeePerGas: ethers.parseUnits('70', 'gwei'), gasLimit: 300000 });
        setSt("revokeSt", "pending", "Awaiting confirmation...");
        await tx.wait();
        setSt("revokeSt", "success", version==='v2.2'?"Certificate revoked. Reason commitment recorded.":"Certificate revoked. Public reason recorded.");
        document.getElementById("revokeReason").value="";
        loadHistory();
        btn.disabled = false;
    } catch (e) { setSt("revokeSt", "error", e.reason || e.message); btn.disabled = false; }
}


function downloadCSV(filename, headers, rows) {
    const escape = v => {
        const s = String(v ?? "");
        return s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")
            ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = [headers.map(escape).join(","),
    ...rows.map(r => r.map(escape).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

// Indexed issuance discovery; blockchain remains authoritative for validity.
async function cvGraphPage(entity, fields, filter = '') {
    let cursor = '', rows = [];
    do {
        const query = `{ ${entity}(first: 1000, orderBy: id, orderDirection: asc, where: {id_gt: "${cursor}" ${filter}}) { id ${fields} } _meta { block { number } hasIndexingErrors } }`;
        const res = await fetch(GRAPH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
        const json = await res.json();
        if (!res.ok || json.errors?.length || !Array.isArray(json.data?.[entity]) || json.data._meta?.hasIndexingErrors) throw Error(json.errors?.[0]?.message || 'Subgraph unavailable or indexing errors detected');
        const page = json.data[entity]; rows.push(...page);
        if (page.length < 1000) return rows;
        const next = page[page.length - 1].id; if (next === cursor) throw Error('Pagination did not advance'); cursor = next;
    } while (true);
}
function cvHistoryNode(tag, value) { const el = document.createElement(tag); if (value !== undefined) el.textContent = String(value); return el; }
function cvHistoryTable(out, headers, rows) {
    const scroll = cvHistoryNode('div'); scroll.style.overflowX = 'auto'; const table = cvHistoryNode('table'); table.className = 'hist-tbl';
    const head = cvHistoryNode('thead'), tr = cvHistoryNode('tr'); headers.forEach(h => tr.append(cvHistoryNode('th', h))); head.append(tr); table.append(head);
    const body = cvHistoryNode('tbody'); rows.forEach(row => { const tr = cvHistoryNode('tr'); row.forEach(v => { const td = cvHistoryNode('td'); if (v instanceof Node) td.append(v); else td.textContent = String(v ?? ''); tr.append(td); }); body.append(tr); }); table.append(body); scroll.append(table); out.append(scroll);
}
async function cvHistoryRecords(wallet = null) {
    const rpc = cv22Reader(), reg = new ethers.Contract(CV22_REGISTRY, CV22_REG_ABI, rpc);
    const warnings = [], records = [];
    const tasks = [(async () => {
        if (wallet && !await new ethers.Contract(REGISTRY_ADDR, REG_ABI, rpc).isRegistered(wallet)) return;
        const rows = await cvGraphPage('certificateIssueds', 'metaHash issuer institutionName studentName studentId programme issuedAt', wallet ? `, issuer: "${wallet.toLowerCase()}"` : '');
        records.push(...rows.map(c => ({ ...c, version: 'V1', certificateId: c.metaHash, registry: CERT_ADDR })));
    })(), (async () => {
        let filter = ''; if (wallet) { const id = await reg.institutionIdOf(wallet); if (id === 0n) return; const inst = await reg.getInstitution(id); if (inst.currentWallet.toLowerCase() !== wallet.toLowerCase()) return; filter = `, institutionId: "${id}"`; }
        const rows = await cvGraphPage('v22CertificateIssueds', 'certificateId institutionId issuer docHash blockTimestamp transactionHash', filter);
        records.push(...rows.map(c => ({ ...c, version: 'V2.2', registry: CV22_CERTIFICATE, issuedAt: c.blockTimestamp, studentName: '', studentId: '', programme: '' })));
    })()];
    const results = await Promise.allSettled(tasks); results.forEach((r, i) => { if (r.status === 'rejected') warnings.push(`${i ? 'V2.2' : 'V1'} history incomplete: ${r.reason.message}`); });
    const unique = [...new Map(records.map(c => [c.registry.toLowerCase() + ':' + c.certificateId.toLowerCase(), c])).values()];
    const v1 = new ethers.Contract(CERT_ADDR, CERT_ABI, rpc), v22 = new ethers.Contract(CV22_CERTIFICATE, CV22_VERIFY_CERT_ABI, rpc);
    const names = new Map();
    for (let i = 0; i < unique.length; i += 3) await Promise.all(unique.slice(i, i + 3).map(async c => {
        c.status = 'Status unconfirmed';
        if (c.version === 'V2.2') {
            if (!names.has(c.institutionId)) names.set(c.institutionId, reg.getInstitution(c.institutionId).catch(() => null));
            const inst = await names.get(c.institutionId); c.institutionName = inst?.name || 'Institution #' + c.institutionId; c.currentWallet = inst?.currentWallet || '';
        }
        try { if (c.version === 'V1') { const r = await v1.verifyCertificate(c.certificateId); c.status = r.isValid ? 'Valid' : 'Revoked'; } else { const r = await v22.verifyCertificate(c.certificateId); if (String(r.record.institutionId) !== String(c.institutionId)) throw Error('Institution mismatch'); const status = CV22_STATUSES[Number(r.status)]; c.status = r.currentlyValid && status === 'Valid' ? 'Valid' : !r.currentlyValid && status && status !== 'Valid' ? status : 'Status unconfirmed'; Object.assign(c,await cvHistoryChainDetails(c,r.record,v22)); } } catch (e) { console.warn('Certificate status unavailable', c.certificateId, e); }
    }));
    if (unique.some(c=>c.replacementLookupFailed)) warnings.push('Some replacement links could not be checked. Those records retain their on-chain status.');
    return { records: unique.sort((a, b) => Number(b.issuedAt) - Number(a.issuedAt)), warnings };
}
async function cvHistoryChainDetails(c, record, contract) {
    const result={logicalId:record.logicalId||'',supersedes:record.supersedes||'',replacementId:'',replacementVerified:false,replacementLookupFailed:false};
    if (c.status!=='Revoked') return result;
    const validId=id=>/^0x[0-9a-f]{64}$/i.test(id||'') && !/^0x0{64}$/i.test(id);
    try {
        if (!record.revoked || String(c.institutionId)!==String(record.institutionId)) throw Error('Revoked record not confirmed');
        if (!validId(result.logicalId)) throw Error('Missing credential identifier');
        const latest=await contract.latestByInstitutionAndLogicalId(record.institutionId,result.logicalId);
        if (!validId(latest)) throw Error('Missing latest credential');
        if (latest.toLowerCase()===c.certificateId.toLowerCase()) return result;
        const replacement=(await contract.verifyCertificate(latest)).record;
        if (String(replacement.institutionId)!==String(record.institutionId) || replacement.logicalId?.toLowerCase()!==result.logicalId.toLowerCase() || !validId(replacement.supersedes) || BigInt(replacement.issuedAt??0)===0n) throw Error('Replacement link not confirmed');
        result.replacementId=latest; result.replacementVerified=true;
    } catch { result.replacementLookupFailed=true; }
    return result;
}
function cvHistoryIsReplaced(c) {
    return c.version==='V2.2' && c.status==='Revoked' && c.replacementVerified===true && !c.replacementLookupFailed && /^0x[0-9a-f]{64}$/i.test(c.replacementId||'') && !/^0x0{64}$/i.test(c.replacementId) && c.replacementId.toLowerCase()!==c.certificateId.toLowerCase();
}
function cvHistoryMatchesFilter(c, filter) {
    return filter==='All statuses' || (filter==='Replaced (revoked)' ? cvHistoryIsReplaced(c) : c.status===filter);
}
function cvHistoryStatusCell(c) {
    const cell=cvHistoryNode('div'),status=cvHistoryNode('span',c.status);cell.append(status);
    const id=cvHistoryIsReplaced(c)?c.replacementId:c.supersedes;
    if(c.version==='V2.2' && /^0x[0-9a-f]{64}$/i.test(id||'') && !/^0x0{64}$/i.test(id)) {
        const link=cvHistoryNode('a',cvHistoryIsReplaced(c)?'Replaced — view latest':'Replaces earlier record');
        link.href=PAGE_URL+'?version=v2.2&hash='+encodeURIComponent(id);link.title=id;link.style.display='block';cell.append(link);
    }
    return cell;
}
let cvHistoryRun = 0, cvStatsRun = 0;
async function loadHistory() {
    if(cvHistoryBusy)return;
    if (cvHistorySession && cvHistorySession.expires > Date.now()) return cvUnlockPrivate(true);
    cvLockPrivate();
    const el = document.getElementById('histContent'), wallet = userAddress, run = ++cvHistoryRun;
    el.textContent = 'Loading V1 and V2.2 history…'; if (!wallet) return;
    try {
        const {records,warnings} = await cvHistoryRecords(wallet);
        if (run !== cvHistoryRun || userAddress !== wallet) return;
        cvPublicHistory={records,warnings,wallet}; cvRenderUnified(records,warnings,false);
    } catch(e) { if(run===cvHistoryRun && userAddress===wallet) el.textContent='History unavailable. Try Refresh.'; }
}
function cvCsvSafe(v) { return /^[\s]*[=+\-@\t\r]/.test(String(v ?? '')) ? "'" + v : v; }
function exportHistCSV() { document.getElementById('cvUnifiedExport')?.click(); }
function cvRenderUnified(records,warnings,unlocked,authorize) {
    const el=document.getElementById('histContent'), run=cvPrivateRun, historyRun=cvHistoryRun;
    const current=()=>run===cvPrivateRun && historyRun===cvHistoryRun;
    // A missing optional correction module must never lock otherwise valid private records.
    const correctionAvailable=unlocked && typeof cvCorrectionHistoryAction==='function';
    el.replaceChildren(); window._histData=[];
    const search=cvHistoryNode('input'); search.type='search'; search.placeholder='Search certificates…'; search.setAttribute('aria-label',search.placeholder); search.style.width='100%';
    const filter=cvHistoryNode('select'); filter.setAttribute('aria-label','Certificate status');
    const options=['All statuses',...CV22_STATUSES.filter(st=>st!=='Superseded'),'Replaced (revoked)',...(records.some(c=>c.status==='Superseded')?['Superseded']:[]),'Status unconfirmed'];
    for(const st of options) {const opt=cvHistoryNode('option',st);opt.value=st;filter.append(opt);}
    const btn=cvHistoryNode('button',unlocked?'Export private CSV':'Export CSV');btn.id='cvUnifiedExport';btn.type='button';btn.className='btn btn-ghost btn-sm';
    const notice=cvHistoryNode('p');notice.setAttribute('role','status');
    const table=cvHistoryNode('div');
    const filtered=()=>records.filter(c=>cvHistoryMatchesFilter(c,filter.value)&&[c.studentName,c.studentId,c.programme,c.certificateId,c.degreeClass,c.completionYear,c.status,c.version,cvHistoryIsReplaced(c)?'Replaced':'',c.replacementId||''].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
    const render=()=>{if(!current())return;table.replaceChildren();const list=filtered();table.append(cvHistoryNode('p',list.length+' of '+records.length+' records'));cvHistoryTable(table,['Version','Graduate / ID','Programme','Degree class','Completion year','Issued','Status','Certificate ID',...(correctionAvailable?['Correction']:[])],list.map(c=>{const b=cvHistoryNode('button',c.certificateId.slice(0,14)+'… Copy');b.className='copy-btn';b.title=c.certificateId;b.onclick=()=>navigator.clipboard.writeText(c.certificateId);return [c.version,[c.studentName,c.studentId].filter(Boolean).join(' / ') || (c.version==='V2.2'?'Private':'—'),c.programme || (c.version==='V2.2'?'Private':'—'),c.degreeClass||'—',c.completionYear||'—',fmtDate(c.issuedAt),cvHistoryStatusCell(c),b,...(correctionAvailable?[cvCorrectionHistoryAction(c)]:[])];}));};
    const exportRows=async()=>{try{if(!current())return;if(unlocked)await authorize();if(!current())return;downloadCSV('certiverf_certificate_history.csv',['Version','Registry','Certificate ID','Institution ID','Student Name','Student ID','Programme','Degree class','Completion year','Issued','Status','Replaces certificate','Latest replacement'],filtered().map(c=>[c.version,c.registry,c.certificateId,c.institutionId||'',c.studentName,c.studentId,c.programme,c.degreeClass,c.completionYear,fmtDate(c.issuedAt),c.status,c.supersedes||'',c.replacementId||''].map(cvCsvSafe)));notice.textContent='CSV download requested.';}catch{if(current())cvLockPrivate();}};
    btn.onclick=async()=>{if(!current())return;if(unlocked && !await cvDialog('Export confidential graduate data to this device?',{title:'Export private records?',action:'Export CSV'}))return;if(current())await exportRows();};
    search.oninput=render;filter.onchange=render;
    el.append(cvHistoryNode('p',unlocked?'Saved graduate details shown.':'Unlock to view saved graduate details.'));
    warnings.forEach(w=>el.append(cvHistoryNode('p',w)));const tools=cvHistoryNode('div');tools.className='cv-history-tools';tools.append(search,filter,btn);el.append(tools,notice,table);render();
}

async function loadPending() {
    const list = document.getElementById("pendingList");
    list.innerHTML = `<div class="empty"><span class="ei spin">⟳</span><p>Loading pending applications...</p></div>`;
    try {
        const query = `{
            registrationRequesteds(orderBy: blockTimestamp, orderDirection: asc, first: 1000) {
                wallet
                name
                acronym
            }
            registrationApproveds(first: 1000) {
                wallet
            }
            registrationRejecteds(first: 1000) {
                wallet
            }
        }`;
        const res = await fetch(GRAPH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query })
        });
        const json = await res.json();
        if (json.errors) throw new Error(json.errors[0].message);
        if (!json.data) throw new Error("No data returned from The Graph");

        const requested = json.data.registrationRequesteds || [];
        const decided = new Set([
            ...(json.data.registrationApproveds || []).map(e => e.wallet.toLowerCase()),
            ...(json.data.registrationRejecteds || []).map(e => e.wallet.toLowerCase())
        ]);

        // Dedupe requests per wallet (keep latest request if someone re-applied), then drop anyone already approved/rejected
        const byWallet = {};
        for (const r of requested) byWallet[r.wallet.toLowerCase()] = r;
        const candidates = Object.values(byWallet).filter(r => !decided.has(r.wallet.toLowerCase()));

        if (candidates.length === 0) {
            list.innerHTML = `<div class="empty"><span class="ei">✅</span><p>No pending applications at this time.</p></div>`;
            return;
        }

        // Cross-check each candidate against live contract state (covers subgraph indexing lag / edge cases)
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, provider);
        list.innerHTML = "";
        let shownAny = false;
        for (const item of candidates) {
            let stillPending = false; let web = "";
            try { const pd = await reg.getPendingInstitution(item.wallet); stillPending = true; web = pd[2] || ""; } catch { }
            if (!stillPending) continue;
            shownAny = true;
            const el = document.createElement("div"); el.className = "pend-row";
            el.innerHTML = `<div class="pend-info"><h3>${item.name} <span style="font-weight:400;color:var(--n500)">(${item.acronym})</span></h3>${web ? `<p>${web}</p>` : ""}<div class="pend-addr">${item.wallet}</div></div><div class="pend-acts"><button class="btn btn-green btn-sm" onclick="doApprove('${item.wallet}','${item.name}')">✓ Approve</button><button class="btn btn-danger btn-sm" onclick="doReject('${item.wallet}','${item.name}')">✗ Reject</button></div>`;
            list.appendChild(el);
        }
        if (!shownAny) {
            list.innerHTML = `<div class="empty"><span class="ei">✅</span><p>No pending applications at this time.</p></div>`;
        }
    } catch (e) {
        list.innerHTML = `<div class="empty"><span class="ei">⚠️</span><p style="color:var(--n700);font-size:.85rem">${e.message}<br/><br/>Use the <strong>Look Up an Institution</strong> tool below if the subgraph is temporarily unavailable.</p></div>`;
    }
}

async function doApprove(addr, name) {
    setSt("adminSt", "pending", `Approving ${name}...`);
    try {
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, signer);
        const tx = await reg.approveRegistration(addr, { maxPriorityFeePerGas: ethers.parseUnits('65', 'gwei'), maxFeePerGas: ethers.parseUnits('70', 'gwei'), gasLimit: 500000 });
        setSt("adminSt", "pending", "Awaiting confirmation...");
        await tx.wait();
        const lsApp = JSON.parse(localStorage.getItem("cv_approved") || "[]");
        if (!lsApp.find(i => i.wallet.toLowerCase() === addr.toLowerCase()))
            lsApp.push({ wallet: addr, name: name, approvedAt: Date.now() });
        localStorage.setItem("cv_approved", JSON.stringify(lsApp));
        setSt("adminSt", "success", `${name} approved — can now issue certificates.`);
        await loadPending();
        loadRegistered();
    } catch (e) { setSt("adminSt", "error", e.reason || e.message); }
}

async function doReject(addr, name) {
    const dialogWallet=userAddress, dialogSigner=signer;
    if (!await cvDialog(`Reject the application from ${name}?`, {title:'Reject application?',action:'Continue to MetaMask',destructive:true})) return;
    if(dialogWallet!==userAddress || dialogSigner!==signer) return;
    setSt("adminSt", "pending", `Rejecting ${name}...`);
    try {
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, signer);
        const tx = await reg.rejectRegistration(addr, { maxPriorityFeePerGas: ethers.parseUnits('65', 'gwei'), maxFeePerGas: ethers.parseUnits('70', 'gwei'), gasLimit: 300000 });
        await tx.wait();
        setSt("adminSt", "success", `${name} rejected.`);
        await loadPending();
    } catch (e) { setSt("adminSt", "error", e.reason || e.message); }
}

async function doLookup() {
    const addr = document.getElementById("lookupAddr").value.trim(), out = document.getElementById("lookupResult");
    if (!addr) return;
    out.innerHTML = `<p style="font-size:.82rem;color:var(--n400)">Looking up...</p>`;
    try {
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, provider);
        const ok = await reg.isRegistered(addr);
        if (ok) {
            const d = await reg.getInstitution(addr);
            const lsApp = JSON.parse(localStorage.getItem("cv_approved") || "[]");
            if (!lsApp.find(i => i.wallet.toLowerCase() === addr.toLowerCase())) {
                lsApp.push({ wallet: addr, name: d[0], approvedAt: Date.now() });
                localStorage.setItem("cv_approved", JSON.stringify(lsApp));
            }
            loadRegistered();
            out.innerHTML = `<div style="background:var(--g50);border:1px solid var(--g200);border-radius:8px;padding:16px"><span class="badge b-green">✓ Registered</span><p style="margin-top:10px;font-weight:700">${d[0]} (${d[1]})</p><p style="color:var(--n500);font-size:.82rem">${d[2]}</p><p style="color:var(--n500);font-size:.78rem;margin-top:4px">Registered ${fmtDate(d[3])}</p></div>`;
        } else {
            let pend = false; let pd = { name: "", acronym: "", website: "" };
            try { const r = await reg.getPendingInstitution(addr); pend = true; pd = { name: r[0], acronym: r[1], website: r[2] }; } catch { }
            if (pend) {
                out.innerHTML = `<div style="background:var(--gold-bg);border:1px solid #EDD9A3;border-radius:8px;padding:18px">
                    <span class="badge b-amber">⏳ Pending Approval</span>
                    <p style="margin-top:12px;font-weight:700;font-size:.95rem">${pd.name} (${pd.acronym})</p>
                    ${pd.website ? `<p style="color:var(--n500);font-size:.82rem;margin-top:4px">${pd.website}</p>` : ""}
                    <p style="font-family:monospace;font-size:.72rem;color:var(--n400);margin-top:6px;word-break:break-all">${addr}</p>
                    <div style="display:flex;gap:10px;margin-top:16px">
                        <button class="btn btn-green btn-sm" onclick="doApprove('${addr}','${pd.name}')">✓ Approve</button>
                        <button class="btn btn-danger btn-sm" onclick="doReject('${addr}','${pd.name}')">✗ Reject</button>
                    </div>
                </div>`;
            } else {
                out.innerHTML = `<div style="background:#FFF5F5;border:1px solid #FECACA;border-radius:8px;padding:14px"><span class="badge b-red">Not Registered</span></div>`;
            }
        }
    } catch (e) { out.innerHTML = `<p style="font-size:.82rem;color:var(--revoked)">Error: ${e.message}</p>`; }
}


// Phase 4: Compare a presented PDF to the registered on-chain document digest.
// This check works with the deployed V1 contract and does not fetch the IPFS copy.
// Stage 7B.4.1B: independent evidence results; never infer identity from a PDF.
let cvEvidence = null, cvEvidenceActiveId = null, cvAcademicEpoch = 0;
function cvResetAcademicEvidence() {
    cvAcademicEpoch++;
    const out=document.getElementById('academicOutcome'); if(out) out.textContent='';
    if(cvEvidence && cvEvidenceActiveId) { cvEvidence['Academic metadata consistency']='NOT CHECKED — authorised commitment validation required'; cvRenderEvidence(); }
}
function cvApplyAcademicEvidence(id,data) {
    if(!cvEvidence || cvEvidenceActiveId!==id.toLowerCase()) return;
    const labels={match:'PASSED — all six academic fields matched',mismatch:'MISMATCH — academic claims differ; review OCR and record',partial_match:'INCONCLUSIVE — one or more academic fields not checked'};
    cvEvidence['Academic metadata consistency']=labels[data.outcome] || 'INCONCLUSIVE — unrecognised comparison result'; cvRenderEvidence();
}
function cvRenderEvidence() {
    const panel = document.getElementById('cvEvidenceReport');
    if (!panel) return;
    panel.replaceChildren();
    if (!cvEvidence) return;
    const heading = document.createElement('h3'); heading.textContent = 'Verification evidence';
    const grid = document.createElement('div'); grid.className = 'cert-grid';
    for (const [label, value] of Object.entries(cvEvidence)) grid.append(cv22Cell(label, value));
    panel.append(heading, grid);
}
function cvStartEvidence(valid, status, legacy) {
    cvEvidence = {
        'Blockchain validity': (valid ? 'PASSED — ' : 'FAILED — ') + status,
        'Document integrity': 'NOT CHECKED — no PDF comparison completed',
        'Academic metadata consistency': legacy ? 'NOT CHECKED — on-chain fields displayed; presented claims not compared' : 'NOT CHECKED — authorised commitment validation required'
    };
    cvRenderEvidence();
}
function cvDocumentEvidence(value) {
    if (cvEvidence) { cvEvidence['Document integrity'] = value; cvRenderEvidence(); }
}
function clearPdfVerification() {
    cvResetAcademicEvidence(); cvEvidenceActiveId=null; cvEvidence = null; cvRenderEvidence();
    const outcome = document.getElementById("pdfVerifyOutcome");
    if (outcome) { outcome.className = "tx-st"; outcome.textContent = ""; }
    // An uploaded PDF change invalidates the previous combined verdict.
    const card = document.getElementById("certCard");
    if (card) card.style.display = "none";
}

function setVerificationHero(kind) {
    const hero = document.getElementById("certHero");
    const states = {
        verified: ["🛡️", "VALID RECORD — EXACT PDF MATCH", "The presented PDF matches the registered SHA-256. Holder identity has not been checked.", true],
        record: ["ℹ️", "VALID RECORD — DOCUMENT NOT CHECKED", "The blockchain record is valid on Polygon Amoy. Document authenticity and holder identity have not been established.", true],
        mismatch: ["🚫", "VALID RECORD — PDF FINGERPRINT MISMATCH", "The PDF differs in bytes from the registered document. This is not proof of forgery; scans and re-saved PDFs can differ. Further verification is required.", false],
        inconclusive: ["⚠️", "DOCUMENT VERIFICATION INCONCLUSIVE", "The presented PDF could not be authenticated against a usable on-chain document hash.", false],
        revoked: ["🚫", "CERTIFICATE REVOKED", "This certificate has been revoked by the issuing institution.", false]
    };
    const [icon, title, detail, positive] = states[kind];
    const css = positive ? "valid" : "revoked";
    hero.innerHTML = `<span class="shield-icon shield-${css}">${icon}</span><div class="result-title ${css}">${title}</div><div class="result-sub">${detail}</div>`;
}

async function sha256Pdf(file) {
    if (!file || !file.name.toLowerCase().endsWith(".pdf")) throw new Error("Select a PDF file.");
    if (!file.size) throw new Error("The PDF is empty.");
    const bytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return "0x" + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

async function verifyPresentedPdf(c) {
    const file = document.getElementById("verifyPdf")?.files?.[0];
    if (!file) return; // Legacy hash-only verification remains available.
    const out = document.getElementById("pdfVerifyOutcome");
    out.className = "tx-st show tx-pending";
    out.textContent = "Calculating presented PDF fingerprint...";
    cvDocumentEvidence("PENDING — calculating SHA-256");
    try {
        const actual = await sha256Pdf(file);
        const registered = String(c.docHash || "").toLowerCase();
        if (!/^0x[0-9a-f]{64}$/.test(registered) || /^0x0{64}$/.test(registered)) {
            cvDocumentEvidence("INCONCLUSIVE — no usable registered fingerprint");
            if (c.isValid) setVerificationHero("inconclusive");
            out.className = "tx-st show tx-error";
            out.textContent = "INCONCLUSIVE: This blockchain record has no usable registered PDF fingerprint. PDF integrity cannot be established.";
            return;
        }
        const matched = actual === registered;
        cvDocumentEvidence(matched ? "PASSED — exact PDF match" : "FAILED — byte fingerprint mismatch; not proof of forgery");
        setVerificationHero(!c.isValid ? "revoked" : matched ? "verified" : "mismatch");
        out.className = "tx-st show " + (matched ? "tx-success" : "tx-error");
        out.textContent = (matched ? "PDF MATCH: Presented PDF bytes match the on-chain docHash." : "PDF MISMATCH: Presented PDF differs from the registered document.") +
            " Presented SHA-256: " + actual + " | Registered SHA-256: " + registered +
            " | Certificate status: " + (c.isValid ? "valid" : "revoked") + ".";
    } catch (e) {
        if (c.isValid) setVerificationHero("inconclusive");
        out.className = "tx-st show tx-error";
        cvDocumentEvidence("INCONCLUSIVE — PDF check could not complete");
        out.textContent = "PDF integrity check failed: " + e.message;
    }
}

async function runVerify() {
    const controls = ["verifyHash", "verifyVersion", "verifyPdf"].map(id => document.getElementById(id));
    if (document.getElementById("verifyBtn").disabled) return;
    controls.forEach(el => { if (el) el.disabled = true; });
    try { await runVerifyInternal(); } finally { controls.forEach(el => { if (el) el.disabled = false; }); }
}
async function runVerifyInternal() {
    if (document.getElementById("verifyVersion")?.value === "v2.2") {
        const hash = document.getElementById("verifyHash").value.trim();
        clearPdfVerification();
        document.getElementById("certCard").style.display = "none";
        if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) { setSt("verifySt", "error", "Enter a valid 66-character certificate identifier."); return; }
        const btn = document.getElementById("verifyBtn"); btn.disabled = true;
        setSt("verifySt", "pending", "Checking V2.2 on Polygon Amoy...");
        try { await cv22Verify(hash); clrSt("verifySt"); }
        catch (e) { console.warn("V2.2 verification:", e); setSt("verifySt", "error", e.message === "Certificate not found in either configured V2.2 registry. For V1 records select V1." ? e.message : "Verification could not be completed. Please try again."); }
        finally { btn.disabled = false; }
        return;
    }
    const hash = document.getElementById("verifyHash").value.trim();
    document.getElementById("certCard").style.display = "none";
    clearPdfVerification();
    if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) { setSt("verifySt", "error", "Enter a valid certificate hash — starts with 0x, exactly 66 characters."); return; }
    const btn = document.getElementById("verifyBtn"); btn.disabled = true;
    setSt("verifySt", "pending", "Querying Polygon Amoy blockchain...");
    try {
        const rp = cv22Reader();
        const cert = new ethers.Contract(CERT_ADDR, CERT_ABI, rp);
        const c = await cert.verifyCertificate(hash);
        clrSt("verifySt");
        showResult(c, hash);
        await verifyPresentedPdf(c);
    } catch (e) {
        console.warn("V1 verification:", e);
        const msg = e.reason === "Certificate not found" || e.revert?.args?.[0] === "Certificate not found" || /reverted.*Certificate not found/i.test(e.shortMessage || "") ? "No certificate found for this hash. Please check and try again." : "Verification could not be completed. Please try again.";
        setSt("verifySt", "error", msg);
    } finally { btn.disabled = false; }
}

function clearResult() {
    cvOcrClear();
    if (document.getElementById("verifyBtn").disabled) return;
    document.getElementById("verifyHash").value = "";
    document.getElementById("verifyPdf").value = "";
    clearPdfVerification();
    document.getElementById("certCard").style.display = "none";
    clrSt("verifySt");
}

function showResult(c, hash) {
    const valid = c.isValid;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    cvStartEvidence(valid, valid ? "Valid" : "Revoked", true);
    setVerificationHero(valid ? "record" : "revoked");
    document.getElementById("certFields").innerHTML = `
    <div class="cf"><div class="cf-lbl">Student Name</div><div class="cf-val">${esc(c.studentName)}</div></div>
    <div class="cf"><div class="cf-lbl">Student ID</div><div class="cf-val">${esc(c.studentId)}</div></div>
    <div class="cf full"><div class="cf-lbl">Issuing Institution</div><div class="cf-val">${esc(c.institutionName)} (${esc(c.institutionAcronym)})</div></div>
    <div class="cf full"><div class="cf-lbl">Programme</div><div class="cf-val">${esc(c.programme)}</div></div>
    <div class="cf"><div class="cf-lbl">Degree Classification</div><div class="cf-val">${esc(c.degreeClass)}</div></div>
    <div class="cf"><div class="cf-lbl">Completion Year</div><div class="cf-val">${c.completionYear.toString()}</div></div>
    <div class="cf"><div class="cf-lbl">Date Issued (On-Chain)</div><div class="cf-val">${fmtDate(c.issuedAt)}</div></div>
    <div class="cf"><div class="cf-lbl">Issuing Wallet</div><div class="cf-val mono">${c.issuer}</div></div>
    <div class="cf full"><div class="cf-lbl">Certificate Identifier (legacy metaHash)</div><div class="cf-val mono">${hash}<button class="copy-btn" style="margin-left:12px" onclick="copyTxt('${hash}')">Copy</button></div></div>
    <div class="cf full"><div class="cf-lbl">Document Fingerprint (SHA-256 docHash)</div><div class="cf-val mono">${c.docHash}</div></div>
    ${/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/.test(c.ipfsCid) ? `<div class="cf full"><div class="cf-lbl">IPFS Document</div><div class="cf-val"><a href="https://ipfs.io/ipfs/${c.ipfsCid}" target="_blank" rel="noopener" style="color:var(--g600)">${c.ipfsCid}</a></div></div>` : ""}
    ${!valid ? `<div class="cf full alert"><div class="cf-lbl">Revocation Reason</div><div class="cf-val">${esc(c.revokeReason)}</div><div class="cf-lbl" style="margin-top:10px">Revoked On</div><div class="cf-val">${fmtDate(c.revokedAt)}</div></div>` : ""}`;
    if (valid) {
        const link = PAGE_URL + "?hash=" + hash;
        // FIX 3: QR with error fallback
        const qrEl = document.getElementById("qrImg");
        qrEl.src = qrUrl(link);
        qrEl.onerror = () => { document.getElementById("qrSec").style.display = "none"; };
        document.getElementById("qrSec").classList.add("qr-sec");
        document.getElementById("qrSec").style.display = "flex";
    } else {
        document.getElementById("qrSec").style.display = "none";
    }
    document.getElementById("resultActs").innerHTML = `<button class="btn btn-ghost btn-sm" onclick="window.print()">🖨️ Print / Save PDF</button><button class="btn btn-ghost btn-sm" onclick="copyTxt('${hash}')">📋 Copy Hash</button><button class="btn btn-ghost btn-sm" onclick="clearResult()">✕ Clear</button>`;
    document.getElementById("certCard").style.display = "block";
    document.getElementById("certCard").scrollIntoView({ behavior: "smooth" });
}

async function loadStats() {
    const el = document.getElementById('statsContent'), wallet = userAddress, run = ++cvStatsRun; window._statsData = null; el.textContent = 'Loading V1 and V2.2 statistics…'; if (!isOwner) return;
    try {
        const { records, warnings } = await cvHistoryRecords(); if (run !== cvStatsRun || userAddress !== wallet || !isOwner) return;
        const groups = new Map(); for (const c of records) { const key = c.registry.toLowerCase() + ':' + (c.version === 'V1' ? c.issuer.toLowerCase() : c.institutionId); if (!groups.has(key)) groups.set(key, { version: c.version, registry: c.registry, name: c.institutionName, id: c.institutionId || '', wallet: c.currentWallet || c.issuer, rows: [] }); groups.get(key).rows.push(c); }
        const count = (rows, status) => rows.filter(c => c.status === status).length;
        const summarize = rows => [rows.length, count(rows, 'Valid'), count(rows, 'Revoked'), count(rows, 'Superseded'), count(rows, 'Institution revoked'), count(rows, 'Status unconfirmed')];
        const data = [...groups.values()].map(g => [g.version, g.registry, g.name, g.id, g.wallet, ...summarize(g.rows)]); window._statsData = data;
        el.replaceChildren(); el.append(cvHistoryNode('p', 'Indexed issuance statistics — V1 and active V2.2; previous V2.2 deployment excluded. Institutions without issued certificates are not listed.'));
        warnings.forEach(w => el.append(cvHistoryNode('p', w)));
        const headers = ['Issued', 'Valid', 'Revoked', 'Superseded', 'Institution revoked', 'Unconfirmed'];
        cvHistoryTable(el, ['Version', ...headers], ['V1', 'V2.2', 'Combined'].map(v => [v, ...summarize(v === 'Combined' ? records : records.filter(c => c.version === v))]));
        const btn = cvHistoryNode('button', 'Export CSV'); btn.className = 'btn btn-ghost btn-sm'; btn.onclick = exportStatsCSV; el.append(btn);
        cvHistoryTable(el, ['Version', 'Institution', 'Institution ID', 'Wallet', ...headers], data.map(r => [r[0], ...r.slice(2)]));
    } catch (e) { if (run === cvStatsRun && userAddress === wallet) el.textContent = e.message; }
}
function exportStatsCSV() { const data = window._statsData; if (!data?.length) return; downloadCSV('certiverf_statistics.csv', ['Version', 'Registry', 'Institution', 'Institution ID', 'Wallet', 'Issued', 'Valid', 'Revoked', 'Superseded', 'Institution revoked', 'Unconfirmed'], data.map(r => r.map(cvCsvSafe))); }

// Phase 4.2: authenticated, server-mediated IPFS upload.
// No Pinata token is ever sent to the browser.
async function uploadCertificateToPinata(file, expectedHash) {
    if (!signer) throw new Error("Connect your approved institution wallet first.");
    const challengeResponse = await cvApiFetch("/api/pinata/challenge", { cache: "no-store" });
    if (!challengeResponse.ok) throw new Error("Secure Pinata service unavailable. Start the Phase 4.2 server.");
    const challenge = await challengeResponse.json();
    const address = await signer.getAddress();
    const message = `Certiverf Pinata upload\nWallet: ${address}\nNonce: ${challenge.nonce}\nDocument SHA-256: ${expectedHash}`;
    const signature = await signer.signMessage(message);
    const body = new FormData();
    body.append("file", file, file.name);
    body.append("address", address);
    body.append("nonce", challenge.nonce);
    body.append("signature", signature);
    body.append("docHash", expectedHash);
    const response = await cvApiFetch("/api/pinata/upload", { method: "POST", body });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        // Pinata may have returned a CID even though the gateway integrity check failed.
        // Display it for diagnosis, but NEVER treat this as permission to issue on-chain.
        if (result.cid && typeof result.cid === "string") {
            const cidField = document.getElementById("stuIpfs");
            if (cidField) cidField.value = result.cid;
        }
        throw new Error(result.error || "Pinata upload failed.");
    }
    if (result.docHash?.toLowerCase() !== expectedHash.toLowerCase() || !result.cid)
        throw new Error("Upload result did not match the selected PDF.");
    return result;
}


// Phase 4.4.1 — authenticated read-only monitoring inside the existing NUC tab.
async function loadNucStorage() {
    const target = document.getElementById('nucStorageContent');
    if (!isOwner || !signer) { target.textContent = 'Connect the NUC contract-owner wallet first.'; return; }
    const requestSigner = signer, requestWallet = userAddress;
    target.textContent = 'Authenticating and loading institutional inventory…';
    try {
        async function fetchOverview() {
            return cvApiFetch('/api/nuc/storage-overview', { headers: { Authorization: `Bearer ${nucSessionToken}` }, cache: 'no-store' });
        }
        let response = nucSessionToken ? await fetchOverview() : { status: 401 };
        if (response.status === 401) {
            const challengeResponse = await cvApiFetch('/api/nuc/challenge', { cache: 'no-store' });
            if (!challengeResponse.ok) throw new Error('NUC API unavailable. Run Certiverf through the local Node server.');
            const challenge = await challengeResponse.json();
            const signature = await signer.signMessage(challenge.message);
            const sessionResponse = await cvApiFetch('/api/nuc/session', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nonce: challenge.nonce, signature })
            });
            if (!sessionResponse.ok) throw new Error('Admin wallet authentication rejected.');
            nucSessionToken = (await sessionResponse.json()).token;
            response = await fetchOverview();
        }
        if (!response.ok) throw new Error('Unable to load institutional storage statistics.');
        const data = await response.json();
        if (!isOwner || signer !== requestSigner || userAddress !== requestWallet) return;
        target.replaceChildren();
        const summary = document.createElement('p');
        summary.textContent = `Inventory records: ${data.totalInventoryRecords} · Uploads awaiting on-chain confirmation: ${data.uploadedUnconfirmed} · Reconciled: ${data.reconciledRecords} · Invalid inventory rows: ${data.malformedRows}`;
        target.appendChild(cvHistoryNode('h3','V2.2 registered institutions'));
        const formatBytes=value=>{if(!Number.isFinite(value)||value<0)return 'Unknown';if(value<1024)return value+' B';const units=['KiB','MiB','GiB','TiB'];let v=value/1024,i=0;while(v>=1024&&i<units.length-1){v/=1024;i++;}return v.toFixed(2)+' '+units[i];};
        const discoveryLabel=r=>r.discoveryState==='indexed_verified'?'Discovery verified':r.discoveryState==='stale_or_unknown'?'Stale / unknown':'Unknown';
        const coverage=r=>{if(r.discoveryState!=='indexed_verified')return 'Unknown';const total=r.legacyIndexed+r.indexedCertificates,verified=r.legacyVerified+r.encryptedVerified;return total?`${verified}/${total} (${(100*verified/total).toFixed(1)}%)`:'No indexed issuance';};
        target.appendChild(cvHistoryNode('p',`Last successful discovery: ${data.lastDiscoveryAt?new Date(data.lastDiscoveryAt).toLocaleString():'Unavailable'} · Indexed block: ${data.indexedBlock??'Unknown'}`));
        cvHistoryTable(target,['ID','Institution','V1 certificates','V1 documents verified','V2.2 certificates','V2.2 documents verified','Private academic records','Recovery coverage','Discovery'],(data.activeInstitutions||[]).map(r=>[r.id,r.name+' ('+r.code+')',r.legacyIndexed??'Unknown',r.legacyVerified??'Unknown',r.indexedCertificates??'Unknown',r.encryptedVerified??'Unknown',r.privateRecords??'Unavailable',coverage(r),discoveryLabel(r)]));
        target.appendChild(cvHistoryNode('h3','Document storage sizes'));
        cvHistoryTable(target,['Institution','V1 verified storage','V2.2 verified storage','Combined verified storage','Logged encrypted files','Logged encrypted storage'],(data.activeInstitutions||[]).map(r=>[r.code,formatBytes(r.legacyVerifiedBytes),formatBytes(r.encryptedVerifiedBytes),formatBytes(r.combinedVerifiedBytes),r.loggedFiles,formatBytes(r.loggedBytes)]));
        target.appendChild(cvHistoryNode('p','Verified storage counts unique reconciled document CIDs, not total IPFS or database usage. Logged encrypted storage may include uploads awaiting issuance. Certificate counts are limited to indexed history; stale discovery is not proof of zero issuance.'));
        target.appendChild(cvHistoryNode('h3','V1 legacy inventory'));
        target.appendChild(summary);
        const table = document.createElement('table'); table.className = 'hist-tbl';
        const head = document.createElement('thead');
        const headerRow = document.createElement('tr');
        for (const title of ['Institution code', 'Inventory records']) {
            const th = document.createElement('th'); th.textContent = title; headerRow.appendChild(th);
        }
        head.appendChild(headerRow); table.appendChild(head);
        const body = document.createElement('tbody');
        for (const institution of data.institutions) {
            const row = document.createElement('tr');
            for (const value of [institution.code, institution.records]) {
                const cell = document.createElement('td'); cell.textContent = String(value); row.appendChild(cell);
            }
            body.appendChild(row);
        }
        table.appendChild(body); target.appendChild(table);
        const note = document.createElement('p'); note.style.marginTop = '12px';
        note.textContent = data.note; target.appendChild(note);
    } catch (error) { target.textContent = error.message || 'Storage overview failed.'; }
}


// Phase C.1: read-only V2.2 verification. No V2.2 transaction methods are exposed.
const CV22_VERIFY_CERT_ABI = [
    "function latestByInstitutionAndLogicalId(uint256,bytes32) view returns (bytes32)",
    "function registry() view returns (address)",
    "function verifyCertificate(bytes32 certificateId) view returns ((address originalIssuer,uint256 institutionId,bytes32 identityCommitment,bytes32 metadataCommitment,bytes32 docHash,bytes32 logicalId,bytes32 supersedes,uint64 issuedAt,uint64 revokedAt,bool revoked,bytes32 revocationReasonCommitment) record,bool currentlyValid,uint8 status)"
];
const CV22_VERIFY_REG_ABI = [
    "function registry() view returns (address)"
];
const CV22_INST_ABI = [
    "function getInstitution(uint256 id) view returns ((string name,string acronym,string website,address currentWallet,uint8 status))"
];
const CV22_STATUSES = ["Valid", "Revoked", "Superseded", "Institution revoked"];
function cv22Address() {
    const a = String(window.CERTIVERF_V22_CERT_ADDR || "").trim();
    return ethers.isAddress(a) && a !== ethers.ZeroAddress ? a : null;
}
function cv22SelectVersion(version) {
    clearPdfVerification();
    const select = document.getElementById("verifyVersion");
    if (select) select.value = version === "v2.2" ? "v2.2" : "v1";
    const hint = document.getElementById("cv22VersionHint");
    if (hint) hint.textContent = select?.value === "v2.2"
        ? (cv22Address() ? "V2.2: privacy-preserving blockchain record; no student personal data is published." : "V2.2 is not deployed/configured. Historical V1 verification remains available.")
        : "V1: historical certificates issued by the original CertiVerf contract.";
}
function cv22Cell(label, value) {
    const cell = document.createElement("div"); cell.className = "cf";
    const heading = document.createElement("div"); heading.className = "cf-lbl"; heading.textContent = label;
    const content = document.createElement("div"); content.className = "cf-val"; content.textContent = String(value ?? "—");
    cell.append(heading, content); return cell;
}
async function cv22Verify(hash) {
    const address = cv22Address();
    if (!address) throw new Error("V2.2 verification is not configured: deploy and validate V2.2 first, then set its certificate contract address in certiverf-v2_2-config.js. V1 remains available.");
    const rpc = cv22Reader();
    const code = await rpc.getCode(address);
    if (code === "0x") throw new Error("No contract code at configured V2.2 address on Polygon Amoy.");
    let contract = new ethers.Contract(address, CV22_VERIFY_CERT_ABI, rpc);
    let response, source = address;
    const missing = e => e.reason === "not found" || e.revert?.args?.[0] === "not found" || /reverted.*not found/i.test(String(e.shortMessage || ""));
    try { response = await contract.verifyCertificate(hash); }
    catch (e) {
        if (!missing(e)) throw e;
        source = window.CERTIVERF_CONFIG.previousV22Certificate;
        contract = new ethers.Contract(source, CV22_VERIFY_CERT_ABI, rpc);
        try { response = await contract.verifyCertificate(hash); }
        catch (oldError) {
            if (!missing(oldError)) throw oldError;
            throw new Error("Certificate not found in either configured V2.2 registry. For V1 records select V1.");
        }
    }
    const record = response.record || response[0];
    const valid = Boolean(response.currentlyValid ?? response[1]);
    const status = Number(response.status ?? response[2]);
    if (!Number.isInteger(status) || status < 0 || status >= CV22_STATUSES.length) throw new Error("Unrecognised V2.2 verification status.");
    if (valid !== (status === 0)) throw new Error("Inconsistent blockchain status; verification inconclusive.");
    cvStartEvidence(valid, CV22_STATUSES[status], false);
    cvEvidenceActiveId=valid && source.toLowerCase()===address.toLowerCase()?hash.toLowerCase():null;
    let institution = "Institution #" + String(record.institutionId);
    try {
        const registryAddress = await contract.registry();
        const registry = new ethers.Contract(registryAddress, CV22_INST_ABI, rpc);
        const inst = await registry.getInstitution(record.institutionId);
        const name = String(inst.name ?? inst[0] ?? '').trim();
        const acronym = String(inst.acronym ?? inst[1] ?? '').trim();
        if (name) institution = name + (acronym ? " (" + acronym + ")" : "");
    } catch (e) { console.warn("V2.2 institution display name unavailable", e); }
    const fields = document.getElementById("certFields"); fields.replaceChildren();
    [
        ["Registry version", source === address ? "V2.2 (active)" : "V2.2 (previous deployment)"], ["Registry address", source], ["Verification status", CV22_STATUSES[status]],
        ["Issuing institution", institution], ["Original issuer wallet", record.originalIssuer],
        ["Institution ID", record.institutionId], ["Certificate identifier", hash],
        ["Document SHA-256", record.docHash], ["Metadata commitment", record.metadataCommitment],
        ["Identity commitment", record.identityCommitment], ["Issued", fmtDate(record.issuedAt)],
        ["Revoked", record.revoked ? fmtDate(record.revokedAt) : "No"],
    ].forEach(([k, v]) => fields.appendChild(cv22Cell(k, v)));
    // Show the immutable correction links without changing the Revoked verdict.
    const linked = (label, id) => {
        const cell = cv22Cell(label, id), a = document.createElement('a');
        a.href = PAGE_URL + '?version=v2.2&hash=' + encodeURIComponent(id);
        a.textContent = 'Open linked record'; cell.appendChild(a); fields.appendChild(cell);
    };
    if (record.supersedes && record.supersedes !== ethers.ZeroHash) linked('Replaces certificate', record.supersedes);
    try {
        const latest = await contract.latestByInstitutionAndLogicalId(record.institutionId,record.logicalId);
        if (latest !== ethers.ZeroHash && latest.toLowerCase() !== hash.toLowerCase()) linked('Latest replacement certificate',latest);
    } catch { fields.appendChild(cv22Cell('Replacement lookup','Unavailable; the status above remains authoritative.')); }
    const privacy = document.createElement("p"); privacy.className = "nuc-note";
    privacy.textContent = "V2.2 does not publish student names, matric numbers, or academic metadata. Identity and metadata commitments require independently authenticated, authorised off-chain disclosure; this screen does not establish holder identity.";
    fields.appendChild(privacy);
    const hero = document.getElementById("certHero");
    if (valid) {
        setVerificationHero("record");
    } else {
        hero.replaceChildren();
        const title = document.createElement("div"); title.className = "result-title revoked";
        title.textContent = "CERTIFICATE NOT CURRENTLY VALID — " + CV22_STATUSES[status].toUpperCase();
        const detail = document.createElement("div"); detail.className = "result-sub";
        detail.textContent = "The V2.2 registry reports this status. Do not treat this certificate as currently valid.";
        hero.append(title, detail);
    }
    const qr = document.getElementById("qrSec");
    if (valid) {
        const url = PAGE_URL + "?version=v2.2&hash=" + encodeURIComponent(hash);
        document.getElementById("qrImg").src = qrUrl(url);
        qr.style.display = "flex";
    } else qr.style.display = "none";
    const actions = document.getElementById("resultActs"); actions.replaceChildren();
    const print = document.createElement("button"); print.className = "btn btn-ghost btn-sm"; print.textContent = "Print / Save PDF"; print.onclick = () => window.print();
    const copy = document.createElement("button"); copy.className = "btn btn-ghost btn-sm"; copy.textContent = "Copy identifier"; copy.onclick = () => navigator.clipboard.writeText(hash);
    const clear = document.createElement("button"); clear.className = "btn btn-ghost btn-sm"; clear.textContent = "Clear"; clear.onclick = clearResult;
    actions.append(print, copy, clear);
    document.getElementById("certCard").style.display = "block";
    const file = document.getElementById("verifyPdf")?.files?.[0];
    const outcome = document.getElementById("pdfVerifyOutcome");
    if (file) {
        cvDocumentEvidence("PENDING — calculating SHA-256");
        try {
            const actual = await sha256Pdf(file);
            const registered = String(record.docHash || "").toLowerCase();
            if (!/^0x[0-9a-f]{64}$/.test(registered) || /^0x0{64}$/.test(registered)) throw new Error("No usable registered document fingerprint.");
            const match = actual.toLowerCase() === registered;
            cvDocumentEvidence(match ? "PASSED — exact PDF match" : "FAILED — byte fingerprint mismatch; not proof of forgery");
            outcome.className = "tx-st show " + (match ? "tx-success" : "tx-error");
            outcome.textContent = match
                ? (valid ? "PDF MATCH: document SHA-256 matches the V2.2 blockchain commitment." : "PDF MATCH, BUT CERTIFICATE NOT CURRENTLY VALID: " + CV22_STATUSES[status] + ".")
                : "PDF MISMATCH: presented PDF differs in bytes from the registered document.";
            outcome.textContent += " Presented SHA-256: " + actual + " | Registered SHA-256: " + registered + " | Blockchain status: " + CV22_STATUSES[status] + ".";
            if (!match && valid) setVerificationHero("mismatch");
            if (match && valid) setVerificationHero("verified");
        } catch (e) {
            outcome.className = "tx-st show tx-error";
            cvDocumentEvidence("INCONCLUSIVE — PDF check could not complete");
            outcome.textContent = "PDF integrity check inconclusive: " + e.message;
            if (valid) setVerificationHero("inconclusive");
        }
    }
    document.getElementById("certCard").scrollIntoView({ behavior: "smooth" });
}


// Stage 5A: private register view, independent of Graph indexing.
let cvPrivateRun = 0, cvPrivateTimer, cvPrivateVisible = false, cvHistorySession=null, cvPublicHistory=null, cvHistoryBusy=false;
function cvLockPrivate(keepPublic=false) {
    document.getElementById("cvInstitutionRequests")?.close();
    cvHistorySession=null; cvHistoryBusy=false;
    const grant=document.getElementById("cvInstGrant");if(grant){grant.open=false;grant.querySelector("input").value="";grant.querySelector("[role=status]").textContent="";}
    const snapshot=keepPublic && cvPublicHistory?.wallet===userAddress ? cvPublicHistory : null; cvPublicHistory=snapshot || null;
    ++cvPrivateRun; ++cvHistoryRun; clearTimeout(cvPrivateTimer);
    if (cvPrivateVisible || document.getElementById("cvUnifiedExport")) { cvPrivateVisible=false; window._histData=[]; document.getElementById("histContent")?.replaceChildren(cvHistoryNode("p","Private records locked. Click Refresh to load history.")); }
    const out = document.getElementById('cvPrivateHistoryBody');
    if (out) out.textContent='Private records locked';
    const toggle=document.getElementById('cvPrivateToggle'); if(toggle){toggle.textContent='Unlock';toggle.disabled=false;}
    if(snapshot) cvRenderUnified(snapshot.records,snapshot.warnings,false);
}
function cvMountPrivateHistory() {
    const history = document.getElementById('histContent');
    if (!history || document.getElementById('cvPrivateHistory')) return;
    const panel = cvHistoryNode('div'); panel.id = 'cvPrivateHistory'; panel.style.padding = '16px 20px';
    const button = (label, action) => { const b = cvHistoryNode('button',label); b.type='button'; b.className='btn btn-ghost btn-sm'; b.onclick=action; return b; };
    const out = cvHistoryNode('div'); out.id='cvPrivateHistoryBody';
    const toggle=button('Unlock',()=>cvHistorySession?cvLockPrivate(true):cvUnlockPrivate()); toggle.id='cvPrivateToggle'; panel.append(toggle,out); const imp=document.getElementById('cvPrivateImport'); if(imp) panel.append(imp);
    const grantId=document.createElement('input');grantId.placeholder='Active V2.2 certificate identifier';grantId.setAttribute('aria-label','Certificate identifier for verification token');
    const grantOut=document.createElement('div');grantOut.setAttribute('role','status');
    const grantPanel=document.createElement('details');grantPanel.id='cvInstGrant';grantPanel.className='cv-academic-panel cv-inst-grant';const grantTitle=cvHistoryNode('summary','Issue academic verification token');const grantBody=document.createElement('div');grantBody.className='cv-academic-body';const grantHint=cvHistoryNode('p','Issue a certificate-specific token after authorisation. Your institution may set its own service fee.');grantHint.className='cv-academic-note';const grantField=document.createElement('div');grantField.className='field';grantId.id='cvAcademicGrantId';const grantLabel=cvHistoryNode('label','Active V2.2 certificate identifier');grantLabel.htmlFor=grantId.id;grantField.append(grantLabel,grantId);grantOut.className='cv-academic-outcome';grantBody.append(grantHint,grantField,button('Issue single-use verification token',async()=>{
        grantOut.textContent='';const session=cvHistorySession;
        if(!session||session.expires<=Date.now()){grantOut.textContent='Unlock private records first.';return;}
        if(!/^0x[0-9a-fA-F]{64}$/.test(grantId.value.trim())){grantOut.textContent='Enter a valid certificate identifier.';return;}
        try{const res=await cvApiFetch('/api/v22/register/academic-grant',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.token},body:JSON.stringify({certificateId:grantId.value.trim()})});const data=await res.json().catch(()=>({}));if(cvHistorySession!==session)return;if(!res.ok)throw Error(data.error||'Authorisation failed');grantOut.textContent='Single-use token (15 minutes): '+data.token;setTimeout(()=>{grantOut.textContent='';},900000);}catch(e){grantOut.textContent=e.message;}
    }),grantOut);grantPanel.append(grantTitle,grantBody);panel.append(grantPanel);
    history.before(panel); cvLockPrivate();
}
function cvPrivateAccessMessage(error, stage) {
    if (stage === 'display') return 'Private records loaded, but this page could not display them. Refresh the page and unlock again.';
    const message = error?.message || '';
    if (error?.code === 'ACTION_REJECTED' || error?.code === 4001) return 'Wallet signature declined. Click Unlock when ready to approve it.';
    if (/HTTP 401|Session expired/.test(message)) return 'Private session expired. Click Unlock and approve a fresh signature.';
    if (/HTTP 403|Institution access denied/.test(message)) return 'This wallet cannot access these institution records. Connect the approved institution wallet.';
    if (/Wallet or network changed|Connect your institution wallet/.test(message)) return 'Connect your institution wallet on Polygon Amoy, then unlock again.';
    return 'Private access unavailable. Check the local backend connection, then click Unlock to retry.';
}
async function cvUnlockPrivate(reuse=false) {
    if(cvHistoryBusy) return;
    const cached=reuse?cvHistorySession:null;
    if(!cached) cvLockPrivate(true);
    cvHistoryBusy=true;
    const toggle=document.getElementById('cvPrivateToggle'); if(toggle)toggle.disabled=true;
    const run = cvPrivateRun, wallet = userAddress, currentSigner = signer;
    const out = document.getElementById('cvPrivateHistoryBody');
    let stage = 'authentication';
    const current = () => run === cvPrivateRun && wallet === userAddress && currentSigner === signer;
    const ensure = async () => {
        if (!wallet || !currentSigner || !current() || sessionStorage.getItem('walletDisconnected')) throw Error('Connect your institution wallet');
        const accounts = await window.ethereum.request({method:'eth_accounts'});
        const chain = await window.ethereum.request({method:'eth_chainId'});
        if (!current() || accounts[0]?.toLowerCase() !== wallet.toLowerCase() || Number(chain)!==AMOY_ID) throw Error('Wallet or network changed');
    };
    const request = async (endpoint, body, token) => {
        const res = await cvApiFetch('/api/v22/register/'+endpoint,{method:body?'POST':'GET',cache:'no-store',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(120000)});
        if (!res.ok) throw Error('Private register HTTP '+res.status);
        return res.json();
    };
    try {
        out.textContent=cached?'Refreshing…':'Approve wallet signature…';
        await ensure();
        let session=cached;
        if(!session){
        const challenge = await request('challenge',{address:wallet.toLowerCase()});
        await ensure();
        const signature = await currentSigner.signMessage(challenge.message);
        await ensure();
        session = await request('session',{nonce:challenge.nonce,signature});
        session.expires=Date.now()+5*60*1000;
        }
        if(!current() || session.expires<=Date.now()) throw Error('Session expired');
        stage = 'records';
        const data = await request('records',null,session.token);
        await ensure();
        if (!Array.isArray(data.records)) throw Error('Invalid register response');
        const rpc = cv22Reader(), reg = new ethers.Contract(CV22_REGISTRY,CV22_REG_ABI,rpc), cert = new ethers.Contract(CV22_CERTIFICATE,CV22_VERIFY_CERT_ABI,rpc);
        const id = await reg.institutionIdOf(wallet);
        if (String(id)!==String(data.institutionId) || !await reg.isActiveIssuer(wallet)) throw Error('Institution access denied');
        stage = 'history';
        const {records,warnings}=await cvHistoryRecords(wallet);
        if(!current()) return;
        cvPublicHistory={records,warnings,wallet};
        const rows = new Map(records.map(c=>[c.registry.toLowerCase()+":"+c.certificateId.toLowerCase(),c]));
        for (const r of data.records) {
            if (!current()) return;
            if (String(r.certificateRegistry).toLowerCase()!==CV22_CERTIFICATE.toLowerCase() || !/^0x[0-9a-fA-F]{64}$/.test(r.certificateId)) continue;
            let status='Status unconfirmed', issued='',chainDetails={logicalId:'',supersedes:'',replacementId:'',replacementVerified:false,replacementLookupFailed:false};
            try {
                const v=await cert.verifyCertificate(r.certificateId);
                if (String(v.record.institutionId)!==String(id)) continue;
                issued=String(v.record.issuedAt);
                const st=CV22_STATUSES[Number(v.status)];
                if (v.currentlyValid && st==='Valid' || !v.currentlyValid && st && st!=='Valid') status=st;
                chainDetails=await cvHistoryChainDetails({certificateId:r.certificateId,institutionId:String(id),status},v.record,cert);
            } catch { /* retain stored record with unconfirmed status */ }
            const key=CV22_CERTIFICATE.toLowerCase()+":"+r.certificateId.toLowerCase();
            const existing=rows.get(key);
            rows.set(key,{...existing,...chainDetails,version:'V2.2',registry:CV22_CERTIFICATE,certificateId:r.certificateId,institutionId:String(id),studentName:r.studentName,studentId:r.studentId,programme:r.programme,degreeClass:r.degreeClass,completionYear:r.completionYear,issuedAt:issued||existing?.issuedAt||'',status});
        }
        await ensure();
        if (!await reg.isActiveIssuer(wallet)) throw Error('Institution access denied');
        await ensure();
        if(session.expires<=Date.now()) throw Error('Session expired');
        cvHistorySession=session; cvPrivateVisible=true;
        ++cvHistoryRun;
        if([...rows.values()].some(c=>c.replacementLookupFailed) && !warnings.some(w=>w.includes('replacement links')))warnings.push('Some replacement links could not be checked. Those records retain their on-chain status.');
        stage = 'display';
        cvRenderUnified([...rows.values()].sort((a,b)=>Number(b.issuedAt)-Number(a.issuedAt)),warnings,true,async()=>{await ensure();if(!await reg.isActiveIssuer(wallet)||String(await reg.institutionIdOf(wallet))!==String(id))throw Error('Institution access denied');await ensure();});
        out.textContent='Private records unlocked'; if(toggle)toggle.textContent='Lock';
        clearTimeout(cvPrivateTimer); cvPrivateTimer=setTimeout(()=>cvLockPrivate(true),Math.max(0,session.expires-Date.now()));
    } catch(e) { if(current()){cvLockPrivate(true);out.textContent=cvPrivateAccessMessage(e,stage);} } finally { if(current()){cvHistoryBusy=false;if(toggle)toggle.disabled=false;} }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',cvMountPrivateHistory,{once:true}); else cvMountPrivateHistory();

// Load public history when the institutional card becomes available.
function cvAutoHistory(){
 const card=document.getElementById('histCard'); if(!card)return;
 let last=null; const check=()=>{const wallet=userAddress; if(!wallet||isOwner||card.style.display==='none'||document.getElementById('instContent').style.display==='none'){last=null;return;} if(last!==wallet){last=wallet;loadHistory();}};
 const observer=new MutationObserver(check); for(const el of [card,document.getElementById('instContent')]) observer.observe(el,{attributes:true,attributeFilter:['style']}); check();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',cvAutoHistory,{once:true});else cvAutoHistory();

// Shared application dialog. Never override browser or wallet confirmation APIs.
let cvDialogActive=false;
async function cvDialog(message,{title='CertiVerf',action='Continue',destructive=false,informational=false}={}) {
    if(cvDialogActive) return false;
    cvDialogActive=true;
    return new Promise(resolve=>{
        const dialog=document.createElement('dialog');dialog.className='cv-app-dialog';
        const heading=document.createElement('h2');heading.id='cv-app-dialog-title';heading.textContent=title;
        const body=document.createElement('p');body.id='cv-app-dialog-body';body.textContent=message;
        dialog.setAttribute('aria-labelledby',heading.id);dialog.setAttribute('aria-describedby',body.id);
        const brand=document.createElement('div');brand.className='cv-dialog-brand';brand.textContent='CertiVerf';
        const controls=document.createElement('div');controls.className='cv-dialog-actions';
        const cancel=document.createElement('button');cancel.type='button';cancel.className='btn btn-ghost';cancel.textContent=informational?'Close':'Cancel';cancel.autofocus=true;
        const proceed=document.createElement('button');proceed.type='button';proceed.className='btn '+(destructive?'btn-danger':'btn-green');proceed.textContent=action;
        controls.append(cancel);if(!informational)controls.append(proceed);dialog.append(brand,heading,body,controls);
        const previous=document.activeElement;let finished=false;
        function finish(value){if(finished)return;finished=true;dialog.remove();cvDialogActive=false;if(previous?.isConnected)previous.focus();resolve(value);}
        cancel.onclick=()=>finish(false);proceed.onclick=()=>finish(true);
        dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false);});dialog.addEventListener('close',()=>finish(false));
        document.body.append(dialog);try{dialog.showModal();cancel.focus();}catch{finish(false);}
    });
}

// Stage 7B.4.1C: independent, manually entered academic claims.
const cvAcademicFields={studentName:'Graduate name',studentId:'Matriculation number (optional)',programme:'Degree programme',degreeClass:'Degree classification',completionYear:'Graduation year',institution:'Institution name or acronym'};
function cvMountAcademic(){const root=document.getElementById('academicClaims');if(!root)return;for(const [k,v] of Object.entries(cvAcademicFields)){const l=document.createElement('label');l.textContent=v;const i=document.createElement('input');i.id='academic-'+k;i.maxLength=1024;l.htmlFor=i.id;const field=document.createElement('div');field.className='field';field.append(l,i);root.append(field);i.addEventListener('input',cvResetAcademicEvidence);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',cvMountAcademic,{once:true});else cvMountAcademic();
async function cvCompareAcademic(){
 if(cvOcrBusy||document.getElementById('academicCompareBtn').disabled||document.getElementById('verifyBtn').disabled)return;
 cvResetAcademicEvidence();
 const out=document.getElementById('academicOutcome'),btn=document.getElementById('academicCompareBtn'),token=document.getElementById('academicToken'),id=document.getElementById('verifyHash').value.trim();out.textContent='';
 if(document.getElementById('verifyVersion').value!=='v2.2'||!/^0x[0-9a-fA-F]{64}$/.test(id)||! /^[0-9a-f]{64}$/.test(token.value.trim())){out.textContent='Select active V2.2 and enter the certificate identifier and token.';return;}
 const initialToken=token.value.trim(); if(cvOcrEl('cvOcrFile').files.length&&!cvOcrNeedsReview){btn.disabled=true;try{await cvOcrScan();}finally{btn.disabled=false;}if(!cvOcrNeedsReview||token.value.trim()!==initialToken||cvOcrEl('verifyHash').value.trim()!==id||cvOcrEl('verifyVersion').value!=='v2.2')return;}
 const claims=Object.fromEntries(Object.keys(cvAcademicFields).map(k=>[k,document.getElementById('academic-'+k).value]));
 if(!Object.values(claims).some(v=>v.trim())){out.textContent='No academic details recognised. Try a clearer scan or use optional manual entry.';return;}
 btn.disabled=true;const epoch=cvAcademicEpoch,secret=token.value.trim();token.value='';
 try{const res=await cvApiFetch('/api/v22/academic-compare',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify({certificateId:id,claims})});const data=await res.json().catch(()=>({}));if(epoch!==cvAcademicEpoch||document.getElementById('verifyHash').value.trim()!==id||document.getElementById('verifyVersion').value!=='v2.2'||Object.keys(claims).some(k=>document.getElementById('academic-'+k).value!==claims[k]))return;if(!res.ok)throw Error(data.error||'Comparison unavailable or token invalid/used.');out.textContent='Academic content: '+data.outcome.replaceAll('_',' ')+' — '+Object.entries(data.fields).map(([k,v])=>cvAcademicFields[k]+': '+v.replaceAll('_',' ')).join('; ')+'. This is not a document or holder identity check.';cvApplyAcademicEvidence(id,data);}catch(e){if(epoch===cvAcademicEpoch)out.textContent=e.message;}finally{btn.disabled=false;}
}

// Optional institutional correspondence; no effect on ordinary verification.
function cvRequestOpen(institution){
 const session=institution?cvHistorySession:null;
 if(institution&&(!session||session.expires<=Date.now())){document.getElementById('cvPrivateHistoryBody').textContent='Unlock private records first.';return;}
 const d=document.createElement('dialog');d.className='cv-app-dialog cv-request-dialog';if(institution)d.id='cvInstitutionRequests';
 const el=(tag,text)=>cvHistoryNode(tag,text),body=el('div'),status=el('p');status.setAttribute('role','status');
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.className='btn btn-ghost btn-sm';b.onclick=async()=>{b.disabled=true;status.textContent='';try{await fn();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};return b;};
 const field=(label,type='text',value='')=>{const wrap=el('label',label),i=document.createElement(type==='textarea'?'textarea':'input');if(type!=='textarea')i.type=type;i.value=value;wrap.append(i);body.append(wrap);return i;};
 const api=async(path,data,secret)=>{const r=await cvApiFetch('/api/v22/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(secret?{Authorization:'Bearer '+secret}:{})},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Request failed (HTTP '+r.status+').');if(!d.open||(institution&&cvHistorySession!==session))throw Error('Session closed.');return j;};
 d.append(el('h2',institution?'Institutional verification requests':'Optional institutional verification'),button('Close',()=>d.close()),body,status);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 let ref='',secret='';
 function employerHome(){body.replaceChildren();body.append(el('p','Optional service. Institutional charges may apply. Do not send PDF keys, passwords or sensitive documents.'));
 const id=field('Registered V2.2 certificate identifier','text',document.getElementById('verifyHash').value.trim()),org=field('Organisation'),email=field('Contact email','email'),purpose=field('Purpose','textarea'),consent=field('I confirm appropriate authorisation','checkbox');
 body.append(button('Submit request',async()=>{const r=await api('requests/create',{certificateId:id.value.trim(),organisation:org.value,email:email.value,purpose:purpose.value,consent:consent.checked});ref=r.id;secret=r.secret;body.replaceChildren(el('p','Save both credentials securely. They are required to return to this request.'));field('Request reference','text',ref).readOnly=true;field('Private tracking credential','text',secret).readOnly=true;body.append(button('Open request',()=>employerAccess('view')));}),button('Track existing request',track));}
 function track(){body.replaceChildren();const a=field('Request reference','text',ref),b=field('Private tracking credential','password',secret);body.append(button('Open request',()=>{ref=a.value.trim();secret=b.value.trim();return employerAccess('view');}));}
 function display(r){body.replaceChildren(el('h3',r.institution+' — '+r.status.replaceAll('_',' ')),el('p','Reference: '+r.id),el('p','Certificate: '+r.certificateId),el('p','Certificate status at request submission: '+(r.certificateStatus||'not recorded')+'. Correspondence does not change blockchain validity.'));for(const m of r.messages)body.append(el('p',m.from+' · '+new Date(m.at).toLocaleString()+': '+m.text));}
 async function employerAccess(action,message){const r=await api('requests/access',{id:ref,action,message},secret);display(r);if(r.token){const t=field('Single-use token (15 minutes)','text',r.token);t.readOnly=true;body.append(button('Use token',()=>{document.getElementById('verifyHash').value=r.certificateId;cv22SelectVersion('v2.2');document.getElementById('academicToken').value=r.token;document.getElementById('academicComparePanel').open=true;d.close();}));}else if(!['rejected','token_issued','resolved'].includes(r.status)){const m=field('Message','textarea');body.append(button('Send message',()=>employerAccess('message',m.value)));if(r.status==='approved')body.append(button('Collect token',()=>employerAccess('collect')));}body.append(button('Refresh',()=>employerAccess('view')),button('Back',track));}
 async function list(){const r=await api('register/requests',{action:'list'},session.token);body.replaceChildren(el('p',r.requests.filter(x=>['pending','awaiting_payment'].includes(x.status)).length+' pending / awaiting payment (latest 200)'));for(const x of r.requests)body.append(button(x.organisation+' — '+x.status,()=>detail(x)));body.append(button('Refresh',list));}
 function detail(r){display(r);body.append(el('p',r.organisation+' · '+r.email),el('p',r.purpose));if(!['rejected','token_issued','resolved'].includes(r.status)){const m=field('Message or payment instructions','textarea');for(const [a,t] of [['message','Send message'],['payment','Request payment'],...(r.certificateStatus==='revoked'||r.certificateStatus==='inactive'?[]:[['approve','Approve token']]),['resolve','Resolve enquiry'],['reject','Reject']])body.append(button(t,async()=>detail(await api('register/requests',{id:r.id,action:a,message:m.value},session.token))));}body.append(button('Back to requests',list));}
 if(institution)list().catch(e=>status.textContent=e.message);else employerHome();
}

// Stage 7B.4.1C.3: presentation-only navigation; never override authorisation display flags.
function cvMountInstitutionNav(){
 const root=document.getElementById('instContent'),nav=document.getElementById('cvInstNav');if(!root||!nav)return;
 const cards={issue:'issueCard',history:'histCard',revoke:'revokeCard'};
 let section='overview',wallet=null;
 const available=k=>k==='overview'||(!isOwner&&document.getElementById(cards[k]).style.display!=='none');
 function render(){
  if(wallet!==userAddress||root.style.display==='none'){wallet=userAddress;section='overview';}
  if(!available(section))section='overview';
  nav.hidden=!Object.keys(cards).some(available)||root.style.display==='none';
  root.dataset.instSection=section;
  for(const b of nav.querySelectorAll('[data-inst-tab]')){const k=b.dataset.instTab;b.hidden=!available(k);b.setAttribute('aria-pressed',String(k===section));}
 }
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-inst-tab]');if(!b||!available(b.dataset.instTab))return;section=b.dataset.instTab;render();});
 const observer=new MutationObserver(render);for(const el of [root,...Object.values(cards).map(id=>document.getElementById(id))])observer.observe(el,{attributes:true,attributeFilter:['style']});render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',cvMountInstitutionNav,{once:true});else cvMountInstitutionNav();

// Stage 7B.4.1D: local OCR, no automatic submission.
let cvOcrEpoch=0,cvOcrBusy=false,cvOcrNeedsReview=false;
const cvOcrEl=id=>document.getElementById(id);
function cvOcrClear(){cvResetAcademicEvidence();cvOcrEpoch++;cvOcrEl('cvOcrFile').value='';cvOcrEl('cvOcrText').value='';cvOcrEl('cvOcrText').hidden=true;cvOcrEl('cvOcrStatus').textContent='';cvOcrEl('cvOcrReview').checked=false;cvOcrEl('cvOcrReviewLabel').hidden=true;if(cvOcrNeedsReview){for(const k of Object.keys(cvAcademicFields))cvOcrEl('academic-'+k).value='';cvOcrEl('academicOutcome').textContent='';}cvOcrNeedsReview=false;}
function cvOcrClaims(text){
 const clean=text.normalize('NFC').replace(/\r/g,'');
 const find=re=>clean.match(re)?.[1]?.trim()||'';
 const name=find(/^(?:student name|graduate name|full name|name)\s*[:\-]\s*([^\n]+)/im)||find(/(?:this certifies that|this is to certify that|this synthetic record certifies that)\s+([\p{L}][\p{L}\p{M} .’'\-]{2,120})(?=\s+(?:has|having|is|was)\b)/iu);
 const heading=find(/^([^\n]+)\n\s*TEST CERTIFICATE\s*$/im);
 const institution=(/^CERTIVERF RESEARCH DATASET\b/i.test(heading)?'':heading)||find(/^(?:institution|university name)\s*[:\-]\s*([^\n]+)/im)||find(/^\s*((?:university of|federal university of|state university of|polytechnic of) [\p{L} .’'\-]+|[\p{L} .’'\-]+ (?:university|polytechnic))\s*$/imu);
 const programme=find(/^(?:degree programme|programme|course of study)\s*[:\-]\s*([^\n]+)/im)||find(/(?:awarded|conferred)\s+(?:with\s+)?(?:the\s+)?degree\s+of\s+([^\n]+)/i)||find(/(?:has been assigned the demonstration award of|has been awarded the degree of)\s*\n?\s*([^\n]+)/i);
 return {studentName:name,studentId:find(/(?:matriculation number|matric no\.?|student id|registration number)\s*[:\-]?\s*([A-Z0-9/\-]+)/i),programme,degreeClass:find(/\b(first class|second class upper|second class lower|third class|distinction|upper credit|lower credit|pass|merit)\b/i),completionYear:find(/(?:graduation year|completion year|year of graduation)\s*[:\-]?\s*((?:19|20)\d{2})/i),institution};
}
async function cvOcrScan(){
 if(cvOcrBusy)return;const file=cvOcrEl('cvOcrFile').files[0],status=cvOcrEl('cvOcrStatus');if(!file||! /\.(pdf|png|jpe?g)$/i.test(file.name)||file.size>20*1024*1024){status.textContent='Select a PDF, JPG or PNG up to 20 MB.';return;}
 cvResetAcademicEvidence();const epoch=++cvOcrEpoch;cvOcrBusy=true;cvOcrEl('cvOcrRun').disabled=true;let worker,pdf,bitmap;const check=()=>{if(epoch!==cvOcrEpoch)throw Error('Scan cleared');};
 try{status.textContent='Loading local OCR assets…';
 if(!window.Tesseract)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=cvAssetUrl('/ocr-assets/tesseract.min.js');s.onload=resolve;s.onerror=()=>reject(Error('Local OCR library unavailable'));document.head.append(s);});
 const recognise=async canvas=>{check();if(!worker)worker=await Tesseract.createWorker('eng',1,{workerPath:cvAssetUrl('/ocr-assets/worker.min.js'),corePath:cvAssetUrl('/ocr-assets/tesseract-core-lstm.wasm.js'),langPath:cvAssetUrl('/ocr-assets'),workerBlobURL:false,cacheMethod:'none',logger:m=>{if(epoch===cvOcrEpoch)status.textContent=m.status+' '+Math.round((m.progress||0)*100)+'%';}});check();return (await worker.recognize(canvas)).data.text;};
 const texts=[];if(/\.pdf$/i.test(file.name)){const lib=await import(cvAssetUrl('/ocr-assets/pdf.mjs'));lib.GlobalWorkerOptions.workerSrc=cvAssetUrl('/ocr-assets/pdf.worker.mjs');pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:false, useSystemFonts:true, standardFontDataUrl:cvAssetUrl("/ocr-assets/standard_fonts/")}).promise; if(pdf.numPages>5)throw Error('Select a certificate PDF of at most five pages.');for(let i=1;i<=pdf.numPages;i++){check();const page=await pdf.getPage(i),base=page.getViewport({scale:1}),v=page.getViewport({scale:Math.min(2.5,Math.sqrt(6000000/(base.width*base.height)))}),c=document.createElement('canvas');c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);try{await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;texts.push(await recognise(c));}finally{c.width=c.height=0;page.cleanup();}}}else{bitmap=await createImageBitmap(file);const scale=Math.min(1,Math.sqrt(6000000/(bitmap.width*bitmap.height))),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);try{texts.push(await recognise(c));}finally{c.width=c.height=0;}}
 check();const text=texts.join('\n');cvOcrEl('cvOcrText').value=text;cvOcrEl('cvOcrText').hidden=true;const claims=cvOcrClaims(text);for(const k of Object.keys(cvAcademicFields))cvOcrEl('academic-'+k).value=claims[k].slice(0,1024);cvOcrNeedsReview=true;cvOcrEl('cvOcrReview').checked=false;cvOcrEl('cvOcrReviewLabel').hidden=true;cvOcrEl('academicOutcome').textContent='';const count=Object.values(claims).filter(Boolean).length;status.textContent=count?'Recognised '+count+' of 6 academic fields. Missing fields will be reported as not checked.':text.trim()?'Text recognised, but no academic fields identified. Inspect extracted text below.':'No readable text recognised.';if(!count)cvOcrEl('cvOcrText').hidden=false;
 }catch(e){if(epoch===cvOcrEpoch)status.textContent='Extraction unavailable: '+e.message;}finally{try{if(worker)await worker.terminate();}catch{}try{if(pdf)await pdf.destroy();}catch{}if(bitmap)bitmap.close();cvOcrBusy=false;cvOcrEl('cvOcrRun').disabled=false;}
}
function cvOcrMount(){const resetContext=()=>{cvOcrClear();clearPdfVerification();cvOcrEl('academicToken').value='';for(const k of Object.keys(cvAcademicFields))cvOcrEl('academic-'+k).value='';};cvOcrEl('verifyHash').addEventListener('input',resetContext);cvOcrEl('verifyVersion').addEventListener('change',resetContext);cvOcrEl('verifyPdf').addEventListener('change',clearPdfVerification);cvOcrEl('cvOcrFile').addEventListener('change',()=>{const file=cvOcrEl('cvOcrFile');cvResetAcademicEvidence();cvOcrEpoch++;cvOcrNeedsReview=false;for(const k of Object.keys(cvAcademicFields))cvOcrEl('academic-'+k).value='';cvOcrEl('cvOcrText').value='';cvOcrEl('cvOcrText').hidden=true;cvOcrEl('cvOcrReview').checked=false;if(cvOcrNeedsReview)for(const k of Object.keys(cvAcademicFields))cvOcrEl('academic-'+k).value='';cvOcrEl('academicOutcome').textContent='';cvOcrEl('cvOcrStatus').textContent='';});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',cvOcrMount,{once:true});else cvOcrMount();
