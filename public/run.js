// Split-screen endless runner for two. Both phones play the same seeded course; each half of the screen shows one runner.
// The farther score wins. Positions are relayed live (never stored); the result is recorded once both runs have ended.
const RN = { pHere: 0, hiT: 0, hereShown: false, round: -1, mode: 'lobby', seed: 1, startAt: 0, raf: 0, cv: null, sendAt: 0, me: null, pr: null, prs: null, lastT: 0, fx: [] };
const RUN_LANES = 3, RUN_ROW = 9, RUN_FIRST = 45;

function runRand(seed, row) { // small deterministic generator: same seed + row gives the same obstacles on both phones
  let a = (seed ^ Math.imul(row + 1, 2654435761)) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const RUN_CACHE = {}, RUN_FREE = {};
function runFree(seed, row) { // the open lane drifts by at most one lane per row, so every row can be reached with one swipe
  let a = RUN_FREE[seed]; if (!a) { RUN_FREE[seed] = a = [Math.floor(runRand(seed, -1)() * 3)]; if (Object.keys(RUN_FREE).length > 40) for (const k in RUN_FREE) if (+k !== seed) delete RUN_FREE[k]; }
  while (a.length <= row) { const i = a.length, x = runRand(seed, 100000 + i)(), p = a[i - 1]; let n = x < 0.34 ? p : x < 0.67 ? p - 1 : p + 1; if (n < 0) n = 1; if (n > 2) n = 1; a.push(n); }
  return a[row];
}
function runRow(seed, row) { // 0 none, 1 low hurdle (jump), 2 overhead bar (roll), 3 wall (change lane); the open lane is free or has a hurdle or bar
  const k = seed + ':' + row; if (RUN_CACHE[k]) return RUN_CACHE[k];
  const r = runRand(seed, row), o = [0, 0, 0], c = [0, 0, 0]; let free = -1;
  if (row >= 0 && r() < 0.55) {
    free = runFree(seed, row);
    for (let l = 0; l < 3; l++) { const x = r(); if (l !== free) o[l] = x < 0.15 ? 0 : x < 0.45 ? 1 : x < 0.7 ? 2 : 3; else o[l] = x < 0.25 ? 1 : x < 0.4 ? 2 : 0; }
    if (r() < 0.5) c[free] = 1;
  } else if (row >= 0 && r() < 0.55) c[Math.floor(r() * 3)] = 1;
  const v = { o, c, free }; if (Object.keys(RUN_CACHE).length > 3000) for (const x in RUN_CACHE) delete RUN_CACHE[x];
  return (RUN_CACHE[k] = v);
}
const runSpeed = (t) => 9 + Math.min(t * 0.11, 8);
const runZ = (row) => RUN_FIRST + row * RUN_ROW;

function runNew(seed, round) {
  return { seed, round, d: 0, t: 0, lane: 1, tl: 1, jy: 0, vy: 0, roll: 0, coins: 0, taken: {}, alive: true, sc: 0 };
}
const runScore = (m) => Math.floor(m.d) + m.coins * 10;

function runStep(m, dt) { // advance my runner; returns true if I crashed on this step
  m.t += dt; const prev = m.d; m.d += runSpeed(m.t) * dt;
  m.lane += Math.max(-1, Math.min(1, (m.tl - m.lane) * 14 * dt)); if (Math.abs(m.tl - m.lane) < 0.02) m.lane = m.tl;
  if (m.jy > 0 || m.vy > 0) { m.vy -= 26 * dt; m.jy += m.vy * dt; if (m.jy <= 0) { m.jy = 0; m.vy = 0; } }
  if (m.roll > 0) m.roll -= dt;
  const r0 = Math.ceil((prev - 0.9 - RUN_FIRST) / RUN_ROW), r1 = Math.floor((m.d + 0.9 - RUN_FIRST) / RUN_ROW);
  for (let row = Math.max(0, r0); row <= r1; row++) {
    const z = runZ(row); if (Math.abs(m.d - z) > 0.9) continue;
    const R = runRow(m.seed, row);
    for (let l = 0; l < 3; l++) {
      if (Math.abs(m.lane - l) > 0.55) continue;
      const k = row + ':' + l;
      if (R.c[l] && !m.taken[k]) { m.taken[k] = 1; m.coins++; runTone('coin'); }
      const ob = R.o[l];
      if ((ob === 1 && m.jy < 0.55) || (ob === 2 && m.roll <= 0) || ob === 3) return true;
    }
  }
  return false;
}

function runTone(k) {
  try {
    if (typeof tone !== 'function' || SFX.muted) return;
    if (k === 'jump') tone(320, 640, 0.14, 'square', 0.07);
    else if (k === 'coin') { tone(980, 1500, 0.08, 'triangle', 0.09); }
    else if (k === 'roll') tone(300, 120, 0.12, 'sawtooth', 0.05);
    else if (k === 'lane') tone(420, 380, 0.05, 'sine', 0.05);
    else if (k === 'crash') { tone(200, 40, 0.5, 'sawtooth', 0.13); if (typeof noise === 'function') noise(0.35, 0.25, 0); }
    else if (k === 'go') tone(660, 1320, 0.25, 'triangle', 0.12);
    else if (k === 'beep') tone(520, 520, 0.12, 'sine', 0.1);
  } catch (e) {}
}

function runRes() { const g = S && S.pair && S.pair.games.run; return g || null; }

function runBegin(g) { // a round was started by the server: get my runner ready, count down from the start time
  RN.round = g.round; RN.me = runNew(g.seed, g.round); RN.pr = null; RN.prs = null; RN.fx = [];
  RN.startAt = performance.now() + Math.max(0, g.startIn || 0); RN.mode = 'count'; RN.lastT = 0; RN.sendAt = 0; RN.beeped = -1;
  runLoopStart();
}

function runSync() { // called after each render: connect the saved game state with the local run
  const g = runRes(); if (!g || screen !== 'run') return;
  const me = S.pair.idx;
  if (g.round === RN.round) { if (RN.mode === 'play' || RN.mode === 'count') return; if (g.winner !== null && g.res[me] !== null) RN.mode = 'done'; else if (g.res[me] !== null) RN.mode = 'dead'; return; }
  if (g.round === 0) { RN.round = 0; RN.mode = 'lobby'; runLoopStart(); return; }
  if (g.res[me] === null && g.winner === null && g.age < 4000) runBegin(g);
  else { RN.round = g.round; RN.mode = g.winner !== null ? 'done' : 'lobby'; runLoopStart(); }
}

const runHere = () => performance.now() - RN.pHere < 9000 && RN.pHere > 0;
function runHi() { // presence ping: both players must be on this screen to start a live race
  if (!token) return; fetch('/api/run', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ hi: 1 }) }).then((x) => x.json()).then((j) => { if (j && j.here && !RN.pHere) RN.pHere = performance.now(); }).catch(() => {});
}
function runBye() { RN.hiT = 0; RN.pHere = 0; RN.hereShown = false; if (token) fetch('/api/run', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ bye: 1 }) }).catch(() => {}); }
function runPresence() { // called from the frame loop: ping every 3 s, refresh the lobby when the partner appears or leaves
  const t = performance.now(); if (t - RN.hiT > 3000) { RN.hiT = t; runHi(); }
  const h = runHere(); if (h !== RN.hereShown) { RN.hereShown = h; if (RN.mode === 'lobby' || RN.mode === 'done') render(); }
}

function runView() {
  const g = runRes(); const me = S.pair.idx; const m = RN.mode;
  const names = `${esc(S.me.name)} <b>${g.score[me]}</b> — <b>${g.score[1 - me]}</b> ${esc(S.partner.name)}`;
  let ov = '';
  if (m === 'lobby') ov = `<div class="rnbox"><h2>🏃 ${T('g_run')}</h2><p>${T('runHow')}</p><div class="rnsc">${names}</div>${runHere() ? `<button class="btn" data-a="runstart">${T('runGo')}</button>` : `<p>⏳ ${T('runWait')}</p><button class="btn" disabled style="opacity:.5">${T('runGo')}</button>`}</div>`;
  else if (m === 'dead' || m === 'done') {
    const mine = g.res[me], theirs = g.res[1 - me];
    const head = g.winner === null ? '💥 ' + T('runCrash') : g.winner === 'draw' ? '🤝 ' + T('draw') : g.winner === me ? '🏆 ' + T('win') : '😅 ' + T('lose');
    const wait = g.winner === null ? `<p>⏳ ${esc(S.partner.name)}…</p>` : '';
    ov = `<div class="rnbox"><h2>${head}</h2><p>${esc(S.me.name)}: <b>${mine === null ? '…' : mine}</b><br>${esc(S.partner.name)}: <b>${theirs === null ? '…' : theirs}</b></p><div class="rnsc">${names}</div>${wait}${g.winner !== null ? (runHere() ? `<button class="btn" data-a="runstart">${T('again')}</button>` : `<p>⏳ ${T('runWait')}</p>`) : ''}</div>`;
  }
  return `<div class="rnfull"><div id="rnhost"></div><div class="rntop"><button class="lib" data-a="runexit">🚪</button><button class="lib" data-a="sfxtoggle">${SFX.muted ? '🔇' : '🔊'}</button></div>${ov}</div>`;
}

function runAfterRender() {
  if (!RN.cv) {
    RN.cv = document.createElement('canvas'); RN.cv.id = 'rncv'; RN.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block';
    let sx = 0, sy = 0, fired = true, id = null;
    RN.cv.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; fired = false; id = e.pointerId; try { RN.cv.setPointerCapture(id); } catch (x) {} e.preventDefault(); });
    RN.cv.addEventListener('pointermove', (e) => {
      if (fired || e.pointerId !== id) return; const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < 26 && Math.abs(dy) < 26) return; fired = true;
      if (Math.abs(dx) > Math.abs(dy)) runMove(dx > 0 ? 1 : -1); else runMove(dy < 0 ? 'up' : 'down');
    });
    RN.cv.addEventListener('pointerup', (e) => { if (!fired) { fired = true; runMove('up'); } });
    window.addEventListener('keydown', (e) => {
      if (screen !== 'run') return; const k = e.key;
      if (k === 'ArrowLeft' || k === 'a') runMove(-1); else if (k === 'ArrowRight' || k === 'd') runMove(1);
      else if (k === 'ArrowUp' || k === 'w' || k === ' ') { runMove('up'); e.preventDefault(); } else if (k === 'ArrowDown' || k === 's') runMove('down');
    });
  }
  const h = document.getElementById('rnhost'); if (h && RN.cv.parentNode !== h) h.appendChild(RN.cv);
  runSync(); runLoopStart();
}

function runMove(a) {
  const m = RN.me; if (RN.mode !== 'play' || !m || !m.alive) return;
  if (a === -1 || a === 1) { const n = Math.max(0, Math.min(2, m.tl + a)); if (n !== m.tl) { m.tl = n; runTone('lane'); } }
  else if (a === 'up') { if (m.jy === 0) { m.vy = 8.6; m.jy = 0.001; m.roll = 0; runTone('jump'); } }
  else if (a === 'down') { if (m.jy > 0) m.vy = -14; m.roll = 0.6; runTone('roll'); }
}

function runLoopStart() { if (!RN.raf && screen === 'run') RN.raf = requestAnimationFrame(runFrame); }

function runSend(m, alive) {
  fetch('/api/run', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ r: m.round, d: m.d, l: m.lane, j: m.jy, o: m.roll > 0, a: alive, c: m.coins }) }).catch(() => {});
}

function runFrame(ts) {
  RN.raf = 0; if (screen !== 'run' || !RN.cv || !document.body.contains(RN.cv)) { if (screen === 'run') RN.raf = requestAnimationFrame(runFrame); return; }
  const dt = Math.min(0.05, RN.lastT ? (ts - RN.lastT) / 1000 : 0.016); RN.lastT = ts;
  runPresence();
  const m = RN.me;
  if (RN.mode === 'count') {
    const left = RN.startAt - performance.now(); const n = Math.ceil(left / 1000);
    if (n !== RN.beeped && n > 0 && n <= 3) { RN.beeped = n; runTone('beep'); }
    if (left <= 0) { RN.mode = 'play'; RN.lastT = ts; runTone('go'); }
  } else if (RN.mode === 'play' && m && m.alive) {
    if (runStep(m, dt)) {
      m.alive = false; m.sc = runScore(m); RN.mode = 'dead'; runTone('crash'); if (navigator.vibrate) navigator.vibrate(180);
      RN.fx.push({ t: performance.now() });
      runSend(m, false);
      api('/game', { game: 'run', do: 'over', round: m.round, sc: m.sc });
    } else if (ts - RN.sendAt > 110) { RN.sendAt = ts; runSend(m, true); }
  }
  runDraw(ts);
  RN.raf = requestAnimationFrame(runFrame);
}

function runRecv(p) { // partner position packet
  if (p.hi) { const was = runHere(); RN.pHere = performance.now(); if (screen !== 'run' && typeof toast === 'function' && !was) toast('🏃 ' + (p.name || '') + ' — ' + T('runInvite')); return; }
  if (p.bye) { RN.pHere = 0; return; }
  RN.pHere = performance.now();
  const g = runRes(); if (!g || p.r !== g.round) return;
  const now = performance.now(), prev = RN.prs;
  let v = prev && now > prev.t ? (p.d - prev.d) / ((now - prev.t) / 1000) : 10; if (!(v > 0 && v < 30)) v = prev ? prev.v : 10;
  RN.prs = { d: p.d, l: p.l, j: p.j, o: p.o, a: p.a, c: p.c, t: now, v, lane: prev ? prev.lane : p.l };
}

// ---------- drawing ----------
function runDraw(ts) {
  const cv = RN.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(200, cv.clientWidth), H = Math.max(200, cv.clientHeight);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = runRes(); if (!g) return;
  const m = RN.me, hw = W / 2, seed = m ? m.seed : g.seed || 1;
  // partner state, smoothed and extrapolated between packets
  let P = null;
  if (RN.prs) { const s = RN.prs, age = Math.min(0.6, (performance.now() - s.t) / 1000); s.lane += (s.l - s.lane) * 0.35; P = { d: s.d + (s.a ? s.v * age : 0), lane: s.lane, jy: s.j, roll: s.o ? 1 : 0, alive: !!s.a, coins: s.c }; }
  const myme = m && RN.mode !== 'lobby' ? { d: m.d, lane: m.lane, jy: m.jy, roll: m.roll, alive: m.alive, coins: m.coins } : { d: (ts / 1000) * 6, lane: 1, jy: 0, roll: 0, alive: true, coins: 0, idle: true };
  const pd = P || { d: (ts / 1000) * 6, lane: 1, jy: 0, roll: 0, alive: true, coins: 0, idle: true };
  runHalf(c, 0, hw, H, seed, myme, S.me.name, avHtml(S.me.avatar, S.me.gender), true, ts);
  runHalf(c, hw, hw, H, seed, pd, S.partner.name, avHtml(S.partner.avatar, S.partner.gender), false, ts);
  c.fillStyle = '#fff'; c.fillRect(hw - 1.5, 0, 3, H);
  if (RN.mode === 'count') {
    const left = Math.max(0, RN.startAt - performance.now()), n = Math.ceil(left / 1000);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold ' + Math.round(W * 0.28) + 'px sans-serif'; c.fillText(n > 3 ? '3' : String(Math.max(1, n)), W / 2, H * 0.5);
    c.font = 'bold ' + Math.round(W * 0.05) + 'px sans-serif'; c.fillText('👆 ' + T('runSwipe'), W / 2, H * 0.62);
  }
}

function runHalf(c, x0, w, H, seed, st, name, av, mine, ts) {
  const hz = H * 0.24, py = H * 0.80, lw = w * 0.30, cx = x0 + w / 2;
  const sc = (rz) => 1 / (1 + Math.max(-4, rz) * 0.05);
  const Y = (s) => hz + (py - hz) * s, X = (l, s) => cx + (l - 1) * lw * s;
  c.save(); c.beginPath(); c.rect(x0, 0, w, H); c.clip();
  const sky = c.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, mine ? '#ff9ec0' : '#8ab6ff'); sky.addColorStop(1, '#ffe7c2'); c.fillStyle = sky; c.fillRect(x0, 0, w, hz + 1);
  c.fillStyle = '#58b368'; c.fillRect(x0, hz, w, H - hz);
  // road
  const sNear = sc(-4), sFar = 0.002;
  c.fillStyle = '#4a4458'; c.beginPath(); c.moveTo(X(-0.5, sFar), Y(sFar)); c.lineTo(X(2.5, sFar), Y(sFar)); c.lineTo(X(2.5, sNear), Y(sNear)); c.lineTo(X(-0.5, sNear), Y(sNear)); c.closePath(); c.fill();
  // moving stripes
  const step = 4, d0 = Math.floor(st.d / step) * step;
  for (let z = d0 + 150; z >= d0 - 4; z -= step) {
    const s1 = sc(z - st.d), s2 = sc(z + step * 0.5 - st.d), alt = ((z / step) | 0) % 2 === 0;
    c.fillStyle = alt ? '#6b6480' : '#4a4458'; c.beginPath(); c.moveTo(X(-0.5, s1), Y(s1)); c.lineTo(X(2.5, s1), Y(s1)); c.lineTo(X(2.5, s2), Y(s2)); c.lineTo(X(-0.5, s2), Y(s2)); c.closePath(); c.fill();
    const top = Y(s2), hh = Math.max(1, Y(s1) - Y(s2));
    if (alt) { c.fillStyle = '#ffd54f'; for (const l of [0.5, 1.5]) { const wd = 0.03 * lw * s1; c.fillRect(X(l, s1) - wd, top, wd * 2, hh); } }
    c.fillStyle = alt ? '#e94b6a' : '#fff'; const k1 = X(-0.5, s1), k2 = X(2.5, s1); const kw = lw * s1 * 0.12; c.fillRect(k1 - kw, top, kw, hh); c.fillRect(k2, top, kw, hh);
  }
  // objects, far to near
  const rMax = Math.floor((st.d + 150 - RUN_FIRST) / RUN_ROW), rMin = Math.ceil((st.d - 4 - RUN_FIRST) / RUN_ROW);
  const taken = mine && RN.me ? RN.me.taken : {};
  const drawPlayer = () => runPlayer(c, st, X, Y, sc, lw, av, name, ts);
  let playerDone = false;
  for (let row = rMax; row >= Math.max(0, rMin); row--) {
    const rz = runZ(row) - st.d; if (rz > 115) continue;
    if (!playerDone && rz < 0) { drawPlayer(); playerDone = true; }
    const R = runRow(seed, row), s = sc(rz);
    for (let l = 0; l < 3; l++) {
      const x = X(l, s), y = Y(s), u = lw * s;
      if (R.o[l] === 1) { c.fillStyle = '#ff9f1c'; c.fillRect(x - u * 0.4, y - u * 0.3, u * 0.8, u * 0.3); c.fillStyle = '#fff'; c.fillRect(x - u * 0.4, y - u * 0.18, u * 0.8, u * 0.06); }
      else if (R.o[l] === 2) { c.fillStyle = '#555'; c.fillRect(x - u * 0.42, y - u * 1.15, u * 0.08, u * 1.15); c.fillRect(x + u * 0.34, y - u * 1.15, u * 0.08, u * 1.15); c.fillStyle = '#e63946'; c.fillRect(x - u * 0.45, y - u * 1.2, u * 0.9, u * 0.35); c.fillStyle = '#fff'; c.fillRect(x - u * 0.3, y - u * 1.12, u * 0.15, u * 0.2); c.fillRect(x + u * 0.05, y - u * 1.12, u * 0.15, u * 0.2); }
      else if (R.o[l] === 3) { c.fillStyle = '#3d5a80'; c.fillRect(x - u * 0.42, y - u * 1.5, u * 0.84, u * 1.5); c.fillStyle = '#98c1d9'; c.fillRect(x - u * 0.3, y - u * 1.25, u * 0.6, u * 0.4); c.fillStyle = '#ee6c4d'; c.fillRect(x - u * 0.42, y - u * 0.3, u * 0.84, u * 0.1); }
      if (R.c[l] && !taken[row + ':' + l] && !(!mine && false)) { c.fillStyle = '#ffd54f'; c.strokeStyle = '#b8860b'; c.lineWidth = Math.max(1, u * 0.03); c.beginPath(); c.arc(x, y - u * 0.45, u * 0.13, 0, 7); c.fill(); c.stroke(); }
    }
  }
  if (!playerDone) drawPlayer();
  // header
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x0, 0, w, 54); c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = 'bold ' + Math.max(12, Math.round(w * 0.075)) + 'px sans-serif'; c.fillText(String(name).slice(0, 12), cx, 22);
  const scr = Math.floor(st.d) + st.coins * 10; c.font = Math.max(11, Math.round(w * 0.065)) + 'px sans-serif'; c.fillText(st.idle ? '' : scr + '  🪙' + st.coins, cx, 44);
  if (!st.alive) { c.fillStyle = 'rgba(30,0,40,.45)'; c.fillRect(x0, 54, w, H); c.font = Math.round(w * 0.3) + 'px sans-serif'; c.fillText('💥', cx, H * 0.55); }
  else if (!mine && st.idle) { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = 'bold ' + Math.round(w * 0.07) + 'px sans-serif'; c.fillText('⏳ …', cx, H * 0.55); }
  c.restore();
}

function runPlayer(c, st, X, Y, sc, lw, av, name, ts) {
  const s = 1, x = X(st.lane, s), y = Y(s), u = lw;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y, u * 0.3 * (1 - Math.min(0.5, st.jy * 0.3)), u * 0.08, 0, 0, 7); c.fill();
  const lift = st.jy * u * 0.55, size = u * 0.78, bob = st.jy === 0 && !st.roll ? Math.sin(ts / 70) * u * 0.03 : 0;
  c.save(); c.translate(x, y - lift - bob); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (st.roll > 0) { c.scale(1.1, 0.55); c.translate(0, u * 0.18); }
  c.font = Math.round(size) + 'px sans-serif'; c.fillText(av, 0, -u * 0.05); c.restore();
                                                                                                                                                      }
