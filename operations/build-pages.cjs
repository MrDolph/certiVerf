'use strict';
// Build a public-only artifact. No deployment, git mutation or credentials.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const publicFiles = ['index.html', 'issuance-policy.js', 'issuance-ui.js', 'styles.css', 'scripts.js', 'nuc-v22.js', 'certiverf-v2_2-config.js', 'deployment-config.js', 'frontend-transport.js', 'decrypt-v22.html', 'certiverf-v2_2-style.css', 'phase3/verify-presented-pdf.html', 'phase3/pdf-integrity.js'];
const assets = {
  'tesseract.min.js': 'tesseract.js/dist/tesseract.min.js',
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'tesseract-core-lstm.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract-core-lstm.wasm': 'tesseract.js-core/tesseract-core-lstm.wasm',
  'pdf.mjs': 'pdfjs-dist/build/pdf.mjs', 'pdf.worker.mjs': 'pdfjs-dist/build/pdf.worker.mjs',
  'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'
};
function buildPages({ output, apiOrigin = 'https://certiverf-v22.onrender.com', legacyRef = 'origin/main' }) {
  const api = new URL(apiOrigin);
  if (api.origin !== apiOrigin || api.protocol !== 'https:') throw Error('An HTTPS API origin is required');
  if (!output) throw Error('An empty output directory is required');
  const destination = path.resolve(output);
  // Never overwrite existing files or build into a private or active directory.
  if (fs.existsSync(destination) && fs.readdirSync(destination).length) throw Error('Build output must be empty');
  const git = args => execFileSync('git', ['-c', 'safe.directory='+root.replace(/\\/g, '/'), ...args], { cwd: root, maxBuffer: 10*1024*1024 });
  const legacyCommit = git(['rev-parse', '--verify', legacyRef+'^{commit}']).toString().trim();
  const staged = [];
  // V1 root remains byte-for-byte the main-branch site, independent of V2.2.
  for (const name of ['index.html', 'scripts.js', 'styles.css']) staged.push([name, git(['show', legacyCommit+':'+name])]);
  for (const name of publicFiles) staged.push(['v22/'+name, fs.readFileSync(path.join(root, name))]);
  staged.push(['v22/deployment-config.js', Buffer.from('window.CERTIVERF_DEPLOYMENT = Object.freeze('+JSON.stringify({ apiOrigin })+');\n')]);
  for (const [name, file] of Object.entries(assets)) staged.push(['v22/ocr-assets/'+name, fs.readFileSync(path.join(root, 'node_modules', file))]);
  const fonts = path.join(root, 'node_modules', 'pdfjs-dist', 'standard_fonts');
  for (const name of fs.readdirSync(fonts)) if (/^[A-Za-z0-9_.-]+\.(pfb|ttf)$/.test(name)) staged.push(['v22/ocr-assets/standard_fonts/'+name, fs.readFileSync(path.join(fonts, name))]);
  const files = new Map(staged); files.set('.nojekyll', Buffer.alloc(0));
  for (const [name, bytes] of files) {
    const target = path.join(destination, name); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, bytes);
  }
  const manifest = { legacyCommit, apiOrigin, v22Subpath: 'v22/', files: [...files].map(([name, bytes]) => ({ name, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') })) };
  fs.writeFileSync(path.join(destination, 'public-build-manifest.json'), JSON.stringify(manifest, null, 2)+'\n');
  return manifest;
}
module.exports = { buildPages };
if (require.main === module) {
  const output = process.argv[2];
  try { const result = buildPages({ output }); console.log(JSON.stringify({ output: path.resolve(output), files: result.files.length, legacyCommit: result.legacyCommit })); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
