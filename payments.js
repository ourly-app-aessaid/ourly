'use strict';
// Payment-provider abstraction. The server only ever talks to this interface.
// Only "mock" is implemented. No card or bank data ever touches this app: real providers
// host their own checkout page, and we only get back a verified "paid" event.
//   createOrder({user, pack, baseUrl}) -> {orderId, provider, status:'pending', checkoutUrl?}
//   verify({order, input})    -> {paid:boolean} (may be async; the server awaits it)   (real providers: verify webhook/signature/receipt server-side)
const crypto = require('crypto');
const providers = {
  mock: {
    name: 'mock',
    createOrder({ pack }) { return { orderId: 'mock_' + crypto.randomBytes(6).toString('hex'), provider: 'mock', status: 'pending', checkoutUrl: null, pack }; },
    verify({ input }) { return { paid: !!(input && input.approve === true) }; }, // the UI "Approve (mock)" button
  },
  // Stubs showing where real ones plug in (all throw until implemented):
  googleplay: { name: 'googleplay', createOrder() { throw new Error('not implemented: use Google Play Billing in the Capacitor app, verify purchaseToken via Google Play Developer API'); }, verify() { throw new Error('not implemented'); } },
  paypal: require('./paypal'),
  cmi: { name: 'cmi', createOrder() { throw new Error('not implemented: CMI hosted payment page (needs merchant contract)'); }, verify() { throw new Error('not implemented'); } },
};
function get(name) {
  const n = name || process.env.PAYMENT_PROVIDER || 'mock';
  if (n === 'mock' && process.env.PAYPAL_ENV === 'live') return { name: 'mock', createOrder() { throw new Error('mock payments are disabled'); }, verify() { return { paid: false }; } }; // never allow free "payments" in production
  return providers[n];
}
module.exports = { get };
