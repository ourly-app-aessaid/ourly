'use strict';
// AR Cheriki - zero-dependency server: static files + JSON API + Server-Sent Events.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUB = path.join(__dirname, 'public');
// Behind Render/Cloudflare the socket address is the proxy, so rate limits use the forwarded client address.
const clientIp = (req) => String(req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',').pop() || req.socket.remoteAddress || '').trim();

// ---------- storage (adapter in store.js; sqlite by default) ----------
const store = require('./store')(DATA_DIR);
const NINJA = '🥷';
const AVATARS = ['👨','👩','🧔','👱‍♀️','🧑‍🎤','👸','🤴','🦸','🦸‍♀️','🧙','🧚','🧛','🥷','👳','🧕','😎','🤩','🥰','😺','🐻','🐼','🦊','🐯','🦁','🐨','🐰','🐸','🦄','🐧','🦋','🐬','🦉','🌹','🌙','⭐','🔥','🍓','🌸','🎧','🚀'];
let db = { users: {}, pairs: {}, orders: {} };
const ready = Promise.resolve(store.init ? store.init() : store.load()).then((o) => { db = o || db; db.users = db.users || {}; db.pairs = db.pairs || {}; db.orders = db.orders || {};
  for (const x of Object.values(db.users)) if (x.avatar && (!AVATARS.includes(x.avatar) || (x.avatar === NINJA && x.id !== db.ownerId))) x.avatar = '';
  for (const x of Object.values(db.pairs)) { delete x.photo; delete x.album; }
  flush(); });
let saveT = null;
function flush() { try { return Promise.resolve(store.save(db)).catch((e) => console.error('save failed', e.message)); } catch (e) { console.error('save failed', e.message); return Promise.resolve(); } }
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 300); }
const bye = () => { Promise.race([flush(), new Promise((r) => setTimeout(r, 4000))]).then(() => process.exit(0)); };
process.on('SIGTERM', bye);
process.on('SIGINT', bye);
const rid = (n = 12) => crypto.randomBytes(n).toString('hex');
const now = () => Date.now();
const RUNHERE = new Map(); // user id -> last time they were on the runner screen (live race needs both present)
function localDay(tz, t) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Africa/Casablanca' }).format(new Date(t)); } catch (e) { return new Date(t).toISOString().slice(0, 10); } }
function touchStreak(u, pair, pt) {
  const d = localDay(u.tz, now()), y = localDay(u.tz, now() - 86400000);
  u.opened = [d, ...(u.opened || []).filter((x) => x !== d)].slice(0, 3);
  const st = pair.st || (pair.st = { count: 0, last: null });
  if (st.last !== d && (pt.opened || []).includes(d)) { st.count = st.last === y ? st.count + 1 : 0; st.last = d; }
  return (st.last === d || st.last === y) ? st.count : 0;
}
const today = () => new Date().toISOString().slice(0, 10);
const dayNum = () => Math.floor(now() / 86400000);
const sha = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const SESSION_MS = Infinity; // signed in until the user logs out (or resets the password / is blocked)
const byToken = (t) => { if (!t) return null; const h = sha(t); const u = Object.values(db.users).find((x) => (x.sessions || []).includes(h)); if (!u) return null; u.sessAt = u.sessAt || {}; if (!u.sessAt[h]) { u.sessAt[h] = now(); save(); } if (now() - u.sessAt[h] > SESSION_MS) { u.sessions = u.sessions.filter((x) => x !== h); delete u.sessAt[h]; save(); return null; } return u; };
const getNotice = () => (db.ownerId && db.users[db.ownerId] && db.users[db.ownerId].notice) || null;
const webpush = require('./push');
const fcm = require('./fcm');
const NOTI = {
  msg: { ar: (n) => `${n} أرسل لك شيئًا 💌`, en: (n) => `${n} sent you something 💌`, fr: (n) => `${n} t'a envoyé quelque chose 💌` },
  daily: { ar: (n) => `${n} أجاب على سؤال اليوم ❓`, en: (n) => `${n} answered today's question ❓`, fr: (n) => `${n} a répondu à la question du jour ❓` },
  req: { ar: (n) => `${n} يريد الربط معك 💞`, en: (n) => `${n} wants to connect 💞`, fr: (n) => `${n} veut se connecter 💞` },
  gift: { ar: (n) => `${n} أرسل لك هدية 🎁`, en: (n) => `${n} sent you a gift 🎁`, fr: (n) => `${n} t'a envoyé un cadeau 🎁` },
  live: { ar: (n) => `${n} يكتب لك على الشاشة ✍️`, en: (n) => `${n} is writing to you ✍️`, fr: (n) => `${n} t'écrit en direct ✍️` },
  chat: { ar: (n) => `${n} أرسل لك رسالة 💬`, en: (n) => `${n} sent you a message 💬`, fr: (n) => `${n} t'a envoyé un message 💬` },
  open: { ar: (n) => `${n} موجود الآن في AR Cheriki 👋`, en: (n) => `${n} is here now 👋`, fr: (n) => `${n} est là 👋` },
  game: { ar: (n) => `${n} ينتظرك داخل لعبة 🎮`, en: (n) => `${n} is waiting for you in a game 🎮`, fr: (n) => `${n} t'attend dans un jeu 🎮` },
  acc: { ar: (n) => `${n} قبل طلبك 🎉`, en: (n) => `${n} accepted your request 🎉`, fr: (n) => `${n} a accepté ta demande 🎉` },
};
function notifyUser(uid, kind, fromName) { // best effort, only when the user has no open app; text carries no message content
  const t = db.users[uid]; if (!t || online(uid)) return;
  const L2 = SUPPORTED_LANGS.includes(t.lang) ? t.lang : 'ar';
  const payload = { title: 'AR Cheriki', body: NOTI[kind][L2](fromName || ''), tag: kind };
  if ((t.push || []).length) Promise.all(t.push.map((s) => webpush.send(s, payload).then((r) => [s, r]))).then((rs) => {
    const gone = rs.filter((x) => x[1] === 'gone').map((x) => x[0]);
    if (gone.length) { t.push = t.push.filter((s) => !gone.includes(s)); save(); }
  }).catch(() => {});
  if (fcm.enabled() && (t.fcm || []).length) Promise.all(t.fcm.map((k) => fcm.send(k, payload).then((r) => [k, r]))).then((rs) => {
    const gone = rs.filter((x) => x[1] === 'gone').map((x) => x[0]);
    if (gone.length) { t.fcm = t.fcm.filter((k) => !gone.includes(k)); save(); }
  }).catch(() => {});
}
function sseTo(uid, ev, payload) { for (const r of (streams.get(uid) || [])) { try { r.write('event: ' + ev + '\ndata: ' + JSON.stringify(payload) + '\n\n'); } catch (e) {} } }
function liveTo(uid, payload) { sseTo(uid, 'live', payload); }
const num = (x, a, b) => Math.min(b, Math.max(a, Number(x) || 0));
const hex = (c) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? String(c) : '#222222');
const OWNER_COINS = 1000000;
// Owner = the immutable user ID pinned once from ADMIN_EMAIL (first admin email) at startup. Never re-evaluated from a live email match.
const isOwner = (u) => !!(u && db.ownerId && u.id === db.ownerId);
function pinOwner() {
  if (db.ownerId) return;
  const pinned = Object.values(db.users).find((x) => x.owner === true); // persisted on the user row itself
  if (pinned) { db.ownerId = pinned.id; return; }
  const e = String(process.env.ADMIN_EMAIL || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean)[0];
  const o = e && Object.values(db.users).find((x) => x.email === e);
  if (o) { o.owner = true; db.ownerId = o.id; console.log('owner pinned'); save(); }
}
const byEmail = (e) => Object.values(db.users).find((u) => u.email === e);
function hashPw(pw) { const salt = crypto.randomBytes(16); return { salt: salt.toString('hex'), hash: crypto.scryptSync(pw, salt, 64).toString('hex') }; }
function checkPw(pw, p) { if (!p) return false; const h = crypto.scryptSync(pw, Buffer.from(p.salt, 'hex'), 64); return crypto.timingSafeEqual(h, Buffer.from(p.hash, 'hex')); }
const EMAIL_RE = /^[^\s@<>]{1,64}@[^\s@<>]{1,200}\.[^\s@<>]{2,}$/;
function newSession(u) { const t = rid(24); u.sessions = [...(u.sessions || []), sha(t)].slice(-50); u.sessAt = u.sessAt || {}; u.sessAt[sha(t)] = now(); for (const k of Object.keys(u.sessAt)) if (!u.sessions.includes(k)) delete u.sessAt[k]; return t; }
const byCode = (c) => Object.values(db.users).find((u) => u.code === c);
function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = '';
    const b = crypto.randomBytes(8);
    for (let i = 0; i < 8; i++) c += A[b[i] % A.length];
    c = c.slice(0, 4) + '-' + c.slice(4);
    if (!byCode(c)) return c;
  }
}

// ---------- realtime (SSE) ----------
const streams = new Map(); // uid -> Set(res)
function online(uid) { return (streams.get(uid) || new Set()).size > 0; }
const ver = new Map(); // uid -> change counter; clients poll /api/ver as a fallback when SSE is throttled
function ping(uid, what = 'state') {
  ver.set(uid, (ver.get(uid) || 0) + 1);
  for (const r of streams.get(uid) || []) r.write(`event: ${what}\ndata: ${now()}\n\n`);
}
setInterval(() => { for (const set of streams.values()) for (const r of set) { try { r.write(': hb\n\n'); } catch (e) {} } }, 15000).unref();
function pingPair(pair) { pair.users.forEach((u) => ping(u)); }

// ---------- pair helpers ----------
const CATS = ['expr', 'dua', 'tap', 'daily', 'game'];
function partnerOf(pair, uid) { return db.users[pair.users[0] === uid ? pair.users[1] : pair.users[0]]; }
function activity(pair) {
  const d = today();
  pair.act = pair.act || {};
  if (!pair.act[d]) { pair.act = { [d]: {} }; } // keep only today
  pair.users.forEach((u) => { pair.act[d][u] = pair.act[d][u] || []; });
  return pair.act[d];
}
function mark(pair, uid, cat) {
  const a = activity(pair);
  if (!a[uid].includes(cat)) a[uid].push(cat);
  const both = pair.users.every((u) => a[u].length > 0);
  const u = db.users[uid];
  if (CATS.every((c) => a[uid].includes(c)) && u.rewardDay !== today()) { u.rewardDay = today(); u.coins += 20; }
}
function completeness(pair) {
  const a = activity(pair);
  const slots = pair.users.reduce((n, u) => n + a[u].length, 0);
  return Math.round((slots / (CATS.length * 2)) * 100);
}
function pidx(pair, uid) { return pair.users.indexOf(uid); }

// ---------- games ----------
const QUIZ_OPTS = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
const MEM_EMOJI = ['🌹', '🐻', '🐰', '💖', '🦊', '🐼', '🌙', '🍓'];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function c4win(b, p) {
  const at = (r, c) => (r >= 0 && r < 6 && c >= 0 && c < 7 ? b[r * 7 + c] : null);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    let k = 0; while (k < 4 && at(r + dr * k, c + dc * k) === p) k++;
    if (k === 4) return true;
  }
  return false;
}
function normCh(s) {
  return String(s || '').normalize('NFD').replace(/[\u064B-\u065F\u0670\u0300-\u036f]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').replace(/ß/g, 'ss').toLowerCase();
}
const WYR_N = 15, MLK_N = 15, TRUTH_N = 12, DARE_N = 12, GUESS_MAX = 50;
const rndq = (n, not) => { let q; do { q = crypto.randomInt(n); } while (n > 1 && q === not); return q; };
const INIT = {
  wyr: () => ({ q: crypto.randomInt(WYR_N), ans: [null, null], same: 0, n: 1, seen: 1 }),
  mlk: () => ({ q: crypto.randomInt(MLK_N), ans: [null, null], same: 0, n: 1 }),
  td: () => ({ turn: 0, kind: null, q: null, n: 0 }),
  guess: () => ({ phase: 'set', setter: 0, secret: 0, guesses: [], found: false, score: [0, 0] }),
  xo: () => ({ board: Array(9).fill(null), turn: 0, winner: null, score: [0, 0], starter: 0 }),
  rps: () => ({ choices: [null, null], revealAt: 0, done: false, winner: null, score: [0, 0], round: 1 }),
  c4: () => ({ board: Array(42).fill(null), turn: 0, winner: null, score: [0, 0], starter: 0 }),
  memory: () => ({ deck: shuffle([...MEM_EMOJI, ...MEM_EMOJI]), matched: Array(16).fill(null), flipped: [], pendingUntil: 0, turn: 0, score: [0, 0] }),
  word: () => ({ phase: 'set', setter: 0, word: [], guessed: [], wrong: 0, score: [0, 0] }),
  quiz: () => ({ qs: shuffle([...QUIZ_OPTS.keys()]).slice(0, 5), ans: [{}, {}] }),
  draw: () => ({ strokes: [] }),
  run: () => ({ round: 0, seed: 1, at: 0, res: [null, null], score: [0, 0], winner: null }), // split-screen runner: both play the same seeded course, the farther score wins
  ludo: () => ({ tok: [[-1, -1, -1, -1], [-1, -1, -1, -1]], turn: 0, dice: null, roll: null, last: null, dbl: false, dbls: 0, winner: null, score: [0, 0], starter: 0 }), // two dice: dice = [d1, d2] still to play (0 = used), roll = both values of this throw
};
const LUDO_START = [0, 26], LUDO_SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const ludoLegal = (toks, d) => toks.map((pos, t) => (pos < 0 ? (d === 6 ? t : -1) : (pos + d <= 56 ? t : -1))).filter((t) => t >= 0);
const ludoLegalDice = (toks, dice) => (dice || []).map((d) => (d > 0 ? ludoLegal(toks, d) : []));
function ludoEnd(s) { // this throw is finished (both dice played, or the rest cannot move)
  s.dice = null;
  if (s.winner !== null) return;
  if (!s.dbl) { s.dbls = 0; s.turn ^= 1; } // a double gives the same player another throw
}
function G(pair, g) {
  pair.games = pair.games || {};
  if (!pair.games[g]) pair.games[g] = INIT[g]();
  const s = pair.games[g];
  if (g === 'rps' && s.revealAt && !s.done && now() >= s.revealAt) {
    const [a, b] = s.choices; s.done = true;
    s.winner = a === b ? 'draw' : (a - b + 3) % 3 === 1 ? 0 : 1;
    if (s.winner !== 'draw') s.score[s.winner]++;
  }
  if (g === 'memory' && s.flipped.length === 2 && now() >= s.pendingUntil) { s.flipped = []; s.turn ^= 1; }
  return s;
}
function gameAct(pair, uid, g, a) {
  const s = G(pair, g); const p = pidx(pair, uid);
  const fail = (m) => ({ error: m });
  if (g === 'xo') {
    if (a.do === 'reset') { s.starter ^= 1; s.board = Array(9).fill(null); s.turn = s.starter; s.winner = null; return {}; }
    const i = a.i | 0;
    if (s.winner !== null || s.turn !== p || i < 0 || i > 8 || s.board[i] !== null) return fail('invalid');
    s.board[i] = p;
    if (LINES.some((l) => l.every((k) => s.board[k] === p))) { s.winner = p; s.score[p]++; }
    else if (s.board.every((x) => x !== null)) s.winner = 'draw';
    else s.turn ^= 1;
  } else if (g === 'c4') {
    if (a.do === 'reset') { s.starter ^= 1; s.board = Array(42).fill(null); s.turn = s.starter; s.winner = null; return {}; }
    const c = a.col | 0;
    if (s.winner !== null || s.turn !== p || c < 0 || c > 6) return fail('invalid');
    let r = 5; while (r >= 0 && s.board[r * 7 + c] !== null) r--;
    if (r < 0) return fail('full');
    s.board[r * 7 + c] = p;
    if (c4win(s.board, p)) { s.winner = p; s.score[p]++; }
    else if (s.board.every((x) => x !== null)) s.winner = 'draw';
    else s.turn ^= 1;
  } else if (g === 'wyr' || g === 'mlk') {
    const N = g === 'wyr' ? WYR_N : MLK_N;
    const done = s.ans[0] !== null && s.ans[1] !== null;
    if (a.do === 'next') { if (!done) return fail('not finished'); s.q = rndq(N, s.q); s.ans = [null, null]; s.n++; return {}; }
    const c = a.c | 0;
    if ((c !== 0 && c !== 1) || s.ans[p] !== null) return fail('invalid');
    s.ans[p] = c;
    if (s.ans[0] !== null && s.ans[1] !== null && s.ans[0] === s.ans[1]) s.same++;
  } else if (g === 'td') {
    if (s.turn !== p) return fail('invalid');
    if (a.do === 'pick') {
      if (s.kind !== null || (a.k !== 'truth' && a.k !== 'dare')) return fail('invalid');
      s.kind = a.k; s.q = crypto.randomInt(a.k === 'truth' ? TRUTH_N : DARE_N);
    } else if (a.do === 'done') {
      if (s.kind === null) return fail('invalid');
      s.n++; s.kind = null; s.q = null; s.turn ^= 1;
    } else if (a.do === 'skip') {
      if (s.kind === null) return fail('invalid');
      s.q = rndq(s.kind === 'truth' ? TRUTH_N : DARE_N, s.q);
    } else return fail('invalid');
  } else if (g === 'guess') {
    if (a.do === 'reset') { const sc = s.score, st = s.setter ^ 1; Object.assign(s, INIT.guess(), { score: sc, setter: st }); return {}; }
    if (a.do === 'set') {
      const n = a.n | 0; if (s.phase !== 'set' || s.setter !== p || n < 1 || n > GUESS_MAX) return fail('invalid');
      s.secret = n; s.phase = 'play';
    } else if (a.do === 'guess') {
      const n = a.n | 0; if (s.phase !== 'play' || s.setter === p || n < 1 || n > GUESS_MAX || s.found) return fail('invalid');
      s.guesses.push(n);
      if (n === s.secret) { s.found = true; s.phase = 'end'; s.score[p]++; }
    } else return fail('invalid');
  } else if (g === 'rps') {
    if (a.do === 'next') {
      if (!s.done) return fail('not finished');
      s.choices = [null, null]; s.revealAt = 0; s.done = false; s.winner = null; s.round++; return {};
    }
    const c = a.c | 0;
    if (c < 0 || c > 2 || s.choices[p] !== null) return fail('invalid');
    s.choices[p] = c;
    if (s.choices[0] !== null && s.choices[1] !== null) {
      s.revealAt = now() + 2000;
      setTimeout(() => { G(pair, 'rps'); pingPair(pair); save(); }, 2050);
    }
  } else if (g === 'memory') {
    if (a.do === 'reset') { pair.games.memory = INIT.memory(); return {}; }
    const i = a.i | 0;
    if (s.turn !== p || s.flipped.length >= 2 || i < 0 || i > 15 || s.matched[i] !== null || s.flipped.includes(i)) return fail('invalid');
    s.flipped.push(i);
    if (s.flipped.length === 2) {
      const [x, y] = s.flipped;
      if (s.deck[x] === s.deck[y]) { s.matched[x] = s.matched[y] = p; s.score[p]++; s.flipped = []; }
      else {
        s.pendingUntil = now() + 1300;
        setTimeout(() => { G(pair, 'memory'); pingPair(pair); save(); }, 1350);
      }
    }
  } else if (g === 'word') {
    if (a.do === 'set') {
      if (s.phase !== 'set' || s.setter !== p) return fail('invalid');
      const w = [...normCh(a.word).replace(/\s+/g, '')];
      if (w.length < 2 || w.length > 14) return fail('length');
      const isAr = (c) => /[\u0621-\u064A]/.test(c), isLat = (c) => /[a-z]/.test(c);
      if (!(w.every(isAr) || w.every(isLat))) return fail('script'); // letters only, one alphabet
      s.script = w.every(isAr) ? 'ar' : 'latin';
      s.word = w; s.phase = 'guess'; s.guessed = []; s.wrong = 0;
    } else if (a.do === 'guess') {
      if (s.phase !== 'guess' || s.setter === p) return fail('invalid');
      const ch = normCh(a.ch)[0];
      if (!ch || s.guessed.includes(ch)) return fail('invalid');
      s.guessed.push(ch);
      if (!s.word.includes(ch)) s.wrong++;
      if (s.word.every((c) => s.guessed.includes(c))) { s.phase = 'done'; s.win = true; s.score[p]++; }
      else if (s.wrong >= 6) { s.phase = 'done'; s.win = false; s.score[s.setter]++; }
    } else if (a.do === 'next') {
      if (s.phase !== 'done') return fail('invalid');
      s.setter ^= 1; s.phase = 'set'; s.word = []; s.guessed = []; s.wrong = 0; s.win = undefined;
    } else return fail('invalid');
  } else if (g === 'quiz') {
    if (a.do === 'restart') { pair.games.quiz = INIT.quiz(); return {}; }
    const q = a.q | 0;
    if (!s.qs.includes(q) || s.ans[p][q]) return fail('invalid');
    const n = QUIZ_OPTS[q];
    if (!(a.self >= 0 && a.self < n && a.guess >= 0 && a.guess < n)) return fail('invalid');
    s.ans[p][q] = { self: a.self | 0, guess: a.guess | 0 };
  } else if (g === 'draw') {
    if (a.do === 'clear') { s.strokes = []; return {}; }
    if (a.do === 'undo') { for (let i = s.strokes.length - 1; i >= 0; i--) if (s.strokes[i].by === p) { s.strokes.splice(i, 1); break; } return {}; }
    if (!/^#[0-9a-f]{6}$/i.test(a.c) || !Array.isArray(a.pts) || a.pts.length < 1 || a.pts.length > 400) return fail('invalid');
    const pts = a.pts.map((v) => Math.max(0, Math.min(1, +v || 0)));
    s.strokes.push({ by: p, c: a.c, w: Math.max(1, Math.min(24, a.w | 0 || 4)), pts });
    if (s.strokes.length > 300) s.strokes.shift();
  } else if (g === 'run') {
    if (a.do === 'start') {
      if (!(s.round === 0 || s.winner !== null || now() - s.at > 180000)) return fail('busy');
      s.round++; s.seed = crypto.randomInt(1, 1000000000); s.at = now() + 3500; s.res = [null, null]; s.winner = null; return {};
    }
    if (a.do === 'over') {
      if ((a.round | 0) !== s.round || s.res[p] !== null) return fail('invalid');
      s.res[p] = Math.floor(num(a.sc, 0, 1000000));
      if (s.res[0] !== null && s.res[1] !== null) { s.winner = s.res[0] === s.res[1] ? 'draw' : s.res[0] > s.res[1] ? 0 : 1; if (s.winner !== 'draw') s.score[s.winner]++; }
      return {};
    }
    return fail('invalid');
  } else if (g === 'ludo') {
    if (a.do === 'reset') { const sc = s.score, st = s.starter ^ 1; Object.assign(s, INIT.ludo(), { score: sc, starter: st, turn: st }); return {}; }
    if (s.winner !== null || s.turn !== p) return fail('invalid');
    if (a.do === 'roll') {
      if (s.dice !== null) return fail('invalid');
      const d1 = 1 + crypto.randomInt(6), d2 = 1 + crypto.randomInt(6); s.roll = [d1, d2]; s.dbl = d1 === d2; s.dbls = s.dbl ? (s.dbls || 0) + 1 : 0;
      if (s.dbls >= 3) { s.last = { p, d: [d1, d2], note: 'dbl3' }; s.dice = null; s.dbl = false; s.dbls = 0; s.turn ^= 1; } // three doubles in a row: the turn is lost
      else { s.dice = [d1, d2]; s.last = { p, d: [d1, d2] }; if (!ludoLegalDice(s.tok[p], s.dice).some((x) => x.length)) { s.last.note = 'none'; ludoEnd(s); } }
    } else if (a.do === 'move') {
      const t = a.t | 0, i = a.i | 0;
      if (!Array.isArray(s.dice) || (i !== 0 && i !== 1) || !(s.dice[i] > 0)) return fail('invalid');
      const d = s.dice[i];
      if (!ludoLegal(s.tok[p], d).includes(t)) return fail('invalid');
      const np = s.tok[p][t] < 0 ? 0 : s.tok[p][t] + d; s.tok[p][t] = np; let cap = false;
      if (np <= 50) {
        const ab = (LUDO_START[p] + np) % 52;
        if (!LUDO_SAFE.has(ab)) s.tok[1 - p] = s.tok[1 - p].map((q) => { if (q >= 0 && q <= 50 && (LUDO_START[1 - p] + q) % 52 === ab) { cap = true; return -1; } return q; });
      }
      s.dice[i] = 0; s.last = { p, d: s.roll, t, cap, i };
      if (s.tok[p].every((q) => q === 56)) { s.winner = p; s.score[p]++; s.dice = null; }
      else if (!ludoLegalDice(s.tok[p], s.dice).some((x) => x.length)) ludoEnd(s); // nothing left to play: the unusable die is dropped
    } else return fail('invalid');
  } else return fail('unknown game');
  mark(pair, uid, 'game');
  return {};
}
function gameView(pair, uid) {
  const p = pidx(pair, uid); const out = {};
  for (const g of Object.keys(INIT)) {
    const s = JSON.parse(JSON.stringify(G(pair, g)));
    if (g === 'rps') {
      const c = s.choices;
      s.chosen = [c[0] !== null, c[1] !== null];
      s.mine = c[p];
      s.choices = s.done ? c : [null, null];
      s.revealIn = s.revealAt && !s.done ? Math.max(0, s.revealAt - now()) : 0;
    }
    if (g === 'wyr' || g === 'mlk') { const d = s.ans[0] !== null && s.ans[1] !== null; s.done = d; s.mine = s.ans[p]; s.chosen = [s.ans[0] !== null, s.ans[1] !== null]; if (!d) s.ans = [null, null]; }
    if (g === 'guess') { s.mineSetter = s.setter === p; const lg = s.guesses[s.guesses.length - 1]; s.hint = lg !== undefined && s.secret ? (lg < s.secret ? 'up' : lg > s.secret ? 'down' : 'ok') : null; if (!s.found && s.setter !== p) s.secret = 0; }
    if (g === 'memory') {
      s.deck = s.deck.map((e, i) => (s.matched[i] !== null || s.flipped.includes(i) ? e : null));
    }
    if (g === 'word') {
      const reveal = s.phase === 'done' || s.setter === p;
      s.letters = s.word.map((c) => (reveal || s.guessed.includes(c) ? c : null));
      s.len = s.word.length; delete s.word;
    }
    if (g === 'quiz') {
      const fin = (i) => s.qs.every((q) => s.ans[i][q]);
      s.finished = [fin(0), fin(1)];
      if (!(s.finished[0] && s.finished[1])) s.ans[1 - p] = {};
      s.both = s.finished[0] && s.finished[1];
    }
    if (g === 'run') { s.startIn = Math.max(0, s.at - now()); s.age = s.at ? now() - s.at : 0; }
    if (g === 'ludo') { s.legalBy = s.dice !== null && s.turn === p && s.winner === null ? ludoLegalDice(s.tok[p], s.dice) : [[], []]; s.legal = [...new Set(s.legalBy.flat())]; }
    out[g] = s;
  }
  return out;
}

// ---------- content tables used server-side ----------
const SUPPORTED_LANGS = ['ar', 'en', 'fr'];
// ---------- rewarded ads: AdMob server-side verification ----------
const REWARD_UNIT = process.env.ADMOB_REWARD_UNIT || 'ca-app-pub-2216809191422726/4151567101'.split('/')[1];
const adNonces = new Map(); // nonce -> { uid, kind, exp }
const ADV = { keys: null, at: 0 };
async function admobKeys() {
  if (ADV.keys && Date.now() - ADV.at < 86400000) return ADV.keys;
  const keys = {};
  if (process.env.ADMOB_TEST_PUB) keys['999'] = crypto.createPublicKey(process.env.ADMOB_TEST_PUB); // tests only, never set in production
  else { const j = await (await fetch('https://www.gstatic.com/admob/reward/verifier-keys.json')).json(); for (const k of j.keys) keys[String(k.keyId)] = crypto.createPublicKey({ key: Buffer.from(k.base64, 'base64'), format: 'der', type: 'spki' }); }
  ADV.keys = keys; ADV.at = Date.now(); return keys;
}
const PREMIUM_MS = 1 * 3600 * 1000;
const DAILY_REWARD = 5;
const FREE_STICKERS = ['heart', 'kiss', 'hug', 'moon'];
const EXTRA_STICKERS = ['star', 'sparkle', 'sun', 'flower', 'bunny', 'cat', 'fire', 'rainbow', 'cloud', 'butterfly', 'ladybug', 'dove', 'swan', 'unicorn', 'dog', 'koala', 'lion', 'tiger', 'frog', 'chick', 'whale', 'dolphin', 'turtle', 'wink', 'blush', 'cry', 'laugh', 'cool', 'loveeyes', 'sleepy', 'pray', 'party', 'strong', 'clap', 'thumbs', 'peace', 'eyes', 'coffee', 'pizza', 'icecream', 'gift2', 'balloon', 'music', 'plane', 'palm', 'kaaba']; // unlocked by rewarded ad (24h) or premium window
const GIFTS = { heart: 3, rose: 5, bear: 7, bunny: 7, cat: 7, penguin: 7, fox: 8, panda: 8, cake: 10, tulip: 6, bouquet: 12, perfume: 15, teddy: 15, belt: 20, necklace: 25, crown: 30, ring: 40 };
Object.assign(GIFTS, {"sunflower": 4, "hibiscus": 4, "blossom": 3, "lily": 6, "chocolate": 4, "candy": 2, "icecream": 3, "cookie": 2, "donut": 3, "cupcake": 5, "gem": 30, "watch": 22, "lipstick": 12, "sunglasses": 9, "bag": 18, "loveletter": 4, "arrowheart": 6, "twohearts": 5, "giftheart": 8, "sparkheart": 6, "balloon": 3, "giftbox": 12, "toast": 10, "coffee": 4, "pizza": 6, "rainbow": 5, "unicorn": 14, "music": 3});
const FREE_GIFT_MAX_PRICE = 10; // a free-gift credit can cover any gift up to this price
const FREE_GIFT_EVERY = 5; // every 5th paid gift sent earns 1 free-gift credit
const BADGES = [1, 5, 10, 25, 50]; // gifts-sent milestones
const COIN_PACKS = { p10: { coins: 10, mad: 10 }, p30: { coins: 30, mad: 25 }, p60: { coins: 60, mad: 45 }, p100: { coins: 100, mad: 70 }, p250: { coins: 250, mad: 150 } };
const payments = require('./payments');
const PLANS = { month: { days: 30, mad: 30, coins: 30 }, year: { days: 365, mad: 250, coins: 400 } }; // subscription price (MAD, charged in USD by PayPal) + bonus coins

// ---------- music: on by default for the owner and the owner's partner; the owner can grant or revoke per user ----------
function musicOn(u) { if (!u) return false; if (typeof u.musicOv === 'boolean') return u.musicOv; if (isOwner(u)) return true; const pr = u.pairId && db.pairs[u.pairId]; const pt = pr && partnerOf(pr, u.id); return !!(pt && isOwner(pt)); }
// ---------- private couple sections (angry / reproach): same grant rule as music, own override flag ----------
const PRIV_UI = process.env.PRIV_UI === '1'; // private sections are switched off for everyone unless PRIV_UI=1 (code and data are kept)
function privOn(u) { if (!PRIV_UI || !u) return false; if (typeof u.privOv === 'boolean') return u.privOv; if (isOwner(u)) return true; const pr = u.pairId && db.pairs[u.pairId]; const pt = pr && partnerOf(pr, u.id); return !!(pt && isOwner(pt)); }
const PRIV_N = { a: 8, c: 6, r: 12, p: 6 };
// ---------- state view ----------
function meView(u) {
  return { notice: getNotice(), isOwner: isOwner(u), avatar: u.avatar || (isOwner(u) ? NINJA : ''), avatars: isOwner(u) ? AVATARS : AVATARS.filter((v) => v !== NINJA), id: u.id, email: u.email, name: u.name, gender: u.gender, lang: u.lang, tz: u.tz, code: u.code, coins: u.coins, gifts: u.gifts || 0, paidGifts: u.paidGifts || 0, freeGifts: u.freeGifts || 0, owned: [],
    premiumUntil: u.premiumUntil || 0, subUntil: u.subUntil || 0, pushOn: (u.push || []).length > 0, shareOpen: u.shareOpen !== false, stickers: u.stickers || [], stickerCredits: u.stickerCredits || 0, paired: !!u.pairId, music: musicOn(u), priv: privOn(u) };
}
function stateFor(u) {
  const out = { notice: getNotice(), now: now(), me: meView(u), incoming: null, outgoing: null, pair: null, partner: null };
  if (u.incoming) { const f = db.users[u.incoming.from]; if (f && !f.pairId) out.incoming = { name: f.name, gender: f.gender, type: u.incoming.type }; }
  if (u.outgoing) { const t = db.users[u.outgoing.to]; if (t && !t.pairId) out.outgoing = { name: t.name, type: u.outgoing.type }; }
  const pair = u.pairId && db.pairs[u.pairId];
  if (pair) {
    const pt = partnerOf(pair, u.id); const a = activity(pair); const d = today();
    const dq = (pair.daily = pair.daily && pair.daily.date === d ? pair.daily : { date: d, q: dayNum() % 14, ans: {} });
    const both = pair.users.every((x) => dq.ans[x]);
    out.partner = { avatar: pt.avatar || (isOwner(pt) ? NINJA : ''), name: pt.name, gender: pt.gender, tz: pt.tz, lastSeen: pt.lastSeen || 0, online: online(pt.id), inGame: pt.shareOpen !== false && online(pt.id) && pt.gameIn && now() - pt.gameIn.at < 300000 ? pt.gameIn.game : '' };
    out.pair = {
      idx: pidx(pair, u.id), type: pair.type, streak: touchStreak(u, pair, pt),
      streakToday: !!(pair.st && pair.st.last === localDay(u.tz, now())),
      meetAt: pair.meetAt || null, completeness: completeness(pair), chatUnread: (pair.chat || []).filter((m) => m.by !== u.id && m.n > ((pair.chatSeen || {})[u.id] || 0)).length, cats: CATS,
      done: { me: a[u.id], partner: a[pt.id] },
      daily: { q: dq.q, mine: dq.ans[u.id] || null, answered: !!dq.ans[pt.id], both, theirs: both ? dq.ans[pt.id] : null },
      inbox: (pair.inbox || []).filter((m) => PRIV_UI || m.kind !== 'priv').slice(-30).map((m) => ({ id: m.id, mine: m.from === u.id, kind: m.kind, key: m.key, ts: m.ts, opened: m.kind !== 'gift' || !!m.opened })),
      games: gameView(pair, u.id),
    };
  }
  return out;
}

// ---------- API ----------
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function body(req) {
  return new Promise((ok) => {
    let b = ''; req.on('data', (c) => { b += c; if (b.length > (req.url.startsWith('/api/chat') ? 260000 : 20000)) req.destroy(); });
    req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch (e) { ok({}); } });
  });
}
const attempts = new Map();
const loginFails = new Map();
const DUMMY_PW = hashPw('dummy-password-for-timing');
setInterval(() => { const t = now(); for (const [k, v] of attempts) if (!v.some((x) => t - x < 3600000)) attempts.delete(k); for (const [k, v] of loginFails) if (!v.some((x) => t - x < 900000)) loginFails.delete(k); }, 600000).unref();
function limited(key, max, ms) {
  const t = now(); const arr = (attempts.get(key) || []).filter((x) => t - x < ms);
  if (arr.length >= max) { attempts.set(key, arr); return true; }
  arr.push(t); attempts.set(key, arr); return false;
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

async function api(req, res, url) {
  const p = url.pathname;
  if (p === '/api/admob/ssv' && req.method === 'GET') { // AdMob server-side verification callback (public, signed by Google). The only way a rewarded ad grants anything.
    const q = (req.url.split('?')[1] || ''); const i = q.indexOf('&signature=');
    const ok = (code) => { res.writeHead(code, { 'Content-Type': 'text/plain' }); return res.end(code === 200 ? 'ok' : 'bad'); };
    if (i < 0) return ok(400);
    const msg = q.slice(0, i), pr = new URLSearchParams(q), sig = pr.get('signature') || '', kid = pr.get('key_id') || '';
    let valid = false;
    try { const key = (await admobKeys())[kid]; valid = !!key && crypto.verify('sha256', Buffer.from(msg), key, Buffer.from(sig, 'base64url')); } catch (e) { valid = false; }
    if (!valid) return ok(403);
    if (pr.get('ad_unit') !== REWARD_UNIT) return ok(200); // genuine but not ours: acknowledge, grant nothing
    const uid = pr.get('user_id') || '', nonce = pr.get('custom_data') || '', tx = pr.get('transaction_id') || '', usr = db.users[uid], rec = adNonces.get(nonce);
    if (!usr || !tx || !rec || rec.uid !== uid || rec.exp < now()) return ok(200);
    usr.adTx = usr.adTx || []; if (usr.adTx.includes(tx)) return ok(200);
    adNonces.delete(nonce); usr.adTx = usr.adTx.concat(tx).slice(-50);
    if (rec.kind === 'premium') usr.premiumUntil = Math.max(now(), usr.premiumUntil || 0) + PREMIUM_MS; else usr.stickerCredits = (usr.stickerCredits || 0) + 1;
    save(); ping(usr.id); return ok(200);
  }
  if (p === '/api/register' && req.method === 'POST') {
    const ip = clientIp(req);
    if (limited('reg' + ip, 20, 3600000)) return json(res, 429, { error: 'rate' });
    const b = await body(req);
    const name = clean(b.name, 24); const email = clean(b.email, 254).toLowerCase(); const pw = String(b.password || '');
    if (!name) return json(res, 400, { error: 'name' });
    if (!EMAIL_RE.test(email)) return json(res, 400, { error: 'email' });
    if (pw.length < 8 || pw.length > 200) return json(res, 400, { error: 'password_short' });
    if (byEmail(email)) return json(res, 409, { error: 'email_taken' });
    const u = { id: rid(6), email, pass: hashPw(pw), sessions: [], code: newCode(), name, gender: b.gender === 'f' ? 'f' : 'm',
      lang: SUPPORTED_LANGS.includes(b.lang) ? b.lang : 'ar', tz: clean(b.tz, 60) || 'UTC', coins: 10, owned: [], lastSeen: now(), created: now() };
    db.users[u.id] = u; const token = newSession(u); await flush(); // durable before the client gets its token
    return json(res, 200, { token });
  }
  if (p === '/api/login' && req.method === 'POST') {
    const b = await body(req); const email = clean(b.email, 254).toLowerCase();
    const ip = clientIp(req); if (limited('loginip' + ip, 120, 900000)) return json(res, 429, { error: 'rate' }); // very generous per-address cap only
    const fk = ip + '|' + email, ft = now(); const fl = (loginFails.get(fk) || []).filter((x) => ft - x < 900000); loginFails.set(fk, fl);
    if (fl.length > 3) await new Promise((r) => setTimeout(r, Math.min(4000, 400 * (fl.length - 3)))); // slow down repeated guesses from one address; never block or lock an account
    const u = byEmail(email);
    if (!u) checkPw('x', DUMMY_PW); // same cost whether or not the account exists
    if (!u || !checkPw(String(b.password || ''), u.pass)) { fl.push(ft); return json(res, 401, { error: 'bad_login' }); }
    loginFails.delete(fk);
    if (u.blocked) return json(res, 403, { error: 'blocked' });
    const token = newSession(u); await flush(); return json(res, 200, { token });
  }
  if (p === '/api/account/delete' && req.method === 'POST') { // Play policy: in-app and web account deletion. Needs email + password. Removes the account and its pair data; payment records are kept.
    const b = await body(req); const email = clean(b.email, 254).toLowerCase();
    if (limited('delacc' + clientIp(req), 10, 900000)) return json(res, 429, { error: 'rate' });
    const t = byEmail(email);
    if (!t) checkPw('x', DUMMY_PW);
    if (!t || !checkPw(String(b.password || ''), t.pass)) return json(res, 401, { error: 'bad_login' });
    if (isOwner(t)) return json(res, 403, { error: 'owner' });
    const pr = t.pairId && db.pairs[t.pairId];
    if (pr) { pr.users.forEach((x) => { const o = db.users[x]; if (x !== t.id && o) { o.pairId = null; o.code = newCode(); ping(x); } }); delete db.pairs[pr.id]; }
    for (const o of Object.values(db.users)) { if (o.incoming && o.incoming.from === t.id) o.incoming = null; if (o.outgoing && o.outgoing.to === t.id) o.outgoing = null; }
    delete db.users[t.id]; await flush(); return json(res, 200, { ok: true });
  }
  // Password reset is a STUB: no email is sent. With RESET_STUB=1 the code is returned in the response (demo only).
  if (p === '/api/reset/request' && req.method === 'POST') {
    const b = await body(req); const email = clean(b.email, 254).toLowerCase();
    if (limited('rr' + clientIp(req), 5, 3600000)) return json(res, 429, { error: 'rate' });
    const u = byEmail(email); let stub;
    if (u) { const code = String(crypto.randomInt(100000, 1000000)); u.reset = { h: sha(code), exp: now() + 900000, tries: 0 }; save(); if (process.env.RESET_STUB === '1') stub = code; else console.log('[reset stub] email sending not implemented'); }
    return json(res, 200, { ok: true, stubCode: stub });
  }
  if (p === '/api/reset/confirm' && req.method === 'POST') {
    const b = await body(req); const u = byEmail(clean(b.email, 254).toLowerCase()); const pw = String(b.password || '');
    if (!u || !u.reset || u.reset.exp < now() || u.reset.tries >= 5) return json(res, 400, { error: 'invalid_code' });
    if (pw.length < 8) return json(res, 400, { error: 'password_short' });
    if (sha(String(b.code)) !== u.reset.h) { u.reset.tries++; save(); return json(res, 400, { error: 'invalid_code' }); }
    u.pass = hashPw(pw); u.sessions = []; u.reset = null; save(); return json(res, 200, { ok: true });
  }
  const tok = (req.headers.authorization || '').replace('Bearer ', '') || url.searchParams.get('token');
  const u = byToken(tok);
  if (!u) return json(res, 401, { error: 'auth' });
  if (u.blocked) return json(res, 403, { error: 'blocked' });
  if (isOwner(u) && u.coins < OWNER_COINS) u.coins = OWNER_COINS;
  if (p.startsWith('/api/admin/') && !isOwner(u)) return json(res, 403, { error: 'forbidden' });
  u.lastSeen = now();
  const pair = u.pairId && db.pairs[u.pairId];

  if (p === '/api/admin/stats') { // owner only: ADMIN_EMAIL (comma-separated). Never returns password hashes, tokens or codes.
        const all = Object.values(db.users), t = now(), day = 86400000;
    const byDay = {}; for (const x of all) { const d = new Date(x.created || 0).toISOString().slice(0, 10); byDay[d] = (byDay[d] || 0) + 1; }
    return json(res, 200, { stats: { users: all.length, pairs: Object.keys(db.pairs).length, paired: all.filter((x) => x.pairId).length, active24h: all.filter((x) => t - (x.lastSeen || 0) < day).length, active7d: all.filter((x) => t - (x.lastSeen || 0) < 7 * day).length, orders: Object.keys(db.orders || {}).length, signupsByDay: byDay, earnings: { mockOrdersPaid: Object.values(db.orders || {}).filter((o) => o.status === 'paid').length, mockMAD: Object.values(db.orders || {}).filter((o) => o.status === 'paid').reduce((n, o) => n + (o.mad || (COIN_PACKS[o.packId] || {}).mad || 0), 0), ads: 'placeholder' }, notice: getNotice(), storage: store.kind },
      users: all.sort((a, b) => (b.created || 0) - (a.created || 0)).map((x) => ({ id: x.id, blocked: !!x.blocked, owner: x.id === db.ownerId, name: x.name, email: x.email, created: x.created, lastSeen: x.lastSeen, paired: !!x.pairId, lang: x.lang, coins: x.coins, music: musicOn(x), priv: privOn(x), musicOv: typeof x.musicOv === 'boolean' ? x.musicOv : null })) });
  }
  if (p === '/api/ver') return json(res, 200, { v: ver.get(u.id) || 0 });
  if (p === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 2000\n\n');
    if (!streams.has(u.id)) streams.set(u.id, new Set());
    const firstStream = streams.get(u.id).size === 0;
    streams.get(u.id).add(res);
    if (pair) {
      const pid = partnerOf(pair, u.id).id;
      // Tell the partner I opened the app: only when I was away 2+ minutes, at most once per 5 minutes, and only if I allow it.
      if (firstStream && u.shareOpen !== false && now() - (u.streamEnd || 0) > 120000 && now() - (u.openNotiAt || 0) > 300000) {
        u.openNotiAt = now();
        if (online(pid)) sseTo(pid, 'here', { name: u.name }); else notifyUser(pid, 'open', u.name);
      }
      ping(pid);
    }
    const hb = setInterval(() => { u.lastSeen = now(); res.write(': hb\n\n'); }, 25000);
    req.on('close', () => {
      clearInterval(hb); streams.get(u.id).delete(res); u.lastSeen = now(); if (!streams.get(u.id).size) u.streamEnd = now(); save();
      if (pair) ping(partnerOf(pair, u.id).id);
    });
    return;
  }
  if (p === '/api/state') return json(res, 200, stateFor(u));
  if (p === '/api/logout') { const h = sha(tok); u.sessions = (u.sessions || []).filter((x) => x !== h); save(); return json(res, 200, { ok: true }); }
  const b = req.method === 'POST' ? await body(req) : {};
  const done = (extra = {}) => { save(); if (pair) pingPair(pair); else ping(u.id); return json(res, 200, { ok: true, ...extra, state: stateFor(u) }); };

  if (p === '/api/admin/backup') { // owner only: full JSON copy of the data (sessions removed). Contains password hashes: keep the file private.
    const copy = JSON.parse(JSON.stringify(db)); for (const x of Object.values(copy.users || {})) { delete x.sessions; delete x.sessAt; }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="ar-cheriki-backup-' + today() + '.json"', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ exportedAt: new Date().toISOString(), data: copy }));
  }
  if (p === '/api/admin/priv') { // owner: grant (true), revoke (false) or reset (null) the private couple sections for one user
    const t = db.users[String(b.id)]; if (!t) return json(res, 400, { error: 'target' });
    if (b.on === null) delete t.privOv; else t.privOv = !!b.on; save(); ver.set(t.id, (ver.get(t.id) || 0) + 1); sseTo(t.id, 'state', {}); return json(res, 200, { ok: true, priv: privOn(t) });
  }
  if (p === '/api/admin/music') { // owner: grant (true), revoke (false) or reset to default (null) the music feature for one user
    const t = db.users[String(b.id)]; if (!t) return json(res, 400, { error: 'target' });
    if (b.on === null) delete t.musicOv; else t.musicOv = !!b.on; save(); ver.set(t.id, (ver.get(t.id) || 0) + 1); sseTo(t.id, 'state', {}); return json(res, 200, { ok: true, music: musicOn(t) });
  }
  if (p === '/api/admin/block') {
    const t = db.users[String(b.id)]; if (!t || t.id === db.ownerId) return json(res, 400, { error: 'target' });
    t.blocked = !!b.block; if (t.blocked) t.sessions = []; save(); return json(res, 200, { ok: true });
  }
  if (p === '/api/admin/grant') {
    const t = db.users[String(b.id)]; const n = Math.floor(Number(b.coins));
    if (!t || !(n >= 1 && n <= 100000)) return json(res, 400, { error: 'args' });
    t.coins += n; save(); ping(t.id); return json(res, 200, { ok: true, coins: t.coins });
  }
  if (p === '/api/admin/broadcast') {
    const text = clean(b.text, 200); db.users[db.ownerId].notice = text ? { text, ts: now() } : null; save();
    Object.keys(db.users).forEach((id) => ping(id)); return json(res, 200, { ok: true });
  }
  if (p === '/api/push/key') return json(res, 200, { key: webpush.publicKey() });
  if (p === '/api/push/sub') {
    const s = b.sub || {};
    if (!webpush.publicKey() || !/^https:\/\/[^\s]{10,500}$/.test(String(s.endpoint || '')) || !s.keys || !s.keys.p256dh || !s.keys.auth || String(s.keys.p256dh).length > 120 || String(s.keys.auth).length > 40) return json(res, 400, { error: 'sub' });
    u.push = (u.push || []).filter((x) => x.endpoint !== s.endpoint); u.push.unshift({ endpoint: s.endpoint, keys: { p256dh: String(s.keys.p256dh), auth: String(s.keys.auth) } }); u.push = u.push.slice(0, 3); return done();
  }
  if (p === '/api/gamein') { // I opened (or left) a game screen: the partner sees a Join prompt, or gets a push if away
    const g = String(b.game || ''); if (g && !INIT[g]) return json(res, 400, { error: 'invalid' });
    u.gameIn = g ? { game: g, at: now() } : null;
    if (g && pair && u.shareOpen !== false) { const pid = partnerOf(pair, u.id).id; if ((u.gameNotiAt || 0) < now() - 60000) { u.gameNotiAt = now(); if (online(pid)) sseTo(pid, 'gamewait', { name: u.name, game: g }); else notifyUser(pid, 'game', u.name); } }
    return done();
  }
  if (p === '/api/openpref') { u.shareOpen = !!b.on; return done(); }
  if (p === '/api/fcm/register') { // native Android: store this device's FCM token (max 5 per user)
    const k = String(b.token || ''); if (!/^[\w:\-.]{50,400}$/.test(k)) return json(res, 400, { error: 'token' });
    u.fcm = (u.fcm || []).filter((x) => x !== k); u.fcm.push(k); if (u.fcm.length > 5) u.fcm.shift(); return done();
  }
  if (p === '/api/push/off') { u.push = []; return done(); }
  if (p === '/api/profile') {
    if (b.name) u.name = clean(b.name, 24) || u.name;
    if (b.gender) u.gender = b.gender === 'f' ? 'f' : 'm';
    if (SUPPORTED_LANGS.includes(b.lang)) u.lang = b.lang;
    if (b.tz) u.tz = clean(b.tz, 60);
    return done();
  }
  if (p === '/api/request') { // enter partner code
    if (pair) return json(res, 400, { error: 'already_paired' });
    if (limited('code' + u.id, 8, 600000)) return json(res, 429, { error: 'rate' });
    const t = byCode(clean(b.code, 12).toUpperCase().replace(/\s/g, '').replace(/^(\w{4})(\w{4})$/, '$1-$2'));
    if (!t || t.id === u.id) return json(res, 404, { error: 'not_found' });
    if (t.pairId) return json(res, 409, { error: 'taken' });
    u.outgoing = { to: t.id, type: b.type === 'friends' ? 'friends' : 'couple' };
    t.incoming = { from: u.id, type: u.outgoing.type };
    await flush(); ping(t.id); notifyUser(t.id, 'req', u.name); return done();
  }
  if (p === '/api/cancel') { if (u.outgoing) { const t = db.users[u.outgoing.to]; if (t && t.incoming && t.incoming.from === u.id) { t.incoming = null; ping(t.id); } u.outgoing = null; } return done(); }
  if (p === '/api/decline') { if (u.incoming) { const f = db.users[u.incoming.from]; if (f) { f.outgoing = null; ping(f.id); } u.incoming = null; } return done(); }
  if (p === '/api/accept') {
    if (!u.incoming || pair) return json(res, 400, { error: 'none' });
    const f = db.users[u.incoming.from];
    if (!f || f.pairId) return json(res, 409, { error: 'taken' });
    const np = { id: rid(6), users: [f.id, u.id], type: u.incoming.type, created: now(), inbox: [], games: {}, streak: { count: 0, last: null } };
    db.pairs[np.id] = np; f.pairId = u.pairId = np.id; f.outgoing = u.incoming = null; f.incoming = u.outgoing = null;
    await flush(); ping(f.id); notifyUser(f.id, 'acc', u.name); return done();
  }
  if (!pair && !p.startsWith('/api/pay/')) return json(res, 400, { error: 'no_pair' });
  const pt = pair && partnerOf(pair, u.id);

  if (p === '/api/unlink') {
    pair.users.forEach((x) => { db.users[x].pairId = null; db.users[x].code = newCode(); });
    delete db.pairs[pair.id]; save(); ping(pt.id); return json(res, 200, { ok: true, state: stateFor(u) });
  }
  if (p === '/api/meet') { pair.meetAt = b.at ? clean(b.at, 30) : null; return done(); }
  if (p === '/api/send') { // kind: miss | dua | tap | sticker
    const kind = b.kind;
    if (!['miss', 'dua', 'tap', 'sticker', 'gift', 'priv'].includes(kind)) return json(res, 400, { error: 'kind' });
    if (kind === 'priv') { // only for the two people who have the private sections
      const mk = /^([acrp])(\d{1,2})$/.exec(String(b.key || ''));
      if (!privOn(u) || !privOn(partnerOf(pair, u.id))) return json(res, 403, { error: 'priv_off' });
      if (!mk || +mk[2] >= PRIV_N[mk[1]]) return json(res, 400, { error: 'key' });
    }
    if (limited('send' + u.id, 30, 60000)) return json(res, 429, { error: 'rate' });
    let key = clean(b.key, 20);
    let giftNote = null;
    if (kind === 'sticker') {
      if (!(FREE_STICKERS.includes(key) || (u.stickers || []).includes(key) || ((u.subUntil || 0) > now() && EXTRA_STICKERS.includes(key)))) return json(res, 403, { error: 'locked' });
    }
    if (kind === 'gift') {
      const price = GIFTS[key]; if (!price) return json(res, 400, { error: 'gift' });
      if (b.free) {
        if (!(u.freeGifts > 0) || price > FREE_GIFT_MAX_PRICE) return json(res, 400, { error: 'nofree' });
        u.freeGifts--;
      } else {
        if (u.coins < price) return json(res, 402, { error: 'coins' });
        u.coins -= price;
        u.paidGifts = (u.paidGifts || 0) + 1;
        if (u.paidGifts % FREE_GIFT_EVERY === 0) { u.freeGifts = (u.freeGifts || 0) + 1; giftNote = 'freegift'; }
      }
      u.gifts = (u.gifts || 0) + 1;
      if (BADGES.includes(u.gifts)) giftNote = giftNote || 'badge';
    }
    pair.inbox = pair.inbox || [];
    pair.inbox.push({ id: rid(4), from: u.id, kind, key, ts: now(), opened: kind !== 'gift' });
    if (pair.inbox.length > 60) pair.inbox.shift();
    notifyUser(partnerOf(pair, u.id).id, kind === 'gift' ? 'gift' : 'msg', u.name);
    mark(pair, u.id, kind === 'dua' ? 'dua' : kind === 'tap' ? 'tap' : 'expr');
    return done({ giftNote });
  }
  if (p === '/api/gift/open') {
    const m = (pair.inbox || []).find((x) => x.id === String(b.id) && x.kind === 'gift' && x.from !== u.id); if (!m) return json(res, 400, { error: 'none' });
    m.opened = true; return done();
  }
  if (p === '/api/live') { // live write/draw: coordinates normalised 0..1, relayed to the partner over the open event stream, never stored
    if (limited('live' + u.id, 400, 10000)) return json(res, 429, { error: 'rate' });
    const ops = []; for (const o of (Array.isArray(b.ops) ? b.ops.slice(0, 40) : [])) {
      if (o && o.t === 's' && Array.isArray(o.p)) ops.push({ t: 's', c: hex(o.c), w: num(o.w, 1, 24), p: o.p.slice(0, 200).map((q) => [num(q[0], 0, 1), num(q[1], 0, 1)]) });
      else if (o && o.t === 't') ops.push({ t: 't', x: num(o.x, 0, 1), y: num(o.y, 0, 1), s: clean(o.s, 40), c: hex(o.c), z: num(o.z, 12, 60) });
      else if (o && o.t === 'clear') ops.push({ t: 'clear' });
    }
    const pid = pt.id; if (ops.length) { liveTo(pid, { from: u.name, ops }); if (!online(pid) && (u.liveNotiAt || 0) < now() - 60000) { u.liveNotiAt = now(); notifyUser(pid, 'live', u.name); } }
    return json(res, 200, { ok: true, online: online(pid) });
  }
  if (p === '/api/run') { // live runner position: relayed to the partner over the event stream, never stored
    if (limited('run' + u.id, 300, 10000)) return json(res, 429, { error: 'rate' });
    if (b.bye) { RUNHERE.delete(u.id); sseTo(pt.id, 'run', { bye: 1 }); return json(res, 200, { ok: true }); }
    RUNHERE.set(u.id, now());
    if (b.hi) { sseTo(pt.id, 'run', { hi: 1, name: u.name, in: online(pt.id) ? 1 : 0 }); return json(res, 200, { ok: true, here: now() - (RUNHERE.get(pt.id) || 0) < 9000 }); }
    sseTo(pt.id, 'run', { r: num(b.r, 0, 1e6) | 0, d: num(b.d, 0, 1e6), l: num(b.l, -1, 3), j: num(b.j, 0, 3), o: b.o ? 1 : 0, a: b.a ? 1 : 0, c: num(b.c, 0, 1e5) | 0 });
    return json(res, 200, { ok: true });
  }
  if (p === '/api/music/get' || p === '/api/music/set') { // shared playback for the pair: both partners hear the same track; needs the music feature on for the caller
    if (!musicOn(u)) return json(res, 403, { error: 'music_off' });
    if (p === '/api/music/set') {
      if (limited('mu' + u.id, 40, 10000)) return json(res, 429, { error: 'rate' });
      const i = Math.floor(Number(b.i)), pos = Number(b.pos);
      if (!(i >= 0 && i < 500) || !(pos >= 0 && pos < 40000)) return json(res, 400, { error: 'bad' });
      pair.music = { i, playing: !!b.playing, pos, at: now(), by: u.id }; save(); sseTo(pt.id, 'music', pair.music);
    }
    const m = pair.music || null; return json(res, 200, { m: m ? { ...m, pos: m.playing ? m.pos + (now() - m.at) / 1000 : m.pos } : null });
  }
  if (p === '/api/notify/poll') { // native Android background check: new partner chat messages / expressions since the cursor. Generic text only, no message content.
    const T = { ar: { chat: 'رسالة جديدة', item: 'أرسل لك شيئًا 💌' }, en: { chat: 'New message', item: 'Sent you something 💌' }, fr: { chat: 'Nouveau message', item: 'Vous a envoyé quelque chose 💌' } }[u.lang] || { chat: 'New message', item: 'Sent you something 💌' };
    const chat = (pair.chat || []).filter((m) => m.by !== u.id), inbox = (pair.inbox || []).filter((m) => m.from !== u.id);
    const c = chat.length ? chat[chat.length - 1].n : 0, i = inbox.length ? inbox[inbox.length - 1].id : '';
    const qc = url.searchParams.get('c'), qi = url.searchParams.get('i'); const ev = [];
    if (qc !== null && qc !== '' && Number(qc) >= 0) { if (c > Number(qc)) ev.push({ id: 'c' + c, title: pt.name, text: T.chat }); const k = inbox.findIndex((m) => m.id === qi); const fresh = qi ? (k >= 0 ? inbox.slice(k + 1) : inbox.slice(-1)) : []; if (fresh.length) ev.push({ id: 'i' + fresh[fresh.length - 1].id, title: pt.name, text: T.item }); }
    return json(res, 200, { c, i, ev });
  }
  if (p === '/api/chat/list') { // last 100 messages (voice audio is fetched on demand), plus read marks
    const c = pair.chat || []; const seen = pair.chatSeen || {};
    return json(res, 200, { items: c.slice(-100).map((m) => ({ n: m.n, by: m.by === u.id ? 'me' : 'pt', ts: m.ts, k: m.k, t: m.t, s: m.s, dur: m.dur, v: m.k === 'voice' ? !!m.d : undefined })), partnerSeen: seen[pt.id] || 0, mySeen: seen[u.id] || 0, last: c.length ? c[c.length - 1].n : 0 });
  }
  if (p === '/api/chat/voice') {
    const m = (pair.chat || []).find((x) => x.n === Number(b.n) && x.k === 'voice'); if (!m || !m.d) return json(res, 404, { error: 'gone' });
    return json(res, 200, { d: m.d });
  }
  if (p === '/api/chat/typing') { if (!limited('typ' + u.id, 20, 10000)) sseTo(pt.id, 'typing', { from: u.name }); return json(res, 200, { ok: true }); }
  if (p === '/api/chat/read') {
    pair.chatSeen = pair.chatSeen || {}; const n = Math.max(0, Math.floor(Number(b.upto) || 0));
    if (n > (pair.chatSeen[u.id] || 0)) { pair.chatSeen[u.id] = n; save(); sseTo(pt.id, 'chat', { read: n }); }
    return json(res, 200, { ok: true });
  }
  if (p === '/api/chat') { // send {text} | {sticker} | {voice:{data,dur}}; pair-only, rate limited, type/size checked
    if (limited('chat' + u.id, 60, 60000)) return json(res, 429, { error: 'rate' });
    pair.chat = pair.chat || []; const m = { n: (pair.chatN = (pair.chatN || 0) + 1), by: u.id, ts: now() };
    if (b.voice) {
      const d = String(b.voice.data || ''), dur = Math.round(Number(b.voice.dur) || 0);
      if (!/^data:audio\/(webm|ogg|mp4|mpeg|aac|x-m4a)[;,][A-Za-z0-9+\/=;,.\-_ ]*$/.test(d) || d.length > 190000 || dur < 1 || dur > 60) return json(res, 400, { error: 'voice' });
      if (limited('chatv' + u.id, 20, 600000)) return json(res, 429, { error: 'rate' });
      m.k = 'voice'; m.d = d; m.dur = dur;
    } else if (b.sticker) {
      const key = String(b.sticker);
      if (!(FREE_STICKERS.includes(key) || EXTRA_STICKERS.includes(key))) return json(res, 400, { error: 'key' });
      if (!(FREE_STICKERS.includes(key) || (u.stickers || []).includes(key) || ((u.subUntil || 0) > now()))) return json(res, 403, { error: 'locked' });
      m.k = 'sticker'; m.s = key;
    } else {
      const t = clean(b.text, 1000); if (!t) return json(res, 400, { error: 'text' }); m.k = 'text'; m.t = t;
    }
    pair.chat.push(m);
    if (pair.chat.length > 300) pair.chat = pair.chat.slice(-300);
    let vc = 0; for (let i = pair.chat.length - 1; i >= 0; i--) if (pair.chat[i].k === 'voice' && pair.chat[i].d && ++vc > 30) delete pair.chat[i].d; // keep audio for the latest 30 voice notes only
    pair.chatSeen = pair.chatSeen || {}; pair.chatSeen[u.id] = m.n; save();
    sseTo(pt.id, 'chat', { n: m.n }); if (!online(pt.id) && (u.chatNotiAt || 0) < now() - 30000) { u.chatNotiAt = now(); notifyUser(pt.id, 'chat', u.name); }
    return json(res, 200, { ok: true, n: m.n });
  }
  if (p === '/api/avatar') { const v = String(b.v || ''); if (v && (!AVATARS.includes(v) || (v === NINJA && !isOwner(u)))) return json(res, 400, { error: 'avatar' }); u.avatar = v; return done(); }
  if (p === '/api/daily') {
    const d = today(); const t = clean(b.text, 200);
    if (!t) return json(res, 400, { error: 'text' });
    pair.daily = pair.daily && pair.daily.date === d ? pair.daily : { date: d, q: dayNum() % 14, ans: {} };
    if (pair.daily.ans[u.id]) return json(res, 400, { error: 'answered' });
    pair.daily.ans[u.id] = t; mark(pair, u.id, 'daily'); notifyUser(partnerOf(pair, u.id).id, 'daily', u.name);
    if (pair.users.every((x) => pair.daily.ans[x]) && !pair.daily.rewarded) { pair.daily.rewarded = true; pair.users.forEach((x) => { db.users[x].coins += DAILY_REWARD; }); }
    return done();
  }
  if (p === '/api/game') {
    if (b.game === 'run' && b.do === 'start' && now() - (RUNHERE.get(partnerOf(pair, u.id).id) || 0) > 9000) return json(res, 400, { error: 'alone' });
    const r = gameAct(pair, u.id, String(b.game), b); if (r.error) return json(res, 400, r); return done(); }
  // ----- shop / ads (STUBS) -----
  // ----- coin purchase through the provider abstraction (mock only) -----
  if (p === '/api/pay/create') {
    const plan = b.plan ? PLANS[b.plan] : null; const pack = plan ? { mad: plan.mad, coins: plan.coins, desc: 'Premium ' + b.plan } : COIN_PACKS[b.pack]; if (!pack) return json(res, 400, { error: 'invalid' });
    if (limited('payc' + u.id, 20, 3600000)) return json(res, 429, { error: 'rate' });
    const ref = rid(8); const baseUrl = (req.headers['x-forwarded-proto'] || 'http') + '://' + req.headers.host;
    let o; try { o = await payments.get().createOrder({ user: u, pack, baseUrl, ref }); } catch (e) { console.error(e.message); return json(res, 501, { error: 'payment_unavailable' }); }
    db.orders = db.orders || {}; db.orders[o.orderId] = { ...o, uid: u.id, packId: plan ? null : b.pack, plan: plan ? b.plan : null, mad: pack.mad, created: now() };
    save(); return json(res, 200, { ok: true, orderId: o.orderId, provider: o.provider, approveUrl: o.approveUrl || null, mad: pack.mad, coins: pack.coins });
  }
  if (p === '/api/pay/confirm') {
    const o = db.orders && db.orders[b.orderId];
    if (!o || o.uid !== u.id || o.status !== 'pending') return json(res, 400, { error: 'invalid' });
    o.status = 'processing'; // blocks double capture/credit while we await the provider
    let v; try { v = await payments.get(o.provider).verify({ order: o, input: b }); } catch (e) { console.error(e.message); v = { paid: false }; }
    if (!v.paid) { o.status = 'pending'; return json(res, 402, { error: 'not_paid' }); }
    o.status = 'paid';
    if (o.plan && PLANS[o.plan]) { u.subUntil = Math.max(now(), u.subUntil || 0) + PLANS[o.plan].days * 86400000; u.coins += PLANS[o.plan].coins; } else u.coins += COIN_PACKS[o.packId].coins;
    return done();
  }
  if (p === '/api/ad/start') { // the app asks for a one-time code before showing a rewarded ad; AdMob echoes it back in the signed callback
    if (limited('ad' + u.id, 12, 86400000)) return json(res, 429, { error: 'rate' });
    if (b.kind !== 'premium' && b.kind !== 'sticker') return json(res, 400, { error: 'kind' });
    for (const [k, v] of adNonces) if (v.exp < now()) adNonces.delete(k);
    const nonce = crypto.randomBytes(16).toString('hex'); adNonces.set(nonce, { uid: u.id, kind: b.kind, exp: now() + 600000 });
    return json(res, 200, { nonce, uid: u.id });
  }
  if (p === '/api/stub/reward') { // test stub: disabled in production unless ALLOW_STUB=1
    if (process.env.ALLOW_STUB !== '1') return json(res, 404, { error: 'nf' }); // client reports a (test) rewarded ad as watched. Real build: verify via AdMob SSV.
    if (limited('ad' + u.id, 12, 86400000)) return json(res, 429, { error: 'rate' });
    if (b.kind === 'premium') u.premiumUntil = Math.max(now(), u.premiumUntil || 0) + PREMIUM_MS;
    else if (b.kind === 'sticker') u.stickerCredits = (u.stickerCredits || 0) + 1;
    else return json(res, 400, { error: 'kind' });
    return done();
  }
  if (p === '/api/sticker/unlock') {
    const key = clean(b.key, 20);
    if (!EXTRA_STICKERS.includes(key)) return json(res, 400, { error: 'key' });
    u.stickers = u.stickers || [];
    if (u.stickers.includes(key)) return done();
    if (!(u.stickerCredits > 0)) return json(res, 403, { error: 'nocredit' });
    u.stickerCredits--; u.stickers.push(key); return done();
  }
  return json(res, 404, { error: 'nf' });
}

// ---------- static ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
let APK = null; try { APK = Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, 'apk.json'), 'utf8')).b64, 'base64'); } catch (e) {}
let ICONS = {}; try { ICONS = JSON.parse(fs.readFileSync(path.join(__dirname, 'icons.json'), 'utf8')); } catch (e) {}
const CSP = "default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; frame-src https://www.youtube.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
function secHeaders(req, res) {
  res.setHeader('Content-Security-Policy', CSP); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if ((req.headers['x-forwarded-proto'] || '') === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}
const srv = http.createServer(async (req, res) => {
  secHeaders(req, res);
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname === '/ar-cheriki.apk') { res.writeHead(302, { Location: 'https://github.com/ourly-app-aessaid/ourly/releases/latest/download/ar-cheriki.apk', 'Cache-Control': 'no-cache' }); return res.end(); }
    if (url.pathname === '/ar-cheriki-old.apk') { if (!APK) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Disposition': 'attachment; filename="AR-Cheriki.apk"', 'Content-Length': APK.length, 'Cache-Control': 'no-cache' }); return res.end(APK); }
    if (url.pathname === '/' && url.search) { res.writeHead(302, { Location: '/app' + url.search }); return res.end(); } // old invite / payment-return links
    const ik = url.pathname.slice(1); if (ICONS[ik]) { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' }); return res.end(Buffer.from(ICONS[ik], 'base64')); }
    let f = path.normalize(path.join(PUB, url.pathname === '/' || url.pathname === '/download' ? 'landing.html' : url.pathname === '/privacy' ? 'privacy.html' : url.pathname === '/delete-account' ? 'delete-account.html' : url.pathname === '/app' ? 'index.html' : url.pathname === '/admin' ? 'admin.html' : url.pathname));
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { error: 'server' }); }
});
ready.then(() => { pinOwner(); return srv.listen(PORT, () => console.log('Prototype on http://localhost:' + PORT + ' (storage: ' + store.kind + ')')); }, (e) => { console.error('storage init failed:', e.message); process.exit(1); });
