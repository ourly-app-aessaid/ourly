'use strict';
// Storage adapter. The app keeps one in-memory object {users, pairs, orders} and calls save().
// Adapters: sqlite (node:sqlite, built into Node 22.5+; default when available) or json (a single file).
// A Postgres adapter only has to implement the same two functions: load() -> object, save(object).
const fs = require('fs'); const path = require('path');
module.exports = function openStore(dir) {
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
