(function () {
    'use strict';
    const assetBase = new URL('./', document.currentScript.src);
    const configured = window.CERTIVERF_DEPLOYMENT?.apiOrigin || '';
    const backend = configured ? new URL(configured) : new URL(window.location.origin);
    if (backend.origin !== backend.href.replace(/\/$/, '') ||
        (backend.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(backend.hostname))) throw Error('Invalid public API origin');
    const remote = backend.origin !== window.location.origin;
    let pending = null, readyUntil = 0;
    function apiUrl(path) {
        if (!/^\/api(?:\/|$)/.test(path)) throw Error('Invalid API path');
        return new URL(path, backend.origin).href;
    }
    function assetUrl(path) {
        if (!/^\/ocr-assets(?:\/[A-Za-z0-9_./-]*)?$/.test(path) || path.includes('..')) throw Error('Invalid asset path');
        return new URL(path.slice(1), assetBase).href;
    }
    function notice(state) {
        let node = document.getElementById('cvBackendStatus');
        // Normal health checks and cold starts run quietly. Only failures need a notice.
        if (state !== 'unavailable') {
            if (node) { node.hidden = true; node.replaceChildren(); }
            return;
        }
        if (!node) {
            node = document.createElement('div'); node.id = 'cvBackendStatus'; node.className = 'cv-backend-status';
            node.setAttribute('role', 'status'); node.setAttribute('aria-live', 'polite'); document.body.append(node);
        }
        node.replaceChildren(); node.hidden = false;
        const text = document.createElement('span');
        text.textContent = 'Verification service unavailable. Please try again.';
        node.append(text);
        if (state === 'unavailable') {
            const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Retry';
            retry.onclick = () => ready().catch(() => {}); node.append(retry);
        }
    }
    function ready() {
        if (!remote || readyUntil > Date.now()) return Promise.resolve();
        if (pending) return pending;
        notice('starting');
        pending = (async () => {
            try {
                const deadline = Date.now() + 85000;
                let connected = false, delay = 3000;
                while (Date.now() < deadline) {
                    try {
                        const remaining = deadline - Date.now();
                        if (remaining <= 0) break;
                        const response = await fetch(apiUrl('/api/health'), { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(Math.min(30000, remaining)) });
                        if (response.status === 403 || response.status === 404) break;
                        if (response.ok && (await response.json()).status === 'ok') { connected = true; break; }
                    } catch { /* Spin-up HTML/timeouts may resolve during the bounded startup window. */ }
                    const remaining = deadline - Date.now();
                    if (remaining <= 0) break;
                    await new Promise(resolve => setTimeout(resolve, Math.min(delay, remaining)));
                    delay = Math.min(delay * 2, 12000);
                }
                if (!connected) throw Error('Unavailable');
                readyUntil = Date.now() + 60000; notice('ready');
            } catch {
                readyUntil = 0; notice('unavailable');
                throw Error('Verification service is starting or unavailable. Please retry.');
            } finally { pending = null; }
        })();
        return pending;
    }
    async function apiFetch(path, options = {}) {
        const url = apiUrl(path);
        await ready();
        // Never automatically retry a write: academic tokens are single-use.
        return fetch(url, { ...options, credentials: 'omit' });
    }
    window.CVTransport = Object.freeze({ apiUrl, assetUrl, ready });
    window.cvApiFetch = apiFetch; window.cvAssetUrl = assetUrl;
    // Bounded load-time warm-up only; no periodic keep-alive or wallet requests.
    if (remote) {
        const start = () => ready().catch(() => {});
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
        else start();
    }
})();
