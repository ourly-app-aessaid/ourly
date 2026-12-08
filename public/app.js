'use strict';
let S = null, tab = 'home', screen = null, token = localStorage.token || '';
const _qc = new URLSearchParams(location.search).get('code'); if (_qc) { sessionStorage.invcode = _qc.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12); history.replaceState(null, '', location.pathname); }
const avHtml = (v, g) => (v || (g === 'f' ? '👩' : '👨'));
let lang = localStorage.lang || 'ar', gender = 'm', relation = 'couple', modal = null, errMsg = '';
let quiz = { self: null }, draw = { color: '#ff7a8a', w: 5, cur: null }, adLeft = 0, timers = {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = () => (S ? S.me.lang : lang);
const T = (k) => (STR[L()][k] ?? STR.en[k] ?? k);
const pick = (o) => o[L()] || o.en;
const locale = () => ({ ar: 'ar-u-nu-latn', en: 'en', fr: 'fr' }[L()]);
const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

async function api(p, body) {
  try {
    const r = await fetch('/api' + p, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json();
    if (r.status === 401) { localStorage.removeItem('token'); token = ''; S = null; render(); return { error: 'auth' }; }
    if (j.state) { S = j.state; notifyNew(); render(); }
    return j;
  } catch (e) { return { error: 'net' }; }
}
async function refresh() { const j = await api('/state'); if (!j.error) { S = j; notifyNew(); render(); } }
function connect() {
  if (!token || window.es) return;
  window.es = new EventSource('/api/events?token=' + token);
  window.es.addEventListener('state', refresh);
  window.es.addEventListener('chat', (e) => { try { chatEvt(JSON.parse(e.data)); } catch (x) {} });
  window.es.addEventListener('typing', chTyping);
  window.es.addEventListener('music', (e) => { try { muApply(JSON.parse(e.data)); } catch (x) {} });
  window.es.addEventListener('gamewait', () => { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); });
  window.es.addEventListener('here', (e) => { try { toast('👋 ' + STR[lang].here.replace('{n}', JSON.parse(e.data).name)); } catch (x) {} });
  window.es.addEventListener('run', (e) => { try { runRecv(JSON.parse(e.data)); } catch (x) {} });
  window.es.addEventListener('live', (e) => { try { liveRecv(JSON.parse(e.data)); } catch (x) {} });
  window.es.onopen = refresh;
  window.es.onerror = () => { try { window.es.close(); } catch (e) {} window.es = null; setTimeout(connect, 2000); };
}
// Fallback for throttled/backgrounded phones: poll a tiny change counter every 3 s while visible, and resync on return.
let lastV = -1;
async function pollVer() {
  if (!token || !S || document.hidden) return;
  try { const r = await fetch('/api/ver', { headers: { Authorization: 'Bearer ' + token } }); if (r.status === 401) return refresh(); const j = await r.json(); if (j.v !== lastV) { const first = lastV === -1; lastV = j.v; if (!first) refresh(); } } catch (e) {}
}
setInterval(pollVer, 3000);
function resync() { if (!token) return; if (window.es) { try { window.es.close(); } catch (e) {} window.es = null; } connect(); refresh(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) resync(); });
window.addEventListener('online', resync); window.addEventListener('focus', resync);
let lastItem = localStorage.lastItem || '';
function notifyNew() {
  if (!S || !S.pair) return;
  const inb = S.pair.inbox; const m = inb[inb.length - 1];
  const g = [...inb].reverse().find((x) => !x.mine && x.kind === 'gift' && !x.opened);
  if (g && !modal && localStorage.giftLater !== g.id) modal = { type: 'gift', id: g.id, key: g.key };
  if (m && !m.mine && m.id !== lastItem) {
    if (lastItem) { toast(itemText(m)); if (navigator.vibrate) navigator.vibrate(m.kind === 'tap' ? [80, 60, 80] : 60); window.pulseHome = true; }
    lastItem = m.id; localStorage.lastItem = m.id;
  }
}
// ----- game music: YouTube embedded player (nothing downloaded or hosted) -----
const TRACKS = [["NkjtrJzip-o", "Amr Diab Tamally Maak عمرودياب تملي معـاك"], ["OELuR5M3qHk", "Chaabi Watra Nayda Ambiance Wa3ra | الوترة شعبي واعــرا د..."], ["E3ksRWzQt1s", "Abdellah daoudi - Aamer lhoub maghelbni  - شعبي مغربي"], ["P9SPVfZ3vNk", "عبد الله الداودي قالو ليا غير نساها"], ["WCo_kpuEVf0", "Samedi Soir"], ["TyjQQ8-L6dE", "حبك جابني بالليل"], ["HIC3U3lw-0g", "سعيد ولد الحوات Said Oueld El Houate  نوضي تشربي 2022"], ["bs8O0azs-ZQ", "Mansit Chajra - Abdellah DAOUDI (New Single 2015)"], ["FirJe3W2Lf8", "Amr Diab - Qusad Einy | Lyrics Video | عمرو دياب - قصاد عيني"], ["QVEhSnID6QQ", "الستاتي – الطوموبيل اللي ركبتي فيها | Stati - Tomobil Li..."], ["akzd2PcNdrg", "حبيبة بابا رشا | كتاكيت بيبي"], ["pbDZCR6vIbs", "Histoire Kdima"], ["iTXpHU0m7S4", "Cheb akil   NTA OMRI"], ["BFfRBvwRXOw", "Mazel mazel"], ["On_5gNULzIk", "Diroulha El aakal"], ["i1O1FfoLaZo", "Jak Elmarsoul"], ["MUWpcwa-OGk", "Bdit Ntwahchah"], ["YBETWFkzTtM", "Bilel Tacchini - Choufou L’amour Madar Fiya Live 2023 (Cover Amine Bab"], ["vqnonGlSe1w", "Cheb Faycal - Galbek houa lbanka"], ["iCrXYJzIXDg", "Khatira Khatira"], ["XQg7H8Vrc1E", "Malki Haka Weliti"], ["qDCfbPkpV2E", "HICHEM TGV 2024 | FATOU LIYAM | Hani Mirigé & Houssem Magic (SON ORIGI"], ["et50gZV5xGI", "Khlass nwite"], ["pQglcUK-644", "Kader Japonais - Nti Sbabi نتي سبابي (Official Music Video)"], ["10HUuDzoers", "Cheb Bilal - Romantique (Official Music Video)"], ["fpEHMEp34VI", "Al 3ichq Al Mamnou3"], ["0jJHV0a1o2o", "El Milieu"], ["iDyrm1kwf1E", "Smaat Biha"], ["cqOyvhsk99g", "Abdou Gambetta ft Raouf Samourai -Hala Rani Fiha زهري وين بيها ( MUSIC"], ["8wwXFG_OJ78", "Cheb Momo 2023 - Dikrayat ❤️ - ❤️ذكريات ( Exclusive Video ) Avec Pachi"], ["pGTPAaSVrv8", "Galbi Khasah Molah"], ["-PHZNG3hZGY", "Cheb MoMo 2022 - Roho Gouloulha  / واقيلا عشق جديد ( Exclusive Video )"], ["0GM7TgENhjc", "El Khobz Ou Lma"], ["9woRPqcS63c", "C'est toi que jaime"], ["5SrfxYPfRf4", "Cheb Akil - Wech Teswa Denia Bla Bik / الشاب عقيل - واش تسوى الدنيا بل"], ["uMFRGDj5dsY", "chab akil n9sam b allah 2013"], ["JMU81zW7Jqk", "Samira l'Oranaise ft Dj Souhil - Une Semaine Après"], ["Nsid_I9MnTs", "Mabkach Hssab Bini W Binek"]];
const MU = { i: 0, p: null, ready: false, playing: false, paused: localStorage.musicPaused === '1', list: false, bad: {}, api: false };
const inGameScreen = () => !!screen && screen !== 'daily';
function muLoad() {
  if (MU.api || !(S && S.me && S.me.music)) return; MU.api = true;
  let box = document.getElementById('ytbox'); if (!box) { box = document.createElement('div'); box.id = 'ytbox'; box.innerHTML = '<div id="ytp"></div>'; document.body.appendChild(box); }
  window.onYouTubeIframeAPIReady = () => { MU.p = new YT.Player('ytp', { width: 200, height: 200, videoId: TRACKS[MU.i][0], playerVars: { playsinline: 1, controls: 0, rel: 0, origin: location.origin }, events: { onReady: () => { MU.ready = true; muSync(); }, onStateChange: (e) => { MU.playing = e.data === 1; if (e.data === 0) muNext(1); muBar(); }, onError: (e) => { MU.err = e.data; MU.bad[MU.i] = 1; if (Object.keys(MU.bad).length < TRACKS.length) muNext(1); muBar(); } } }); };
  const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true; document.head.appendChild(sc);
}
function muNext(d) { for (let k = 0; k < TRACKS.length; k++) { MU.i = (MU.i + d + TRACKS.length) % TRACKS.length; if (!MU.bad[MU.i]) break; } if (MU.ready) { MU.p.loadVideoById(TRACKS[MU.i][0]); if (MU.paused || !inGameScreen()) MU.p.pauseVideo(); } muBar(); }
function muSync() {
  if (!(S && S.me && S.me.music)) return;
  if (!inGameScreen()) { if (MU.ready && MU.playing) MU.p.pauseVideo(); return; }
  muLoad(); muPull(); if (!MU.ready) return;
  try { SFX.muted ? MU.p.mute() : MU.p.unMute(); } catch (e) {}
  if (!MU.paused && !MU.playing) { try { MU.p.playVideo(); } catch (e) {} }
}
// shared playback: user actions are sent to the server, the partner's player follows (small delay, usually 1-3 s)
function muShare() { if (!(S && S.me && S.me.music)) return; let pos = 0; try { pos = MU.ready ? MU.p.getCurrentTime() : 0; } catch (e) {} api('/music/set', { i: MU.i, playing: !MU.paused, pos }).catch(() => {}); }
function muApply(m) {
  if (!m || !(S && S.me && S.me.music)) return; MU.i = Math.min(m.i, TRACKS.length - 1); MU.paused = !m.playing; localStorage.musicPaused = MU.paused ? '1' : '0';
  if (MU.ready) { try { const id = TRACKS[MU.i][0]; const cur = MU.p.getVideoData && MU.p.getVideoData().video_id;
    if (cur !== id) MU.p.loadVideoById(id, m.pos || 0); else if (Math.abs(MU.p.getCurrentTime() - (m.pos || 0)) > 3) MU.p.seekTo(m.pos || 0, true);
    if (MU.paused || !inGameScreen()) MU.p.pauseVideo(); else MU.p.playVideo(); } catch (e) {} }
  muBar();
}
function muPull() { if (!(S && S.me && S.me.music) || Date.now() - (MU.pulled || 0) < 15000) return; MU.pulled = Date.now(); api('/music/get').then((r) => { if (r && r.m) muApply(r.m); }).catch(() => {}); }
function muBar() { const b = document.getElementById('mbar'); if (b) b.outerHTML = musicBar(); }
function musicBar() {
  if (!(S && S.me && S.me.music)) return '';
  const t = TRACKS[MU.i][1];
  return `<div class="mbar" id="mbar"><button data-a="muprev" aria-label="prev">⏮</button><button data-a="mutoggle" aria-label="play/pause">${MU.playing && !MU.paused ? '⏸' : '▶️'}</button><button data-a="munext" aria-label="next">⏭</button><button data-a="muback" aria-label="back 10 seconds" class="sk">−10</button><button data-a="mufwd" aria-label="forward 10 seconds" class="sk">+10</button><span class="mt" data-a="mulist">🎵 ${MU.i + 1}/${TRACKS.length} ${esc(t)}</span><button data-a="sfxtoggle" aria-label="mute">${SFX.muted ? '🔇' : '🔊'}</button>${MU.list ? `<div class="mlist">${TRACKS.map((x, k) => `<button data-a="mupick" data-v="${k}" class="${k === MU.i ? 'on' : ''}">${k + 1}. ${esc(x[1])}${MU.bad[k] ? ' ⚠️' : ''}</button>`).join('')}</div>` : ''}</div>`;
}
// ----- synthesized sounds (WebAudio, no assets) -----
const SFX = { ctx: null, muted: localStorage.mute === '1' };
function sfxCtx() { if (!SFX.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { SFX.ctx = new C(); } catch (e) { return null; } } if (SFX.ctx.state === 'suspended') SFX.ctx.resume(); return SFX.ctx; }
function tone(f0, f1, dur, type, vol, at) { const c = sfxCtx(); if (!c || SFX.muted) return; const t = c.currentTime + (at || 0); const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02); SFX.n = (SFX.n || 0) + 1; }
function noise(dur, vol, at, hp) { const c = sfxCtx(); if (!c || SFX.muted) return; const t = c.currentTime + (at || 0), n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp || 1500; g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); SFX.n = (SFX.n || 0) + 1; }
function sfx(k) {
  if (SFX.muted) return;
  if (k === 'roll') { for (let i = 0; i < 7; i++) { noise(0.05, 0.22, i * 0.075, 900 + (i % 3) * 500); tone(180 + (i % 2) * 60, 120, 0.05, 'triangle', 0.12, i * 0.075); } }
  else if (k === 'step') { tone(520, 330, 0.07, 'triangle', 0.18); }
  else if (k === 'cap') { tone(300, 70, 0.28, 'sawtooth', 0.2); noise(0.18, 0.25, 0, 500); }
  else if (k === 'win') { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'square', 0.12, i * 0.14)); }
  else if (k === 'pop') { tone(700, 1250, 0.09, 'sine', 0.22); tone(1250, 1250, 0.08, 'sine', 0.12, 0.09); }
}
document.addEventListener('pointerdown', () => { sfxCtx(); if (inGameScreen() && !MU.paused && MU.ready && !MU.playing) { try { MU.p.playVideo(); } catch (e) {} } });
function toast(t) { sfx('pop'); if (window.AndroidApp) try { AndroidApp.vibrate(40); } catch (e) {} const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(timers.toast); timers.toast = setTimeout(() => el.classList.remove('on'), 3200); }

// ----- wording helpers -----
function partnerTerm() { return TERM(L(), S.partner.gender, S.pair.type); }
function ctxFor(toMe) { // who receives
  const recvF = (toMe ? S.me.gender : S.partner.gender) === 'f';
  const sendF = (toMe ? S.partner.gender : S.me.gender) === 'f';
  return { term: TERM(L(), toMe ? S.me.gender : S.partner.gender, S.pair.type), f: recvF, from: sendF };
}
function itemText(m) {
  if (m.kind === 'gift' && !m.mine && !m.opened) return '🎁 ' + T('giftRecv');
  const c = ctxFor(!m.mine);
  if (m.kind === 'miss') return MISS[L()][m.key](c);
  if (m.kind === 'dua') { const d = DUAS[m.key]; return d.ar(c); }
  if (m.kind === 'priv') { const f = (PRIV[L()] || PRIV.en)[m.key[0]]; return f && f[+m.key.slice(1)] ? f[+m.key.slice(1)](c) : '💌'; }
  if (m.kind === 'tap') return '💗 ' + (m.mine ? T('thinkingSent') : S.partner.name + ' ' + T('thinkingGot'));
  if (m.kind === 'gift') return (STICKERS[m.key] || '🎁') + ' ' + (GIFT_NAMES[L()][m.key] || '') + (m.mine ? '' : ' · ' + S.partner.name);
  return STICKERS[m.key] || '❤️';
}
function fmtTime(tz) { try { return new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', timeZone: tz, hour12: false }).format(new Date()); } catch (e) { return '--:--'; } }
function fmtDay(tz) { try { return new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: tz }).format(new Date()); } catch (e) { return ''; } }
function ago(ts) {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000)); const rf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  if (s < 60) return rf.format(-s, 'second'); if (s < 3600) return rf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rf.format(-Math.round(s / 3600), 'hour'); return rf.format(-Math.round(s / 86400), 'day');
}
const PAY_UI = false; // real-money purchase UI hidden everywhere (code and data kept). Set true to re-enable PayPal buttons.
const isPremium = () => S.me.premiumUntil > Date.now() || S.me.subUntil > Date.now();
const isSub = () => S.me.subUntil > Date.now();
const isBonus = () => S.me.bonusUntil > Date.now();
const canUse = (id) => FREE_STICKERS.includes(id) || (S.me.stickers || []).includes(id) || (isSub() && EXTRA_STICKERS.includes(id));

// ----- render -----
function render() {
  const keep = {}; let focusId = null, sel = null;
  document.querySelectorAll('#app input,#app textarea').forEach((e) => { if (e.id) keep[e.id] = e.value; });
  const ae = document.activeElement; if (ae && ae.id) { focusId = ae.id; sel = [ae.selectionStart, ae.selectionEnd]; }
  document.documentElement.lang = L(); document.documentElement.dir = L() === 'ar' ? 'rtl' : 'ltr';
  if (screen === 'draw' && S && S.pair && $('#cv')) { redrawCanvas(); return; }
  const app = $('#app');
  app.innerHTML = !token || !S ? viewOnboard() : !S.pair ? viewPairing() : viewMain();
  for (const id in keep) { const e = document.getElementById(id); if (e && !e.dataset.nokeep) e.value = keep[id]; }
  if (focusId) { const e = document.getElementById(focusId); if (e) { e.focus(); try { e.setSelectionRange(...sel); } catch (x) {} } }
  if (screen === 'draw') setupCanvas();
  if (screen === 'run' && S && S.pair) runAfterRender();
  muSync(); nativeSync();
  window.pulseHome = false;
  chBadge();
  scheduleGameTimers();
}
function scheduleGameTimers() {
  clearTimeout(timers.game);
  if (!S || !S.pair) return;
  const g = S.pair.games;
  if (screen === 'rps' && g.rps.revealIn) timers.game = setTimeout(refresh, g.rps.revealIn + 150);
  if (screen === 'memory' && g.memory.flipped.length === 2) timers.game = setTimeout(refresh, 1450);
}
setInterval(() => { const a = document.activeElement; if (S && S.pair && !(a && /INPUT|TEXTAREA/.test(a.tagName)) && screen !== 'draw') render(); }, 30000);
setInterval(() => { if (S) refresh(); }, 20000);

let authMode = 'signup', authErr = '', authInfo = '';
function viewOnboard() {
  lang = lang || 'ar';
  const l = (c, n) => `<button class="chip ${lang === c ? 'on' : ''}" data-a="setlang" data-v="${c}">${n}</button>`;
  const tt = (k) => STR[lang][k];
  const tabs = `<div class="chips" style="justify-content:center"><button class="chip ${authMode === 'signup' ? 'on' : ''}" data-a="authmode" data-v="signup">${tt('signup')}</button><button class="chip ${authMode === 'login' ? 'on' : ''}" data-a="authmode" data-v="login">${tt('login')}</button></div>`;
  let form;
  if (authMode === 'reset') form = `<input id="em" type="email" dir="ltr" placeholder="${tt('email')}" autocomplete="email"><input id="rc" dir="ltr" placeholder="${tt('resetCode')}" inputmode="numeric"><input id="pw" type="password" dir="ltr" placeholder="${tt('newPw')}" autocomplete="new-password">
    <button class="btn ghost" data-a="resetreq">${tt('sendReset')}</button><button class="btn" data-a="resetdo">${tt('doReset')}</button>`;
  else form = `${authMode === 'signup' ? `<input id="nm" placeholder="${tt('name')}" maxlength="24" autocomplete="name">
    <div><small class="sub" style="display:block;margin-bottom:6px">${tt('iam')}</small><div class="chips" style="justify-content:center"><button class="chip ${gender === 'm' ? 'on' : ''}" data-a="setgender" data-v="m">${tt('male')}</button><button class="chip ${gender === 'f' ? 'on' : ''}" data-a="setgender" data-v="f">${tt('female')}</button></div></div>` : ''}
    <input id="em" type="email" dir="ltr" placeholder="${tt('email')}" autocomplete="email"><input id="pw" type="password" dir="ltr" placeholder="${tt('password')}" autocomplete="${authMode === 'signup' ? 'new-password' : 'current-password'}">
    <button class="btn" data-a="${authMode === 'signup' ? 'register' : 'dologin'}">${authMode === 'signup' ? tt('create') : tt('login')}</button>
    ${authMode === 'login' ? `<button class="back" style="text-align:center" data-a="authmode" data-v="reset">${tt('forgot')}</button>` : ''}`;
  return `<div class="center"><div class="hero-big">💞</div><h1 class="logo" style="font-size:34px">${APP_NAME[lang]}</h1><p class="sub">${tt('tagline')}</p>
  <div class="chips" style="justify-content:center">${l('ar', 'العربية')}${l('en', 'English')}${l('fr', 'Français')}</div>${tabs}${form}
  ${authErr ? `<p style="color:#d33;text-align:center;margin:0">${authErr}</p>` : ''}${authInfo ? `<p style="color:#1f8a5c;text-align:center;margin:0">${authInfo}</p>` : ''}<p class="sub">🔒 ${tt('private')}</p></div>`;
}
function topLang() { return `<span class="lg">${['ar', 'en', 'fr'].map((c) => `<button class="${L() === c ? 'on' : ''}" data-a="profilelang" data-v="${c}">${c.toUpperCase()}</button>`).join('')}</span>`; }
function viewPairing() {
  let h = `<div class="top"><span class="logo">${APP_NAME[L()]}</span>${topLang()}</div><div class="main">`;
  h += `<div class="card"><h3>${T('myCode')}</h3><div class="code">${esc(S.me.code)}</div><p class="sub" style="margin:8px 0">${T('myCodeHint')}</p><div class="row"><button class="btn ghost" data-a="copycode">${T('copy')}</button><button class="btn" data-a="invite">${T('inviteWa')}</button></div></div>`;
  if (S.incoming) h += `<div class="card hero" style="flex-direction:column;align-items:stretch"><b>${esc(S.incoming.name)} ${T('wants')}</b><small>${S.incoming.type === 'couple' ? T('couple') : T('friends')}</small>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-a="accept">${T('accept')}</button><button class="btn ghost" data-a="decline">${T('decline')}</button></div></div>`;
  if (S.outgoing) h += `<div class="card"><b>${T('waiting')} ${esc(S.outgoing.name)}…</b><button class="btn ghost" style="margin-top:8px" data-a="cancelreq">${T('cancel')}</button></div>`;
  else h += `<div class="card"><h3>${T('partnerCode')}</h3><input id="pc" dir="ltr" value="${esc(sessionStorage.invcode || '')}" placeholder="XXXX-XXXX" style="text-align:center;letter-spacing:2px;text-transform:uppercase">
    <h3 style="margin-top:12px">${T('relation')}</h3><div class="chips"><button class="chip ${relation === 'couple' ? 'on' : ''}" data-a="setrel" data-v="couple">${T('couple')}</button><button class="chip ${relation === 'friends' ? 'on' : ''}" data-a="setrel" data-v="friends">${T('friends')}</button></div>
    ${errMsg ? `<p style="color:#d33;margin:8px 0 0">${errMsg}</p>` : ''}<button class="btn" style="margin-top:12px" data-a="request">${T('connect')}</button><p class="sub" style="margin-top:8px">${T('inviteHint')}</p></div>`;
  h += `<div class="card"><div class="chips">${['ar', 'en', 'fr'].map((c) => `<button class="chip ${L() === c ? 'on' : ''}" data-a="profilelang" data-v="${c}">${{ ar: 'العربية', en: 'English', fr: 'Français' }[c]}</button>`).join('')}</div></div>`;
  return h + '</div>';
}
function viewMain() {
  const tabs = [['home', '🏠', 'home'], ['chat', '💬', 'chat'], ['express', '💌', 'express'], ['games', '🎮', 'games'], ['shop', '🛍️', 'shop'], ['me', '👤', 'me']];
  if (screen === 'run') return runView() + (modal ? viewModal() : '');
  if (screen === 'ludo') return `<div class="lfull">${sLudo(S.pair.games.ludo)}</div>${modal ? viewModal() : ''}`;
  let body = screen ? viewScreen() : ({ home: viewHome, express: viewExpress, games: viewGames, shop: viewShop, me: viewMe }[tab])();
  const nav = `<div class="nav">${tabs.map(([k, i, t]) => k === 'chat' ? `<button data-a="chat" class="navchat"><i>💬</i>${T('chat')}<em class="chb" style="display:none"></em></button>` : `<button class="${tab === k && !screen ? 'on' : ''}" data-a="tab" data-v="${k}"><i>${i}</i>${T(t)}</button>`).join('')}</div>`;
  const ad = (isPremium() || window.AndroidApp) ? '' : `<div class="ad">${T('adSpace')}</div>`;
  const wg = S.partner && S.partner.inGame && screen !== S.partner.inGame ? `<div class="invite">🎮 <span>${esc(STR[lang].gameWait.replace('{n}', S.partner.name).replace('{g}', T('g_' + S.partner.inGame)))}</span><button class="btn small" data-a="joingame" data-v="${S.partner.inGame}">${T('joinGame')}</button></div>` : '';
  return `<div class="top"><span class="logo">${APP_NAME[L()]}</span>${topLang()}<span class="badge">🪙 ${S.me.coins}</span></div>${wg}<div class="main">${body}</div>${ad}${nav}${modal ? viewModal() : ''}`;
}
function ring(pct) {
  const r = 38, c = 2 * Math.PI * r;
  return `<div class="ring"><svg width="86" height="86"><circle cx="43" cy="43" r="${r}" stroke="#f1e3ea" stroke-width="9" fill="none"/><circle cx="43" cy="43" r="${r}" stroke="url(#gr)" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"/>
  <defs><linearGradient id="gr"><stop offset="0" stop-color="#ff7a8a"/><stop offset="1" stop-color="#9b7bff"/></linearGradient></defs></svg><span>${pct}%</span></div>`;
}
function countdown() {
  const at = S.pair.meetAt;
  if (!at) return `<div class="card"><h3>⏳ ${T('countdown')}</h3><input type="datetime-local" id="meet" data-a-change="meet"><p class="sub" style="margin:6px 0 0">${T('setDate')}</p></div>`;
  const ms = new Date(at).getTime() - Date.now();
  if (ms <= 0) return `<div class="card"><h3>⏳ ${T('countdown')}</h3><div class="status">${T('meetNow')}</div><button class="btn ghost" data-a="clearmeet">${T('clear')}</button></div>`;
  const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60;
  return `<div class="card"><h3>⏳ ${T('countdown')}</h3><div class="row stat"><div><div class="n">${d}</div>${T('days')}</div><div><div class="n">${h}</div>${T('hours')}</div><div><div class="n">${m}</div>${T('minutes')}</div></div>
   <button class="btn ghost small" style="margin-top:8px" data-a="clearmeet">${T('clear')}</button></div>`;
}
function viewHome() {
  const P = S.partner, pr = S.pair;
  const last = [...pr.inbox].reverse().find((m) => !m.mine);
  const seen = P.online ? `<span class="dot"></span>${T('online')}` : `<span class="dot off"></span>${P.lastSeen ? T('lastSeen') + ' ' + ago(P.lastSeen) : T('never')}`;
  const cats = pr.cats.map((c) => { const me = pr.done.me.includes(c), pa = pr.done.partner.includes(c); return `<span class="${me && pa ? 'both' : me ? 'me' : ''}">${me ? '✓' : '○'}${pa ? '✓' : '○'} ${T('cat' + c)}</span>`; }).join('');
  const dq = pr.daily;
  return `<button class="chatbig" data-a="chat"><span>💬</span><b>${T('chat')}</b><em class="chb" style="display:none"></em></button>${S.notice && localStorage.noticeSeen != S.notice.ts ? `<div class="card" style="border:2px solid var(--accent-2)"><b>📢 ${esc(S.notice.text)}</b><button class="btn ghost small" style="margin-top:8px" data-a="dismissnotice">✓</button></div>` : ''}<div class="banner"><span>${avHtml(S.me.avatar, S.me.gender)}</span><i>❤️</i><span>${avHtml(P.avatar, P.gender)}</span></div><div class="card hero"><div class="avatar">${avHtml(P.avatar, P.gender)}</div><div><b>${esc(P.name)}</b><small>${partnerTerm().replace(/^(my|mon|ma) /, '')}</small><small>${seen}</small></div></div>
  <div class="card"><h3>🕒 ${T('localTime')}</h3><div class="clocks"><div class="clock"><small>${T('you')} · ${fmtDay(S.me.tz)}</small><b>${fmtTime(S.me.tz)}</b></div><div class="clock"><small>${esc(P.name)} · ${fmtDay(P.tz)}</small><b>${fmtTime(P.tz)}</b></div></div></div>
  <div class="card"><div class="row"><div class="stat"><div class="n">🔥 ${pr.streak}</div><small>${T('streak')}</small></div><div class="stat">${ring(pr.completeness)}<small>${T('badge')}</small></div></div><div class="cats" style="margin-top:8px">${cats}</div></div>
  <button class="btn big ${window.pulseHome ? 'pulse' : ''}" data-a="tap">${T('thinking')}</button>
  ${last ? `<div class="card ${window.pulseHome ? 'pulse' : ''}"><h3>${T('lastMsg')} · ${ago(last.ts)}</h3><div class="${last.kind === 'sticker' || last.kind === 'gift' ? 'big-emoji' : ''}" style="line-height:1.7">${esc(itemText(last))}</div></div>` : ''}
  <button class="card" style="text-align:start" data-a="screen" data-v="daily"><h3>❓ ${T('daily')}</h3><b>${esc(pick({ ar: DAILY_Q[dq.q][0], en: DAILY_Q[dq.q][1], fr: DAILY_Q[dq.q][2] }))}</b><div class="sub" style="text-align:start;margin-top:4px">${dq.both ? '✅ ' + T('dailyBoth') + ' · 🪙 ' + T('dailyReward') : dq.mine ? '⏳ ' + T('dailyWait') : dq.answered ? '💬 ' + esc(P.name) + ' ✓' : ''}</div></button>
  ${countdown()}
  ${S.me.priv ? `<div class="card"><h3>🔒 ${T('privHome')}</h3><div class="sub" style="margin-bottom:8px">${T('privHint')}</div><div class="choices"><button data-a="screen" data-v="angry" style="font-size:30px">😤<small>${T('g_angry')}</small></button><button data-a="screen" data-v="reproach" style="font-size:30px">💬<small>${T('g_reproach')}</small></button></div></div>` : ''}
  <button class="card" style="text-align:start" data-a="live"><h3>✍️ ${T('liveTitle')}</h3><div class="sub">${T('liveHint')}</div></button>`;
}
function viewExpress() {
  const c = ctxFor(false);
  const miss = MISS[L()].map((f, i) => `<button class="msg" data-a="send" data-k="miss" data-v="${i}">${esc(f(c))}</button>`).join('');
  const duas = DUAS.map((d, i) => `<button class="msg dua" data-a="send" data-k="dua" data-v="${i}"><span lang="ar" dir="rtl">${esc(d.ar(c))}</span>${L() !== 'ar' ? `<small>${esc(d[L()])}</small>` : ''}</button>`).join('');
  const allSt = [...FREE_STICKERS, ...EXTRA_STICKERS];
  const st = allSt.map((id) => `<button class="st ${canUse(id) ? '' : 'lock'}" data-a="${canUse(id) ? 'send' : 'stlock'}" data-k="sticker" data-v="${id}">${STICKERS[id]}</button>`).join('');
  return `<div class="card"><h3>💕 ${T('miss')}</h3>${miss}</div><div class="card"><h3>🤲 ${T('duas')}</h3>${duas}</div><div class="card"><h3>🌹 ${T('stickers')}</h3><div class="stickers">${st}</div><p class="sub" style="margin:8px 0 0;font-size:12px">${T('extraStickers')}</p></div>`;
}
const GAMES = [['xo', '❌⭕'], ['rps', '✊'], ['c4', '🔴'], ['memory', '🃏'], ['word', '🔤'], ['quiz', '💭'], ['draw', '🎨'], ['ludo', '🎲'], ['wyr', '🤔'], ['mlk', '🙋'], ['td', '😈'], ['guess', '🔢'], ['run', '🏃']];
function viewGames() {
  return `<div class="gcards">${GAMES.map(([k, i]) => `<button class="gc" data-a="screen" data-v="${k}"><i>${i}</i><b>${T('g_' + k)}</b><small>${T('d_' + k)}</small></button>`).join('')}</div>`;
}
function viewShop() {
  const left = Math.max(0, S.me.premiumUntil - Date.now()); const m = S.me;
  const next = BADGE_STEPS.find((x) => x > m.gifts); const earned = BADGE_STEPS.filter((x) => x <= m.gifts);
  const toFree = FREE_GIFT_EVERY - (m.paidGifts % FREE_GIFT_EVERY);
  let h = `<div class="card hero"><div class="avatar">🪙</div><div><b>${m.coins} ${T('coins')}</b></div></div>`;
  if (PAY_UI) h += `<div class="card"><h3>💰 ${T('buyCoins')}</h3><div class="row packs">${COIN_PACKS.map((p) => `<button class="btn ghost" style="padding:12px 4px" data-a="pack" data-v="${p.id}">🪙 ${p.coins}<br><small>${p.mad} ${T('mad')}</small></button>`).join('')}</div></div>`;
  h += `<div class="card"><h3>🏅 ${T('rewards')}</h3><div class="row stat"><div><div class="n">${m.gifts}</div><small>${T('giftsSent')}</small></div><div><div class="n">${m.freeGifts}</div><small>${T('freeGiftCredits')}</small></div></div>
   <div class="cats" style="margin:8px 0">${BADGE_STEPS.map((x) => `<span class="${earned.includes(x) ? 'both' : ''}" style="${earned.includes(x) ? '' : 'opacity:.5'}">${BADGE_ICONS[x]} ${x}</span>`).join('')}</div>
   <p class="sub" style="font-size:12px;margin:0">${T('freeGiftRule')} (${toFree}/${FREE_GIFT_EVERY})</p></div>`;
  for (const g in GIFT_GROUPS) h += `<div class="card"><h3>${pick(GIFT_GROUP_NAMES[g])}</h3><div class="shop-grid">${GIFT_GROUPS[g].map((id) => `<div class="item"><i>${STICKERS[id]}</i><small>${GIFT_NAMES[L()][id]}</small><button class="btn small" data-a="gift" data-v="${id}">🪙 ${GIFTS[id]}</button>${m.freeGifts > 0 && GIFTS[id] <= FREE_GIFT_MAX ? `<button class="btn ghost small" data-a="gift" data-v="${id}" data-free="1">${T('useFree')}</button>` : ''}</div>`).join('')}</div></div>`;
  if (PAY_UI) h += `<div class="card"><h3>⭐ ${T('premium')}</h3><p class="sub">${T('premiumPerks')}</p>${isSub() ? `<p class="badge">✓ ${T('premiumOn')} · ${new Date(S.me.subUntil).toLocaleDateString()}</p>` : ''}<div class="row"><button class="btn ghost" data-a="premium" data-v="month">${T('month')}<br><small>30 ${T('mad')}</small></button><button class="btn ghost" data-a="premium" data-v="year">${T('year')}<br><small>250 ${T('mad')}</small></button></div></div>`;
  if (window.AndroidApp) h += `<div class="card"><h3>📺 ${T('watchAd')}</h3>${S.me.premiumUntil > Date.now() ? `<p class="badge">⭐ ${T('premiumOn')} · ${Math.ceil(left / 60000)} ${T('minutes')} ${T('leftTime')}</p>` : ''}${isBonus() ? `<p class="badge">🌼 ${T('adStickers')}</p>` : ''}
   <button class="msg" data-a="ad" data-v="premium">⭐ ${T('adPremium')}</button><button class="msg" </div>`;
  return h;
}
const DELT = { ar: ['حذف حسابي', 'سيُحذف حسابك وكل بياناتك وبيانات الثنائي نهائيًا. اكتب كلمة المرور للتأكيد.', 'حذف نهائيًا', 'إلغاء', 'تم حذف حسابك'], en: ['Delete my account', 'Your account and all your data, including the shared pair data, will be deleted permanently. Enter your password to confirm.', 'Delete permanently', 'Cancel', 'Your account was deleted'], fr: ['Supprimer mon compte', 'Votre compte et toutes vos données, y compris celles du duo, seront supprimés définitivement. Saisissez votre mot de passe pour confirmer.', 'Supprimer définitivement', 'Annuler', 'Votre compte a été supprimé'] };
function delUI() {
  const t = DELT[L()];
  if (!window.delOpen) return `<button class="btn ghost" style="margin-top:8px;color:#c0392b" data-a="delopen">🗑️ ${t[0]}</button>`;
  return `<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><p class="sub">${t[1]}</p><input id="delpw" type="password" autocomplete="current-password" data-nokeep="1" placeholder="${T('password')}"><p id="delerr" style="color:#d33;margin:6px 0"></p><button class="btn" style="background:#c0392b" data-a="delgo">${t[2]}</button> <button class="btn ghost" data-a="delopen">${t[3]}</button></div>`;
}
// ----- rewarded ads: only inside the Android app. The reward is granted by AdMob's signed server callback, never by the page. -----
const ADT = { ar: 'المكافأة بالإعلان متاحة داخل تطبيق الأندرويد فقط', en: 'Rewarded ads are available in the Android app only', fr: "Les pubs récompensées sont disponibles dans l'app Android uniquement" };
async function rewarded(kind, pick) {
  if (!(window.AndroidApp && AndroidApp.showRewarded)) { toast(ADT[L()] || ADT.en); return; }
  const r = await api('/ad/start', { kind }); if (!r || !r.nonce) { toast('⚠️'); return; }
  const before = { p: S.me.premiumUntil || 0, c: S.me.stickerCredits || 0 };
  window.adFailed = () => toast('⚠️');
  window.adEarned = async () => {
    for (let i = 0; i < 20; i++) { await new Promise((x) => setTimeout(x, 1000)); await refresh(); if ((S.me.premiumUntil || 0) > before.p || (S.me.stickerCredits || 0) > before.c) break; }
    if (pick && (S.me.stickerCredits || 0) > 0) await api('/sticker/unlock', { key: pick });
    toast('✓');
  };
  try { AndroidApp.showRewarded(r.nonce, r.uid); } catch (e) { toast('⚠️'); }
}
// ----- native Android shell bridge (only exists inside the Android app) -----
function nativeSync() { if (window.AndroidApp) try { AndroidApp.setToken(token || ''); AndroidApp.setLang(L()); } catch (e) {} }
const NATT = { ar: ['🔒 قفل التطبيق (بصمة أو رمز الهاتف)', 'عند فتح التطبيق يطلب بصمتك أو رمز قفل الهاتف.'], en: ['🔒 App lock (fingerprint or phone PIN)', 'Asks for your fingerprint or phone lock when you open the app.'], fr: ["🔒 Verrouillage de l'app (empreinte ou code)", "Demande votre empreinte ou le code du téléphone à l'ouverture."] };
function nativeCard() { if (!window.AndroidApp) return ''; let on = false; try { on = AndroidApp.lockEnabled(); } catch (e) {} const t = NATT[L()]; return `<div class="card"><label class="tg"><input type="checkbox" data-a="applock" ${on ? 'checked' : ''}> <span>${t[0]}</span></label><p class="sub" style="margin:6px 0 0">${t[1]}</p></div>`; }
function viewMe() {
  return `<div class="card"><h3>${T('myCode')}</h3><div class="code">${esc(S.me.code)}</div><p class="sub" style="margin:8px 0">${T('myCodeHint')}</p></div>
  <div class="card"><h3>🙂 ${T('pickAvatar')}</h3><div class="avgrid">${S.me.avatars.map((v) => `<button class="avp ${S.me.avatar === v ? 'on' : ''}" data-a="setavatar" data-v="${v}">${v}</button>`).join('')}</div></div>
   <button class="btn ghost small" style="margin-top:10px" data-a="invite">${T('inviteWa')}</button> ${S.me.pushOn ? `<button class="btn ghost small" data-a="pushoff">🔕 ${T('pushOff')}</button>` : `<button class="btn ghost small" data-a="pushon">🔔 ${T('pushOn')}</button>`}</div>
  ${nativeCard()}
  <div class="card"><label class="tg"><input type="checkbox" data-a="openpref" ${S.me.shareOpen ? 'checked' : ''}> <span>👋 ${T('openPref')}</span></label><p class="sub" style="margin:6px 0 0">${T('openPrefHint')}</p></div>
  <div class="card"><h3>${T('name')}</h3><div class="row"><input id="myname" value="${esc(S.me.name)}" maxlength="24"><button class="btn small" data-a="savename">${T('save')}</button></div>
   <h3 style="margin-top:12px">${T('language')}</h3><div class="chips">${['ar', 'en', 'fr'].map((c) => `<button class="chip ${L() === c ? 'on' : ''}" data-a="profilelang" data-v="${c}">${{ ar: 'العربية', en: 'English', fr: 'Français' }[c]}</button>`).join('')}</div>
   <h3 style="margin-top:12px">${T('iam')}</h3><div class="chips"><button class="chip ${S.me.gender === 'm' ? 'on' : ''}" data-a="profilegender" data-v="m">${T('male')}</button><button class="chip ${S.me.gender === 'f' ? 'on' : ''}" data-a="profilegender" data-v="f">${T('female')}</button></div></div>
  <div class="card"><p class="sub" dir="ltr">${T('account')}: ${esc(S.me.email)}</p><p class="sub">🔒 ${T('private')}</p><button class="btn ghost" data-a="unlink">${T('unlink')}</button><button class="btn ghost" style="margin-top:8px" data-a="logout">${T('logout')}</button>${delUI()}</div>`;
}
function viewModal() {
  if (modal.type === 'gift') return modal.reveal
    ? `<div class="modal"><div class="card"><div class="giftbox pop">${STICKERS[modal.key] || '🎁'}</div><h3>${esc(pick(GIFT_NAMES[L()][modal.key] ? { ar: GIFT_NAMES.ar[modal.key], en: GIFT_NAMES.en[modal.key], fr: GIFT_NAMES.fr[modal.key] } : { ar: '', en: '', fr: '' }))}</h3><p>${esc(S.partner.name)} 💞</p><button class="btn" data-a="giftlater">✓</button></div></div>`
    : `<div class="modal"><div class="card"><div class="giftbox ${modal.shake ? 'shake' : ''}">🎁</div><h3>${T('giftRecv')}</h3><p>${esc(S.partner.name)} 💞</p><div class="row"><button class="btn" data-a="opengift" data-v="${modal.id}">${T('open')}</button><button class="btn ghost" data-a="giftlater">${T('later')}</button></div></div></div>`;
  if (modal.type === 'ad') return `<div class="modal"><div class="card"><h3>📺 ${T('adTitle')}</h3><p>${T('adBody')}</p>   <button class="btn" style="margin-top:12px" data-a="claim" ${adLeft > 0 ? 'disabled' : ''}>${adLeft > 0 ? T('adWait') + ' ' + adLeft : T('adClaim')}</button></div></div>`;
  return '';
}

// ----- screens -----
function viewScreen() {
  const back = `<button class="back" data-a="screen" data-v="">${L() === 'ar' ? '→' : '←'} ${T('back')}</button>`;
  const g = S.pair.games; const f = { daily: sDaily, xo: sXO, rps: sRPS, c4: sC4, memory: sMem, word: sWord, quiz: sQuiz, draw: sDraw, ludo: sLudo, angry: sAngry, reproach: sReproach, wyr: sWYR, mlk: sMLK, td: sTD, guess: sGuess }[screen];
  return back + (screen === 'daily' ? '' : musicBar()) + (screen === 'daily' ? '' : `<h1 style="font-size:22px">${T('g_' + screen)}</h1>`) + f(g[screen]);
}
const myIdx = () => S.pair.idx;
function scoreLine(s) { return `<div class="score">${esc(S.me.name)} <b>${s.score[myIdx()]}</b> — <b>${s.score[1 - myIdx()]}</b> ${esc(S.partner.name)}</div>`; }
function endStatus(s) { return s.winner === 'draw' ? T('draw') : s.winner === myIdx() ? T('win') : T('lose'); }
function sDaily() {
  const d = S.pair.daily; const q = DAILY_Q[d.q];
  let h = `<div class="card"><h3>❓ ${T('daily')}</h3><b style="font-size:19px;line-height:1.6">${esc(pick({ ar: q[0], en: q[1], fr: q[2] }))}</b></div>`;
  if (!d.mine) h += `<div class="card"><textarea id="dans" rows="3" maxlength="200" placeholder="${T('dailyAnswer')}"></textarea><button class="btn" style="margin-top:10px" data-a="dailysend">${T('send')}</button><p class="sub" style="margin:8px 0 0">${T('dailyReveal')}</p></div>`;
  else if (!d.both) h += `<div class="card"><h3>${T('yourAnswer')}</h3>${esc(d.mine)}<p class="sub" style="margin-top:10px">⏳ ${T('dailyWait')}</p></div>`;
  else h += `<div class="card"><h3>${T('yourAnswer')}</h3>${esc(d.mine)}</div><div class="card"><h3>${T('theirAnswer')} · ${esc(S.partner.name)}</h3>${esc(d.theirs)}</div><div class="status">🎉 ${T('dailyBoth')}</div>`;
  return h;
}
function turnStatus(s) { return s.winner !== null ? endStatus(s) : s.turn === myIdx() ? '✨ ' + T('yourTurn') : '⏳ ' + T('theirTurn'); }
function sXO(s) {
  const cells = s.board.map((v, i) => `<button class="cell ${v === null ? '' : 'p' + v}" data-a="game" data-g="xo" data-i="${i}">${v === null ? '' : v === 0 ? 'X' : 'O'}</button>`).join('');
  return `${scoreLine(s)}<div class="status">${turnStatus(s)}</div><div class="board" style="grid-template-columns:repeat(3,1fr)">${cells}</div>${s.winner !== null ? `<button class="btn" data-a="game" data-g="xo" data-do="reset">${T('again')}</button>` : ''}`;
}
function sC4(s) {
  const cells = s.board.map((v, i) => `<button class="cell ${v === null ? '' : 'p' + v}" data-a="game" data-g="c4" data-col="${i % 7}"></button>`).join('');
  return `${scoreLine(s)}<div class="status">${turnStatus(s)}</div><div class="board c4">${cells}</div>${s.winner !== null ? `<button class="btn" data-a="game" data-g="c4" data-do="reset">${T('again')}</button>` : ''}`;
}
const LUDO_TRACK = (() => { const t = []; const add = (r, c) => t.push([r, c]); for (let c = 1; c <= 5; c++) add(6, c); for (let r = 5; r >= 0; r--) add(r, 6); add(0, 7); add(0, 8); for (let r = 1; r <= 5; r++) add(r, 8); for (let c = 9; c <= 14; c++) add(6, c); add(7, 14); add(8, 14); for (let c = 13; c >= 9; c--) add(8, c); for (let r = 9; r <= 14; r++) add(r, 8); add(14, 7); add(14, 6); for (let r = 13; r >= 9; r--) add(r, 6); for (let c = 5; c >= 0; c--) add(8, c); add(7, 0); add(6, 0); return t; })();
const LUDO_START = [0, 26], LUDO_SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const LUDO_BASE = [[[2, 2], [2, 3], [3, 2], [3, 3]], [[11, 11], [11, 12], [12, 11], [12, 12]]];
const LUDO_LANE = [[1, 2, 3, 4, 5].map((c) => [7, c]), [13, 12, 11, 10, 9].map((c) => [7, c])];
function ludoXY(p, t, pos) { return pos < 0 ? LUDO_BASE[p][t] : pos <= 50 ? LUDO_TRACK[(LUDO_START[p] + pos) % 52] : LUDO_LANE[p][pos - 51]; }
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
function ludoSel(s) { if (!s.dice || !s.legalBy) return null; const ok = (i) => s.dice[i] > 0 && s.legalBy[i].length; if (LU.sel !== undefined && ok(LU.sel)) return LU.sel; return ok(0) ? 0 : ok(1) ? 1 : null; }
const die = (n, big) => `<span class="die${big ? ' big' : ''}">${Array.from({ length: 9 }, (_, i) => `<i${PIPS[n].includes(i) ? ' class="on"' : ''}></i>`).join('')}</span>`;
const LU = { shown: null, target: null, timer: null, mover: null };
function luStep() { // move one token one square toward its new place, then redraw (square by square animation)
  const sh = LU.shown, tg = LU.target; let moved = false;
  if (sh && tg) for (let p = 0; p < 2 && !moved; p++) for (let t = 0; t < 4 && !moved; t++) if (sh[p][t] < tg[p][t]) { sh[p][t] = sh[p][t] < 0 ? 0 : sh[p][t] + 1; LU.mover = { p, t }; moved = true; }
  if (moved) sfx('step');
  if (!moved) { clearInterval(LU.timer); LU.timer = null; LU.mover = null; if (tg) LU.shown = JSON.parse(JSON.stringify(tg)); }
  if (screen === 'ludo') render();
}
function sLudo(s) {
  const me = myIdx(), cells = {};
  const fig = (p) => ((p === me ? S.me.gender : S.partner.gender) === 'f' ? '🦌' : '🦁');
  const put = (r, c, cls) => { const k = r + ',' + c; cells[k] = (cells[k] || '') + ' ' + cls; };
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) { const q = r < 6 && c < 6 ? 'qr' : r < 6 && c > 8 ? 'qg' : r > 8 && c > 8 ? 'qy' : r > 8 && c < 6 ? 'qb' : ''; if (q) put(r, c, 'lq ' + q); }
  const SC = { 0: 'sr', 13: 'sg', 26: 'sy', 39: 'sb' };
  LUDO_TRACK.forEach(([r, c], i) => put(r, c, 'lt' + (LUDO_SAFE.includes(i) ? ' ls' : '') + (SC[i] ? ' ' + SC[i] : '')));
  LUDO_LANE.forEach((l, p) => l.forEach(([r, c]) => put(r, c, 'll ' + (p ? 'sy' : 'sr'))));
  for (let i = 1; i <= 5; i++) { put(i, 7, 'll sg'); put(14 - i, 7, 'll sb'); }
  LUDO_BASE.forEach((l, p) => l.forEach(([r, c]) => put(r, c, 'lb b' + p)));
  [[2, 11], [2, 12], [3, 11], [3, 12], [11, 2], [11, 3], [12, 2], [12, 3]].forEach(([r, c]) => put(r, c, 'lb dec'));
  [[1, 1, 'tl'], [1, 10, 'tr'], [10, 1, 'bl'], [10, 10, 'br']].forEach(([r0, c0, pos]) => { for (let r = r0; r < r0 + 4; r++) for (let c = c0; c < c0 + 4; c++) put(r, c, 'lqi' + (r === r0 && c === c0 ? ' ctl' : '') + (r === r0 && c === c0 + 3 ? ' ctr' : '') + (r === r0 + 3 && c === c0 ? ' cbl' : '') + (r === r0 + 3 && c === c0 + 3 ? ' cbr' : '')); });
  if (!LU.shown || s.tok.some((row, p) => row.some((v, t) => v - LU.shown[p][t] > 6))) { clearInterval(LU.timer); LU.timer = null; LU.shown = JSON.parse(JSON.stringify(s.tok)); }
  LU.target = s.tok;
  if (!LU.timer && s.tok.some((row, p) => row.some((v, t) => v > LU.shown[p][t]))) LU.timer = setInterval(luStep, 170);
  if (!LU.timer && JSON.stringify(LU.shown) !== JSON.stringify(s.tok)) LU.shown = JSON.parse(JSON.stringify(s.tok));
  { const key = JSON.stringify([s.last, s.dice, s.winner]); if (LU.key !== undefined && key !== LU.key) { if (s.last && (!LU.lk || JSON.stringify(LU.lk) !== JSON.stringify(s.last))) { if (s.last.t === undefined) sfx('roll'); if (s.last.cap) setTimeout(() => sfx('cap'), 700); } if (s.winner !== null && LU.win !== s.winner) setTimeout(() => sfx('win'), 700); } LU.key = key; LU.lk = s.last; LU.win = s.winner; }
  const toks = {};
  [0, 1].forEach((p) => LU.shown[p].forEach((pos, t) => { if (pos === 56) return; const [r, c] = ludoXY(p, t, pos); (toks[r + ',' + c] = toks[r + ',' + c] || []).push({ p, t, can: p === me && !LU.timer && ludoSel(s) !== null && s.legalBy[ludoSel(s)].includes(t), hop: !!(LU.timer && LU.mover && LU.mover.p === p && LU.mover.t === t) }); }));
  let g = '';
  const trackIdx = {}; LUDO_TRACK.forEach(([r, c], i) => { trackIdx[r + ',' + c] = i; });
  for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) { if (r === 6 && c === 6) g += '<div class="lcenter"></div>'; continue; }
    const k = r + ',' + c, tk = toks[k] || [];
    const ti = trackIdx[k]; const lab = ti === undefined ? '' : LUDO_SAFE.includes(ti) ? '<s class="ln lstar">★</s>' : `<s class="ln">${ti + 1}</s>`;
    const inner = tk.map((x) => x.can ? `<button class="tk p${x.p} can" data-a="game" data-g="ludo" data-do="move" data-t="${x.t}" data-i="${ludoSel(s)}">${fig(x.p)}</button>` : `<i class="tk p${x.p}${x.hop ? ' hop' : ''}">${fig(x.p)}</i>`).join('');
    g += `<div class="lcell ${cells[k] || ''}${tk.length > 1 ? ' multi' : ''}">${lab}${inner}</div>`;
  }
  const home = (p) => LU.shown[p].filter((q) => q === 56).length;
  const mine = s.turn === me;
  let msg;
  if (s.winner !== null) msg = endStatus(s);
  else if (s.dice !== null) msg = mine ? '👆 ' + T('ludoPick') : '⏳ ' + T('theirTurn');
  else msg = mine ? '👇 ' + T('tapDie') : '⏳ ' + T('theirTurn');
  const L2 = s.last; let note = '';
  if (L2) note = (L2.note === 'none' ? T('ludoNone') : L2.note === 'dbl3' ? T('ludoSixes') : '') + (L2.cap ? ' 💥 ' + T('ludoCap') : '');
  const canRoll = s.winner === null && mine && s.dice === null;
  const sel = ludoSel(s);
  const dieFor = (p) => {
    if (p === me && canRoll) return `<button class="ldp rollbtn" data-a="game" data-g="ludo" data-do="roll" aria-label="${T('roll')}">${die(0, true)}${die(0, true)}</button>`;
    if (L2 && L2.p === p && Array.isArray(L2.d)) {
      const act = s.dice !== null && p === me;
      return `<span class="ldp">${[0, 1].map((i) => { const used = s.dice !== null && s.dice[i] === 0; const h = die(L2.d[i], true); return act && !used ? `<button class="dsel${sel === i ? ' on' : ''}" data-a="ludodie" data-v="${i}">${h}</button>` : `<span class="dsel${used ? ' used' : ''}">${h}</span>`; }).join('')}</span>`;
    }
    return '<span class="ldp"></span>';
  };
  const mini = (p, nm, av, on, side) => `<div class="lside ${side}${on ? ' on' : ''}"><div class="lrow">${side === 'me' ? `<span class="lav c${p}">${av}</span>${dieFor(p)}` : `${dieFor(p)}<span class="lav c${p}">${av}</span>`}</div><div class="lnm">${nm} <small>${fig(p)} ${home(p)}/4</small></div></div>`;
  const setp = window.luSet ? `<div class="lsetp">${['ar', 'en', 'fr'].map((c) => `<button class="${L() === c ? 'on' : ''}" data-a="profilelang" data-v="${c}">${{ ar: 'العربية', en: 'English', fr: 'Français' }[c]}</button>`).join('')}${s.winner === null ? '' : ''}<button data-a="sfxtoggle">${SFX.muted ? '🔇' : '🔊'} ${{ ar: 'الصوت', en: 'Sound', fr: 'Son' }[L()]}</button><button data-a="game" data-g="ludo" data-do="reset">${T('again')}</button></div>` : '';
  return `<div class="lscreen"><div class="ltop"><div class="lbtns"><button class="lib" data-a="screen" data-v="">🚪</button><button class="lib" data-a="lset">⚙️</button></div>${mini(1 - me, esc(S.partner.name), avHtml(S.partner.avatar, S.partner.gender), s.winner === null && !mine, 'opp')}</div>${setp}<div class="lmid">${scoreLine(s)}</div>${musicBar()}<div class="lboard">${g}</div><div class="status">${msg}</div><div class="lnote">${note}</div><div class="lbot">${mini(me, esc(S.me.name), avHtml(S.me.avatar, S.me.gender), s.winner === null && mine, 'me')}${s.winner !== null ? `<button class="btn lagain" data-a="game" data-g="ludo" data-do="reset">${T('again')}</button>` : ''}</div></div>`;
}

// ----- private couple sections -----
function privList(k) { const c = ctxFor(false); return (PRIV[L()] || PRIV.en)[k].map((f, i) => `<button class="msg" data-a="send" data-k="priv" data-v="${k}${i}">${esc(f(c))}</button>`).join(''); }
function sAngry() {
  if (!S.me.priv) return '';
  const n = PRIV.en.a.length;
  return `<div class="card"><h3>🌬️ ${T('calm')}</h3><div class="breathe"></div><div class="status">${T('calmBody')}</div></div>
  <button class="btn big" data-a="peace">${T('peaceBtn')}</button>
  <div class="card"><h3>🧸 ${T('apoCards')}</h3>${privList('a')}</div>
  <div class="card"><h3>🎟️ ${T('coupons')}</h3>${privList('c')}</div>
  <button class="btn" data-a="screen" data-v="wyr">${T('playFun')}</button>`;
}
function sReproach() {
  if (!S.me.priv) return '';
  return `<div class="card"><h3>💬 ${T('reproachSend')}</h3>${privList('r')}</div><div class="card"><h3>🌷 ${T('reproachReply')}</h3>${privList('p')}</div>`;
}

// ----- funny games -----
const GS = { sel: 0 };
const gq = (k) => (GQ[L()] || GQ.en)[k];
function sPick2(s, g, opts, qHtml) {
  const mi = myIdx(); let h = `<div class="score">${T('matches')}: <b>${s.same}</b> / ${s.n - (s.done ? 0 : 1)}</div><div class="status" style="font-size:20px;margin:10px 0">${qHtml}</div>`;
  if (s.done) {
    const same = s.ans[0] === s.ans[1];
    h += `<div class="reveal rtxt"><div>${opts[s.ans[mi]]}<small>${T('you')}</small></div><div>${opts[s.ans[1 - mi]]}<small>${esc(S.partner.name)}</small></div></div><div class="status" style="font-size:22px">${same ? '🎉 ' + T('same') : T('diff')}</div><button class="btn" data-a="game" data-g="${g}" data-do="next">${T('nextq')}</button>`;
  } else if (s.mine === null) h += `<div class="choices wyrc">${opts.map((o, i) => `<button data-a="game" data-g="${g}" data-c="${i}">${o}</button>`).join('')}</div>`;
  else h += `<div class="reveal rtxt"><div>${opts[s.mine]}</div><div>❔</div></div><div class="status">${T('waitPartner')}</div>`;
  return h;
}
function sWYR(s) { const q = gq('wyr')[s.q]; return sPick2(s, 'wyr', [q[0], q[1]], '🤔'); }
function sMLK(s) {
  const mi = myIdx(), names = [0, 1].map((i) => (i === mi ? S.me.name : S.partner.name));
  const nm = (i) => esc(names[i]);
  const res = sPick2(s, 'mlk', [nm(0), nm(1)], '🙋 ' + T('whoQ') + '<br>' + gq('mlk')[s.q][0]);
  return res;
}
function sTD(s) {
  const mi = myIdx(), mine = s.turn === mi; let h = `<div class="score">${T('tdDoneN')}: <b>${s.n}</b></div><div class="status">${mine ? '' : '⏳ ' + T('tdWait')}</div>`;
  if (s.kind === null) h += mine ? `<div class="status">${T('tdPick')}</div><div class="choices"><button data-a="game" data-g="td" data-do="pick" data-k="truth">😇<small>${T('truth')}</small></button><button data-a="game" data-g="td" data-do="pick" data-k="dare">😈<small>${T('dare')}</small></button></div>` : '';
  else h += `<div class="reveal"><div>${s.kind === 'truth' ? '😇' : '😈'}<small>${T(s.kind)}</small></div></div><div class="status" style="font-size:20px">${gq(s.kind)[s.q]}</div>` + (mine ? `<div class="choices"><button data-a="game" data-g="td" data-do="done">${T('tdDone')}</button><button data-a="game" data-g="td" data-do="skip">${T('tdSkip')}</button></div>` : '');
  return h;
}
function sGuess(s) {
  const mi = myIdx(), setter = s.setter === mi; let h = scoreLine(s);
  const grid = () => `<div class="ngrid">${Array.from({ length: 50 }, (_, i) => i + 1).map((n) => `<button class="${GS.sel === n ? 'on' : ''}${s.guesses.includes(n) ? ' used' : ''}" data-a="gsel" data-v="${n}">${n}</button>`).join('')}</div><button class="btn" ${GS.sel ? '' : 'disabled'} data-a="gsend">${T('gSend')}${GS.sel ? ' (' + GS.sel + ')' : ''}</button>`;
  const last = s.guesses[s.guesses.length - 1];
  const hint = s.found ? '<div class="status" style="font-size:22px">' + T('gOk') + ' ' + s.secret + '</div>' : s.hint ? `<div class="status" style="font-size:20px">${last}: ${s.hint === 'up' ? T('gUp') : T('gDown')}</div>` : '';
  if (s.phase === 'set') h += setter ? `<div class="status">${T('gSet')}</div>` + grid() : `<div class="status">${T('gSetWait')}</div>`;
  else if (s.phase === 'play') h += (setter ? `<div class="status">${T('gHidden')} <b>${s.secret}</b></div><div class="status">${T('gWaitG')}</div>` : `<div class="status">${T('gGuess')}</div>`) + hint + `<div class="lnote">${T('gTries')}: ${s.guesses.length}${s.guesses.length ? ' - ' + s.guesses.join(', ') : ''}</div>` + (setter ? '' : grid());
  else h += hint + `<div class="lnote">${T('gTries')}: ${s.guesses.length}</div><button class="btn" data-a="game" data-g="guess" data-do="reset">${T('gAgain')}</button>`;
  return h;
}

const RPSE = ['✊', '✋', '✌️'], RPSN = ['rock', 'paper', 'scissors'];
function sRPS(s) {
  let h = scoreLine(s);
  if (s.done) {
    const me = s.choices[myIdx()], pt = s.choices[1 - myIdx()];
    h += `<div class="reveal"><div>${RPSE[me]}<small>${T('you')}</small></div><div>${RPSE[pt]}<small>${esc(S.partner.name)}</small></div></div><div class="status" style="font-size:22px">${endStatus(s)}</div><button class="btn" data-a="game" data-g="rps" data-do="next">${T('again')}</button>`;
  } else if (s.mine === null) h += `<div class="status">${T('pick')}</div><div class="choices">${RPSE.map((e, i) => `<button data-a="game" data-g="rps" data-c="${i}">${e}<small>${T(RPSN[i])}</small></button>`).join('')}</div>`;
  else if (s.revealIn) h += `<div class="reveal"><div>${RPSE[s.mine]}</div><div><span class="spin">🔄</span></div></div><div class="status">${T('revealing')}</div>`;
  else h += `<div class="reveal"><div>${RPSE[s.mine]}</div><div>❔</div></div><div class="status">${T('chosenWait')}</div>`;
  return h;
}
function sMem(s) {
  const cells = s.deck.map((e, i) => `<button class="cell ${e ? 'up' : ''} ${s.matched[i] !== null ? 'p' + s.matched[i] : ''}" data-a="game" data-g="memory" data-i="${i}" style="${s.matched[i] !== null ? 'opacity:.55' : ''}">${e || '❔'}</button>`).join('');
  const done = s.matched.every((x) => x !== null);
  return `${scoreLine(s)}<div class="status">${done ? (s.score[0] === s.score[1] ? T('draw') : s.score[myIdx()] > s.score[1 - myIdx()] ? T('win') : T('lose')) : s.turn === myIdx() ? '✨ ' + T('yourTurn') : '⏳ ' + T('theirTurn')}</div><div class="board mem">${cells}</div>${done ? `<button class="btn" data-a="game" data-g="memory" data-do="reset">${T('again')}</button>` : ''}`;
}
const ALPHA = { ar: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي', en: 'abcdefghijklmnopqrstuvwxyz', fr: 'abcdefghijklmnopqrstuvwxyz' };
function sWord(s) {
  const me = myIdx(); const hearts = '❤️'.repeat(6 - s.wrong) + '💔'.repeat(s.wrong);
  if (s.phase === 'set') return s.setter === me ? `<div class="card"><h3>${T('setWord')}</h3><input id="wd" dir="auto" maxlength="14" autocomplete="off" autocapitalize="off" data-nokeep="1"><button class="btn" style="margin-top:10px" data-a="setword">${T('setWordBtn')}</button></div>${scoreLine(s)}` : `<div class="status">⏳ ${T('waitWord')}</div>${scoreLine(s)}`;
  const word = `<div class="word" style="direction:${s.script === 'ar' ? 'rtl' : 'ltr'}">${s.letters.map((c) => `<span>${c || ''}</span>`).join('')}</div>`;
  if (s.phase === 'done') return `${word}<div class="status">${hearts}</div><div class="status" style="font-size:20px">${s.win ? (s.setter === me ? T('lose') : T('win')) : (s.setter === me ? T('win') : T('lose'))}</div><div class="score">${T('wordWas')}: <b>${s.letters.join('')}</b></div>${scoreLine(s)}<button class="btn" data-a="game" data-g="word" data-do="next">${T('again')}</button>`;
  const guesser = s.setter !== me;
  const kb = guesser ? `<div class="kb" style="direction:${s.script === 'ar' ? 'rtl' : 'ltr'}">${[...(s.script === 'ar' ? ALPHA.ar : ALPHA.en)].map((c) => `<button data-a="game" data-g="word" data-do="guess" data-ch="${c}" ${s.guessed.includes(c) ? 'disabled' : ''}>${c}</button>`).join('')}</div>` : '';
  return `${word}<div class="status">${hearts}</div>${guesser ? `<div class="status">${T('guessLetter')}</div>${kb}` : `<div class="status">⏳ ${esc(S.partner.name)}…</div><div class="score">${s.guessed.join(' ')}</div>`}${scoreLine(s)}`;
}
function sQuiz(s) {
  const me = myIdx(); const mine = s.ans[me] || {};
  const q = s.qs.find((x) => !mine[x]);
  if (q === undefined && !s.both) return `<div class="status">⏳ ${T('quizWait')}</div>`;
  if (s.both) {
    let sc = [0, 0];
    const rows = s.qs.map((id) => {
      const a = s.ans[me][id], b = s.ans[1 - me][id], Q = QUIZ[id]; const o = pick(Q.o);
      if (a.guess === b.self) sc[me]++; if (b.guess === a.self) sc[1 - me]++;
      return `<div class="card"><b>${esc(pick(Q.q))}</b><div class="opt ${a.guess === b.self ? 'good' : 'bad'}">${T('youGuessed')}: ${o[a.guess]}<br>${esc(S.partner.name)}: ${o[b.self]}</div><div class="opt ${b.guess === a.self ? 'good' : 'bad'}">${esc(S.partner.name)} ${T('youGuessed')}: ${o[b.guess]}<br>${T('you')}: ${o[a.self]}</div></div>`;
    }).join('');
    return `<div class="card hero"><div><b>${T('quizResult')}</b><small>${esc(S.me.name)} ${sc[me]}/5 · ${esc(S.partner.name)} ${sc[1 - me]}/5</small></div></div>${rows}<button class="btn" data-a="game" data-g="quiz" data-do="restart">${T('again')}</button>`;
  }
  const Q = QUIZ[q], o = pick(Q.o); const n = s.qs.indexOf(q) + 1;
  const step = quiz.self === null;
  return `<p class="sub">${T('quizIntro')} (${n}/5)</p><div class="card"><b style="font-size:18px">${esc(pick(Q.q))}</b></div><h3 style="color:var(--muted)">${step ? T('mineQ') : T('guessQ')}</h3>
   ${o.map((t, i) => `<button class="opt ${!step && quiz.self === i ? 'on' : ''}" data-a="quiz" data-q="${q}" data-i="${i}">${t}</button>`).join('')}`;
}
function sDraw() {
  const cols = ['#ff7a8a', '#9b7bff', '#3b2740', '#3cbf8a', '#ffb347', '#4aa8ff'];
  return `<canvas id="cv" width="640" height="640"></canvas><div class="row"><div class="pal">${cols.map((c) => `<button data-a="color" data-v="${c}" class="${draw.color === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div><button class="btn ghost small" data-a="game" data-g="draw" data-do="undo">↩ ${T('undo')}</button><button class="btn ghost small" data-a="game" data-g="draw" data-do="clear">🗑</button></div>`;
}
function redrawCanvas() {
  const cv = $('#cv'); if (!cv) return; const x = cv.getContext('2d'); x.clearRect(0, 0, 640, 640); x.lineCap = 'round'; x.lineJoin = 'round';
  const all = [...S.pair.games.draw.strokes]; if (draw.cur) all.push(draw.cur);
  for (const s of all) {
    x.strokeStyle = s.c; x.lineWidth = s.w * 2; x.beginPath();
    for (let i = 0; i < s.pts.length; i += 2) { const px = s.pts[i] * 640, py = s.pts[i + 1] * 640; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    if (s.pts.length === 2) x.lineTo(s.pts[0] * 640 + .1, s.pts[1] * 640); x.stroke();
  }
}
function setupCanvas() {
  const cv = $('#cv'); redrawCanvas();
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); const p = pos(e); draw.cur = { c: draw.color, w: draw.w, pts: p }; redrawCanvas(); };
  cv.onpointermove = (e) => { if (!draw.cur) return; const p = pos(e); if (draw.cur.pts.length < 396) { draw.cur.pts.push(...p); redrawCanvas(); } };
  const end = () => { if (!draw.cur) return; const s = draw.cur; draw.cur = null; api('/game', { game: 'draw', c: s.c, w: s.w, pts: s.pts.map((v) => +v.toFixed(4)) }); };
  cv.onpointerup = end; cv.onpointercancel = end;
}

// ----- actions -----
const A = {
  setlang(el) { lang = el.dataset.v; localStorage.lang = lang; render(); },
  setgender(el) { gender = el.dataset.v; keepName(); render(); },
  authmode(el) { authMode = el.dataset.v; authErr = authInfo = ''; render(); },
  async register() {
    const name = ($('#nm').value || '').trim();
    await authCall('/register', { name, gender, lang, tz: myTz, email: $('#em').value, password: $('#pw').value });
  },
  async dologin() { await authCall('/login', { email: $('#em').value, password: $('#pw').value }); },
  async resetreq() {
    const r = await rawPost('/reset/request', { email: $('#em').value }); authErr = '';
    authInfo = r.stubCode ? STR[lang].resetStub + ': ' + r.stubCode : (r.error ? '' : '✓'); if (r.error) authErr = STR[lang]['e_' + r.error] || r.error; render();
  },
  async resetdo() {
    const r = await rawPost('/reset/confirm', { email: $('#em').value, code: $('#rc').value, password: $('#pw').value });
    if (r.ok) { authMode = 'login'; authErr = ''; authInfo = STR[lang].resetDone; } else { authInfo = ''; authErr = STR[lang]['e_' + r.error] || r.error; } render();
  },
  applock(el) { try { AndroidApp.setLock(el.checked); } catch (e) {} },
  delopen() { window.delOpen = !window.delOpen; render(); },
  async delgo() { const r = await rawPost('/account/delete', { email: S.me.email, password: $('#delpw').value }); if (r.ok) { window.delOpen = false; localStorage.removeItem('token'); token = ''; S = null; if (window.es) { window.es.close(); window.es = null; } render(); toast(DELT[L()][4]); } else $('#delerr').textContent = r.error === 'owner' ? '✗ owner' : T('e_' + (r.error || 'net')); },
  async logout() { await api('/logout', {}); localStorage.removeItem('token'); token = ''; S = null; if (window.es) { window.es.close(); window.es = null; } lastItem = ''; render(); },
  copycode() { navigator.clipboard && navigator.clipboard.writeText(S.me.code); toast(T('copied')); },
  setrel(el) { relation = el.dataset.v; render(); },
  async request() {
    const r = await api('/request', { code: $('#pc').value, type: relation });
    errMsg = r.error ? ({ not_found: T('notFound'), taken: T('taken'), rate: T('rate') }[r.error] || r.error) : ''; render();
  },
  cancelreq() { api('/cancel', {}); }, accept() { api('/accept', {}); }, decline() { api('/decline', {}); },
  tab(el) { tab = el.dataset.v; screen = null; navPush(); render(); window.scrollTo(0, 0); },
  mutoggle() { MU.paused = MU.playing ? true : false; localStorage.musicPaused = MU.paused ? '1' : '0'; if (MU.ready) { MU.paused ? MU.p.pauseVideo() : MU.p.playVideo(); } else muSync(); muBar(); muShare(); },
  munext() { MU.paused = false; localStorage.musicPaused = '0'; muNext(1); muShare(); },
  muprev() { MU.paused = false; localStorage.musicPaused = '0'; muNext(-1); muShare(); },
  muback() { if (MU.ready) MU.p.seekTo(Math.max(0, MU.p.getCurrentTime() - 10), true); muShare(); },
  mufwd() { if (MU.ready) MU.p.seekTo(MU.p.getCurrentTime() + 10, true); muShare(); },
  mulist() { MU.list = !MU.list; muBar(); },
  mupick(el) { MU.i = +el.dataset.v; MU.paused = false; MU.list = false; if (MU.ready) MU.p.loadVideoById(TRACKS[MU.i][0]); muBar(); muShare(); },
  sfxtoggle() { SFX.muted = !SFX.muted; localStorage.mute = SFX.muted ? '1' : '0'; muSync(); if (!SFX.muted) sfx('pop'); render(); },
  lset() { window.luSet = !window.luSet; render(); },
  screen(el) { window.luSet = false; screen = el.dataset.v || null; quiz.self = null; navPush(); render(); window.scrollTo(0, 0); },
  async tap() { if (navigator.vibrate) navigator.vibrate(40); await api('/send', { kind: 'tap' }); toast(T('thinkingSent')); },
  async send(el) { const r = await api('/send', { kind: el.dataset.k, key: el.dataset.v }); if (!r.error) toast('✓ ' + T('sentOk')); },
  async stlock(el) {
    const k = el.dataset.v;
    if (S.me.stickerCredits > 0) { const r = await api('/sticker/unlock', { key: k }); if (r && !r.error) toast('✓ ' + STICKERS[k]); return; }
    rewarded('sticker', k);
  },
  gotoshop() { tab = 'shop'; screen = null; navPush(); render(); },
  dailysend() { api('/daily', { text: $('#dans').value }); },
  async peace() { const r = await api('/send', { kind: 'priv', key: 'a' + Math.floor(Math.random() * PRIV.en.a.length) }); if (!r.error) toast('🕊️ ' + T('privSent')); },
  gsel(el) { GS.sel = +el.dataset.v; render(); },
  gsend() { const n = GS.sel; if (!n) return; GS.sel = 0; const g = S.pair.games.guess; api('/game', { game: 'guess', do: g.phase === 'set' ? 'set' : 'guess', n }); },
  async runstart() { const r = await api('/game', { game: 'run', do: 'start' }); if (r && r.error === 'alone') { toast(T('runWait')); RN.pHere = 0; render(); } },
  runexit() { const m = RN.me; if ((RN.mode === 'play' || RN.mode === 'count') && m && m.alive) { m.alive = false; runSend(m, false); api('/game', { game: 'run', do: 'over', round: m.round, sc: runScore(m) }); } RN.mode = 'lobby'; runBye(); screen = ''; navPush(); render(); },
  ludodie(el) { LU.sel = +el.dataset.v; render(); },
  game(el) { const d = el.dataset; const b = { game: d.g }; if (d.i !== undefined) b.i = +d.i; if (d.col !== undefined) b.col = +d.col; if (d.c !== undefined) b.c = +d.c; if (d.do) b.do = d.do; if (d.ch) b.ch = d.ch; if (d.t !== undefined) b.t = +d.t; if (d.k) b.k = d.k; api('/game', b); },
  setword() { api('/game', { game: 'word', do: 'set', word: $('#wd').value }); },
  async quiz(el) {
    const i = +el.dataset.i;
    if (quiz.self === null) { quiz.self = i; render(); return; }
    const self = quiz.self; quiz.self = null; await api('/game', { game: 'quiz', q: +el.dataset.q, self, guess: i });
  },
  color(el) { draw.color = el.dataset.v; document.querySelectorAll('.pal button').forEach((b) => b.classList.toggle('on', b.dataset.v === draw.color)); },
  clearmeet() { api('/meet', { at: null }); },
  ad(el) { rewarded(el.dataset.v); },
  async claim() { const k = modal.kind, pk = modal.pick; modal = null; await api('/stub/reward', { kind: k }); if (pk) await api('/sticker/unlock', { key: pk }); toast('✓'); },
  async pack(el) { const r = await api('/pay/create', { pack: el.dataset.v }); if (r.approveUrl) { localStorage.pendingOrder = r.orderId; location.href = r.approveUrl; return; }
    if (r.error) return toast('✗ ' + r.error);
    toast('✗'); },
  async payok() { const id = modal.orderId; modal = null; const r = await api('/pay/confirm', { orderId: id, approve: true }); if (!r.error) toast('🪙 ✓'); },
  paycancel() { modal = null; render(); },
  async gift(el) {
    const r = await api('/send', { kind: 'gift', key: el.dataset.v, free: !!el.dataset.free });
    if (r.error === 'coins') return toast(T('needCoins'));
    if (r.error) return toast('✗');
    toast((STICKERS[el.dataset.v]) + ' ' + T('sentGiftTo') + (r.giftNote === 'badge' ? ' · ' + T('newBadge') : r.giftNote === 'freegift' ? ' · ' + T('freeEarned') : ''));
  },
  dismissnotice() { localStorage.noticeSeen = S.notice.ts; render(); },
  async premium(el) { const r = await api('/pay/create', { plan: el.dataset.v }); if (r.approveUrl) { localStorage.pendingOrder = r.orderId; location.href = r.approveUrl; return; } toast('✗ ' + (r.error || '')); },
  async pushon() {
    try {
      const k = (await api('/push/key')).key; if (!k || !('serviceWorker' in navigator) || !('PushManager' in window)) return toast(T('pushNo'));
      if ((await Notification.requestPermission()) !== 'granted') return toast(T('pushNo'));
      const reg = await navigator.serviceWorker.ready; const raw = atob(k.replace(/-/g, '+').replace(/_/g, '/'));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) });
      const r = await api('/push/sub', { sub: sub.toJSON() }); toast(r && r.error ? '✗' : '🔔 ✓');
    } catch (e) { toast(T('pushNo')); }
  },
  joingame(el) { tab = 'games'; screen = el.dataset.v; quiz.self = null; navPush(); render(); window.scrollTo(0, 0); },
  openpref(el) { api('/openpref', { on: el.checked }); },
  async pushoff() { try { const reg = await navigator.serviceWorker.ready; const s = await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} await api('/push/off', {}); },
  giftlater() { if (modal && modal.id) localStorage.giftLater = modal.id; modal = null; render(); },
  opengift(el) {
    const id = el.dataset.v; const m = S.pair.inbox.find((x) => x.id === id); if (!m) return;
    modal = { type: 'gift', id, key: m.key, shake: true }; render();
    setTimeout(async () => { await api('/gift/open', { id }); modal = { type: 'gift', id, key: m.key, reveal: true }; render(); }, 1100);
  },
  live() { liveOpen(false); },
  chat() { chatOpen(); },
  invite() {
    const url = location.origin + '/app?code=' + encodeURIComponent(S.me.code);
    const msg = { ar: `انضم إليّ في تطبيق AR Cheriki 💞 رمزي: ${S.me.code}\n${url}`, en: `Join me on AR Cheriki 💞 My code: ${S.me.code}\n${url}`, fr: `Rejoins-moi sur AR Cheriki 💞 Mon code : ${S.me.code}\n${url}` }[L()];
    if (window.AndroidApp && AndroidApp.share) { AndroidApp.share(msg); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  },
  setavatar(el) { api('/avatar', { v: el.dataset.v }); },
  savename() { api('/profile', { name: $('#myname').value }); },
  profilelang(el) { lang = el.dataset.v; localStorage.lang = lang; api('/profile', { lang }); },
  profilegender(el) { api('/profile', { gender: el.dataset.v }); },
  async unlink() { if (confirm(T('unlinkSure'))) { await api('/unlink', {}); screen = null; tab = 'home'; } },
};
async function rawPost(p, body) { try { return await (await fetch('/api' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch (e) { return { error: 'net' }; } }
async function authCall(p, body) {
  const r = await rawPost(p, body);
  if (r.token) { token = r.token; localStorage.token = token; authErr = authInfo = ''; connect(); await refresh(); return; }
  authErr = STR[lang]['e_' + r.error] || r.error || ''; render();
}
function keepName() { window._nm = $('#nm') && $('#nm').value; }
document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (el && A[el.dataset.a]) A[el.dataset.a](el); });
document.addEventListener('change', (e) => { if (e.target.id === 'meet' && e.target.value) api('/meet', { at: e.target.value }); });
// Phone back button: every tab/screen change is a history entry, so Back goes to the previous page (or home), not out of the app.
let _navKey = 'home|';
let _inGame = '';
function syncIn() { const cur = GAMES.some((x) => x[0] === screen) ? screen : ''; if (cur !== _inGame) { _inGame = cur; if (token) api('/gamein', { game: cur }); } }
function navPush() { const k = tab + '|' + (screen || ''); if (k === _navKey) return; _navKey = k; history.pushState({ t: tab, s: screen }, ''); syncIn(); }
history.replaceState({ t: 'home', s: null }, '');
window.addEventListener('popstate', (e) => {
  if (CH.el) chClose();
  const st = e.state || { t: 'home', s: null }; tab = st.t; screen = st.s; _navKey = tab + '|' + (screen || ''); quiz.self = null; syncIn();
  if (modal && modal.type !== 'ad') modal = null;
  if (S) render(); window.scrollTo(0, 0);
});
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
if (token) { connect(); refresh(); } else render();
// Returning from PayPal: ?pp=return&token=<orderId>. The server captures and verifies before crediting.
(async () => {
  const q = new URLSearchParams(location.search); const pp = q.get('pp'); if (!pp) return;
  history.replaceState(null, '', '/');
  if (pp === 'return' && token && q.get('token')) { const r = await api('/pay/confirm', { orderId: q.get('token') }); toast(r.error ? '✗ ' + (r.error === 'not_paid' ? T('payFailed') : r.error) : '🪙 ✓'); }
})();

// ----- live write/draw overlay (strokes relayed in real time; nothing is stored) -----

// ---- chat room (overlay, pair-only; text, stickers, voice) ----
const CH = { el: null, items: [], pSeen: 0, tray: false, rec: null, typT: 0, tyShow: null, audio: null };
function chBadge() { const n = (S && S.pair && S.pair.chatUnread) || 0; document.querySelectorAll('.chb').forEach((e) => { e.textContent = n > 99 ? '99+' : n; e.style.display = n ? '' : 'none'; }); }
function chTime(ts) { const d = new Date(ts); return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0'); }
function chDraw() {
  if (!CH.el) return; const box = CH.el.querySelector('#chl'); const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.innerHTML = CH.items.map((m) => {
    const mine = m.by === 'me'; let body;
    if (m.k === 'sticker') body = `<span class="chs">${STICKERS[m.s] || '❤️'}</span>`;
    else if (m.k === 'voice') body = m.v ? `<button class="chv" data-n="${m.n}">▶</button><i class="chw"></i><small>${m.dur}s</small>` : `<small>🎤 ${T('voiceGone')}</small>`;
    else body = esc(m.t);
    return `<div class="chm ${mine ? 'me' : 'pt'} ${m.k === 'sticker' ? 'bare' : ''}"><div class="chb2">${body}<small class="cht">${chTime(m.ts)}${mine ? (m.n <= CH.pSeen ? ' <b class="rd">✓✓</b>' : ' ✓') : ''}</small></div></div>`;
  }).join('') || `<p class="sub" style="text-align:center">${T('chatEmpty')}</p>`;
  if (atEnd) box.scrollTop = box.scrollHeight;
}
async function chLoad() {
  const j = await api('/chat/list', {}); if (j.error || !CH.el) return; CH.items = j.items; CH.pSeen = j.partnerSeen; chDraw();
  const lastPt = [...CH.items].reverse().find((m) => m.by === 'pt');
  if (lastPt && lastPt.n > j.mySeen) { api('/chat/read', { upto: lastPt.n }); if (S && S.pair) { S.pair.chatUnread = 0; chBadge(); } }
}
function chClose() { if (CH.el) { CH.el.remove(); CH.el = null; } if (CH.audio) { CH.audio.pause(); CH.audio = null; } chStopRec(true); refresh(); }
function chStopRec(cancel) { const r = CH.rec; if (!r) return; CH.rec = null; clearInterval(r.t); r.cancel = !!cancel; try { r.mr.state !== 'inactive' && r.mr.stop(); } catch (e) {} r.stream.getTracks().forEach((t) => t.stop()); if (CH.el) { const b = CH.el.querySelector('#chmic'); b.classList.remove('rec'); b.textContent = '🎤'; } }
async function chSend(body) { const j = await api('/chat', body); if (j.error) { toast(j.error === 'locked' ? '🔒' : '✗'); return false; } await chLoad(); return true; }
function chTray() {
  const tr = CH.el.querySelector('#cht'); tr.style.display = CH.tray ? '' : 'none'; if (!CH.tray) return;
  tr.innerHTML = [...FREE_STICKERS, ...EXTRA_STICKERS].map((id) => `<button class="st ${canUse(id) ? '' : 'lock'}" data-id="${id}">${STICKERS[id]}</button>`).join('');
}
function chatOpen() {
  if (CH.el) return;
  const el = document.createElement('div'); el.id = 'chatov'; el.dir = L() === 'ar' ? 'rtl' : 'ltr';
  el.innerHTML = `<div class="chh"><button class="lv-b" id="chx">${L() === 'ar' ? '→' : '←'}</button><div><b>${avHtml(S.partner.avatar, S.partner.gender)} ${esc(S.partner.name)}</b><small id="chty"></small></div></div><div id="chl" class="chl"></div><div id="cht" class="cht2" style="display:none"></div><div class="chbar"><button class="lv-b" id="chst">😊</button><input id="chin" maxlength="1000" placeholder="${T('typeMsg')}" autocomplete="off"><button class="lv-b" id="chmic">🎤</button><button class="lv-b go" id="chgo">➤</button></div>`;
  document.body.appendChild(el); CH.el = el; CH.tray = false;
  history.pushState({ t: tab, s: screen, chat: 1 }, '');
  el.querySelector('#chx').onclick = () => { if (history.state && history.state.chat) history.back(); else chClose(); };
  const inp = el.querySelector('#chin');
  const send = async () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; await chSend({ text: t }); };
  el.querySelector('#chgo').onclick = send;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  inp.addEventListener('input', () => { if (Date.now() - CH.typT > 2500) { CH.typT = Date.now(); api('/chat/typing', {}); } });
  el.querySelector('#chst').onclick = () => { CH.tray = !CH.tray; chTray(); };
  el.querySelector('#cht').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (!canUse(b.dataset.id)) { toast('🔒'); return; } CH.tray = false; chTray(); chSend({ sticker: b.dataset.id }); });
  el.querySelector('#chl').addEventListener('click', async (e) => {
    const b = e.target.closest('.chv'); if (!b) return;
    if (CH.audio) { CH.audio.pause(); CH.audio = null; document.querySelectorAll('.chv').forEach((x) => (x.textContent = '▶')); }
    const j = await api('/chat/voice', { n: Number(b.dataset.n) }); if (j.error) { toast('✗'); return; }
    const au = new Audio(j.d); CH.audio = au; b.textContent = '⏸'; au.onended = () => { b.textContent = '▶'; }; au.play().catch(() => toast('✗'));
  });
  el.querySelector('#chmic').onclick = async () => {
    if (CH.rec) { chStopRec(false); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast(T('micDenied')); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast(T('micDenied')); return; }
    const mt = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 16000 }, mt ? { mimeType: mt } : {})); const parts = []; const t0 = Date.now();
    const r = { mr, stream, cancel: false, t: null }; CH.rec = r;
    mr.ondataavailable = (e) => e.data.size && parts.push(e.data);
    mr.onstop = () => {
      if (r.cancel) return; const dur = Math.max(1, Math.round((Date.now() - t0) / 1000));
      const fr = new FileReader(); fr.onload = async () => { const data = String(fr.result).replace(/^data:([^;,]*)/, (m, t) => 'data:' + (t || 'audio/webm').split(';')[0]); const ok = await chSend({ voice: { data: data.replace(/^data:application\/octet-stream/, 'data:audio/webm'), dur: Math.min(60, dur) } }); if (!ok) toast(T('voiceBig')); };
      fr.readAsDataURL(new Blob(parts, { type: mr.mimeType || 'audio/webm' }));
    };
    mr.start(); const b = el.querySelector('#chmic'); b.classList.add('rec'); r.t = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); b.textContent = '⏹ ' + s; if (s >= 55) chStopRec(false); }, 500);
  };
  chLoad(); chTray();
}
function chatEvt(d) {
  if (CH.el) { if (d.read) { CH.pSeen = Math.max(CH.pSeen, d.read); chDraw(); } else chLoad(); } else if (!d.read) { if (S && S.pair) { S.pair.chatUnread = (S.pair.chatUnread || 0) + 1; chBadge(); } if (navigator.vibrate) navigator.vibrate(50); refresh(); }
}
function chTyping() { if (!CH.el) return; const t = CH.el.querySelector('#chty'); t.textContent = T('typing'); clearTimeout(CH.tyShow); CH.tyShow = setTimeout(() => { t.textContent = ''; }, 3500); }
const LV = { el: null, cv: null, ctx: null, color: '#e0457b', w: 5, buf: [], timer: null, auto: false, idle: null, text: false };
function liveApply(ops) {
  const x = LV.ctx, W = LV.cv.width, H = LV.cv.height;
  for (const o of ops) {
    if (o.t === 'clear') x.clearRect(0, 0, W, H);
    else if (o.t === 's') { x.strokeStyle = o.c; x.lineWidth = o.w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); o.p.forEach((q, i) => (i ? x.lineTo(q[0] * W, q[1] * H) : x.moveTo(q[0] * W, q[1] * H))); if (o.p.length === 1) x.lineTo(o.p[0][0] * W + 0.1, o.p[0][1] * H); x.stroke(); }
    else if (o.t === 't') { x.fillStyle = o.c; x.font = 'bold ' + o.z + 'px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(o.s, o.x * W, o.y * H); }
  }
}
function liveFlush() { if (!LV.buf.length) return; const ops = LV.buf; LV.buf = []; fetch('/api/live', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ ops }) }).catch(() => {}); }
function liveSend(op) { LV.buf.push(op); if (!LV.timer) LV.timer = setTimeout(() => { LV.timer = null; liveFlush(); }, 60); }
function liveClose() { if (LV.el) { LV.el.remove(); LV.el = null; clearTimeout(LV.idle); } }
function liveOpen(auto, from) {
  if (LV.el) return; LV.auto = auto;
  const el = document.createElement('div'); el.id = 'liveov';
  const cols = ['#e0457b', '#7c4dff', '#1e88e5', '#2e9d57', '#f5a623', '#222222'];
  el.innerHTML = `<div class="lv-box"><div class="lv-bar"><b id="lvt">✍️ ${esc(from || (S.partner && S.partner.name) || '')}</b><span>${cols.map((c) => `<i class="lv-c" data-c="${c}" style="background:${c}"></i>`).join('')}</span><button class="lv-b" id="lvtx">T</button><button class="lv-b" id="lvcl">🧹</button><button class="lv-b" id="lvx">✕</button></div><canvas width="360" height="480"></canvas></div>`;
  document.body.appendChild(el); LV.el = el; LV.cv = el.querySelector('canvas'); LV.ctx = LV.cv.getContext('2d'); LV.text = false;
  const pos = (e) => { const r = LV.cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  let cur = null;
  LV.cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); LV.auto = false; clearTimeout(LV.idle); const p = pos(e);
    if (LV.text) { const s = prompt(T('writeText')); LV.text = false; el.querySelector('#lvtx').classList.remove('on'); if (s) { const o = { t: 't', x: p[0], y: p[1], s: s.slice(0, 40), c: LV.color, z: 28 }; liveApply([o]); liveSend(o); } return; }
    LV.cv.setPointerCapture(e.pointerId); cur = { c: LV.color, w: LV.w, p: [p] };
  });
  LV.cv.addEventListener('pointermove', (e) => { if (!cur) return; e.preventDefault(); const p = pos(e), last = cur.p[cur.p.length - 1]; const seg = { t: 's', c: cur.c, w: cur.w, p: [last, p] }; cur.p.push(p); liveApply([seg]); liveSend(seg); });
  const end = () => { if (cur && cur.p.length === 1) { const dot = { t: 's', c: cur.c, w: cur.w, p: [cur.p[0]] }; liveApply([dot]); liveSend(dot); } cur = null; };
  LV.cv.addEventListener('pointerup', end); LV.cv.addEventListener('pointercancel', end);
  el.querySelectorAll('.lv-c').forEach((c) => c.addEventListener('click', () => { LV.color = c.dataset.c; el.querySelectorAll('.lv-c').forEach((x) => x.classList.toggle('on', x === c)); }));
  el.querySelector('#lvtx').addEventListener('click', (e) => { LV.text = !LV.text; e.currentTarget.classList.toggle('on', LV.text); });
  el.querySelector('#lvcl').addEventListener('click', () => { liveApply([{ t: 'clear' }]); liveSend({ t: 'clear' }); });
  el.querySelector('#lvx').addEventListener('click', liveClose);
}
function liveRecv(d) {
  if (!LV.el) liveOpen(true, d.from); else if (LV.el.querySelector('#lvt')) LV.el.querySelector('#lvt').textContent = '✍️ ' + d.from;
  liveApply(d.ops); if (navigator.vibrate && d.ops.some((o) => o.t === 't')) navigator.vibrate(40);
  if (LV.auto) { clearTimeout(LV.idle); LV.idle = setTimeout(() => { if (LV.auto) liveClose(); }, 45000); }
}
