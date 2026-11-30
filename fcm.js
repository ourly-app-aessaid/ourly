'use strict';
// Firebase Cloud Messaging (HTTP v1) with node:crypto only. FCM_SA env = service account JSON (kept in Render env, never in the repo).
const crypto = require('crypto');
let sa = null;
try { if (process.env.FCM_SA) sa = JSON.parse(process.env.FCM_SA); } catch (e) { sa = null; }
const enabled = () => !!(sa && sa.private_key && sa.client_email && sa.project_id);
const b64u = (b) => Buffer.from(b).toString('base64url');
let tok = null, tokExp = 0;
async function accessToken() {
  if (tok && Date.now() < tokExp) return tok;
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const c = b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.sign('RSA-SHA256', Buffer.from(h + '.' + c), sa.private_key);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + h + '.' + c + '.' + b64u(sig) });
  const j = await r.json(); if (!j.access_token) throw new Error('fcm auth');
  tok = j.access_token; tokExp = Date.now() + 50 * 60 * 1000; return tok;
}
// resolves 'ok' | 'gone' (token no longer valid) | 'err'
async function send(token, { title, body, tag }) {
  if (!enabled()) return 'err';
  try {
    const at = await accessToken();
    const r = await fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', { method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + at }, body: JSON.stringify({ message: { token, notification: { title, body }, android: { priority: 'HIGH', notification: { tag: tag || 'msg', channel_id: 'archeriki_msgs' } } } }) });
    if (r.ok) return 'ok';
    const t = await r.text(); return r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(t) ? 'gone' : 'err';
  } catch (e) { return 'err'; }
}
module.exports = { enabled, send };
