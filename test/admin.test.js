'use strict';
const { spawn } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path'); const assert = require('assert');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adm-')); const port = 3791;
const srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: port, DATA_DIR: dir, ADMIN_EMAIL: 'boss@test.example', DATABASE_URL: '' }, stdio: 'ignore' });
const base = 'http://localhost:' + port; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await sleep(1000);
  const reg = async (n, e) => (await (await fetch(base + '/api/register', { method: 'POST', body: JSON.stringify({ name: n, email: e, password: 'password123' }) })).json()).token;
  const boss = await reg('Boss', 'boss@test.example'), other = await reg('Other', 'o@test.example');
  const get = (t) => fetch(base + '/api/admin/stats', { headers: { Authorization: 'Bearer ' + t } });
  assert.strictEqual((await get(other)).status, 404);
  const r = await get(boss); assert.strictEqual(r.status, 200); const txt = await r.text();
  assert.ok(!/pass|scrypt|session|"code"/i.test(txt), 'no secrets'); const d = JSON.parse(txt);
  assert.strictEqual(d.stats.users, 2); assert.strictEqual(d.users.length, 2);
  assert.ok((await (await fetch(base + '/admin')).text()).includes('Admin'));
  console.log('admin ok'); srv.kill();
})().catch((e) => { console.error('FAIL', e.message); srv.kill(); process.exit(1); });
