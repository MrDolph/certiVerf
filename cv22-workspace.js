/* CertiVerf V2.2 operational workspace — separate from V1. */
(() => {
    'use strict';
    const REG = '0x8be1D3106d14dEa2079683dC42e16E2F0D5cBB8a';
    const CERT = '0x6270cd6EaDA9B0867dE9Ba51Ae201fE962Fb1aE9';
    const RABI = [
        'function owner() view returns(address)',
        'function nextInstitutionId() view returns(uint256)',
        'function institutionIdOf(address) view returns(uint256)',
        'function requests(address) view returns(string name,string acronym,string website,bool exists)',
        'function getInstitution(uint256) view returns(tuple(string name,string acronym,string website,address currentWallet,uint8 status))',
        'function isActiveIssuer(address) view returns(bool)',
        'function requestRegistration(string,string,string)',
        'function approveRegistration(address)', 'function rejectRegistration(address)',
        'function setSuspended(uint256,bool)', 'function revokeInstitution(uint256)', 'function rotateInstitutionKey(uint256,address)'
    ];
    const CABI = [
        'function registry() view returns(address)',
        'function latestByInstitutionAndLogicalId(uint256,bytes32) view returns(bytes32)',
        'function issueCertificate(bytes32,bytes32,bytes32,bytes32,bytes32) returns(bytes32)',
        'function revokeCertificate(bytes32,bytes32)',
        'event CertificateIssued(bytes32 indexed certificateId,bytes32 indexed logicalId,uint256 indexed institutionId,address issuer,bytes32 docHash,bytes32 metadataCommitment)'
    ];
    const $ = id => document.getElementById(id);
    const val = id => ($(id)?.value || '').trim();
    const zero = '0x' + '00'.repeat(32);
    const hex32 = v => /^0x[0-9a-fA-F]{64}$/.test(v);
    const addr = v => ethers.isAddress(v);
    const escapeHtml = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const status = (id, message, error = false) => { const el = $(id); if (el) { el.textContent = message; el.style.color = error ? '#a52a2a' : 'inherit'; } };
    const randomSalt = () => '0x' + Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, '0')).join('');
    async function digest(bytes) { const d = await crypto.subtle.digest('SHA-256', bytes); return '0x' + Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, '0')).join(''); }
    async function hashText(s) { return digest(new TextEncoder().encode(s)); }
    async function reader() { const r = new ethers.JsonRpcProvider(RPC_URL, 80002); const code = await r.getCode(REG); if (code === '0x') throw Error('V2.2 registry missing on Amoy'); return r; }
    async function writer() {
        if (!window.ethereum) throw Error('MetaMask is required for V2.2 transactions.');
        const p = new ethers.BrowserProvider(window.ethereum); await p.send('eth_requestAccounts', []);
        const n = await p.getNetwork(); if (Number(n.chainId) !== 80002) throw Error('Switch MetaMask to Polygon Amoy (80002).');
        return p.getSigner();
    }
    async function txAction(button, label, action) {
        const b = $(button); if (b) b.disabled = true;
        status('cv22ActionStatus', label + ' — confirm in MetaMask...');
        try { const s = await writer(); const tx = await action(s); status('cv22ActionStatus', 'Submitted ' + tx.hash + '; awaiting confirmation...'); await tx.wait(); status('cv22ActionStatus', 'Confirmed: ' + tx.hash); await refresh(); }
        catch (e) { status('cv22ActionStatus', e.shortMessage || e.reason || e.message, true); }
        finally { if (b) b.disabled = false; }
    }
    function requiredAddress(id) { const a = val(id); if (!addr(a)) throw Error('Enter a valid wallet address.'); return a; }
    function requiredId() { const id = val('cv22InstitutionId'); if (!/^\d+$/.test(id) || BigInt(id) < 1n) throw Error('Enter a valid institution ID.'); return id; }
    async function refresh() {
        try {
            const r = await reader(), reg = new ethers.Contract(REG, RABI, r), owner = await reg.owner();
            const active = window.ethereum ? await window.ethereum.request({ method: 'eth_accounts' }) : [];
            const wallet = active[0] || '';
            const isAuthority = wallet.toLowerCase() === owner.toLowerCase();
            const id = wallet ? await reg.institutionIdOf(wallet) : 0n;
            const req = wallet ? await reg.requests(wallet) : null;
            const issuer = wallet ? await reg.isActiveIssuer(wallet) : false;
            status('cv22WalletStatus', wallet ? `Connected: ${wallet} | NUC authority: ${isAuthority ? 'yes' : 'no'} | Institution ID: ${id} | Active issuer: ${issuer ? 'yes' : 'no'} | Pending request: ${req?.exists ? 'yes' : 'no'}` : 'Connect MetaMask to transact. Public directory remains available.');
            $('cv22AdminPanel').style.display = isAuthority ? 'block' : 'none';
            $('cv22IssuerPanel').style.display = wallet && !isAuthority ? 'block' : 'none';
            const total = Number(await reg.nextInstitutionId()); const out = [];
            for (let i = 1; i < total && i <= 250; i++) { const x = await reg.getInstitution(i); out.push(`<tr><td>${i}</td><td>${escapeHtml(x.name)}</td><td>${escapeHtml(x.acronym)}</td><td>${escapeHtml(x.currentWallet)}</td><td>${['Unknown', 'Active', 'Suspended', 'Revoked'][Number(x.status)] || 'Unknown'}</td></tr>`); }
            $('cv22Directory').innerHTML = `<div style="overflow-x:auto"><table style="width:100%;font-size:.78rem"><thead><tr><th>ID</th><th>Institution</th><th>Acronym</th><th>Current wallet</th><th>Status</th></tr></thead><tbody>${out.join('')}</tbody></table></div>` + (total > 251 ? '<p>Showing first 250 institutions.</p>' : '');
        } catch (e) { status('cv22WalletStatus', e.shortMessage || e.message, true); }
    }
    function downloadJSON(name, data) { const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500); }
    async function issue() {
        const b = $('cv22IssueBtn'); b.disabled = true;
        try {
            const s = await writer(), wallet = await s.getAddress(), reg = new ethers.Contract(REG, RABI, s), cert = new ethers.Contract(CERT, CABI, s);
            if (!await reg.isActiveIssuer(wallet)) throw Error('This wallet is not an active V2.2 institution issuer.');
            const pdf = $('cv22Pdf').files[0]; if (!pdf || pdf.type !== 'application/pdf' && !pdf.name.toLowerCase().endsWith('.pdf')) throw Error('Choose a PDF certificate.');
            const student = val('cv22Student'), studentId = val('cv22StudentId'), programme = val('cv22Programme'), year = val('cv22Year'), credential = val('cv22Logical');
            if (!student || !studentId || !programme || !credential) throw Error('Complete all required certificate fields, including stable credential reference.');
            const institutionId = (await reg.institutionIdOf(wallet)).toString();
            const existingSalt = val('cv22LogicalSalt');
            if (existingSalt && !hex32(existingSalt)) throw Error('Existing credential salt must be a 0x-prefixed 32-byte value.');
            const logicalSalt = existingSalt || randomSalt(), identitySalt = randomSalt(), metadataSalt = randomSalt();
            // The stable logical ID is needed for replacement. Store the secret salt safely off-chain.
            const logicalId = await hashText(JSON.stringify(['certiverf-v2.2-logical', institutionId, credential, logicalSalt]));
            const identityCommitment = await hashText(JSON.stringify(['certiverf-v2.2-identity', student, studentId, identitySalt]));
            const docHash = await digest(await pdf.arrayBuffer());
            const metadata = { schema: 'certiverf-v2.2-local-1', studentName: student, studentId, programme, completionYear: year, credentialReference: credential, documentName: pdf.name, docHash };
            const metadataCommitment = await hashText(JSON.stringify(['certiverf-v2.2-metadata', metadata, metadataSalt]));
            const previous = await cert.latestByInstitutionAndLogicalId(institutionId, logicalId);
            if (previous !== zero && !hex32(val('cv22Supersedes'))) throw Error('This credential already exists. To replace it, revoke the prior certificate and enter its certificate ID as supersedes.');
            const supersedes = val('cv22Supersedes') || zero;
            if (!hex32(supersedes) || supersedes.toLowerCase() !== previous.toLowerCase()) throw Error('Supersedes must match the latest credential certificate ID (or be empty for first issuance).');
            const record = { schema: 'certiverf-v2.2-local-1', network: 80002, registry: REG, certificateRegistry: CERT, institutionId, issuer: wallet, logicalSalt, identitySalt, metadataSalt, logicalId, identityCommitment, metadataCommitment, docHash, supersedes, metadata };
            // Download first, before signing: browser does not store or upload PII or salts.
            downloadJSON('certiverf-v22-private-record-' + Date.now() + '.json', record);
            status('cv22IssueStatus', 'PRIVATE RECORD DOWNLOADED. Secure it before confirming MetaMask. Submitting issuance...');
            const tx = await cert.issueCertificate(logicalId, identityCommitment, metadataCommitment, docHash, supersedes); const receipt = await tx.wait();
            let certificateId = ''; for (const log of receipt.logs) { try { const e = cert.interface.parseLog(log); if (e?.name === 'CertificateIssued') { certificateId = e.args.certificateId; break; } } catch { } }
            if (!certificateId) throw Error('Transaction mined but CertificateIssued event not found; inspect ' + tx.hash);
            const result = { ...record, certificateId, transactionHash: tx.hash }; downloadJSON('certiverf-v22-issued-' + certificateId.slice(2, 12) + '.json', result);
            status('cv22IssueStatus', 'Issued successfully! Certificate ID: ' + certificateId + ' | Transaction: ' + tx.hash);
            $('cv22IssuedId').value = certificateId;
        } catch (e) { status('cv22IssueStatus', e.shortMessage || e.reason || e.message, true); } finally { b.disabled = false; }
    }
    function mount() {
        if ($('cv22Workspace')) return;
        const host = document.createElement('section'); host.id = 'cv22Workspace'; host.className = 'card card-accent'; host.style.margin = '20px 0';
        host.innerHTML = `<div class="card-hdr"><div><h2>CertiVerf V2.2 · Operations</h2><p>Polygon Amoy · Privacy-preserving issuance and institution governance · V1 remains unchanged</p></div></div>
 <div class="card-body" style="display:grid;gap:12px">
 <div><button class="btn btn-ghost btn-sm" id="cv22Refresh">Refresh V2.2 wallet & institutions</button><p id="cv22WalletStatus" style="overflow-wrap:anywhere"></p></div>
 <details><summary><strong>V2.2 institution directory</strong></summary><div id="cv22Directory"></div></details>
 <div id="cv22IssuerPanel" style="display:none"><h3>Institution operations</h3>
 <p>Request registration (only if not already registered):</p><input id="cv22Name" placeholder="Institution name"/><input id="cv22Acronym" placeholder="Acronym"/><input id="cv22Website" placeholder="Website"/><button class="btn btn-ghost btn-sm" id="cv22Request">Request registration</button>
 <h3 style="margin-top:18px">Issue V2.2 certificate</h3><p>Private metadata and random salts are downloaded locally as JSON. Keep these confidential and backed up; they are not stored by CertiVerf. Do not use real student data until secure institutional storage is implemented.</p>
 <input id="cv22Student" placeholder="Student full name (private)"/><input id="cv22StudentId" placeholder="Student ID (private)"/><input id="cv22Programme" placeholder="Programme (private)"/><input id="cv22Year" placeholder="Completion year"/>
 <input id="cv22Logical" placeholder="Stable credential reference (private)"/><input id="cv22LogicalSalt" placeholder="Existing logical salt for replacement (optional)"/><input id="cv22Supersedes" placeholder="Revoked predecessor certificate ID (replacement only)"/>
 <label>Certificate PDF <input type="file" id="cv22Pdf" accept=".pdf,application/pdf"/>
 </label><button class="btn btn-green btn-sm" id="cv22IssueBtn">Issue V2.2 certificate</button>
 <p id="cv22IssueStatus" style="overflow-wrap:anywhere"></p><input id="cv22IssuedId" readonly placeholder="New certificate ID"/>
 <h3 style="margin-top:18px">Revoke certificate</h3><input id="cv22RevokeId" placeholder="V2.2 certificate ID (bytes32)"/><input id="cv22RevokeReason" placeholder="Private revocation reason"/><button class="btn btn-ghost btn-sm" id="cv22Revoke">Revoke V2.2 certificate</button></div>
 <div id="cv22AdminPanel" style="display:none"><h3>NUC V2.2 governance</h3><p>Review a pending request by wallet, then approve or reject.</p><input id="cv22RequestWallet" placeholder="Requesting institution wallet"/><button class="btn btn-ghost btn-sm" id="cv22Inspect">Inspect request</button><p id="cv22RequestInfo"></p><button class="btn btn-green btn-sm" id="cv22Approve">Approve request</button> <button class="btn btn-ghost btn-sm" id="cv22Reject">Reject request</button>
 <h3 style="margin-top:18px">Institution controls</h3><input id="cv22InstitutionId" placeholder="Institution ID"/><button class="btn btn-ghost btn-sm" id="cv22Suspend">Suspend</button> <button class="btn btn-ghost btn-sm" id="cv22Resume">Resume</button> <button class="btn btn-ghost btn-sm" id="cv22RevokeInstitution">Revoke institution</button><input id="cv22NewWallet" placeholder="New institution wallet (rotation)"/><button class="btn btn-ghost btn-sm" id="cv22Rotate">Rotate institution wallet</button></div>
 <p id="cv22ActionStatus" style="overflow-wrap:anywhere" role="status"></p></div>`;
        const target = $('pane-institution'); target.insertBefore(host, target.firstChild);
        $('cv22Refresh').onclick = refresh;
        $('cv22Request').onclick = () => txAction('cv22Request', 'Requesting registration', async s => new ethers.Contract(REG, RABI, s).requestRegistration(val('cv22Name'), val('cv22Acronym'), val('cv22Website')));
        $('cv22Inspect').onclick = async () => { try { const a = requiredAddress('cv22RequestWallet'); const r = await reader(); const x = await new ethers.Contract(REG, RABI, r).requests(a); status('cv22RequestInfo', x.exists ? `Pending: ${x.name} (${x.acronym}) | ${x.website}` : 'No pending request for this wallet.'); } catch (e) { status('cv22RequestInfo', e.message, true); } };
        for (const [button, method] of [['cv22Approve', 'approveRegistration'], ['cv22Reject', 'rejectRegistration']]) $(button).onclick = () => txAction(button, method, async s => new ethers.Contract(REG, RABI, s)[method](requiredAddress('cv22RequestWallet')));
        for (const [button, method, arg] of [['cv22Suspend', 'setSuspended', true], ['cv22Resume', 'setSuspended', false]]) $(button).onclick = () => txAction(button, method, async s => new ethers.Contract(REG, RABI, s)[method](requiredId(), arg));
        $('cv22RevokeInstitution').onclick = () => { if (!confirm('Permanently revoke this V2.2 institution?')) return; txAction('cv22RevokeInstitution', 'Revoking institution', async s => new ethers.Contract(REG, RABI, s).revokeInstitution(requiredId())); };
        $('cv22Rotate').onclick = () => { if (!confirm('Rotate the institution wallet? Confirm the new wallet has been independently authenticated.')) return; txAction('cv22Rotate', 'Rotating institution key', async s => new ethers.Contract(REG, RABI, s).rotateInstitutionKey(requiredId(), requiredAddress('cv22NewWallet'))); };
        $('cv22IssueBtn').onclick = issue;
        $('cv22Revoke').onclick = () => { if (!confirm('Revoke this certificate? This action is irreversible.')) return; txAction('cv22Revoke', 'Revoking certificate', async s => { const id = val('cv22RevokeId'), reason = val('cv22RevokeReason'); if (!hex32(id) || !reason) throw Error('Certificate ID and private reason required.'); const commitment = await hashText(JSON.stringify(['certiverf-v2.2-revocation', reason, randomSalt()])); return new ethers.Contract(CERT, CABI, s).revokeCertificate(id, commitment); }); };
        refresh();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
    if (window.ethereum) window.ethereum.on('accountsChanged', () => setTimeout(refresh, 150));
})();
