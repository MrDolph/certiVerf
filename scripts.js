const GRAPH_URL = "https://api.studio.thegraph.com/query/1756477/certiverf/version/latest";
const REGISTRY_ADDR = window.CERTIVERF_CONFIG.legacy.institutionRegistry;
const CERT_ADDR = window.CERTIVERF_CONFIG.legacy.certificateRegistry;
const RPC_URL = new URL("/api/rpc", window.location.origin).href;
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
        if (accounts.length === 0) {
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

// SINGLE load event listener — tab restore happens FIRST before any async work
window.addEventListener("load", async () => {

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

    // URL hash auto-verify
    const requestedVersion = new URLSearchParams(window.location.search).get("version");
    cv22SelectVersion(requestedVersion === "v2.2" ? "v2.2" : "v1");
    const p = new URLSearchParams(window.location.search);
    const h = p.get("hash");
    if (h) {
        document.getElementById("verifyHash").value = h;
        runVerify();
    }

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
    if (!window.ethereum) {
        alert("MetaMask is not installed. Install from metamask.io");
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
    try {
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, new ethers.JsonRpcProvider(RPC_URL, AMOY_ID, {batchMaxCount:1}));
        const owner = await reg.owner();
        isOwner = owner.toLowerCase() === userAddress.toLowerCase();
        isReg = await reg.isRegistered(userAddress);
        if (isReg) instData = await reg.getInstitution(userAddress);
        const rEl = document.getElementById("walletRole");
        if (isOwner) {
            rEl.textContent = "NUC Admin";
            showAdmin();
            document.getElementById("instGate").style.display = "none";
            document.getElementById("instContent").style.display = "block";
            document.getElementById("instTitle").textContent = "Institution Portal";
            document.getElementById("instSub").textContent = "This wallet is the NUC Admin. Switch to an institution wallet to register or issue certificates.";
            document.getElementById("instSteps").style.display = "none";
            document.getElementById("instStatBadge").className = "badge b-gray";
            document.getElementById("instStatBadge").textContent = "Admin Wallet";
            document.getElementById("instStatDesc").textContent = "NUC Admin wallets do not issue certificates";
            document.getElementById("instStatBody").innerHTML = "<p style='font-size:.875rem;color:var(--n500)'>To issue certificates, connect a registered institution wallet. This wallet is configured as the NUC regulatory admin.</p>";
            document.getElementById("regCard").style.display = "none";
            document.getElementById("issueCard").style.display = "none";
            document.getElementById("revokeCard").style.display = "none";
            document.getElementById("histCard").style.display = "none";
        } else if (isReg) {
            rEl.textContent = instData[1];
            showInstitution();
        } else {
            let pend = false;
            try { await reg.getPendingInstitution(userAddress); pend = true; } catch { }
            rEl.textContent = pend ? "Pending" : "Unregistered";
            showInstitution(pend);
        }
    } catch (e) {
        console.error("Role detection:", e);
    }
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

async function loadRegistered() {
    const el = document.getElementById("registeredList");
    el.innerHTML = `<div class="empty"><span class="ei spin">⟳</span><p>Loading from The Graph...</p></div>`;
    try {
        const query = `{
            registrationApproveds(orderBy: timestamp, orderDirection: asc) {
                wallet
                name
                timestamp
            }
        }`;
        const res = await fetch(GRAPH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query })
        });
        const jsonReg = await res.json();
        if (jsonReg.errors) throw new Error(jsonReg.errors[0].message);
        const events = (jsonReg.data ? jsonReg.data.registrationApproveds : [])
            .filter(e => !HIDDEN_WALLETS.includes(e.wallet.toLowerCase()));
        if (!events || !events.length) {
            el.innerHTML = `<div class="empty"><span class="ei">🏛️</span><p>No registered institutions yet.</p></div>`;
            return;
        }
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, provider);
        let rows = "";
        const fullData = [];
        for (const ev of events) {
            try {
                const d = await reg.getInstitution(ev.wallet);
                fullData.push({ name: d[0], acronym: d[1], website: d[2], wallet: ev.wallet, timestamp: ev.timestamp });
                rows += `<tr>
                    <td><strong>${d[0]}</strong></td>
                    <td>${d[1]}</td>
                    <td><a href="${d[2]}" target="_blank" rel="noopener" style="color:var(--g600);font-size:.82rem">${d[2]}</a></td>
                    <td style="font-family:monospace;font-size:.68rem;color:var(--n400)">${ev.wallet.slice(0, 10)}...${ev.wallet.slice(-6)}</td>
                    <td><span class="badge b-green" style="font-size:.65rem">✓ Active</span></td>
                </tr>`;
            } catch { continue; }
        }
        if (!rows) {
            el.innerHTML = `<div class="empty"><span class="ei">🏛️</span><p>No active institutions found.</p></div>`;
            return;
        }
        // Store for CSV
        window._regData = fullData;
        el.innerHTML = `
            <div style="display:flex;justify-content:flex-end;padding:12px 16px 0">
                <button class="btn btn-ghost btn-sm" onclick="exportRegCSV()">⬇ Export CSV</button>
            </div>
            <div style="overflow-x:auto">
            <table class="hist-tbl">
                <thead><tr><th>Institution</th><th>Acronym</th><th>Website</th><th>Wallet</th><th>Status</th></tr></thead>
                <tbody>${rows}</tbody>
            </table></div>`;
    } catch (e) {
        el.innerHTML = `<div class="empty"><span class="ei">⚠️</span><p>${e.message}</p></div>`;
    }
}

function exportRegCSV() {
    const data = window._regData || [];
    if (!data.length) return;
    downloadCSV(
        "certiverf_registered_institutions.csv",
        ["Institution", "Acronym", "Website", "Wallet", "Registered"],
        data.map(ev => [ev.name || "", ev.acronym || "", ev.website || "", ev.wallet, fmtDate(ev.timestamp)])
    );
}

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
    if (isV1) btn.disabled = true;
    if (!file) { if (isV1) btn.disabled = false; return; }
    try {
        const hash = await sha256Pdf(file);
        if (selection !== cvV1Selection) return;
        computedDocHash = hash;
        document.getElementById('docHashVal').textContent = hash;
        document.getElementById('docHashDiv').style.display = 'block';
        if (!isV1) return; // V2.2 remains local-only.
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
    document.getElementById('issueVersionHint').textContent = v === 'v2.2'
      ? 'V2.2: encrypt PDF locally with AES-256-GCM, upload ciphertext only to IPFS, then issue salted on-chain commitments. Save the private recovery record securely.'
      : 'V1 stores graduate details on-chain and uploads the PDF to IPFS. Only use test data.';
    document.getElementById('stuIpfs').closest('.field').style.display = '';
    document.getElementById('stuIpfs').value = v === 'v2.2' ? '' : (cvV1Upload?.cid || '');
    document.getElementById('issueBtn').disabled = v === 'v1' && !cvV1Upload;
    if (v === 'v1' && document.getElementById('certPdf').files[0] && !cvV1Upload) onPdf(document.getElementById('certPdf'));
}
function cvStudentNames() {
 const get=id=>document.getElementById(id).value.trim();
 const surname=get('stuSurname'),firstName=get('stuFirstName'),otherNames=get('stuOtherNames');
 document.getElementById('stuName').value=[surname,firstName,otherNames].filter(Boolean).join(' ');
 return {surname,firstName,otherNames};
}
function cvPrivatePart(v){return String(v).normalize('NFC').trim().toUpperCase().replace(/[<>:"/\\|?*\x00-\x1f\x7f\s]+/g,'_').replace(/[. ]+$/g,'').slice(0,48)||'UNKNOWN';}
function cv22SavePrivateRecord(record,filename) {
    const blob=new Blob([JSON.stringify(record,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=filename; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function cv22UploadEncrypted(file,hash) {
    const challengeResponse=await fetch('/api/v22/pinata/challenge',{cache:'no-store'});
    if(!challengeResponse.ok) throw new Error('V2.2 secure storage backend unavailable.');
    const {nonce}=await challengeResponse.json();
    const address=await signer.getAddress();
    const message=`Certiverf V2.2 encrypted upload\nWallet: ${address}\nNonce: ${nonce}\nCiphertext SHA-256: ${hash}`;
    const signature=await signer.signMessage(message);
    const body=new FormData();
    body.append('file',file,'certificate.cvfenc');
    for(const [k,v] of Object.entries({address,nonce,signature,ciphertextHash:hash})) body.append(k,v);
    const response=await fetch('/api/v22/pinata/upload',{method:'POST',body});
    const result=await response.json().catch(()=>({}));
    if(!response.ok || !result.verified || !result.cid || result.ciphertextHash?.toLowerCase()!==hash.toLowerCase())
      throw new Error(result.error||'Encrypted IPFS upload could not be verified.');
    return result;
}
async function cvIssueV22() {
    const student=cvStudentNames();
    if(!student.surname || !student.firstName){setSt('issueSt','error','Enter surname and first name.');return;}
    const btn = document.getElementById('issueBtn');
    if (btn.disabled) return;
    const get = id => document.getElementById(id).value.trim();
    const name=get('stuName'), id=get('stuId'), prog=get('stuProg'), cls=get('stuClass'), year=get('stuYear'), email=get('stuEmail');
    const pdf=document.getElementById('certPdf').files[0];
    if (!name || !id || !prog || !cls || !/^\d{4}$/.test(year) || !pdf) { setSt('issueSt','error','Complete all required fields and select a PDF.'); return; }
    if (!signer || !userAddress) { setSt('issueSt','error','Connect an approved institution wallet.'); return; }
    btn.disabled=true;
    try {
        const reg=new ethers.Contract(CV22_REGISTRY,CV22_REG_ABI,cv22Reader());
        if (!(await reg.isActiveIssuer(userAddress))) throw new Error('This wallet is not an active V2.2 institution issuer. NUC must approve it in the V2.2 registry.');
        const institutionId=await reg.institutionIdOf(userAddress);
        const institution=await reg.getInstitution(institutionId);
        const institutionCode=String(institution.acronym ?? institution[1] ?? '').trim();
        if(!institutionCode) throw Error('Institution acronym unavailable.');
        const privatePrefix=[institutionCode,id,student.surname].map(cvPrivatePart).join('-');
        const chain=await provider.getNetwork();
        if (Number(chain.chainId)!==80002) throw new Error('Switch MetaMask to Polygon Amoy (80002).');
        if (!pdf.name.toLowerCase().endsWith('.pdf') || pdf.size>10*1024*1024) throw new Error('Select a PDF of at most 10 MB.');
        setSt('issueSt','pending','Hashing PDF locally and preparing privacy-preserving commitments...');
        const docHash=await sha256Pdf(pdf);
        const salt=ethers.hexlify(ethers.randomBytes(32));
        const logicalId=ethers.keccak256(ethers.solidityPacked(['string','string','bytes32'],[id,year,salt]));
        const identityCommitment=ethers.keccak256(ethers.solidityPacked(['string','string','bytes32'],[name,id,salt]));
        // Encrypt locally; only ciphertext leaves the browser. No student identifiers in Pinata metadata.
        setSt('issueSt','pending','Encrypting PDF locally (AES-256-GCM)…');
        const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const plaintext=await pdf.arrayBuffer();
        const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plaintext);
        const rawKey=await crypto.subtle.exportKey('raw',key);
        const hex=bytes=>'0x'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
        const ciphertextHash=hex(await crypto.subtle.digest('SHA-256',ciphertext));
        const encryptedFile=new File([ciphertext],'certificate.cvfenc',{type:'application/octet-stream'});
        setSt('issueSt','pending','Uploading encrypted certificate to Pinata… Approve the wallet signature.');
        const stored=await cv22UploadEncrypted(encryptedFile,ciphertextHash);
        document.getElementById('stuIpfs').value=stored.cid;
        // Commitment binds CID, ciphertext hash and disclosed metadata to the certificate.
        const metadataCommitment=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
          ['string','string','string','string','string','bytes32','bytes32'],
          [prog,cls,year,email,stored.cid,ciphertextHash,salt]));
        const recovery={version:'v2.2',format:'certiverf-aes256gcm-v1',
          encryptedCid:stored.cid,ciphertextHash,docHash,iv:hex(iv),aes256Key:hex(rawKey),
          salt,logicalId,identityCommitment,metadataCommitment,
          institutionCode,institutionId:String(institutionId),studentSurname:student.surname,studentFirstName:student.firstName,studentOtherNames:student.otherNames,keyId:'CVF-KEY-'+privatePrefix+'-'+logicalId.slice(2,26),certificateRegistry:CV22_CERTIFICATE,studentName:name,studentId:id,programme:prog,degreeClass:cls,completionYear:year,email};
        // Save recovery material BEFORE submitting the blockchain transaction.
        cv22SavePrivateRecord(recovery,'CertiVerf-'+privatePrefix+'-'+stored.cid.slice(-12)+'-RECOVERY-PRIVATE.json');
        const cert=new ethers.Contract(CV22_CERTIFICATE,CV22_CERT_ABI,signer);
        const args=[logicalId,identityCommitment,metadataCommitment,docHash,ethers.ZeroHash];
        const estimated=await cert.issueCertificate.estimateGas(...args);
        const tx=await cert.issueCertificate(...args,{gasLimit:estimated*120n/100n});
        setSt('issueSt','pending','V2.2 transaction submitted: '+tx.hash+'. Awaiting confirmation...');
        const receipt=await tx.wait();
        if (!receipt || receipt.status!==1) throw new Error('Transaction was not confirmed successfully.');
        let certificateId='';
        for (const log of receipt.logs) { try { const ev=cert.interface.parseLog(log); if(ev?.name==='CertificateIssued') {certificateId=ev.args.certificateId;break;} }catch{} }
        if(!certificateId) throw new Error('Transaction confirmed but certificate ID could not be extracted. Inspect '+tx.hash);
        const record={...recovery,certificateId,transactionHash:tx.hash};
        cv22SavePrivateRecord(record,'CertiVerf-'+privatePrefix+'-'+certificateId.slice(2,14)+'-PRIVATE.json');
        document.getElementById('issuedHash').textContent=certificateId;
        document.getElementById('issueResult').style.display='block';
        const qr=document.getElementById('issueQR'); qr.style.display='flex';
        document.getElementById('issueQRImg').src=qrUrl(PAGE_URL+'?version=v2.2&hash='+certificateId);
        setSt('issueSt','success','V2.2 certificate issued. Encrypted PDF stored on IPFS. Save the downloaded PRIVATE records securely: they contain the only decryption key. Never share them publicly.');
        return {success:true,certificateId,transactionHash:tx.hash};
    } catch(e) {setSt('issueSt','error',e.shortMessage||e.reason||e.message);return {success:false,error:e.message};}
    finally {btn.disabled=false;}
}

async function doIssue(options = {}) {
    const student=cvStudentNames();
    if(!student.surname || !student.firstName){setSt('issueSt','error','Enter surname and first name.');return;}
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
    if (!confirm("Revocation is permanent. Proceed?")) return;
    const btn = document.getElementById("revokeBtn"); btn.disabled = true;
    setSt("revokeSt", "pending", "Submitting revocation...");
    try {
        const cert = new ethers.Contract(CERT_ADDR, CERT_ABI, signer);
        const tx = await cert.revokeCertificate(h, r, { maxPriorityFeePerGas: ethers.parseUnits('65', 'gwei'), maxFeePerGas: ethers.parseUnits('70', 'gwei'), gasLimit: 300000 });
        setSt("revokeSt", "pending", "Awaiting confirmation...");
        await tx.wait();
        setSt("revokeSt", "success", "Certificate revoked. Reason and timestamp stored permanently on-chain.");
        btn.disabled = false;
    } catch (e) { setSt("revokeSt", "error", e.reason || e.message); btn.disabled = false; }
}


function downloadCSV(filename, headers, rows) {
    const escape = v => {
        const s = String(v ?? "");
        return s.includes(",") || s.includes('"') || s.includes("\n")
            ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = [headers.map(escape).join(","),
    ...rows.map(r => r.map(escape).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
}

async function loadHistory() {
    const el = document.getElementById("histContent");
    el.innerHTML = `<div class="empty"><span class="ei spin">⟳</span><p>Loading from The Graph...</p></div>`;
    try {
        const query = `{
            certificateIssueds(
                where: { issuer: "${userAddress.toLowerCase()}" }
                orderBy: issuedAt
                orderDirection: desc
                first: 1000
            ) { metaHash studentName studentId programme issuedAt }
        }`;
        const res = await fetch(GRAPH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query })
        });
        const jsonHist = await res.json();
        if (jsonHist.errors) throw new Error(jsonHist.errors[0].message);
        const events = jsonHist.data ? jsonHist.data.certificateIssueds : [];
        if (!events || !events.length) {
            el.innerHTML = `<div class="empty"><span class="ei">📜</span><p>No certificates issued yet.</p></div>`;
            return;
        }
        // Check on-chain validity for each certificate
        const rp = new ethers.JsonRpcProvider(RPC_URL, AMOY_ID, {batchMaxCount:1});
        const cert = new ethers.Contract(CERT_ADDR, CERT_ABI, rp);
        const statuses = await Promise.all(events.map(async c => {
            try {
                const r = await cert.verifyCertificate(c.metaHash);
                return { valid: r.isValid, reason: r.revokeReason, revokedAt: r.revokedAt };
            } catch { return { valid: true, reason: "", revokedAt: 0 }; }
        }));

        // Store for CSV export
        window._histData = events.map((c, i) => ({ ...c, ...statuses[i] }));

        const rows = events.map((c, i) => {
            const s = statuses[i];
            const statusBadge = s.valid
                ? `<span class="badge b-green" style="font-size:.65rem">✓ Valid</span>`
                : `<span class="badge b-red" style="font-size:.65rem">✗ Revoked</span>`;
            return `<tr>
                <td>${i + 1}</td>
                <td><strong>${c.studentName}</strong><br/><span style="color:var(--n500);font-size:.75rem">${c.studentId}</span></td>
                <td>${c.programme}</td>
                <td>${fmtDate(c.issuedAt)}</td>
                <td>${statusBadge}${!s.valid ? `<br/><span style="font-size:.7rem;color:var(--revoked)">${s.reason.slice(0, 40)}${s.reason.length > 40 ? "..." : ""}</span>` : ""}</td>
                <td><span class="mono-sm">${c.metaHash.slice(0, 14)}...</span><br/>
                <button class="copy-btn" style="margin-top:4px" onclick="navigator.clipboard.writeText('${c.metaHash}')">Copy</button></td>
            </tr>`;
        }).join("");

        const validCount = statuses.filter(s => s.valid).length;
        const revokedCount = statuses.filter(s => !s.valid).length;

        el.innerHTML = `
            <div style="display:flex;gap:12px;padding:16px 16px 0;flex-wrap:wrap">
                <span style="background:var(--g50);border:1px solid var(--g200);border-radius:8px;padding:8px 16px;font-size:.82rem;font-weight:600;color:var(--g700)">✓ ${validCount} Valid</span>
                ${revokedCount > 0 ? `<span style="background:#FFF5F5;border:1px solid #FECACA;border-radius:8px;padding:8px 16px;font-size:.82rem;font-weight:600;color:var(--revoked)">✗ ${revokedCount} Revoked</span>` : ""}
                <button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="exportHistCSV()">⬇ Export CSV</button>
            </div>
            <div style="overflow-x:auto">
            <table class="hist-tbl">
                <thead><tr><th>#</th><th>Graduate</th><th>Programme</th><th>Date Issued</th><th>Status</th><th>Certificate Hash</th></tr></thead>
                <tbody>${rows}</tbody>
            </table></div>`;
    } catch (e) {
        el.innerHTML = `<div class="empty"><span class="ei">⚠️</span><p>${e.message}</p></div>`;
    }
}

function exportHistCSV() {
    const data = window._histData || [];
    if (!data.length) return;
    downloadCSV(
        "certiverf_certificate_history.csv",
        ["#", "Student Name", "Student ID", "Programme", "Date Issued", "Status", "MetaHash"],
        data.map((c, i) => [i + 1, c.studentName, c.studentId, c.programme, fmtDate(c.issuedAt), c.valid ? "Valid" : "Revoked", c.metaHash])
    );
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
    if (!confirm(`Reject ${name}?`)) return;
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
function clearPdfVerification() {
    const outcome = document.getElementById("pdfVerifyOutcome");
    if (outcome) { outcome.className = "tx-st"; outcome.textContent = ""; }
    // An uploaded PDF change invalidates the previous combined verdict.
    const card = document.getElementById("certCard");
    if (card) card.style.display = "none";
}

function setVerificationHero(kind) {
    const hero = document.getElementById("certHero");
    const states = {
        verified: ["🛡️", "CERTIFICATE VERIFIED", "The blockchain record is valid and the presented PDF matches its registered SHA-256.", true],
        record: ["ℹ️", "BLOCKCHAIN RECORD VALID", "This certificate record is valid on Polygon Amoy. No presented PDF was checked.", true],
        mismatch: ["🚫", "DOCUMENT VERIFICATION FAILED", "The blockchain record is valid, but the presented PDF differs from the registered document. Do not accept this PDF as verified.", false],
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
    try {
        const actual = await sha256Pdf(file);
        const registered = String(c.docHash || "").toLowerCase();
        if (!/^0x[0-9a-f]{64}$/.test(registered) || /^0x0{64}$/.test(registered)) {
            if (c.isValid) setVerificationHero("inconclusive");
            out.className = "tx-st show tx-error";
            out.textContent = "INCONCLUSIVE: This blockchain record has no usable registered PDF fingerprint. PDF integrity cannot be established.";
            return;
        }
        const matched = actual === registered;
        setVerificationHero(!c.isValid ? "revoked" : matched ? "verified" : "mismatch");
        out.className = "tx-st show " + (matched ? "tx-success" : "tx-error");
        out.textContent = (matched ? "PDF MATCH: Presented PDF bytes match the on-chain docHash." : "PDF MISMATCH: Presented PDF differs from the registered document.") +
            " Presented SHA-256: " + actual + " | Registered SHA-256: " + registered +
            " | Certificate status: " + (c.isValid ? "valid" : "revoked") + ".";
    } catch (e) {
        if (c.isValid) setVerificationHero("inconclusive");
        out.className = "tx-st show tx-error";
        out.textContent = "PDF integrity check failed: " + e.message;
    }
}

async function runVerify() {
    if (document.getElementById("verifyVersion")?.value === "v2.2") {
        const hash = document.getElementById("verifyHash").value.trim();
        clearPdfVerification();
        document.getElementById("certCard").style.display = "none";
        if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) { setSt("verifySt", "error", "Enter a valid 66-character certificate identifier."); return; }
        const btn = document.getElementById("verifyBtn"); btn.disabled = true;
        setSt("verifySt", "pending", "Checking V2.2 on Polygon Amoy...");
        try { await cv22Verify(hash); clrSt("verifySt"); }
        catch (e) { setSt("verifySt", "error", e.shortMessage || e.message || "V2.2 verification failed."); }
        finally { btn.disabled = false; }
        return;
    }
    const hash = document.getElementById("verifyHash").value.trim();
    document.getElementById("certCard").style.display = "none";
    clearPdfVerification();
    if (!hash.startsWith("0x") || hash.length !== 66) { setSt("verifySt", "error", "Enter a valid certificate hash — starts with 0x, exactly 66 characters."); return; }
    const btn = document.getElementById("verifyBtn"); btn.disabled = true;
    setSt("verifySt", "pending", "Querying Polygon Amoy blockchain...");
    try {
        const rp = new ethers.JsonRpcProvider(RPC_URL, AMOY_ID, {batchMaxCount:1});
        const cert = new ethers.Contract(CERT_ADDR, CERT_ABI, rp);
        const c = await cert.verifyCertificate(hash);
        clrSt("verifySt");
        showResult(c, hash);
        await verifyPresentedPdf(c);
    } catch (e) {
        let msg = e.message || "Unknown error";
        if (msg.includes("Certificate not found")) msg = "No certificate found for this hash. Please check and try again.";
        setSt("verifySt", "error", msg);
    } finally { btn.disabled = false; }
}

function clearResult() {
    document.getElementById("verifyHash").value = "";
    document.getElementById("verifyPdf").value = "";
    clearPdfVerification();
    document.getElementById("certCard").style.display = "none";
    clrSt("verifySt");
}

function showResult(c, hash) {
    const valid = c.isValid;
    setVerificationHero(valid ? "record" : "revoked");
    document.getElementById("certFields").innerHTML = `
    <div class="cf"><div class="cf-lbl">Student Name</div><div class="cf-val">${c.studentName}</div></div>
    <div class="cf"><div class="cf-lbl">Student ID</div><div class="cf-val">${c.studentId}</div></div>
    <div class="cf full"><div class="cf-lbl">Issuing Institution</div><div class="cf-val">${c.institutionName} (${c.institutionAcronym})</div></div>
    <div class="cf full"><div class="cf-lbl">Programme</div><div class="cf-val">${c.programme}</div></div>
    <div class="cf"><div class="cf-lbl">Degree Classification</div><div class="cf-val">${c.degreeClass}</div></div>
    <div class="cf"><div class="cf-lbl">Completion Year</div><div class="cf-val">${c.completionYear.toString()}</div></div>
    <div class="cf"><div class="cf-lbl">Date Issued (On-Chain)</div><div class="cf-val">${fmtDate(c.issuedAt)}</div></div>
    <div class="cf"><div class="cf-lbl">Issuing Wallet</div><div class="cf-val mono">${c.issuer}</div></div>
    <div class="cf full"><div class="cf-lbl">Certificate Hash (metaHash)</div><div class="cf-val mono">${hash}<button class="copy-btn" style="margin-left:12px" onclick="copyTxt('${hash}')">Copy</button></div></div>
    <div class="cf full"><div class="cf-lbl">Document Fingerprint (SHA-256 docHash)</div><div class="cf-val mono">${c.docHash}</div></div>
    ${c.ipfsCid && c.ipfsCid !== "" && c.ipfsCid !== "QmTestCidPlaceholder" ? `<div class="cf full"><div class="cf-lbl">IPFS Document</div><div class="cf-val"><a href="https://ipfs.io/ipfs/${c.ipfsCid}" target="_blank" rel="noopener" style="color:var(--g600)">${c.ipfsCid}</a></div></div>` : ""}
    ${!valid ? `<div class="cf full alert"><div class="cf-lbl">Revocation Reason</div><div class="cf-val">${c.revokeReason}</div><div class="cf-lbl" style="margin-top:10px">Revoked On</div><div class="cf-val">${fmtDate(c.revokedAt)}</div></div>` : ""}`;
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
    const el = document.getElementById("statsContent");
    el.innerHTML = `<div class="empty"><span class="ei spin">⟳</span><p>Loading statistics from The Graph...</p></div>`;
    try {
        const query = `{
            certificateIssueds(first: 1000) { id metaHash issuer institutionName studentName studentId programme issuedAt }
            registrationApproveds(first: 1000) { id wallet name timestamp }
        }`;
        const res = await fetch(GRAPH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query })
        });
        const json = await res.json();
        if (json.errors) throw new Error(json.errors[0].message);
        if (!json.data) throw new Error("No data returned from The Graph");
        const issued = json.data.certificateIssueds || [];
        const approved = (json.data.registrationApproveds || [])
            .filter(a => !HIDDEN_WALLETS.includes(a.wallet.toLowerCase()));

        // Check revocation status for all certificates
        const rp = new ethers.JsonRpcProvider(RPC_URL, AMOY_ID, {batchMaxCount:1});
        const cert = new ethers.Contract(CERT_ADDR, CERT_ABI, rp);
        const statusMap = {};
        await Promise.all(issued.map(async c => {
            try {
                const r = await cert.verifyCertificate(c.metaHash || c.id);
                statusMap[c.id] = r.isValid;
            } catch { statusMap[c.id] = true; }
        }));

        const totalIssued = issued.length;
        const totalRevoked = Object.values(statusMap).filter(v => !v).length;
        const totalValid = totalIssued - totalRevoked;
        const totalInstitutions = approved.length;

        // Per-institution breakdown with full details
        const instMap = {};
        for (const c of issued) {
            const key = c.issuer.toLowerCase();
            if (!instMap[key]) {
                const inst = approved.find(a => a.wallet.toLowerCase() === key);
                instMap[key] = {
                    name: c.institutionName,
                    wallet: c.issuer,
                    website: "",
                    registeredAt: inst ? inst.timestamp : 0,
                    total: 0, revoked: 0, certs: []
                };
            }
            instMap[key].total++;
            if (!statusMap[c.id]) instMap[key].revoked++;
            instMap[key].certs.push(c);
        }

        // Get website from contract for every approved institution (not just active issuers)
        const reg = new ethers.Contract(REGISTRY_ADDR, REG_ABI, rp);
        const websiteMap = {};
        await Promise.all(approved.map(async a => {
            const key = a.wallet.toLowerCase();
            try { const d = await reg.getInstitution(a.wallet); websiteMap[key] = d[2]; }
            catch { websiteMap[key] = ""; }
        }));
        for (const key of Object.keys(instMap)) instMap[key].website = websiteMap[key] || "";

        // Store for CSV
        window._statsData = { issued, approved, statusMap, websiteMap };

        const statCards = `
            <div class="stat-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:24px">
                <div style="background:var(--g50);border:1px solid var(--g200);border-radius:10px;padding:18px;text-align:center">
                    <div style="font-size:2rem;font-weight:800;color:var(--g600);font-family:'Playfair Display',serif">${totalIssued}</div>
                    <div style="font-size:.75rem;font-weight:600;color:var(--n500);margin-top:4px;text-transform:uppercase;letter-spacing:.06em">Total Issued</div>
                </div>
                <div style="background:var(--g50);border:1px solid var(--g200);border-radius:10px;padding:18px;text-align:center">
                    <div style="font-size:2rem;font-weight:800;color:var(--g600);font-family:'Playfair Display',serif">${totalValid}</div>
                    <div style="font-size:.75rem;font-weight:600;color:var(--n500);margin-top:4px;text-transform:uppercase;letter-spacing:.06em">Currently Valid</div>
                </div>
                <div style="background:#FFF5F5;border:1px solid #FECACA;border-radius:10px;padding:18px;text-align:center">
                    <div style="font-size:2rem;font-weight:800;color:var(--revoked);font-family:'Playfair Display',serif">${totalRevoked}</div>
                    <div style="font-size:.75rem;font-weight:600;color:var(--n500);margin-top:4px;text-transform:uppercase;letter-spacing:.06em">Revoked</div>
                </div>
                <div style="background:var(--g50);border:1px solid var(--g200);border-radius:10px;padding:18px;text-align:center">
                    <div style="font-size:2rem;font-weight:800;color:var(--g600);font-family:'Playfair Display',serif">${totalInstitutions}</div>
                    <div style="font-size:.75rem;font-weight:600;color:var(--n500);margin-top:4px;text-transform:uppercase;letter-spacing:.06em">Institutions</div>
                </div>
            </div>`;

        const instRows = Object.entries(instMap)
            .sort((a, b) => b[1].total - a[1].total)
            .map(([wallet, info], i) => `<tr>
                <td>${i + 1}</td>
                <td>
                    <strong>${info.name}</strong><br/>
                    ${info.website ? `<a href="${info.website}" target="_blank" rel="noopener" style="color:var(--g600);font-size:.75rem">${info.website}</a>` : ""}
                </td>
                <td style="font-family:monospace;font-size:.68rem;color:var(--n400)">${wallet.slice(0, 10)}...${wallet.slice(-6)}</td>
                <td>${info.registeredAt ? fmtDate(info.registeredAt) : "—"}</td>
                <td style="text-align:center"><span style="background:var(--g100);color:var(--g700);font-weight:700;padding:4px 10px;border-radius:20px;font-size:.82rem">${info.total}</span></td>
                <td style="text-align:center">${info.revoked > 0 ? `<span style="background:#FEE2E2;color:var(--revoked);font-weight:700;padding:4px 10px;border-radius:20px;font-size:.82rem">${info.revoked}</span>` : `<span style="color:var(--n400);font-size:.8rem">—</span>`}</td>
                <td style="text-align:center"><span style="background:var(--g50);color:var(--g700);font-weight:700;padding:4px 10px;border-radius:20px;font-size:.82rem">${info.total - info.revoked}</span></td>
            </tr>`).join("");

        const instTable = instRows ? `
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                <div style="font-size:.82rem;font-weight:700;color:var(--n700);text-transform:uppercase;letter-spacing:.06em">Per-Institution Breakdown</div>
                <button class="btn btn-ghost btn-sm" onclick="exportStatsCSV()">⬇ Export CSV</button>
            </div>
            <div style="overflow-x:auto">
                <table class="hist-tbl">
                    <thead><tr><th>#</th><th>Institution</th><th>Wallet</th><th>Registered</th><th style="text-align:center">Total</th><th style="text-align:center">Revoked</th><th style="text-align:center">Valid</th></tr></thead>
                    <tbody>${instRows}</tbody>
                </table>
            </div>` : `<div class="empty"><span class="ei">📜</span><p>No certificates issued yet.</p></div>`;

        el.innerHTML = statCards + instTable;

    } catch (e) {
        el.innerHTML = `<div class="empty"><span class="ei">⚠️</span><p>${e.message}</p></div>`;
    }
}

function exportStatsCSV() {
    const d = window._statsData;
    if (!d) return;
    downloadCSV(
        "certiverf_statistics.csv",
        ["Institution", "Website", "Wallet", "Registered", "Total Issued", "Revoked", "Valid"],
        d.approved.map(a => {
            const certs = d.issued.filter(c => c.issuer.toLowerCase() === a.wallet.toLowerCase());
            const revoked = certs.filter(c => !d.statusMap[c.id]).length;
            const website = (d.websiteMap && d.websiteMap[a.wallet.toLowerCase()]) || "";
            return [a.name, website, a.wallet, fmtDate(a.timestamp), certs.length, revoked, certs.length - revoked];
        })
    );
}
// Phase 4.2: authenticated, server-mediated IPFS upload.
// No Pinata token is ever sent to the browser.
async function uploadCertificateToPinata(file, expectedHash) {
    if (!signer) throw new Error("Connect your approved institution wallet first.");
    const challengeResponse = await fetch("/api/pinata/challenge", { cache: "no-store" });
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
    const response = await fetch("/api/pinata/upload", { method: "POST", body });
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
    target.textContent = 'Authenticating and loading institutional inventory…';
    try {
        async function fetchOverview() {
            return fetch('/api/nuc/storage-overview', {headers:{Authorization:`Bearer ${nucSessionToken}`}, cache:'no-store'});
        }
        let response = nucSessionToken ? await fetchOverview() : {status:401};
        if (response.status === 401) {
            const challengeResponse = await fetch('/api/nuc/challenge', {cache:'no-store'});
            if (!challengeResponse.ok) throw new Error('NUC API unavailable. Run Certiverf through the local Node server.');
            const challenge = await challengeResponse.json();
            const signature = await signer.signMessage(challenge.message);
            const sessionResponse = await fetch('/api/nuc/session', {
                method:'POST', headers:{'Content-Type':'application/json'},
                body:JSON.stringify({nonce:challenge.nonce,signature})
            });
            if (!sessionResponse.ok) throw new Error('Admin wallet authentication rejected.');
            nucSessionToken = (await sessionResponse.json()).token;
            response = await fetchOverview();
        }
        if (!response.ok) throw new Error('Unable to load institutional storage statistics.');
        const data = await response.json();
        target.replaceChildren();
        const summary = document.createElement('p');
        summary.textContent = `Inventory records: ${data.totalInventoryRecords} · Uploads awaiting on-chain confirmation: ${data.uploadedUnconfirmed} · Reconciled: ${data.reconciledRecords} · Invalid inventory rows: ${data.malformedRows}`;
        target.appendChild(summary);
        const table = document.createElement('table'); table.className = 'hist-tbl';
        const head = document.createElement('thead');
        const headerRow = document.createElement('tr');
        for (const title of ['Institution code','Inventory records']) {
            const th=document.createElement('th'); th.textContent=title; headerRow.appendChild(th);
        }
        head.appendChild(headerRow); table.appendChild(head);
        const body=document.createElement('tbody');
        for (const institution of data.institutions) {
            const row=document.createElement('tr');
            for (const value of [institution.code,institution.records]) {
                const cell=document.createElement('td'); cell.textContent=String(value); row.appendChild(cell);
            }
            body.appendChild(row);
        }
        table.appendChild(body); target.appendChild(table);
        const note=document.createElement('p'); note.style.marginTop='12px';
        note.textContent=data.note; target.appendChild(note);
    } catch(error) { target.textContent=error.message || 'Storage overview failed.'; }
}


// Phase C.1: read-only V2.2 verification. No V2.2 transaction methods are exposed.
const CV22_VERIFY_CERT_ABI = [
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
  const rpc = new ethers.JsonRpcProvider(RPC_URL, AMOY_ID, {batchMaxCount:1});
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
  ].forEach(([k,v]) => fields.appendChild(cv22Cell(k,v)));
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
    try {
      const actual = await sha256Pdf(file);
      const match = actual.toLowerCase() === String(record.docHash).toLowerCase();
      outcome.className = "tx-st show " + (match ? "tx-success" : "tx-error");
      outcome.textContent = match
        ? (valid ? "PDF MATCH: document SHA-256 matches the V2.2 blockchain commitment." : "PDF MATCH, BUT CERTIFICATE NOT CURRENTLY VALID: " + CV22_STATUSES[status] + ".")
        : "PDF MISMATCH: presented PDF does not match the V2.2 blockchain document hash.";
      if (!match && valid) setVerificationHero("mismatch");
      if (match && valid) setVerificationHero("verified");
    } catch (e) {
      outcome.className = "tx-st show tx-error";
      outcome.textContent = "PDF integrity check inconclusive: " + e.message;
      if (valid) setVerificationHero("inconclusive");
    }
  }
  document.getElementById("certCard").scrollIntoView({behavior:"smooth"});
}
