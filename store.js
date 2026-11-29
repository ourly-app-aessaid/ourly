'use strict';
// Storage adapter. The app keeps one in-memory object {users, pairs, orders} and calls save().
// Adapters: sqlite (node:sqlite, built into Node 22.5+; default when available) or json (a single file).
// A Postgres adapter only has to implement the same two functions: load() -> object, save(object).
const fs = require('fs'); const path = require('path');
// Postgres over HTTPS (Neon's SQL-over-HTTP endpoint, plain fetch, no npm packages). Enabled by DATABASE_URL.
// Rows hold JSON text, so the data shape is identical to the sqlite adapter. init() is async; save() only writes changed rows.
function openPg(url) {
  const u = new URL(url);
  const endpoint = process.env.DATABASE_HTTP_URL || ('https://' + u.host + '/sql');
  const TABLES = ['users', 'pairs', 'orders'];
  async function run(body) {
    const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': url, 'Neon-Raw-Text-Output': 'true' }, body: JSON.stringify(body) });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { throw new Error('db http ' + r.status); }
    if (!r.ok) throw new Error('db ' + r.status + ' ' + (j.message || '').slice(0, 120));
    return j;
  }
  const seen = { users: {}, pairs: {}, orders: {} }; // id -> json text last written
  let chain = Promise.resolve();
  return {
    kind: 'postgres',
    async init() {
      await run({ queries: TABLES.map((t) => ({ query: `CREATE TABLE IF NOT EXISTS ${t}(id TEXT PRIMARY KEY, json TEXT NOT NULL)`, params: [] })) });
      const o = { users: {}, pairs: {}, orders: {} };
      const res = await run({ queries: TABLES.map((t) => ({ query: `SELECT id, json FROM ${t}`, params: [] })) });
      TABLES.forEach((t, i) => { for (const r of res.results[i].rows) { const row = Array.isArray(r) ? r : [r.id, r.json]; o[t][row[0]] = JSON.parse(row[1]); seen[t][row[0]] = row[1]; } });
      return o;
    },
    save(o) {
      const queries = [], mark = [];
      for (const t of TABLES) {
        const cur = o[t] || {};
        for (const id in cur) { const j = JSON.stringify(cur[id]); if (seen[t][id] !== j) { queries.push({ query: `INSERT INTO ${t}(id,json) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET json=EXCLUDED.json`, params: [id, j] }); mark.push([t, id, j]); } }
        for (const id in seen[t]) if (!(id in cur)) { queries.push({ query: `DELETE FROM ${t} WHERE id=$1`, params: [id] }); mark.push([t, id, null]); }
      }
      if (!queries.length) return chain;
      chain = chain.then(() => run({ queries })).then(() => { for (const [t, id, j] of mark) { if (j === null) delete seen[t][id]; else seen[t][id] = j; } }, (e) => { console.error('db save failed', e.message); });
      return chain;
    },
  };
}
module.exports = function openStore(dir) {
  if (process.env.DATABASE_URL && /^postgres(ql)?:/.test(process.env.DATABASE_URL)) return openPg(process.env.DATABASE_URL);
  fs.mkdirSync(dir, { recursive: true });
  const want = process.env.STORAGE || 'sqlite';
  if (want === 'sqlite') {
    try {
      const { DatabaseSync } = require('node:sqlite');
      const d = new DatabaseSync(path.join(dir, 'ourly.sqlite'));
      d.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT, json TEXT); CREATE TABLE IF NOT EXISTS pairs(id TEXT PRIMARY KEY, json TEXT); CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, json TEXT);');
      const up = { users: d.prepare('INSERT INTO users(id,email,json) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email, json=excluded.json'), pairs: d.prepare('INSERT INTO pairs(id,json) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json'), orders: d.prepare('INSERT INTO orders(id,json) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json') };
      return {
        kind: 'sqlite',
        load() {
          const o = { users: {}, pairs: {}, orders: {} };
          for (const t of ['users', 'pairs', 'orders']) for (const r of d.prepare(`SELECT id,json FROM ${t}`).all()) o[t][r.id] = JSON.parse(r.json);
          return o;
        },
        save(o) {
          d.exec('BEGIN');
          try {
            for (const id in o.users) up.users.run(id, o.users[id].email || null, JSON.stringify(o.users[id]));
            for (const id in o.pairs) up.pairs.run(id, JSON.stringify(o.pairs[id]));
            for (const id in (o.orders || {})) up.orders.run(id, JSON.stringify(o.orders[id]));
            for (const t of ['users', 'pairs', 'orders']) { // remove deleted rows
              const ids = new Set(Object.keys(o[t] || {}));
              for (const r of d.prepare(`SELECT id FROM ${t}`).all()) if (!ids.has(r.id)) d.prepare(`DELETE FROM ${t} WHERE id=?`).run(r.id);
            }
            d.exec('COMMIT');
          } catch (e) { d.exec('ROLLBACK'); throw e; }
        },
      };
    } catch (e) { console.warn('sqlite unavailable, falling back to JSON file:', e.message); }
  }
  const f = path.join(dir, 'db.json');
  return {
    kind: 'json',
    load() { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return { users: {}, pairs: {}, orders: {} }; } },
    save(o) { fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); },
  };
};
