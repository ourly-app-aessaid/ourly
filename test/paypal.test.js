// Tests the PayPal provider against a local FAKE PayPal API (no network, no credentials). Run: node test/paypal.test.js
const http = require('http'); const { spawn } = require('child_process'); const os = require('os'); const fs = require('fs'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const orders = {}; let n = 0; const seen = [];
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
    const send = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    seen.push(req.method + ' ' + req.url);
    const u = req.url;
    if (u === '/v1/oauth2/token') return send(200, { access_token: 'tok', expires_in: 3000 });
    if (!/Bearer tok/.test(req.headers.authorization || '') && !u.startsWith('/_')) return send(401, {});
    if (u === '/v2/checkout/orders' && req.method === 'POST') { const j = JSON.parse(b); const id = 'FAKE' + ++n; orders[id] = { id, status: 'CREATED', pu: j.purchase_units[0], approved: false, ret: j.payment_source.paypal.experience_context.return_url };
      return send(201, { id, status: 'PAYER_ACTION_REQUIRED', links: [{ rel: 'payer-action', href: 'http://fake.paypal/approve?token=' + id }] }); }
    let m;
    if ((m = u.match(/^\/_approve\/(\w+)(\/tamper)?$/))) { orders[m[1]].approved = true; orders[m[1]].tamper = !!m[2]; return send(200, {}); }
    const view = (o) => ({ id: o.id, status: o.status, purchase_units: [{ custom_id: o.pu.custom_id, payments: o.status === 'COMPLETED' ? { captures: [{ status: 'COMPLETED', amount: { currency_code: o.pu.amount.currency_code, value: o.tamper ? '0.01' : o.pu.amount.value } }] } : {} }] });
    if ((m = u.match(/^\/v2\/checkout\/orders\/(\w+)\/capture$/))) { const o = orders[m[1]]; if (!o || !o.approved) return send(422, { name: 'UNPROCESSABLE_ENTITY' }); o.status = 'COMPLETED'; return send(201, view(o)); }
    if ((m = u.match(/^\/v2\/checkout\/orders\/(\w+)$/))) return send(200, view(orders[m[1]]));
    send(404, {});
  });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fake.listen(0, async () => {
  const fport = fake.address().port; const port = 4100 + Math.floor(Math.random() * 90); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ourly-pp-'));
  const env = { ...process.env, PORT: port, DATA_DIR: dir, PAYMENT_PROVIDER: 'paypal', PAYPAL_CLIENT_ID: 'id', PAYPAL_CLIENT_SECRET: 'secret', PAYPAL_API_BASE: 'http://localhost:' + fport, PUBLIC_URL: 'https://app.example' };
  const srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env, stdio: 'ignore' });
  const base = `http://localhost:${port}/api`; await sleep(700);
  const call = async (t, p, b) => (await fetch(base + p, { method: b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: b ? JSON.stringify(b) : undefined })).json();
  const reg = async (name) => (await (await fetch(base + '/register', { method: 'POST', body: JSON.stringify({ name, gender: 'm', lang: 'en', tz: 'UTC', email: name.toLowerCase() + '@t.example', password: 'password123' }) })).json()).token;
  const A = await reg('A'), B = await reg('B');
  let o = await call(A, '/pay/create', { pack: 'p30' });
  ok(o.provider === 'paypal' && /fake.paypal\/approve/.test(o.approveUrl), 'create returns PayPal approval URL');
  const ord = orders[o.orderId];
  ok(ord.pu.amount.currency_code === 'USD' && ord.pu.amount.value === '2.50', '25 MAD charged as 2.50 USD (MAD unsupported by PayPal)');
  ok(ord.ret === 'https://app.example/?pp=return', 'return url uses PUBLIC_URL');
  ok((await call(A, '/pay/confirm', { orderId: o.orderId, approve: true })).error === 'not_paid', 'mock-style approve flag does NOT credit a PayPal order');
  ok((await call(A, '/state')).me.coins === 10, 'no coins before PayPal approval');
  ok((await call(B, '/pay/confirm', { orderId: o.orderId })).error, "another user cannot confirm A's order");
  await fetch(`http://localhost:${fport}/_approve/${o.orderId}`);
  ok((await call(A, '/pay/confirm', { orderId: o.orderId })).state.me.coins === 40, 'after approval: captured + verified, 30 coins credited');
  ok((await call(A, '/pay/confirm', { orderId: o.orderId })).error, 'replay does not credit twice');
  let o2 = await call(A, '/pay/create', { pack: 'p100' }); await fetch(`http://localhost:${fport}/_approve/${o2.orderId}/tamper`);
  ok((await call(A, '/pay/confirm', { orderId: o2.orderId })).error === 'not_paid' && (await call(A, '/state')).me.coins === 40, 'wrong captured amount is rejected');
  srv.kill();
  const srv2 = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...env, PORT: port + 100, PAYPAL_ENV: 'live' }, stdio: 'ignore' }); await sleep(700);
  const A2 = await (await fetch(`http://localhost:${port + 100}/api/register`, { method: 'POST', body: JSON.stringify({ name: 'Z', email: 'z@t.example', password: 'password123' }) })).json();
  const r = await (await fetch(`http://localhost:${port + 100}/api/pay/create`, { method: 'POST', headers: { Authorization: 'Bearer ' + A2.token }, body: JSON.stringify({ pack: 'p10' }) })).json();
  ok(r.error === 'payment_unavailable', 'live mode refused without ALLOW_LIVE');
  srv2.kill(); fake.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
});
