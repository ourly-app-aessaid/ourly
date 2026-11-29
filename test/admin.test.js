'use strict';
const { spawn } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path'); const assert = require('assert');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adm-')); const port = 3791;
const start = (admin) => spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: port, DATA_DIR: dir, ADMIN_EMAIL: admin, DATABASE_URL: '' }, stdio: 'ignore' });
let srv = start('');
const base = 'http://localhost:' + port; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await sleep(1000);
  const reg = async (n, e) => (await (await fetch(base + '/api/register', { method: 'POST', body: JSON.stringify({ name: n, email: e, password: 'password123' }) })).json()).token;
  await reg('Boss', 'boss@test.example'); await reg('Other', 'o@test.example');
  srv.kill(); await sleep(800); srv = start('boss@test.example'); await sleep(1200); // owner is pinned by ID at startup
  const login = async (e) => (await (await fetch(base + '/api/login', { method: 'POST', body: JSON.stringify({ email: e, password: 'password123' }) })).json()).token;
  const boss = await login('boss@test.example'), other = await login('o@test.example');
  assert.strictEqual((await fetch(base + '/api/register', { method: 'POST', body: JSON.stringify({ name: 'X', email: 'BOSS@test.example', password: 'password123' }) })).status, 409);
  const get = (t) => fetch(base + '/api/admin/stats', { headers: { Authorization: 'Bearer ' + t } });
  assert.strictEqual((await get(other)).status, 403);
  const r = await get(boss); assert.strictEqual(r.status, 200); const txt = await r.text();
  assert.ok(!/pass|scrypt|session|"code"/i.test(txt), 'no secrets'); const d = JSON.parse(txt);
  assert.strictEqual(d.stats.users, 2); assert.strictEqual(d.users.length, 2);
  assert.ok((await (await fetch(base + '/admin')).text()).includes('<title>'));
  console.log('admin ok'); srv.kill();
})().catch((e) => { console.error('FAIL', e.message); srv.kill(); process.exit(1); });
