// Starts the server on a temp dir and exercises pairing + every game. Run: npm test
const { spawn } = require('child_process'); const os = require('os'); const fs = require('fs'); const path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ourly-')); const port = 3900 + Math.floor(Math.random() * 90);
const srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: port, DATA_DIR: dir, RESET_STUB: '1' }, stdio: 'ignore' });
const base = `http://localhost:${port}/api`; let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const call = async (tok, p, b) => (await fetch(base + p, { method: b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: b ? JSON.stringify(b) : undefined })).json();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await sleep(700);
  const reg = async (name, gender) => (await (await fetch(base + '/register', { method: 'POST', body: JSON.stringify({ name, gender, lang: 'ar', tz: 'Africa/Casablanca', email: name.toLowerCase() + '@test.example', password: 'password123' }) })).json()).token;
  const A = await reg('A', 'm'), B = await reg('B', 'f'), C = await reg('C', 'm');
  // auth
  const reg2 = await (await fetch(base + '/register', { method: 'POST', body: JSON.stringify({ name: 'X', email: 'a@test.example', password: 'password123' }) })).json();
  ok(reg2.error === 'email_taken', 'duplicate email rejected');
  ok((await (await fetch(base + '/register', { method: 'POST', body: JSON.stringify({ name: 'X', email: 'x@test.example', password: 'short' }) })).json()).error === 'password_short', 'short password rejected');
  const lg = async (pw) => (await fetch(base + '/login', { method: 'POST', body: JSON.stringify({ email: 'A@Test.example', password: pw }) })).json();
  ok((await lg('wrongpass1')).error === 'bad_login', 'wrong password rejected');
  const dev2 = (await lg('password123')).token; ok(dev2 && dev2 !== A, 'login from a second device gives a new session');
  ok((await call(dev2, '/state')).me.name === 'A', 'second device sees same account');
  await call(dev2, '/logout', {}); ok((await call(dev2, '/state')).error === 'auth', 'logout kills only that session'); ok((await call(A, '/state')).me, 'other session still valid');
  const sa = await call(A, '/state'), sb = await call(B, '/state');
  ok(sa.me.code && sa.me.code !== sb.me.code, 'unique private codes');
  ok((await call(A, '/request', { code: 'ZZZZ-ZZZZ' })).error === 'not_found', 'wrong code rejected');
  await call(A, '/request', { code: sb.me.code, type: 'couple' });
  ok((await call(B, '/state')).incoming.name === 'A', 'partner sees request');
  ok((await call(C, '/request', { code: sb.me.code })).ok, 'third person can request, but...');
  ok((await call(B, '/accept', {})).state.pair, 'accept creates pair'); // B accepts latest incoming (C or A)
  const stB = await call(B, '/state'); const stA = await call(A, '/state'); const stC = await call(C, '/state');
  ok(stB.pair && stB.partner.name !== undefined, 'pair exists');
  const first = stA.pair ? A : C; const second = first === A ? C : A; const P = first;
  ok(!(await call(second, '/state')).pair, 'pair is exactly two people; other stays unpaired');
  const pb = await call(B, '/state'); const idxB = pb.pair.idx; const Pi = P === A ? 'A' : 'C';
  // xo
  const turnTok = idxB === 0 ? B : P; const other = turnTok === B ? P : B;
  ok((await call(other, '/game', { game: 'xo', i: 0 })).error, 'xo out-of-turn rejected');
  ok((await call(turnTok, '/game', { game: 'xo', i: 0 })).ok, 'xo move');
  // rps
  await call(A === P ? A : C, '/game', { game: 'rps', c: 0 });
  let r = await call(B, '/game', { game: 'rps', c: 1 });
  ok(r.state.pair.games.rps.choices[0] === null, 'rps hidden before reveal');
  await sleep(2200); r = await call(B, '/state');
  ok(r.pair.games.rps.done && r.pair.games.rps.score[idxB] === 1, 'rps reveals after 2s, paper beats rock');
  // c4, memory, word, quiz, draw, daily, send
  ok((await call(turnTok, '/game', { game: 'c4', col: 3 })).ok, 'connect4 move');
  ok((await call(turnTok, '/game', { game: 'memory', i: 0 })).ok, 'memory flip');
  const ws = (await call(B, '/state')).pair.games.word; const setter = ws.setter === idxB ? B : P;
  ok((await call(setter, '/game', { game: 'word', do: 'set', word: 'حُبّ' })).ok, 'word set (arabic, diacritics normalised)');
  ok((await call(B, '/game', { game: 'draw', c: '#ff7a8a', w: 5, pts: [0.1, 0.1, 0.5, 0.5] })).ok, 'draw stroke');
  const qs = (await call(B, '/state')).pair.games.quiz.qs;
  ok((await call(B, '/game', { game: 'quiz', q: qs[0], self: 1, guess: 2 })).ok, 'quiz answer');
  ok((await call(B, '/daily', { text: 'hi' })).ok, 'daily answer');
  let d = (await call(P, '/state')).pair.daily; ok(d.answered && d.theirs === null, 'daily hidden until both answer');
  await call(P, '/daily', { text: 'yo' }); d = (await call(P, '/state')).pair.daily; ok(d.both && d.theirs === 'hi', 'daily revealed to both');
  ok((await call(B, '/send', { kind: 'miss', key: '0' })).ok, 'miss-you sent');
  ok((await call(B, '/send', { kind: 'sticker', key: 'star' })).error === 'locked', 'extra sticker locked');
  ok((await call(B, '/sticker/unlock', { key: 'star' })).error === 'nocredit', 'unlock needs ad credit');
  await call(B, '/stub/reward', { kind: 'sticker' });
  await call(B, '/sticker/unlock', { key: 'star' });
  ok((await call(B, '/send', { kind: 'sticker', key: 'star' })).ok, 'ad credit unlocks ONE sticker');
  ok((await call(B, '/send', { kind: 'sticker', key: 'fire' })).error === 'locked', 'other stickers stay locked');
  // coins, mock payment, gifts, rewards
  let st = await call(B, '/state'); ok(st.me.coins === 10, 'new user has 10 welcome coins');
  ok((await call(B, '/send', { kind: 'gift', key: 'ring' })).error === 'coins', 'gift refused without coins');
  const o = await call(B, '/pay/create', { pack: 'p30' });
  ok((await call(B, '/pay/confirm', { orderId: o.orderId })).error === 'not_paid', 'coins NOT credited without provider confirmation');
  ok((await call(B, '/pay/confirm', { orderId: o.orderId, approve: true })).state.me.coins === 40, 'mock payment credits 30 coins');
  ok((await call(B, '/pay/confirm', { orderId: o.orderId, approve: true })).error, 'order cannot be confirmed twice');
  ok((await call(P, '/pay/confirm', { orderId: o.orderId, approve: true })).error, 'other user cannot confirm my order');
  let g; for (let i = 0; i < 5; i++) g = await call(B, '/send', { kind: 'gift', key: 'heart' });
  st = await call(B, '/state'); ok(st.me.coins === 25 && st.me.gifts === 5 && st.me.freeGifts === 1, '5 paid gifts: coins deducted, free gift credit earned');
  ok(g.giftNote === 'freegift', 'client told about free gift');
  ok((await call(B, '/send', { kind: 'gift', key: 'ring', free: true })).error, 'free credit cannot cover a 40-coin gift');
  ok((await call(B, '/send', { kind: 'gift', key: 'rose', free: true })).ok && (await call(B, '/state')).me.freeGifts === 0, 'free gift credit used');
  ok((await call(B, '/state')).pair.completeness > 0, 'completeness > 0');
  // password reset (stub) + persistence across restart
  const rr = await (await fetch(base + '/reset/request', { method: 'POST', body: JSON.stringify({ email: 'a@test.example' }) })).json();
  ok(/^\d{6}$/.test(rr.stubCode), 'reset stub returns code (demo mode)');
  ok((await (await fetch(base + '/reset/confirm', { method: 'POST', body: JSON.stringify({ email: 'a@test.example', code: '000000', password: 'newpassword1' }) })).json()).error === 'invalid_code', 'bad reset code rejected');
  ok((await (await fetch(base + '/reset/confirm', { method: 'POST', body: JSON.stringify({ email: 'a@test.example', code: rr.stubCode, password: 'newpassword1' }) })).json()).ok, 'reset works');
  ok((await call(A, '/state')).error === 'auth', 'reset signs out old sessions');
  const coinsBefore = (await call(B, '/state')).me.coins;
  srv.kill(); await sleep(500);
  const srv3 = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: port, DATA_DIR: dir }, stdio: 'ignore' }); await sleep(900);
  const again = await (await fetch(base + '/login', { method: 'POST', body: JSON.stringify({ email: 'b@test.example', password: 'password123' }) })).json();
  const stAgain = await call(again.token, '/state'); ok(stAgain.me.coins === coinsBefore && stAgain.pair, 'data (coins, pair) survives server restart');
  srv3.kill(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); srv.kill(); process.exit(1); });
