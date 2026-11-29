'use strict';
// Minimal Web Push (RFC 8030 + 8291 aes128gcm + VAPID RFC 8292) with node:crypto only. VAPID_JWK env = JSON {x,y,d} (base64url).
const crypto = require('crypto');
const b64u = (b) => Buffer.from(b).toString('base64url');
let key = null;
try { if (process.env.VAPID_JWK) { const j = JSON.parse(process.env.VAPID_JWK); key = { jwk: j, pub: Buffer.concat([Buffer.from([4]), Buffer.from(j.x, 'base64url'), Buffer.from(j.y, 'base64url')]) }; } } catch (e) { key = null; }
const publicKey = () => (key ? b64u(key.pub) : null);
function generate() { const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }); const j = privateKey.export({ format: 'jwk' }); return { x: j.x, y: j.y, d: j.d }; }
function vapidHeader(endpoint) {
  const aud = new URL(endpoint).origin;
  const h = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), c = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:admin@ourly.invalid' }));
  const k = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', ...key.jwk }, format: 'jwk' });
  const sig = crypto.sign('sha256', Buffer.from(h + '.' + c), { key: k, dsaEncoding: 'ieee-p1363' });
  return 'vapid t=' + h + '.' + c + '.' + b64u(sig) + ', k=' + b64u(key.pub);
}
function encrypt(payload, p256dh, auth) {
  const ua = Buffer.from(p256dh, 'base64url'), authSecret = Buffer.from(auth, 'base64url');
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const asPub = ecdh.getPublicKey();
  const secret = ecdh.computeSecret(ua), salt = crypto.randomBytes(16);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, authSecret, Buffer.concat([Buffer.from('WebPush: info\0'), ua, asPub]), 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const ci = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const ct = Buffer.concat([ci.update(Buffer.concat([Buffer.from(payload), Buffer.from([2])])), ci.final(), ci.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, ct]);
}
// returns 'ok' | 'gone' (drop the subscription) | 'fail'
async function send(sub, payloadObj) {
  if (!key || !sub || !sub.endpoint || !sub.keys) return 'fail';
  try {
    if (!/^https:\/\//.test(sub.endpoint)) return 'gone';
    const r = await fetch(sub.endpoint, { method: 'POST', headers: { Authorization: vapidHeader(sub.endpoint), TTL: '86400', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Urgency: 'normal' }, body: encrypt(JSON.stringify(payloadObj), sub.keys.p256dh, sub.keys.auth) });
    if (r.status === 404 || r.status === 410) return 'gone';
    return r.ok ? 'ok' : 'fail';
  } catch (e) { return 'fail'; }
}
module.exports = { publicKey, generate, send, encrypt };
