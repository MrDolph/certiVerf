// Single public contract configuration; no credentials.
const CERTIVERF_CONFIG = Object.freeze({
  "chainId": 80002,
  "legacy": {
    "institutionRegistry": "0x5416e493590141D710F367afA994F97A58116834",
    "certificateRegistry": "0x30d5AEa8d649856a7f986d8D41DA314145Ecd6f5"
  },
  "active": {
    "institutionRegistry": "0x8be1D3106d14dEa2079683dC42e16E2F0D5cBB8a",
    "certificateRegistry": "0x6270cd6EaDA9B0867dE9Ba51Ae201fE962Fb1aE9",
    "institutionBlock": 53031573
  },
  "previousV22Certificate": "0x97977c0221415bD4942fA2B6a8F723A2BeEeB213"
});
if (typeof module !== "undefined" && module.exports) module.exports = CERTIVERF_CONFIG;
else { window.CERTIVERF_CONFIG = CERTIVERF_CONFIG; window.CERTIVERF_V22_CERT_ADDR = CERTIVERF_CONFIG.active.certificateRegistry; }
