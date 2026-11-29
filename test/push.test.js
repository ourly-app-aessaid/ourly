'use strict';
// Round trip: encrypt like a server, decrypt like a browser (RFC 8291) to prove the format.
const crypto = require('crypto'); const assert = require('assert'); const push = require('../push');
const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16);
const body = push.encrypt('{"t":"héllo 💌"}', ua.getPublicKey().toString('base64url'), auth.toString('base64url'));
const salt = body.subarray(0, 16), idlen = body[20], asPub = body.subarray(21, 21 + idlen), ct = body.subarray(21 + idlen);
const secret = ua.computeSecret(asPub);
const ikm = Buffer.from(crypto.hkdfSync('sha256', secret, auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPub]), 32));
const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(ct.subarray(ct.length - 16));
const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
assert.strictEqual(pt[pt.length - 1], 2); assert.strictEqual(pt.subarray(0, pt.length - 1).toString(), '{"t":"héllo 💌"}');
const j = push.generate(); process.env.VAPID_JWK = JSON.stringify(j);
console.log('push ok');
