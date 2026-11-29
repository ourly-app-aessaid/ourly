'use strict';
// PayPal Orders API v2 provider (Checkout redirect flow). SANDBOX ONLY unless ALLOW_LIVE=1.
// Env: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET (never commit them), PAYPAL_ENV=sandbox,
//      PUBLIC_URL (https://your-app.onrender.com), PAYPAL_USD_PER_MAD (default 0.10),
//      PAYPAL_CURRENCY (default USD), PAYPAL_API_BASE (tests only; must be localhost or sandbox).
// Flow: createOrder -> user approves on paypal.com -> returns to /?pp=return&token=<orderId> -> verify() captures
//       server-side and checks status, amount, currency and our reference BEFORE the server credits coins.
// MAD is not in PayPal's supported currency list (checked developer.paypal.com/api/codes/currency), so we charge USD.
const CURRENCY = process.env.PAYPAL_CURRENCY || 'USD';
const RATE = parseFloat(process.env.PAYPAL_USD_PER_MAD || '0.10');

function base() {
  const live = process.env.PAYPAL_ENV === 'live';
  if (live && process.env.ALLOW_LIVE !== '1') throw new Error('paypal: live mode is disabled (sandbox only for now)');
  const b = process.env.PAYPAL_API_BASE || (live ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
  if (!live && !/^https:\/\/api-m\.sandbox\.paypal\.com$|^http:\/\/localhost:\d+$/.test(b)) throw new Error('paypal: unexpected sandbox base url');
  return b;
}
function amountFor(pack) { return (Math.round(pack.mad * RATE * 100) / 100).toFixed(2); }

let tokenCache = { v: null, exp: 0 };
async function accessToken() {
  if (tokenCache.v && Date.now() < tokenCache.exp) return tokenCache.v;
  const id = process.env.PAYPAL_CLIENT_ID, sec = process.env.PAYPAL_CLIENT_SECRET;
  if (!id || !sec) throw new Error('paypal: credentials not configured (PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET)');
  const r = await fetch(base() + '/v1/oauth2/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + sec).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new Error('paypal: auth failed');
  tokenCache = { v: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
  return j.access_token;
}
async function pp(method, path, body, requestId) {
  const t = await accessToken();
  const h = { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' };
  if (requestId) h['PayPal-Request-Id'] = requestId; // idempotency
  const r = await fetch(base() + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) {}
  return { status: r.status, body: j };
}

module.exports = {
  name: 'paypal',
  async createOrder({ pack, baseUrl, ref }) {
    const pub = (process.env.PUBLIC_URL || baseUrl || '').replace(/\/$/, '');
    const value = amountFor(pack);
    const r = await pp('POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [{ custom_id: ref, description: (pack.desc || `${pack.coins} coins`).slice(0, 120), amount: { currency_code: CURRENCY, value } }],
      payment_source: { paypal: { experience_context: { return_url: pub + '/?pp=return', cancel_url: pub + '/?pp=cancel', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', landing_page: 'LOGIN' } } },
    }, 'ourly-' + ref);
    if (r.status >= 300 || !r.body.id) throw new Error('paypal: create order failed');
    const link = (r.body.links || []).find((l) => l.rel === 'payer-action' || l.rel === 'approve');
    if (!link) throw new Error('paypal: no approval link');
    return { orderId: r.body.id, provider: 'paypal', status: 'pending', approveUrl: link.href, expected: { value, currency: CURRENCY, ref } };
  },
  // Captures the approved order and verifies it. Returns {paid:true} only for a COMPLETED capture
  // with the exact amount, currency and our reference.
  async verify({ order }) {
    const id = order.orderId; const exp = order.expected;
    let r = await pp('POST', `/v2/checkout/orders/${encodeURIComponent(id)}/capture`, {}, 'cap-' + id);
    if (r.status >= 300) r = await pp('GET', `/v2/checkout/orders/${encodeURIComponent(id)}`); // already captured, or not approved yet
    const o = r.body; if (!o || o.id !== id) return { paid: false };
    const pu = (o.purchase_units || [])[0] || {};
    const cap = ((pu.payments || {}).captures || [])[0];
    const ok = o.status === 'COMPLETED' && cap && cap.status === 'COMPLETED' && pu.custom_id === exp.ref
      && cap.amount && cap.amount.currency_code === exp.currency && cap.amount.value === exp.value;
    return { paid: !!ok };
  },
};
