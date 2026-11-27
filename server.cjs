'use strict';
// Node >=20. Server serves existing Certiverf static frontend and protected Pinata upload.
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const { ethers } = require('ethers');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { appendInventory, getInstitution, safeFileName } = require('./storage-inventory.cjs');
const app = express();
app.disable('x-powered-by');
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
const eventProvider = new ethers.JsonRpcProvider(
  "https://polygon-amoy-bor-rpc.publicnode.com",
  config.chainId,
  { batchMaxCount: 1 }
);
const registry = new ethers.Contract(REG, ['function isRegistered(address) view returns (bool)'], provider);
const nonces = new Map();
const MAX = 10 * 1024 * 1024;
const uploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX, files: 1, fields: 4 } });
app.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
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
    const institution = getInstitution(address);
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
    appendInventory({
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
    res.json({ cid: data.IpfsHash, docHash: digest, size: req.file.size, institutionCode: institution.code });
  } catch (e) { console.error('Upload error:', e.message); res.status(502).json({ error: 'Upload verification failed; no blockchain transaction submitted.' }); }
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
        return res.json({ cid, ciphertextHash: digest, verified: true });
      } catch (e) { last = e.message; }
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
    const counts = new Map(); let total = 0, unconfirmed = 0, reconciled = 0, malformed = 0;
    if (fs.existsSync(inventoryFile)) {
      for (const line of fs.readFileSync(inventoryFile, 'utf8').split(/\r?\n/)) {
        if (!line.trim()) continue;
        try {
          const r = JSON.parse(line);
          if (typeof r.institutionCode !== 'string' || !/^[A-Z0-9_-]{2,24}$/.test(r.institutionCode)) { malformed++; continue; }
          total++;
          if (r.status === 'uploaded_unconfirmed') unconfirmed++;
          if (String(r.status || '').toLowerCase().includes('reconcil')) reconciled++;
          counts.set(r.institutionCode, (counts.get(r.institutionCode) || 0) + 1);
        } catch { malformed++; }
      }
    }
    res.json({
      totalInventoryRecords: total, uploadedUnconfirmed: unconfirmed, reconciledRecords: reconciled,
      malformedRows: malformed, institutions: [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([code, records]) => ({ code, records })),
      note: 'Inventory records represent stored or reconciled files, not confirmed on-chain issuance totals.'
    });
  } catch (e) { console.error('NUC overview:', e.message); res.status(500).json({ error: 'Unable to read NUC storage overview.' }); }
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
      provider: q.method === "eth_getLogs"
        ? "polygon-amoy-bor-rpc.publicnode.com"
        : new URL(RPC).hostname,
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
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));
// Never expose NUC-controlled wallet mappings or the inventory via static serving.
app.use('/private', (req, res) => res.sendStatus(403));
app.use('/storage-inventory.cjs', (req, res) => res.sendStatus(403));
app.use('/storage-admin.cjs', (req, res) => res.sendStatus(403));
app.use('/.env', (req, res) => res.sendStatus(403));
// Explicit public allowlist: never serve the repository root.
for (const file of ['index.html', 'scripts.js', 'styles.css', 'certiverf-v2_2-config.js', 'nuc-v22.js', 'decrypt-v22.html', 'certiverf-v2_2-style.css', 'phase3/verify-presented-pdf.html', 'phase3/pdf-integrity.js']) {
  app.get('/' + file, (req, res) => res.sendFile(path.join(__dirname, file)));
}
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`Certiverf Phase 4.2 http://localhost:${PORT}`));
