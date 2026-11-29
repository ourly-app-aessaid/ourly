'use strict';
// Runs the Postgres adapter against a tiny fake of Neon's SQL-over-HTTP endpoint (in-memory tables).
const http = require('http'); const assert = require('assert');
const tables = {};
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
    assert.ok(req.headers['neon-connection-string']);
    const run = (q) => {
      let m;
      if ((m = /CREATE TABLE IF NOT EXISTS (\w+)/.exec(q.query))) { tables[m[1]] = tables[m[1]] || {}; return { rows: [] }; }
      if ((m = /SELECT id, json FROM (\w+)/.exec(q.query))) return { rows: Object.entries(tables[m[1]]).map(([id, json]) => [id, json]) };
      if ((m = /INSERT INTO (\w+)/.exec(q.query))) { tables[m[1]][q.params[0]] = q.params[1]; return { rows: [] }; }
      if ((m = /DELETE FROM (\w+)/.exec(q.query))) { delete tables[m[1]][q.params[0]]; return { rows: [] }; }
      throw new Error('unknown ' + q.query);
    };
    const body = JSON.parse(b); res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ results: body.queries.map(run) }));
  });
}).listen(0, async () => {
  process.env.DATABASE_URL = 'postgres://u:p@ep-test.example.neon.tech/db?sslmode=require';
  process.env.DATABASE_HTTP_URL = 'http://127.0.0.1:' + fake.address().port + '/sql';
  const s = require('../store')('/tmp/unused');
  assert.strictEqual(s.kind, 'postgres');
  let o = await s.init(); assert.deepStrictEqual(o, { users: {}, pairs: {}, orders: {} });
  o.users.a = { email: 'a@x.com', n: 1 }; o.pairs.p = { q: [1, 2] };
  await s.save(o); assert.strictEqual(Object.keys(tables.users).length, 1);
  o.users.a.n = 2; delete o.pairs.p; await s.save(o);
  assert.strictEqual(JSON.parse(tables.users.a).n, 2); assert.strictEqual(Object.keys(tables.pairs).length, 0);
  const s2 = require('../store')('/tmp/unused'); const o2 = await s2.init(); assert.strictEqual(o2.users.a.n, 2);
  console.log('pg adapter ok'); fake.close();
});
