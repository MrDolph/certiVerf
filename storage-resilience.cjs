'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');

function regular(file) {
  if (fs.existsSync(file)) {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) throw Error('Unsafe manifest');
  } else {
    try { fs.lstatSync(file); throw Error('Unsafe manifest'); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
}

// Flush file contents before same-directory rename. Directory fsync is not
// portable on Windows; this does not promise survival of every power failure.
function writeText(file, text, initialOnly = false) {
  regular(file);
  if (fs.existsSync(file) && (initialOnly || fs.readFileSync(file, 'utf8') === text)) return;
  const temp = file + '.' + crypto.randomUUID() + '.tmp';
  let fd;
  try {
    fd = fs.openSync(temp, 'wx', 0o600);
    fs.writeFileSync(fd, text, 'utf8');
    fs.fsyncSync(fd);
    fs.closeSync(fd); fd = undefined;
    fs.renameSync(temp, file);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

function writeJson(file, text, initialOnly = false) {
  JSON.parse(text);
  writeText(file, text, initialOnly);
}

function writeJsonLines(file, text) {
  text.split(/\r?\n/).filter(line => line.trim()).forEach(line => JSON.parse(line));
  writeText(file, text);
}

function validateInventory(value, identity) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      value.schema !== 'certiverf-storage-export-v1' || value.institutionCode !== identity.code ||
      !Array.isArray(value.records) ||
      (value.legacyUnmatched !== undefined && !Array.isArray(value.legacyUnmatched))) throw Error('Invalid inventory schema');
  for (const rows of [value.records, value.legacyUnmatched || []]) {
    if (rows.some(r => !r || typeof r !== 'object' || Array.isArray(r) || typeof r.recordId !== 'string' || !r.recordId)) throw Error('Invalid legacy records');
  }
  if (value.v22 && (value.v22.institutionRegistry !== identity.registry ||
      String(value.v22.institutionId) !== identity.id || !Array.isArray(value.v22.records) ||
      !Array.isArray(value.v22.certificateReferences))) throw Error('Inventory identity or schema mismatch');
  return value;
}

function readInventory(file, identity, warn = () => {}) {
  const backup = file + '.last-good.json';
  let previous = null;
  for (const candidate of [file, backup]) {
    regular(candidate);
    if (!fs.existsSync(candidate)) continue;
    try { previous = validateInventory(JSON.parse(fs.readFileSync(candidate, 'utf8')), identity); }
    catch (e) {
      // Preserve evidence without exposing record contents in diagnostics.
      fs.renameSync(candidate, candidate + '.corrupt-' + crypto.randomUUID() + '.json');
      warn(candidate === file ? 'Inventory quarantined' : 'Inventory backup quarantined');
      continue;
    }
    if (candidate === file) return previous;
    warn('Inventory recovered from validated backup');
    return previous;
  }
  warn('No valid inventory or backup; reconstructing from authoritative sources. Historical-only records may be unavailable.');
  return {};
}

function writeInventory(file, value, identity) {
  validateInventory(value, identity);
  const text = JSON.stringify(value, null, 2) + '\n';
  // Backup contains the validated current generation, refreshed even on no-op sync.
  writeJson(file + '.last-good.json', text);
  writeJson(file, text);
}

module.exports = { writeJson, writeJsonLines, readInventory, writeInventory, validateInventory };
