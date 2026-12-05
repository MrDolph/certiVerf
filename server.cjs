'use strict';
// Node >=20. Server serves existing Certiverf static frontend and protected Pinata upload.
const dotenvResult = require('dotenv').config();
// Use the .env RPC URL even when a stale shell override exists.
if (dotenvResult.parsed?.AMOY_RPC_URL) process.env.AMOY_RPC_URL = dotenvResult.parsed.AMOY_RPC_URL;
const express = require('express');
const multer = require('multer');
const { ethers } = require('ethers');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { appendInventory, getInstitution, safeFileName, setDurableStorage } = require('./storage-inventory.cjs');
const app = express();
app.disable('x-powered-by');
app.use('/api', require('./cors-policy.cjs').corsPolicy());
const PORT = Number(process.env.PORT || 8085);
const JWT = process.env.PINATA_JWT;
const RPC = process.env.AMOY_RPC_URL;
const config = require('./certiverf-v2_2-config.js');
const REG = config.legacy.institutionRegistry;
if (!JWT || !RPC || !ethers.isAddress(REG || '')) {
  console.error('Missing PINATA_JWT, AMOY_RPC_URL or valid INSTITUTION_REGISTRY_ADDRESS in .env');
  process.exit(1);
}
const provider = new ethers.JsonRpcProvider(RPC, config.chainId, { batchMaxCount: 1 });
const eventProvider = provider;
const registry = new ethers.Contract(REG, ['function isRegistered(address) view returns (bool)', 'function getInstitution(address) view returns (string name,string acronym,string website,uint256 registrationTime)'], provider);
const nonces = new Map();
const MAX = 10 * 1024 * 1024;
const uploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX, files: 1, fields: 4 } });
app.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
// Liveness only: no private records, credentials or upstream details.
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/pinata/challenge', (req, res) => {
  // Prune expired challenges; in production use Redis and per-IP rate limiting.
  const now = Date.now(); for (const [k, v] of nonces) if (v < now) nonces.delete(k);
  const nonce = crypto.randomBytes(24).toString('hex');
  nonces.set(nonce, now + 120000);
  res.json({ nonce });
});
app.post('/api/pinata/upload', uploader.single('file'), async (req, res) => {
  try {
    const { address, nonce, signature, docHash } = req.body || {};
    const expires = nonces.get(nonce);
    nonces.delete(nonce); // consume challenge before any await
    if (!expires || expires < Date.now()) return res.status(401).json({ error: 'Expired or reused upload challenge.' });
    if (!ethers.isAddress(address || '') || !/^0x[0-9a-fA-F]{64}$/.test(docHash || '')) return res.status(400).json({ error: 'Invalid wallet or document hash.' });
    if (!req.file || req.file.size === 0 || req.file.size > MAX || !req.file.originalname.toLowerCase().endsWith('.pdf') || req.file.buffer.subarray(0, 5).toString() !== '%PDF-')
      return res.status(400).json({ error: 'A valid PDF of at most 10 MB is required.' });
    const digest = '0x' + crypto.createHash('sha256').update(req.file.buffer).digest('hex');
    if (digest !== docHash.toLowerCase()) return res.status(400).json({ error: 'PDF hash changed between browser and server.' });
    const message = `Certiverf Pinata upload\nWallet: ${address}\nNonce: ${nonce}\nDocument SHA-256: ${docHash}`;
    if (ethers.verifyMessage(message, signature) !== ethers.getAddress(address)) return res.status(401).json({ error: 'Wallet signature invalid.' });
    if (!(await registry.isRegistered(address))) return res.status(403).json({ error: 'Wallet is not an approved institution.' });
    // Resolve institution identity from a trusted NUC-controlled wallet mapping.
    // Never accept a university code or name from the browser.
    const institution = await verifiedLegacyMapping(address);
    if (!institution) return res.status(403).json({ error: 'Approved wallet has no NUC storage institution mapping.' });
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: 'application/pdf' }), path.basename(req.file.originalname));
    form.append('pinataMetadata', JSON.stringify({
      name: `${institution.code}-${new Date().getUTCFullYear()}-${digest.slice(2, 18)}.pdf`,
      keyvalues: {
        institution_code: institution.code,
        document_sha256: digest.slice(2),
        archive_schema: 'certiverf-4.3'
      }
    }));
    form.append('pinataOptions', JSON.stringify({ wrapWithDirectory: false }));
    const result = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', { method: 'POST', headers: { Authorization: `Bearer ${JWT}` }, body: form, signal: AbortSignal.timeout(60000) });
    const data = await result.json().catch(() => ({}));
    if (!result.ok || !data.IpfsHash) return res.status(502).json({ error: 'Pinata upload failed; no blockchain transaction submitted.' });
    // Pinata has accepted the PDF and returned a CID. Preserve that identifier
    // in error responses, even if gateway retrieval is blocked or delayed.
    // Never issue on-chain until the retrieved bytes match the original PDF.
    const cid = data.IpfsHash;
    const primaryGateway = (process.env.PINATA_GATEWAY_URL || 'https://gateway.pinata.cloud').replace(/\/$/, '');
    const gateways = [...new Set([primaryGateway, 'https://ipfs.io'])];
    let retrievalFailure = 'No gateway returned matching PDF bytes.';
    let verified = false;
    for (const gateway of gateways) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const retrieved = await fetch(`${gateway}/ipfs/${encodeURIComponent(cid)}`, {
            signal: AbortSignal.timeout(20000),
            headers: { Accept: 'application/pdf' }
          });
          if (!retrieved.ok) {
            const errorBody = (await retrieved.text().catch(() => '')).slice(0, 400);
            retrievalFailure = `${gateway}: HTTP ${retrieved.status}${/ERR_ID:00023/.test(errorBody) ? ' (Pinata ERR_ID:00023)' : ''}`;
            if ([401, 403, 404].includes(retrieved.status)) break;
            continue;
          }
          const bytes = Buffer.from(await retrieved.arrayBuffer());
          const actual = crypto.createHash('sha256').update(bytes).digest();
          const expected = crypto.createHash('sha256').update(req.file.buffer).digest();
          if (bytes.length !== req.file.size || !crypto.timingSafeEqual(actual, expected)) {
            retrievalFailure = `${gateway}: retrieved content is not the original PDF`;
            break;
          }
          verified = true;
          break;
        } catch (error) {
          retrievalFailure = `${gateway}: ${error.name === 'TimeoutError' ? 'timed out' : String(error.message || error)}`;
        }
        if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 1500));
      }
      if (verified) break;
    }
    if (!verified) {
      console.error('Pinata CID uploaded but not verified:', cid, retrievalFailure);
      return res.status(502).json({
        error: `Pinata uploaded the PDF (CID: ${cid}), but retrieval verification failed: ${retrievalFailure}. No blockchain transaction submitted.`,
        cid, docHash: digest, uploaded: true, verified: false
      });
    }
    // Durable local inventory, written only after verified IPFS retrieval.
    // This is an UPLOAD inventory, NOT proof of successful blockchain issuance.
    await appendInventory({
      institutionCode: institution.code,
      institutionName: institution.name,
      wallet: ethers.getAddress(address),
      cid: data.IpfsHash,
      docHash: digest,
      size: req.file.size,
      uploadedAt: new Date().toISOString(),
      status: 'uploaded_unconfirmed',
      originalFileName: safeFileName(req.file.originalname)
    });
    queueStorageSync();
    res.json({ cid: data.IpfsHash, docHash: digest, size: req.file.size, institutionCode: institution.code });
  } catch (e) { console.error('Upload error:', storageBackend === 'postgres' ? 'Hosted upload or storage operation failed' : e.message); res.status(502).json({ error: 'Upload verification failed; no blockchain transaction submitted.' }); }
});
// V2.2: institution-authorised ciphertext-only upload. The server never receives the PDF or key.
const v22Registry = new ethers.Contract(config.active.institutionRegistry,
  ['function isActiveIssuer(address) view returns (bool)'], provider);
const v22Nonces = new Map();
app.get('/api/v22/pinata/challenge', (req, res) => {
  const now = Date.now(); for (const [k, exp] of v22Nonces) if (exp < now) v22Nonces.delete(k);
  const nonce = crypto.randomBytes(24).toString('hex'); v22Nonces.set(nonce, now + 120000); res.json({ nonce });
});
app.post('/api/v22/pinata/upload', uploader.single('file'), async (req, res) => {
  try {
    const { address, nonce, signature, ciphertextHash } = req.body || {};
    const exp = v22Nonces.get(nonce); v22Nonces.delete(nonce);
    if (!exp || exp < Date.now()) return res.status(401).json({ error: 'Expired or reused challenge.' });
    if (!ethers.isAddress(address || '') || !/^0x[0-9a-fA-F]{64}$/.test(ciphertextHash || '')) return res.sendStatus(400);
    if (!req.file || req.file.size < 17 || req.file.size > MAX || req.file.originalname !== 'certificate.cvfenc') return res.status(400).json({ error: 'Encrypted payload required.' });
    // AES-GCM ciphertext has no PDF header. Reject obvious unencrypted PDFs.
    if (req.file.buffer.subarray(0, 5).toString() === '%PDF-') return res.status(400).json({ error: 'Plaintext PDFs forbidden in V2.2.' });
    const digest = '0x' + crypto.createHash('sha256').update(req.file.buffer).digest('hex');
    if (digest !== ciphertextHash.toLowerCase()) return res.status(400).json({ error: 'Ciphertext hash mismatch.' });
    const message = `Certiverf V2.2 encrypted upload\nWallet: ${address}\nNonce: ${nonce}\nCiphertext SHA-256: ${ciphertextHash}`;
    if (ethers.verifyMessage(message, signature) !== ethers.getAddress(address)) return res.sendStatus(401);
    if (!(await v22Registry.isActiveIssuer(address))) return res.status(403).json({ error: 'Not an active V2.2 issuer.' });
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: 'application/octet-stream' }), 'certificate.cvfenc');
    form.append('pinataMetadata', JSON.stringify({
      name: `encrypted-${digest.slice(2, 18)}.cvfenc`,
      keyvalues: { archive_schema: 'certiverf-v2.2-encrypted', ciphertext_sha256: digest.slice(2) }
    }));
    form.append('pinataOptions', JSON.stringify({ wrapWithDirectory: false }));
    const uploaded = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST', headers: { Authorization: `Bearer ${JWT}` }, body: form, signal: AbortSignal.timeout(60000)
    });
    const data = await uploaded.json().catch(() => ({}));
    if (!uploaded.ok || !data.IpfsHash) return res.status(502).json({ error: 'Encrypted Pinata upload failed.' });
    const cid = data.IpfsHash;
    const gateways = [process.env.PINATA_GATEWAY_URL, 'https://ipfs.io'].filter(Boolean);
    let last = 'No gateway verified ciphertext.';
    for (const gateway of [...new Set(gateways)]) {
      try {
        const retrieved = await fetch(`${gateway.replace(/\/$/, '')}/ipfs/${encodeURIComponent(cid)}`, {
          signal: AbortSignal.timeout(30000), headers: { Accept: 'application/octet-stream' }
        });
        if (!retrieved.ok) { last = `Gateway HTTP ${retrieved.status}`; continue; }
        const bytes = Buffer.from(await retrieved.arrayBuffer());
        if (bytes.length !== req.file.size || !crypto.timingSafeEqual(
          crypto.createHash('sha256').update(bytes).digest(), crypto.createHash('sha256').update(req.file.buffer).digest())) {
          last = 'Retrieved ciphertext differs from uploaded bytes'; continue;
        }
        const scope = await privateScope(address);
        if (!scope) return res.sendStatus(403);
        await appendInventory({ version: '2.2', institutionRegistry: scope.institutionRegistry, institutionId: scope.institutionId, certificateRegistry: config.active.certificateRegistry.toLowerCase(), cid, ciphertextHash: digest, size: req.file.size, uploadedAt: new Date().toISOString(), status: 'uploaded_unconfirmed' });
        queueStorageSync();
        return res.json({ cid, ciphertextHash: digest, verified: true });
      } catch (e) { last = storageBackend === 'postgres' ? 'Retrieval or durable storage unavailable' : e.message; }
    }
    return res.status(502).json({ error: `Encrypted CID ${cid} uploaded but retrieval verification failed: ${last}`, cid, verified: false });
  } catch (e) { console.error('V2.2 encrypted upload:', e); return res.status(502).json({ error: 'V2.2 encrypted upload failed.' }); }
});
// Phase 4.4.1: read-only NUC storage overview, protected by on-chain owner wallet proof.
const adminChallenges = new Map();
const adminSessions = new Map();
const adminRegistry = new ethers.Contract(REG, ['function owner() view returns (address)'], provider);
const ADMIN_TTL = 15 * 60 * 1000;
function pruneAdmin() {
  const now = Date.now();
  for (const [key, val] of adminChallenges) if (val.expires <= now) adminChallenges.delete(key);
  for (const [key, val] of adminSessions) if (val.expires <= now) adminSessions.delete(key);
}
app.get('/api/nuc/challenge', async (req, res) => {
  pruneAdmin();
  const nonce = crypto.randomBytes(24).toString('hex');
  adminChallenges.set(nonce, { expires: Date.now() + 120000 });
  res.json({ nonce, message: `Certiverf NUC read-only dashboard access\nNonce: ${nonce}` });
});
app.post('/api/nuc/session', express.json({ limit: '4kb' }), async (req, res) => {
  try {
    pruneAdmin();
    const { nonce, signature } = req.body || {};
    const challenge = adminChallenges.get(nonce);
    adminChallenges.delete(nonce);
    if (!challenge || challenge.expires <= Date.now() || typeof signature !== 'string') return res.sendStatus(401);
    const message = `Certiverf NUC read-only dashboard access\nNonce: ${nonce}`;
    const wallet = ethers.verifyMessage(message, signature);
    const owner = await adminRegistry.owner();
    if (wallet.toLowerCase() !== owner.toLowerCase()) return res.sendStatus(403);
    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, { wallet: wallet.toLowerCase(), expires: Date.now() + ADMIN_TTL });
    res.json({ token, expiresInSeconds: ADMIN_TTL / 1000 });
  } catch (e) { res.status(401).json({ error: 'NUC wallet authentication failed.' }); }
});
app.get('/api/nuc/storage-overview', async (req, res) => {
  try {
    pruneAdmin();
    const auth = /^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization') || '');
    const session = auth && adminSessions.get(auth[1]);
    if (!session || session.expires <= Date.now()) return res.sendStatus(401);
    // Revalidate owner to ensure wallet rotation immediately revokes access.
    const owner = await adminRegistry.owner();
    if (session.wallet !== owner.toLowerCase()) { adminSessions.delete(auth[1]); return res.sendStatus(403); }
    const { inventoryFile } = require('./storage-inventory.cjs');
    const counts = new Map(), encrypted = new Map(); let total = 0, unconfirmed = 0, reconciled = 0, malformed = 0;
    if (hostedStorage || fs.existsSync(inventoryFile)) {
      const lines = hostedStorage ? (await storageReadRows()).map(row => JSON.stringify(row)) : fs.readFileSync(inventoryFile, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const r = JSON.parse(line);
          if (r.version === '2.2') {
            if (r.institutionRegistry !== config.active.institutionRegistry.toLowerCase() || r.certificateRegistry !== config.active.certificateRegistry.toLowerCase() || !/^[1-9][0-9]*$/.test(r.institutionId || '') || !Number.isSafeInteger(r.size) || r.size < 0 || typeof r.cid !== 'string') { malformed++; continue; }
            const group = encrypted.get(r.institutionId) || new Map();
            group.set(r.cid, r.size); encrypted.set(r.institutionId, group); continue;
          }
          if (typeof r.institutionCode !== 'string' || !/^[A-Z0-9_-]{2,24}$/.test(r.institutionCode)) { malformed++; continue; }
          total++;
          if (r.status === 'uploaded_unconfirmed') unconfirmed++;
          if (r.status === 'onchain_verified') reconciled++;
          counts.set(r.institutionCode, (counts.get(r.institutionCode) || 0) + 1);
        } catch { malformed++; }
      }
    }
    const active = new ethers.Contract(config.active.institutionRegistry, ['function nextInstitutionId() view returns (uint256)', 'function getInstitution(uint256) view returns ((string name,string acronym,string website,address currentWallet,uint8 status))'], provider);
    const next = Number(await active.nextInstitutionId());
    if (!Number.isSafeInteger(next) || next < 1 || next > 10001) throw Error('Institution enumeration unavailable');
    const saved = new Map(((await privateRegister?.counts(config.active.institutionRegistry, config.active.certificateRegistry)) || []).map(r => [r.institutionId, r.records]));
    const activeInstitutions = [];
    const inventorySnapshot = await storageReadRows();
    const discoverySnapshot = discovery;
    for (let i = 1; i < next; i += 4) {
      const batch = await Promise.all(Array.from({ length: Math.min(4, next - i) }, (_, j) => i + j).map(async id => {
        const inst = await active.getInstitution(id), files = encrypted.get(String(id)) || new Map();
        const v1 = discoverySnapshot.v1.filter(c => c.issuer === inst.currentWallet.toLowerCase() && c.institutionCode === inst.acronym.toUpperCase());
        const v22 = discoverySnapshot.v22.filter(c => c.institutionId === String(id));
        const validSize = r => Number.isSafeInteger(r.size) && r.size > 0;
        const legacyMatches = v1.map(c => inventorySnapshot.find(r => r.version !== '2.2' && r.institutionCode === inst.acronym.toUpperCase() && r.metaHash === c.certificateId && r.docHash === c.docHash && String(r.wallet || '').toLowerCase() === c.issuer && r.status === 'onchain_verified' && normaliseStorageCid(r.cid) && (!c.cid || r.cid === c.cid) && validSize(r))).filter(Boolean);
        const activeMatches = v22.map(c => inventorySnapshot.find(r => r.version === '2.2' && r.institutionRegistry === config.active.institutionRegistry.toLowerCase() && r.certificateRegistry === config.active.certificateRegistry.toLowerCase() && String(r.institutionId) === String(id) && r.certificateId === c.certificateId && r.status === 'onchain_verified' && normaliseStorageCid(r.cid) && validSize(r))).filter(Boolean);
        const bytes = rows => [...new Map(rows.map(r => [r.cid, r.size])).values()].reduce((a, b) => a + b, 0);
        return { id: String(id), name: inst.name, code: inst.acronym, status: Number(inst.status), loggedFiles: files.size, loggedBytes: [...files.values()].reduce((a, b) => a + b, 0), privateRecords: privateRegister ? saved.get(String(id)) || 0 : null, indexedCertificates: v22.length, legacyIndexed: v1.length, legacyVerified: legacyMatches.length, encryptedVerified: activeMatches.length, legacyVerifiedBytes: bytes(legacyMatches), encryptedVerifiedBytes: bytes(activeMatches), combinedVerifiedBytes: bytes([...legacyMatches, ...activeMatches]), discoveryState: discoverySnapshot.state };
      })); activeInstitutions.push(...batch);
    }
    if (session.expires <= Date.now() || (await adminRegistry.owner()).toLowerCase() !== session.wallet) return res.sendStatus(403);
    res.json({
      activeInstitutions, indexedBlock: discoverySnapshot.indexedBlock, lastDiscoveryAt: discoverySnapshot.lastDiscoveryAt || null,
      totalInventoryRecords: total, uploadedUnconfirmed: unconfirmed, reconciledRecords: reconciled,
      malformedRows: malformed, institutions: [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([code, records]) => ({ code, records })),
      note: 'Inventory records represent stored or reconciled files, not confirmed on-chain issuance totals.'
    });
  } catch (e) { console.error('NUC overview:', storageBackend === 'postgres' ? 'Hosted storage unavailable' : e.message); res.status(500).json({ error: 'Unable to read NUC storage overview.' }); }
});
// Prevent static downloads of administrative source files and local archives.
for (const prefix of ['/storage', '/audit-exports', '/storage-reconcile.cjs', '/storage-inventory.cjs', '/storage-admin.cjs', '/server.cjs'])
  app.use(prefix, (req, res) => res.sendStatus(403));

// Read-only browser RPC; never expose the authenticated upstream URL.
const rpcMethods = new Set(['eth_chainId', 'eth_blockNumber', 'eth_call', 'eth_getCode', 'eth_getBalance', 'eth_getBlockByNumber', 'eth_getTransactionReceipt', 'eth_getLogs', 'eth_gasPrice', 'eth_maxPriorityFeePerGas']);
let rpcWindow = 0, rpcCount = 0;
app.post('/api/rpc', express.json({ limit: '32kb' }), async (req, res) => {
  const now = Date.now(); if (now - rpcWindow >= 60000) { rpcWindow = now; rpcCount = 0; }
  if (++rpcCount > 300) return res.sendStatus(429);
  const q = req.body;
  if (!q || Array.isArray(q) || q.jsonrpc !== '2.0' || !rpcMethods.has(q.method) || !Array.isArray(q.params)) return res.status(400).json({ error: 'Unsupported read request' });
  try {
    const rpcProvider = q.method === "eth_getLogs"
      ? eventProvider
      : provider;

    const result = await rpcProvider.send(q.method, q.params);
    res.json({ jsonrpc: '2.0', id: q.id, result });
  } catch (e) {
    console.error("[RPC ERROR]", {
      provider: new URL(RPC).hostname,
      method: q.method,
      code: e.code,
      message: e.shortMessage,
      httpStatus: e.response?.statusCode,
      rpcError: e.error?.code || e.info?.error?.code
    });

    const err = e.error || e.info?.error || {};
    res.json({ jsonrpc: '2.0', id: q.id, error: { code: typeof err.code === 'number' ? err.code : -32000, message: err.message || 'RPC request failed', ...(typeof err.data === 'string' ? { data: err.data } : {}) } });
  }
});
// Private institutional register: server-derived scope, never browser-selected.
const { openPrivateRegister } = require('./private-register.cjs');
const storageBackend = process.env.CERTIVERF_STORAGE_BACKEND || 'sqlite';
if (!['sqlite', 'postgres'].includes(storageBackend)) throw Error('Invalid storage backend');
let privateRegister = storageBackend === 'sqlite' && process.env.CERTIVERF_RECORD_KEY ? openPrivateRegister() : null;
let hostedStorage = null;
const storageReady = storageBackend === 'postgres'
  ? require('./postgres-storage.cjs').openPostgresStorage().then(store => {
      hostedStorage = store; privateRegister = store; setDurableStorage(store);
    }) : Promise.resolve();
const privateRegistry = new ethers.Contract(config.active.institutionRegistry, [
  'function isActiveIssuer(address) view returns (bool)',
  'function institutionIdOf(address) view returns (uint256)',
  'function getInstitution(uint256) view returns ((string name,string acronym,string website,address currentWallet,uint8 status))'
], provider);
const privateChallenges = new Map(), privateSessions = new Map();
function prunePrivate() {
  for (const map of [privateChallenges, privateSessions])
    for (const [k, v] of map) if (v.expires <= Date.now()) map.delete(k);
}
async function privateScope(wallet) {
  if (!await privateRegistry.isActiveIssuer(wallet)) return null;
  const id = await privateRegistry.institutionIdOf(wallet);
  if (id === 0n) return null;
  const inst = await privateRegistry.getInstitution(id);
  if (inst.currentWallet.toLowerCase() !== wallet.toLowerCase()) return null;
  return { institutionRegistry: config.active.institutionRegistry.toLowerCase(), institutionId: String(id) };
}
app.use('/api/v22/register', (req, res, next) => {
  if (!privateRegister) return res.status(503).json({ error: 'Private register not configured.' });
  prunePrivate(); next();
});
app.post('/api/v22/register/challenge', express.json({ limit: '4kb' }), (req, res) => {
  if (!ethers.isAddress(req.body?.address || '')) return res.sendStatus(400);
  if (privateChallenges.size >= 1000) return res.sendStatus(429);
  const wallet = ethers.getAddress(req.body.address), nonce = crypto.randomBytes(32).toString('hex');
  const expires = Date.now() + 120000;
  const message = `CertiVerf private institutional register access\nWallet: ${wallet}\nChain: ${config.chainId}\nRegistry: ${config.active.institutionRegistry}\nNonce: ${nonce}\nExpires: ${new Date(expires).toISOString()}`;
  privateChallenges.set(nonce, { wallet, message, expires }); res.json({ nonce, message });
});
app.post('/api/v22/register/session', express.json({ limit: '4kb' }), async (req, res) => {
  const { nonce, signature } = req.body || {};
  const c = privateChallenges.get(nonce); privateChallenges.delete(nonce);
  if (!c || c.expires <= Date.now()) return res.sendStatus(401);
  try { if (ethers.verifyMessage(c.message, signature) !== c.wallet) return res.sendStatus(401); }
  catch { return res.sendStatus(401); }
  try {
    const scope = await privateScope(c.wallet);
    if (!scope) return res.sendStatus(403);
    if (privateSessions.size >= 1000) return res.sendStatus(429);
    const token = crypto.randomBytes(32).toString('hex');
    privateSessions.set(token, { wallet: c.wallet, scope, expires: Date.now() + 900000 });
    res.json({ token, expiresInSeconds: 900 });
  } catch { res.status(503).json({ error: 'Blockchain authorisation unavailable.' }); }
});
app.get('/api/v22/register/records', async (req, res) => {
  const token = /^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization') || '')?.[1];
  const session = privateSessions.get(token);
  if (!session || session.expires <= Date.now()) return res.sendStatus(401);
  try {
    const scope = await privateScope(session.wallet);
    if (!scope || scope.institutionId !== session.scope.institutionId || scope.institutionRegistry !== session.scope.institutionRegistry) {
      privateSessions.delete(token); return res.sendStatus(403);
    }
    if (session.expires <= Date.now()) return res.sendStatus(401);
    if (Object.keys(req.query).length) return res.sendStatus(400);
    res.json({ institutionId: scope.institutionId, records: await privateRegister.list(scope) });
  } catch { res.status(503).json({ error: 'Private records unavailable.' }); }
});

// Stage 3: accept only commitment-verified academic metadata, never PDF keys.
const privateCertificates = new ethers.Contract(config.active.certificateRegistry, [
  'function registry() view returns (address)',
  'function verifyCertificate(bytes32 certificateId) view returns ((address originalIssuer,uint256 institutionId,bytes32 identityCommitment,bytes32 metadataCommitment,bytes32 docHash,bytes32 logicalId,bytes32 supersedes,uint64 issuedAt,uint64 revokedAt,bool revoked,bytes32 revocationReasonCommitment) record,bool currentlyValid,uint8 status)'
], provider);
app.post('/api/v22/register/records', express.json({ limit: '16kb' }), async (req, res) => {
  const token = /^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization') || '')?.[1];
  const session = privateSessions.get(token);
  if (!session || session.expires <= Date.now()) return res.sendStatus(401);
  const r = req.body;
  const fields = ['studentName', 'studentId', 'programme', 'degreeClass', 'completionYear', 'email', 'encryptedCid', 'ciphertextHash', 'salt', 'docHash', 'certificateId', 'certificateRegistry'];
  if (!r || Array.isArray(r) || Object.keys(r).length !== fields.length || fields.some(f => typeof r[f] !== 'string' || r[f].length > 1024)) return res.sendStatus(400);
  if (fields.slice(0, 5).some(f => !r[f].trim()) || !/^\d{4}$/.test(r.completionYear) || !r.encryptedCid || !['ciphertextHash', 'salt', 'docHash', 'certificateId'].every(f => /^0x[0-9a-fA-F]{64}$/.test(r[f])) || r.certificateRegistry.toLowerCase() !== config.active.certificateRegistry.toLowerCase()) return res.sendStatus(400);
  try {
    const scope = await privateScope(session.wallet);
    if (!scope || scope.institutionId !== session.scope.institutionId || scope.institutionRegistry !== session.scope.institutionRegistry) { privateSessions.delete(token); return res.sendStatus(403); }
    if ((await privateCertificates.registry()).toLowerCase() !== scope.institutionRegistry) return res.sendStatus(503);
    let result;
    try { result = await privateCertificates.verifyCertificate(r.certificateId); }
    catch (e) { if (e.code === 'CALL_EXCEPTION') return res.sendStatus(404); throw e; }
    const c = result.record;
    if (String(c.institutionId) !== scope.institutionId) return res.sendStatus(403);
    const identity = ethers.keccak256(ethers.solidityPacked(['string', 'string', 'bytes32'], [r.studentName, r.studentId, r.salt]));
    const logical = ethers.keccak256(ethers.solidityPacked(['string', 'string', 'bytes32'], [r.studentId, r.completionYear, r.salt]));
    const metadata = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['string', 'string', 'string', 'string', 'string', 'bytes32', 'bytes32'], [r.programme, r.degreeClass, r.completionYear, r.email, r.encryptedCid, r.ciphertextHash, r.salt]));
    if (identity !== c.identityCommitment || logical !== c.logicalId || metadata !== c.metadataCommitment || r.docHash.toLowerCase() !== c.docHash.toLowerCase()) return res.status(422).json({ error: 'Metadata does not match blockchain commitments.' });
    const current = await privateScope(session.wallet);
    if (!current || current.institutionId !== scope.institutionId || current.institutionRegistry !== scope.institutionRegistry) return res.sendStatus(403);
    if (session.expires <= Date.now() || privateSessions.get(token) !== session) return res.sendStatus(401);
    const inserted = hostedStorage ? await hostedStorage.saveBundle(scope, r) : await privateRegister.save(scope, r);
    if (!hostedStorage) privateRegister.saveReference(scope, r);
    queueStorageSync();
    res.status(inserted ? 201 : 200).json({ saved: true, inserted, certificateId: r.certificateId, storageReferenceSaved: true });
  } catch { res.status(503).json({ error: 'Private record storage unavailable.' }); }
});

// Stage 5D: derived administrative manifests; JSONL remains authoritative.
const dataRoot = path.resolve(process.env.CERTIVERF_DATA_DIR || __dirname);
const storageRoot = path.join(dataRoot, 'storage', 'institutions');
const storageRegistry = new ethers.Contract(config.active.institutionRegistry, [
  'function nextInstitutionId() view returns (uint256)',
  'function getInstitution(uint256) view returns ((string name,string acronym,string website,address currentWallet,uint8 status))'
], provider);
function storageDirectory(p) {
  fs.mkdirSync(p, { recursive: true, mode: 0o700 });
  if (!fs.lstatSync(p).isDirectory() || fs.lstatSync(p).isSymbolicLink()) throw Error('Unsafe storage directory');
}
const { writeJson: storageJson, writeJsonLines, readInventory, writeInventory } = require('./storage-resilience.cjs');
async function storageReadRows() {
  if (hostedStorage) return (await hostedStorage.documentList('inventory')).map(row => row.data);
  const { inventoryFile } = require('./storage-inventory.cjs');
  return fs.existsSync(inventoryFile) ? fs.readFileSync(inventoryFile, 'utf8').split(/\r?\n/).filter(x => x.trim()).map(JSON.parse) : [];
}
function provisionStorage(institutions, rows, referenceRows = privateRegister?.references() || []) {
  storageDirectory(path.dirname(storageRoot)); storageDirectory(storageRoot);
  const registry = config.active.institutionRegistry.toLowerCase();

  for (const i of institutions) {
    try {
      const id = String(i.id), code = i.acronym.toUpperCase();
      const safe = /^[A-Z0-9_-]{2,24}$/.test(code) && !/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(code);
      let folder = safe ? code : `V22-${registry.slice(2)}-${id}`;
      // Never claim a legacy folder as the same legal identity merely by acronym.
      let dir = path.join(storageRoot, folder), marker = path.join(dir, 'institution-identity.json');
      if (fs.existsSync(marker)) {
        const old = JSON.parse(fs.readFileSync(marker, 'utf8'));
        if (old.registry !== registry || old.id !== id) { folder = `V22-${registry.slice(2)}-${id}`; dir = path.join(storageRoot, folder); marker = path.join(dir, 'institution-identity.json'); }
      }
      storageDirectory(dir); storageDirectory(path.join(dir, 'audit-reports'));
      if (fs.existsSync(marker)) { const old = JSON.parse(fs.readFileSync(marker, 'utf8')); if (old.registry !== registry || old.id !== id) throw Error('Institution folder collision'); }
      storageJson(marker, JSON.stringify({ registry, id, acronym: i.acronym, name: i.name }, null, 2) + '\n', true);
      const legacy = rows.filter(r => r.version !== '2.2' && r.institutionCode === folder);
      // Preserve the legacy export schema and existing legacy records; encrypted records have their own field.
      const encrypted = rows.filter(r => r.version === '2.2' && r.institutionRegistry === registry && String(r.institutionId) === id && r.certificateRegistry === config.active.certificateRegistry.toLowerCase());
      const unique = [...new Map(encrypted.map(r => [r.cid, r])).values()].map(r => ({ cid: r.cid, ciphertextHash: r.ciphertextHash, size: r.size, status: r.status, certificateId: r.certificateId || null }));
      const legacyRefs = discovery.v1.filter(c => c.issuer === i.wallet.toLowerCase() && c.institutionCode === code).map(c => { const match = legacy.find(r => r.metaHash === c.certificateId && r.docHash === c.docHash && String(r.wallet || '').toLowerCase() === c.issuer && r.status === 'onchain_verified' && normaliseStorageCid(r.cid) && (!c.cid || c.cid === r.cid)); return { ...c, cid: c.cid || match?.cid || '', storageStatus: match ? 'verified' : c.cid ? 'unverified' : 'missing_reference' }; });
      const savedRefs = referenceRows.filter(r => r.institutionRegistry === registry && r.institutionId === id && r.certificateRegistry === config.active.certificateRegistry.toLowerCase());
      const activeRefs = discovery.v22.filter(c => c.institutionId === id).map(c => ({ ...c, storageStatus: encrypted.some(r => r.certificateId === c.certificateId && r.status === 'onchain_verified' && normaliseStorageCid(r.cid) && Number.isSafeInteger(r.size) && r.size > 0) ? 'verified' : savedRefs.some(r => r.certificateId === c.certificateId) ? 'unverified' : 'missing_reference' }));
      const coverage = refs => discovery.state !== 'indexed_verified' ? 'unknown' : !refs.length ? 'no_indexed_issuance' : refs.every(r => r.storageStatus === 'verified') ? 'complete_as_indexed' : refs.some(r => r.storageStatus === 'verified') ? 'partial' : 'unreconciled';
      const target = path.join(dir, 'inventory.json');
      const identity = { code: folder, registry, id };
      const previous = readInventory(target, identity, message => console.warn('Storage inventory #' + id + ': ' + message));
      if (previous.records && !previous.v22) storageJson(path.join(dir, 'inventory.pre-v22.json'), JSON.stringify(previous, null, 2) + '\n', true);
      const records = legacy.map(({ recordId, institutionCode, cid, docHash, size, status, metaHash, uploadedAt, reconciledAt }) => ({ recordId, institutionCode, cid, docHash, size, status, metaHash, uploadedAt, reconciledAt }));
      // Do not erase legacy records absent from the authoritative log; flag them separately.
      const prior = Array.isArray(previous.records) ? previous.records : [];
      const unmatched = prior.filter(r => !records.some(x => x.recordId === r.recordId));
      writeInventory(target, { schema: 'certiverf-storage-export-v1', institutionCode: folder, records, certificateReferences: legacyRefs, historicalCoverage: coverage(legacyRefs), discoveryState: discovery.state, indexedBlock: discovery.indexedBlock, legacyUnmatched: [...(previous.legacyUnmatched || []), ...unmatched].filter((r, j, a) => a.findIndex(x => x.recordId === r.recordId) === j), v22: { institutionRegistry: registry, institutionId: id, records: unique, certificateReferences: activeRefs, historicalCoverage: coverage(activeRefs) } }, identity);
      storageJson(path.join(dir, 'audit-reports', 'audit-manifest.json'), JSON.stringify({ institutionCode: folder, generatedAt: null, results: [] }, null, 2) + '\n', true);
    } catch { console.warn('Storage provisioning failed for institution #' + String(i.id) + '; other institutions will continue.'); }
  }
}
// Stage 7A: only add mappings independently verified against V1.
async function verifiedLegacyMapping(wallet) {
  if (!await registry.isRegistered(wallet)) return null;
  const r = await registry.getInstitution(wallet);
  const code = String(r.acronym).toUpperCase(), name = String(r.name).trim();
  if (!/^[A-Z0-9_-]{2,24}$/.test(code) || !name) return null;
  const file = path.resolve(process.env.CERTIVERF_INSTITUTIONS_FILE || path.join(process.env.CERTIVERF_DATA_DIR || process.cwd(), 'private', 'institutions.json'));
  const rows = hostedStorage ? (await hostedStorage.documentList('mapping')).map(row => row.data) : fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  if (!Array.isArray(rows)) throw Error('Invalid legacy mapping');
  const same = rows.filter(x => String(x.wallet).toLowerCase() === wallet.toLowerCase());
  if (same.length) return same.length === 1 && same[0].code === code ? getInstitution(wallet) : null;
  if (rows.some(x => x.code === code)) return null; // no acronym-only merge
  if (hostedStorage) await hostedStorage.documentWrite('mapping', wallet.toLowerCase(), { code, name, wallet: ethers.getAddress(wallet) });
  else {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    storageJson(file, JSON.stringify([...rows, { code, name, wallet: ethers.getAddress(wallet) }], null, 2) + '\n');
  }
  return getInstitution(wallet);
}
const legacyCertificates = new ethers.Contract(config.legacy.certificateRegistry, ['function verifyCertificate(bytes32) view returns ((bytes32 metaHash,bytes32 docHash,string ipfsCid,string institutionName,string institutionAcronym,string programme,string degreeClass,string studentName,string studentId,string email,uint256 completionYear,uint256 issuedAt,address issuer,bool isValid,string revokeReason,uint256 revokedAt))'], provider);
let discovery = { v1: [], v22: [], state: 'unknown', indexedBlock: null };
const recoveryAttempts = new Map();
async function graphIds(entity, fields) {
  let cursor = '', rows = [], block = null;
  for (let page = 0; page < 1000; page++) {
    const query = `{ ${entity}(first: 1000, orderBy:id, orderDirection:asc, where:{id_gt:${JSON.stringify(cursor)}}${block === null ? '' : `,block:{number:${block}}`}) { id ${fields} } _meta${block === null ? '' : `(block:{number:${block}})`} { block { number } hasIndexingErrors } }`;
    const res = await fetch('https://api.studio.thegraph.com/query/1756477/certiverf/version/latest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(25000) });
    const j = await res.json(); if (!res.ok || j.errors?.length || j.data?._meta?.hasIndexingErrors || !Array.isArray(j.data?.[entity])) throw Error('Indexed history unavailable');
    block = Number(j.data._meta.block.number); if (!Number.isSafeInteger(block)) throw Error('Invalid indexed block');
    const batch = j.data[entity]; rows.push(...batch); if (batch.length < 1000) return { rows, block };
    const next = batch.at(-1).id; if (next <= cursor) throw Error('History pagination stalled'); cursor = next;
  } throw Error('History pagination limit');
}
async function discoverCertificates() {
  const [a, b] = await Promise.all([graphIds('certificateIssueds', 'metaHash issuer'), graphIds('v22CertificateIssueds', 'certificateId institutionId')]);
  const v1 = [], v22 = [];
  for (const x of a.rows) { const c = await legacyCertificates.verifyCertificate(x.metaHash); if (c.issuer.toLowerCase() !== x.issuer.toLowerCase()) throw Error('Legacy issuer mismatch'); v1.push({ certificateId: c.metaHash.toLowerCase(), issuer: c.issuer.toLowerCase(), institutionCode: c.institutionAcronym.toUpperCase(), cid: normaliseStorageCid(c.ipfsCid), docHash: c.docHash.toLowerCase(), certificateStatus: c.isValid ? 'valid' : 'revoked' }); }
  for (const x of b.rows) { const r = await privateCertificates.verifyCertificate(x.certificateId); if (String(r.record.institutionId) !== String(x.institutionId)) throw Error('V2.2 institution mismatch'); v22.push({ certificateId: x.certificateId.toLowerCase(), institutionId: String(r.record.institutionId), certificateStatus: r.currentlyValid ? 'valid' : r.record.revoked ? 'revoked' : 'inactive' }); }
  discovery = { v1: [...new Map(v1.map(x => [x.certificateId, x])).values()], v22: [...new Map(v22.map(x => [x.certificateId, x])).values()], state: 'indexed_verified', indexedBlock: Math.min(a.block, b.block), lastDiscoveryAt: new Date().toISOString() };
}
function normaliseStorageCid(value) {
  const v = String(value || '').trim().replace(/^ipfs:\/\/(?:ipfs\/)?/i, '').replace(/^https?:\/\/[^/]+\/ipfs\//i, '');
  return /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/.test(v) ? v : '';
}
async function legacyStorageCandidate(j, rows) {
  const direct = normaliseStorageCid(j.cid); if (direct) return [direct];
  const candidates = [...new Set(rows.filter(r => r.version !== '2.2' && String(r.wallet || '').toLowerCase() === j.issuer && r.institutionCode === j.institutionCode && String(r.docHash || '').toLowerCase() === j.docHash).map(r => normaliseStorageCid(r.cid)).filter(Boolean))];
  if (candidates.length) return candidates;
  const filter = { institution_code: { value: j.institutionCode, op: 'eq' }, document_sha256: { value: j.docHash.slice(2), op: 'eq' } };
  const url = new URL('https://api.pinata.cloud/data/pinList'); url.searchParams.set('status', 'pinned'); url.searchParams.set('pageLimit', '100'); url.searchParams.set('metadata[keyvalues]', JSON.stringify(filter));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${JWT}` }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw Error('Pinata reference lookup unavailable');
  const data = await res.json(); if (!Array.isArray(data.rows) || Number(data.count) > 100) throw Error('Pinata lookup incomplete');
  const found = [...new Set(data.rows.filter(r => r.metadata?.keyvalues?.institution_code === j.institutionCode && String(r.metadata?.keyvalues?.document_sha256 || '').toLowerCase() === j.docHash.slice(2)).map(r => normaliseStorageCid(r.ipfs_pin_hash)).filter(Boolean))];
  return found;
}
async function verifyStoredBytes(cid, expected, min) {
  if (!/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,120})$/.test(cid)) throw Error('Invalid CID');
  for (const gateway of new Set([process.env.PINATA_GATEWAY_URL, 'https://gateway.pinata.cloud', 'https://ipfs.io'].filter(Boolean))) {
    try {
      const response = await fetch(`${gateway.replace(/\/$/, '')}/ipfs/${encodeURIComponent(cid)}`, { signal: AbortSignal.timeout(20000) }); if (!response.ok || !response.body) continue;
      const reader = response.body.getReader(), hash = crypto.createHash('sha256'); let size = 0;
      while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > MAX) { await reader.cancel(); throw Error('Size limit'); } hash.update(value); }
      if (size >= min && '0x' + hash.digest('hex') === expected.toLowerCase()) return size;
    } catch { }
  }
  throw Error('Document retrieval or hash verification failed');
}
async function reconcileDocuments() {
  const refs = (await privateRegister?.references()) || [];
  const jobs = [...discovery.v1.map(c => ({ ...c, version: 1 })), ...refs.map(r => ({ ...r, version: '2.2', cid: r.encryptedCid }))];
  let attempted = 0;
  for (const j of jobs) {
    const key = j.version + ':' + j.certificateId;
    if ((recoveryAttempts.get(key) || 0) > Date.now()) continue;
    const rows = await storageReadRows();
    if (j.version === 1 && !j.cid) { const known = rows.find(r => r.version !== '2.2' && r.metaHash === j.certificateId && r.docHash === j.docHash && String(r.wallet || '').toLowerCase() === j.issuer && r.status === 'onchain_verified'); if (known && normaliseStorageCid(known.cid)) continue; }
    if (attempted >= 4) break;
    if (rows.some(r => r.status === 'onchain_verified' && (r.certificateId || r.metaHash) === j.certificateId && normaliseStorageCid(r.cid) && (j.version === 1 ? r.version !== '2.2' && r.institutionCode === j.institutionCode && String(r.wallet || '').toLowerCase() === j.issuer && r.docHash === j.docHash && (!j.cid || r.cid === j.cid) : r.version === '2.2' && r.institutionRegistry === j.institutionRegistry && String(r.institutionId) === j.institutionId && r.certificateRegistry === j.certificateRegistry && r.cid === j.cid && r.ciphertextHash === j.ciphertextHash.toLowerCase()))) continue;
    if (attempted++ >= 4) break;
    try {
      const candidates = j.version === 1 ? await legacyStorageCandidate(j, rows) : [normaliseStorageCid(j.cid)].filter(Boolean);
      if (!candidates.length) { recoveryAttempts.set(key, Date.now() + 300000); continue; }
      const matchesScope = r => j.version === 1 ? r.version !== '2.2' && r.institutionCode === j.institutionCode && String(r.wallet || '').toLowerCase() === j.issuer && r.docHash === j.docHash : r.version === '2.2' && r.institutionRegistry === j.institutionRegistry && String(r.institutionId) === j.institutionId && r.certificateRegistry === j.certificateRegistry && r.ciphertextHash === j.ciphertextHash.toLowerCase();
      if (rows.some(r => candidates.includes(r.cid) && matchesScope(r) && r.status === 'onchain_verified' && (r.certificateId || r.metaHash) === j.certificateId)) { recoveryAttempts.delete(key); continue; }
      let size = null;
      for (const cid of candidates) { try { size = await verifyStoredBytes(cid, j.version === 1 ? j.docHash : j.ciphertextHash, j.version === 1 ? 5 : 17); j.cid = cid; break; } catch { } }
      if (size === null) throw Error('No candidate passed document hash verification');
      const current = await storageReadRows();
      const existing = current.find(r => r.cid === j.cid && matchesScope(r) && (!(r.certificateId || r.metaHash) || (r.certificateId || r.metaHash) === j.certificateId));
      const data = j.version === 1 ? { version: 1, institutionCode: j.institutionCode, wallet: j.issuer, cid: j.cid, docHash: j.docHash, metaHash: j.certificateId } : { version: '2.2', institutionRegistry: j.institutionRegistry, institutionId: j.institutionId, certificateRegistry: j.certificateRegistry, certificateId: j.certificateId, cid: j.cid, ciphertextHash: j.ciphertextHash.toLowerCase() };
      const update = { ...data, size, status: 'onchain_verified', reconciledAt: new Date().toISOString() };
      if (hostedStorage) { const row = existing ? { ...existing, ...update } : { version: 1, recordId: crypto.randomUUID(), ...update }; await hostedStorage.documentWrite('inventory', row.recordId, row); } else if (existing) { const { inventoryFile } = require('./storage-inventory.cjs'); writeJsonLines(inventoryFile, current.map(r => JSON.stringify(r === existing ? { ...r, ...update } : r)).join('\n') + '\n'); } else await appendInventory(update);
      recoveryAttempts.delete(key);
    } catch (e) { recoveryAttempts.set(key, Date.now() + 300000); console.warn('Storage recovery pending:', key, storageBackend === 'postgres' ? 'Hosted storage or retrieval unavailable' : e.message); }
  }
}
let storageSyncPending = null;
function syncInstitutionStorage() {
  if (storageSyncPending) return storageSyncPending;
  storageSyncPending = (async () => {
    const next = Number(await storageRegistry.nextInstitutionId());
    if (!Number.isSafeInteger(next) || next < 1 || next > 10001) throw Error('Institution enumeration unavailable');
    const institutions = [];
    for (let i = 1; i < next; i += 4) institutions.push(...await Promise.all(Array.from({ length: Math.min(4, next - i) }, (_, j) => i + j).map(async id => { const r = await storageRegistry.getInstitution(id); return { id, acronym: r.acronym, name: r.name, wallet: r.currentWallet }; })));
    for (const i of institutions) { try { await verifiedLegacyMapping(i.wallet); } catch (e) { console.warn('Legacy mapping sync:', storageBackend === 'postgres' ? 'Hosted mapping unavailable' : e.message); } }
    try { await discoverCertificates(); } catch (e) { discovery = { ...discovery, state: 'stale_or_unknown' }; console.warn('Certificate discovery:', e.message); }
    provisionStorage(institutions, await storageReadRows(), (await privateRegister?.references()) || []);
    await reconcileDocuments();
    provisionStorage(institutions, await storageReadRows(), (await privateRegister?.references()) || []);
    return institutions.length;
  })().finally(() => { storageSyncPending = null; });
  return storageSyncPending;
}
function queueStorageSync() { syncInstitutionStorage().catch(e => console.warn('Storage sync:', storageBackend === 'postgres' ? 'Hosted synchronisation unavailable' : e.message)); }
// A browser may request a sync after approval, but cannot supply institution identities.
let lastStorageRequest = 0;
app.post('/api/v22/storage/sync', async (req, res) => {
  if (Date.now() - lastStorageRequest < 5000 && !storageSyncPending) return res.sendStatus(429);
  lastStorageRequest = Date.now();
  try { res.json({ institutions: await syncInstitutionStorage() }); } catch (e) { res.status(503).json({ error: 'Storage synchronisation pending' }); }
});

// Stage 7B.4.1C: restricted, single-use academic claim comparison.
const academicGrants=new Map();
async function issueAcademicGrant(hash, grant) {
  if (hostedStorage) return hostedStorage.grantIssue(hash, grant);
  for (const [key, value] of academicGrants) if (value.expires <= Date.now()) academicGrants.delete(key);
  if (academicGrants.size >= 1000) throw Error('Academic grant capacity reached');
  academicGrants.set(hash, grant);
}
async function consumeAcademicGrant(hash, id) {
  if (hostedStorage) return hostedStorage.grantConsume(hash, id);
  const grant = academicGrants.get(hash);
  if (!grant || grant.expires <= Date.now() || grant.id !== id) return null;
  academicGrants.delete(hash);
  return grant;
}
app.use(['/api/v22/register/academic-grant','/api/v22/academic-compare'], (req,res,next)=>{res.set('Cache-Control','no-store');next();});
const academicId=x=>typeof x==='string'&&/^0x[0-9a-fA-F]{64}$/.test(x);
const academicFields=['studentName','studentId','programme','degreeClass','completionYear','institution'];
const academicNormalize=x=>x.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase();
async function academicBlockReason(id,scope){
  const v=await privateCertificates.verifyCertificate(id);
  if(String(v.record.institutionId)!==scope.institutionId)return 'Certificate does not belong to this institution.';
  if(v.record.revoked)return 'Certificate is revoked. Academic verification tokens cannot be issued; institutional enquiries remain available.';
  if(!v.currentlyValid)return 'Certificate is inactive. Academic verification tokens cannot be issued.';
  return 'Authenticated reference unavailable. Reimport the original private record locally if commitment inputs are missing.';
}
async function academicReference(id,scope){
  const v=await privateCertificates.verifyCertificate(id);
  if(String(v.record.institutionId)!==scope.institutionId||!v.currentlyValid||v.record.revoked)return null;
  if((await privateCertificates.registry()).toLowerCase()!==scope.institutionRegistry)return null;
  const r=await privateRegister.verificationRecord(scope,{certificateRegistry:config.active.certificateRegistry,certificateId:id});
  if(!r||!academicId(r.salt)||!academicId(r.docHash))return null;
  const c=v.record;
  if(ethers.keccak256(ethers.solidityPacked(['string','string','bytes32'],[r.studentName,r.studentId,r.salt]))!==c.identityCommitment||
     ethers.keccak256(ethers.solidityPacked(['string','string','bytes32'],[r.studentId,r.completionYear,r.salt]))!==c.logicalId||
     ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['string','string','string','string','string','bytes32','bytes32'],[r.programme,r.degreeClass,r.completionYear,r.email,r.encryptedCid,r.ciphertextHash,r.salt]))!==c.metadataCommitment||r.docHash.toLowerCase()!==c.docHash.toLowerCase())return null;
  return r;
}
app.post('/api/v22/register/academic-grant',express.json({limit:'2kb'}),async(req,res)=>{
  const session=privateSessions.get(/^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization')||'')?.[1]);
  const id=req.body?.certificateId;
  if(!session||session.expires<=Date.now())return res.sendStatus(401);
  if(!academicId(id))return res.sendStatus(400);
  try{
    const scope=await privateScope(session.wallet);
    if(!scope||scope.institutionId!==session.scope.institutionId||scope.institutionRegistry!==session.scope.institutionRegistry)return res.sendStatus(403);
    if(!await academicReference(id,scope))return res.status(409).json({error:await academicBlockReason(id,scope)});
    if(session.expires<=Date.now())return res.sendStatus(401);
    for(const [k,g] of academicGrants)if(g.expires<=Date.now())academicGrants.delete(k);
    if(academicGrants.size>=1000)return res.sendStatus(429);
    const token=crypto.randomBytes(32).toString('hex');
    await issueAcademicGrant(crypto.createHash('sha256').update(token).digest('hex'),{id:id.toLowerCase(),scope,wallet:session.wallet,expires:Date.now()+15*60000});
    res.json({token,expiresInSeconds:900});
  }catch{return res.status(503).json({error:'Verification authorisation unavailable.'});}
});
app.post('/api/v22/academic-compare',express.json({limit:'12kb'}),async(req,res)=>{
  const {certificateId:id,claims}=req.body||{};
  const token=/^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization')||'')?.[1];
  if(!token||!academicId(id)||!claims||Array.isArray(claims)||typeof claims!=='object'||Object.keys(claims).some(k=>!academicFields.includes(k)||typeof claims[k]!=='string'||claims[k].length>1024))return res.sendStatus(400);
  if(!academicFields.some(k=>claims[k]?.trim()))return res.status(400).json({error:'No academic claims supplied.'});
  try{
    const key=crypto.createHash('sha256').update(token).digest('hex'),g=await consumeAcademicGrant(key,id.toLowerCase());
    if(!g)return res.sendStatus(403);
    const scope=await privateScope(g.wallet);
    if(!scope||scope.institutionId!==g.scope.institutionId||scope.institutionRegistry!==g.scope.institutionRegistry)return res.sendStatus(403);
    const r=await academicReference(id,scope);
    if(!r)return res.status(409).json({error:'Reference unavailable or certificate no longer valid.'});
    const inst=await privateRegistry.getInstitution(scope.institutionId);
    const fields=Object.fromEntries(academicFields.map(k=>[k,!claims[k]?.trim()?'not_checked':(k==='institution'?[inst.name,inst.acronym]:[r[k]]).some(x=>academicNormalize(x)===academicNormalize(claims[k]))?'matched':'mismatch']));
    const latest=await privateCertificates.verifyCertificate(id);
    if(!latest.currentlyValid||latest.record.revoked)return res.status(409).json({error:'Certificate no longer valid.'});
    res.json({fields,outcome:Object.values(fields).includes('mismatch')?'mismatch':Object.values(fields).includes('not_checked')?'partial_match':'match'});
  }catch{return res.status(503).json({error:'Comparison unavailable; request a new token.'});}
});

// Stage 7B.4.1C.2: optional private correspondence.
const cvReqHash=x=>crypto.createHash('sha256').update(x).digest('hex');
const cvReqBearer=req=>/^Bearer ([0-9a-f]{64})$/.exec(req.get('authorization')||'')?.[1];
const cvReqSame=(a,b)=>a.institutionRegistry===b.institutionRegistry&&a.institutionId===b.institutionId;
const cvReqText=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
const cvReqView=r=>({id:r.id,...r.data});
const cvReqLimits=new Map();
app.use(['/api/v22/requests','/api/v22/register/requests'],(req,res,next)=>{
 res.set('Cache-Control','no-store');
 if(!privateRegister)return res.sendStatus(503);
 const now=Date.now();for(const [k,v] of cvReqLimits)if(v.until<=now)cvReqLimits.delete(k);
 const k=req.ip; if(!cvReqLimits.has(k)&&cvReqLimits.size>=10000)return res.sendStatus(429);
 const v=cvReqLimits.get(k)||{count:0,until:now+60000};cvReqLimits.set(k,v);if(++v.count>40)return res.sendStatus(429);next();
});
app.post('/api/v22/requests/create',express.json({limit:'8kb'}),async(req,res)=>{
 const {certificateId,organisation,email,purpose,consent}=req.body||{};
 if(!academicId(certificateId)||!cvReqText(organisation,160)||!cvReqText(email,254)||!/^\S+@\S+\.\S+$/.test(email)||!cvReqText(purpose,1000)||consent!==true)return res.sendStatus(400);
 try{const v=await privateCertificates.verifyCertificate(certificateId);if(BigInt(v.record.institutionId)===0n||BigInt(v.record.issuedAt)===0n)return res.status(404).json({error:'Registered certificate not found.'});
 const scope={institutionRegistry:config.active.institutionRegistry.toLowerCase(),institutionId:String(v.record.institutionId)};
 const inst=await privateRegistry.getInstitution(scope.institutionId);
 const id=crypto.randomBytes(16).toString('hex'),secret=crypto.randomBytes(32).toString('hex');
 const data={certificateId:certificateId.toLowerCase(),institution:inst.name,organisation,email,purpose,status:'pending',certificateStatus:v.record.revoked?'revoked':v.currentlyValid?'valid':'inactive',createdAt:Date.now(),messages:[]};
 await privateRegister.requestWrite(scope,id,cvReqHash(secret),data,true);res.json({id,secret,institution:inst.name});
 }catch{return res.status(503).json({error:'Request unavailable.'});}
});
app.post('/api/v22/requests/access',express.json({limit:'8kb'}),async(req,res)=>{
 const {id,action,message}=req.body||{},secret=cvReqBearer(req);
 if(!secret||typeof id!=='string'||! /^[0-9a-f]{32}$/.test(id))return res.sendStatus(403);
 try{let r=await privateRegister.requestGet(id);if(!r||r.hash!==cvReqHash(secret))return res.sendStatus(403);
 if(action==='message'){if(!cvReqText(message,2000)||r.data.messages.length>=100||['rejected','token_issued','resolved'].includes(r.data.status))return res.sendStatus(409);r.data.messages.push({from:'Employer',text:message,at:Date.now()});await privateRegister.requestWrite(r.scope,id,r.hash,r.data,false,r.revision);}
 else if(action==='collect'){
 if(r.data.status!=='approved')return res.sendStatus(409);
 const inst=await privateRegistry.getInstitution(r.scope.institutionId),wallet=inst.currentWallet,scope=await privateScope(wallet);
 if(!scope||!cvReqSame(scope,r.scope))return res.status(403).json({error:'Institution authorisation unavailable.'});
 if(!await academicReference(r.data.certificateId,scope))return res.status(409).json({error:await academicBlockReason(r.data.certificateId,scope)});
 r=await privateRegister.requestGet(id);if(r.data.status!=='approved')return res.sendStatus(409);
 for(const [k,g] of academicGrants)if(g.expires<=Date.now())academicGrants.delete(k);if(academicGrants.size>=1000)return res.sendStatus(429);
 const token=crypto.randomBytes(32).toString('hex'),grant={id:r.data.certificateId,scope,wallet,expires:Date.now()+900000};
 if(hostedStorage) r=await hostedStorage.requestCollect(r.scope,id,r.hash,r.revision,cvReqHash(token),grant);
 else { r.data.status='token_issued';privateRegister.requestWrite(r.scope,id,r.hash,r.data);academicGrants.set(cvReqHash(token),grant); }
 return res.json({...cvReqView(r),token});
 }else if(action!=='view')return res.sendStatus(400);
 res.json(cvReqView(r));}catch{return res.sendStatus(503);}
});
app.post('/api/v22/register/requests',express.json({limit:'8kb'}),async(req,res)=>{
 const token=cvReqBearer(req),session=privateSessions.get(token);if(!session||session.expires<=Date.now())return res.sendStatus(401);
 try{const scope=await privateScope(session.wallet);if(!scope||!cvReqSame(scope,session.scope)||session.expires<=Date.now()||privateSessions.get(token)!==session)return res.sendStatus(403);
 const {id,action,message}=req.body||{};if(action==='list')return res.json({requests:(await privateRegister.requestList(scope)).map(cvReqView)});
 let r=typeof id==='string'&&(await privateRegister.requestGet(id));if(!r||!cvReqSame(scope,r.scope))return res.sendStatus(403);
 if(action==='approve'){if(!await academicReference(r.data.certificateId,scope))return res.status(409).json({error:await academicBlockReason(r.data.certificateId,scope)});r=await privateRegister.requestGet(id);if(session.expires<=Date.now()||privateSessions.get(token)!==session)return res.sendStatus(401);}
 if(['rejected','token_issued','resolved'].includes(r.data.status))return res.sendStatus(409);
 if(action==='message'||action==='payment'){if(!cvReqText(message,2000)||r.data.messages.length>=100)return res.sendStatus(400);r.data.messages.push({from:'Institution',text:message,at:Date.now()});if(action==='payment')r.data.status='awaiting_payment';}
 else if(action==='approve')r.data.status='approved';else if(action==='reject')r.data.status='rejected';else if(action==='resolve'){if(!cvReqText(message,2000)||r.data.messages.length>=100)return res.status(400).json({error:'Provide a resolution message.'});r.data.messages.push({from:'Institution',text:message,at:Date.now()});r.data.status='resolved';}else return res.sendStatus(400);
 await privateRegister.requestWrite(scope,id,r.hash,r.data,false,r.revision);res.json(cvReqView(r));}catch{return res.sendStatus(503);}
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));
// Never expose NUC-controlled wallet mappings or the inventory via static serving.
app.use('/private', (req, res) => res.sendStatus(403));
app.use('/storage-inventory.cjs', (req, res) => res.sendStatus(403));
app.use('/storage-admin.cjs', (req, res) => res.sendStatus(403));
app.use('/.env', (req, res) => res.sendStatus(403));
// Local development keeps the combined app; hosted mode serves only an information page.
const frontendSetting = process.env.CERTIVERF_SERVE_FRONTEND ?? 'true';
if (!['true', 'false'].includes(frontendSetting)) throw Error('Invalid frontend serving setting');
if (frontendSetting === 'true') {
  // Explicit public allowlist: never serve the repository root.
  for (const file of ['index.html', 'scripts.js', 'styles.css', 'deployment-config.js', 'frontend-transport.js', 'certiverf-v2_2-config.js', 'nuc-v22.js', 'decrypt-v22.html', 'certiverf-v2_2-style.css', 'phase3/verify-presented-pdf.html', 'phase3/pdf-integrity.js']) {
    app.get('/' + file, (req, res) => res.sendFile(path.join(__dirname, file)));
  }
  // OCR: exact public asset allowlist, never expose node_modules wholesale.
  const cvOcrAssets = {
   'tesseract.min.js':'tesseract.js/dist/tesseract.min.js',
   'worker.min.js':'tesseract.js/dist/worker.min.js',
   'tesseract-core-lstm.wasm.js':'tesseract.js-core/tesseract-core-lstm.wasm.js',
   'tesseract-core-lstm.wasm':'tesseract.js-core/tesseract-core-lstm.wasm',
   'pdf.mjs':'pdfjs-dist/build/pdf.mjs',
   'pdf.worker.mjs':'pdfjs-dist/build/pdf.worker.mjs',
   'eng.traineddata.gz':'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'
  };
  for(const [name,file] of Object.entries(cvOcrAssets)) app.get('/ocr-assets/'+name,(req,res)=>res.sendFile(path.join(__dirname,'node_modules',file)));
  // Serve only packaged PDF.js font files, never arbitrary paths.
  app.get('/ocr-assets/standard_fonts/:font',(req,res)=>{const name=req.params.font;if(!/^[A-Za-z0-9_.-]+\.(?:pfb|ttf)$/.test(name))return res.sendStatus(404);res.sendFile(name,{root:path.join(__dirname,'node_modules','pdfjs-dist','standard_fonts'),dotfiles:'deny'});});
  app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
} else {
  app.get('/', (req, res) => {
    res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
    res.set('Cache-Control', 'no-store');
    res.sendFile(path.join(__dirname, 'backend-info.html'));
  });
  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
}
storageReady.then(() => {
  queueStorageSync();
  setInterval(queueStorageSync, 60000).unref();
  app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`Certiverf Phase 4.2 http://localhost:${PORT}`));
}).catch(() => { console.error('Storage initialisation failed; server not started'); process.exitCode = 1; });
