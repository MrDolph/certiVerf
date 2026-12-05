'use strict';
function corsPolicy(value = process.env.CERTIVERF_ALLOWED_ORIGINS || '') {
  const origins = value.split(',').map(x => x.trim()).filter(Boolean);
  for (const origin of origins) {
    let parsed;
    try { parsed = new URL(origin); } catch { throw Error('Invalid allowed frontend origin'); }
    if (parsed.origin !== origin || (parsed.protocol !== 'https:' &&
        !(parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname)))) throw Error('Invalid allowed frontend origin');
  }
  const allowed = new Set(origins);
  return (req, res, next) => {
    const origin = req.get('origin');
    if (!origin) return next();
    let sameHost = false;
    try { sameHost = new URL(origin).host === req.get('host'); } catch { }
    if (sameHost) return next();
    res.vary('Origin');
    if (!allowed.has(origin)) return res.sendStatus(403);
    res.set('Access-Control-Allow-Origin', origin);
    if (req.method !== 'OPTIONS') return next();
    const method = req.get('access-control-request-method');
    const headers = (req.get('access-control-request-headers') || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
    if (!['GET', 'POST'].includes(method) || headers.some(x => !['authorization', 'content-type'].includes(x))) return res.sendStatus(403);
    res.vary('Access-Control-Request-Headers');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.set('Access-Control-Max-Age', '600');
    return res.sendStatus(204);
  };
}
module.exports = { corsPolicy };
