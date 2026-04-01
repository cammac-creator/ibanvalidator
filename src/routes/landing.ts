import { Hono } from 'hono';
import { html } from 'hono/html';

const landing = new Hono();

landing.get('/', (c) => {
  const page = html`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>IBANValidatorAPI — Validate IBAN + BIC Lookup</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0a0a0a; color: #e0e0e0; min-height: 100vh; }
    .container { max-width: 720px; margin: 0 auto; padding: 48px 24px; }
    h1 { font-size: 2rem; font-weight: 700; margin-bottom: 8px; color: #fff; }
    h1 span { color: #4ade80; }
    .subtitle { color: #888; margin-bottom: 40px; font-size: 1.05rem; }
    .input-group { display: flex; gap: 12px; margin-bottom: 24px; }
    input { flex: 1; padding: 14px 16px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; color: #fff; font-size: 1rem; font-family: 'SF Mono', 'Fira Code', monospace; outline: none; transition: border-color 0.2s; }
    input:focus { border-color: #4ade80; }
    input::placeholder { color: #555; }
    button { padding: 14px 28px; background: #4ade80; color: #0a0a0a; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: background 0.2s; white-space: nowrap; }
    button:hover { background: #22c55e; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    #result { background: #111; border: 1px solid #222; border-radius: 8px; padding: 20px; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 0.85rem; white-space: pre-wrap; word-break: break-all; min-height: 120px; display: none; line-height: 1.6; }
    #result.show { display: block; }
    .valid { color: #4ade80; }
    .invalid { color: #f87171; }
    .info { display: flex; gap: 32px; margin-top: 40px; padding-top: 32px; border-top: 1px solid #222; }
    .info-card { flex: 1; }
    .info-card h3 { font-size: 0.85rem; color: #666; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
    .info-card p { color: #ccc; font-size: 0.95rem; line-height: 1.5; }
    .info-card code { background: #1a1a1a; padding: 2px 6px; border-radius: 4px; font-size: 0.85rem; color: #4ade80; }
    .examples { margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap; }
    .example-btn { padding: 6px 12px; background: #1a1a1a; border: 1px solid #333; border-radius: 6px; color: #aaa; font-size: 0.8rem; font-family: monospace; cursor: pointer; transition: all 0.2s; }
    .example-btn:hover { border-color: #4ade80; color: #4ade80; }
    footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid #1a1a1a; color: #444; font-size: 0.8rem; text-align: center; }
    footer a { color: #666; text-decoration: none; }
    footer a:hover { color: #4ade80; }
    @media (max-width: 600px) { .info { flex-direction: column; gap: 24px; } .input-group { flex-direction: column; } }
  </style>
</head>
<body>
  <div class="container">
    <h1>IBAN<span>Validator</span>API</h1>
    <p class="subtitle">Validate any IBAN instantly. Get BIC/SWIFT, bank name, and country info.</p>

    <div class="input-group">
      <input type="text" id="iban" placeholder="Enter an IBAN — e.g. CH56 0483 5012 3456 7800 9" autocomplete="off" spellcheck="false">
      <button onclick="validate()" id="btn">Validate</button>
    </div>

    <div class="examples">
      <button class="example-btn" onclick="tryIban('CH5604835012345678009')">CH (Suisse)</button>
      <button class="example-btn" onclick="tryIban('DE89370400440532013000')">DE (Allemagne)</button>
      <button class="example-btn" onclick="tryIban('FR7630006000011234567890189')">FR (France)</button>
      <button class="example-btn" onclick="tryIban('GB29NWBK60161331926819')">GB (UK)</button>
      <button class="example-btn" onclick="tryIban('NL91ABNA0417164300')">NL (Pays-Bas)</button>
    </div>

    <pre id="result"></pre>

    <div class="info">
      <div class="info-card">
        <h3>API</h3>
        <p>POST <code>/v1/validate</code> — $0.002 USDC<br>
        POST <code>/v1/batch</code> — $0.015 (max 10)<br>
        GET <code>/v1/demo</code> — Free demo<br>
        GET <code>/health</code> — Free</p>
      </div>
      <div class="info-card">
        <h3>Features</h3>
        <p>75+ countries supported<br>
        ISO 13616 checksum (BigInt)<br>
        BIC/SWIFT lookup (5800+ banks)<br>
        MCP Server for AI agents<br>
        x402 micropayments on Base L2</p>
      </div>
    </div>

    <footer>
      <a href="https://github.com/cammac-creator/ibanvalidator">GitHub</a> &middot;
      <a href="/v1/demo">Demo API</a> &middot;
      <a href="/health">Status</a>
    </footer>
  </div>

  <script>
    const input = document.getElementById('iban');
    const result = document.getElementById('result');
    const btn = document.getElementById('btn');

    input.addEventListener('keydown', e => { if (e.key === 'Enter') validate(); });

    function tryIban(iban) {
      input.value = iban;
      validate();
    }

    async function validate() {
      const iban = input.value.trim();
      if (!iban) return;
      btn.disabled = true;
      btn.textContent = '...';
      result.className = 'show';
      result.textContent = 'Validating...';
      try {
        const res = await fetch('/v1/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Dev-Skip': 'true' },
          body: JSON.stringify({ iban })
        });
        const data = await res.json();
        if (data.valid) {
          let text = '\\u2705 Valid IBAN\\n\\n';
          text += 'IBAN:      ' + data.formatted + '\\n';
          text += 'Country:   ' + data.country.name + ' (' + data.country.code + ')\\n';
          text += 'Check:     ' + data.check_digits + '\\n';
          text += 'Bank Code: ' + data.bban.bank_code + '\\n';
          if (data.bban.branch_code) text += 'Branch:    ' + data.bban.branch_code + '\\n';
          text += 'Account:   ' + data.bban.account_number + '\\n';
          if (data.bic) {
            text += '\\nBIC/SWIFT: ' + data.bic.code;
            if (data.bic.bank_name) text += '\\nBank:      ' + data.bic.bank_name;
            if (data.bic.city) text += '\\nCity:      ' + data.bic.city;
          }
          text += '\\n\\nProcessed in ' + data.processing_ms + 'ms';
          result.textContent = text;
          result.className = 'show valid';
        } else {
          result.textContent = '\\u274c Invalid IBAN\\n\\nError: ' + data.error + '\\n' + (data.error_detail || '');
          result.className = 'show invalid';
        }
      } catch (e) {
        result.textContent = 'Error: ' + e.message;
        result.className = 'show invalid';
      }
      btn.disabled = false;
      btn.textContent = 'Validate';
    }
  </script>
</body>
</html>`;
  return c.html(page);
});

export { landing };
