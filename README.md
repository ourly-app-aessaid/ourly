# Our App (placeholder name): private two-person app for couples and close friends

Prototype, web/PWA first, wrappable with Capacitor later. Zero npm dependencies (Node 18+). 
Change the name in `public/i18n.js` (`APP_NAME`), `manifest.webmanifest`, `index.html`.
Change colours only in `public/theme.css` (coral-pink to soft-purple on cream, CSS variables).

## Run

```
npm start            # http://localhost:3000
npm test             # smoke test: pairing, privacy, all games, daily question, coins, mock payment, gifts, rewards
```
Open two browser profiles (or a phone + laptop), create two accounts, copy the code from one into the other, accept. 
Data lives in `data/db.json` (override with `DATA_DIR`).

## What is in it

- Accounts: no email or password. Each account gets a private code (XXXX-XXXX) and a secret device token. Enter the partner's code, choose couple or friends, the partner must accept. A pair is exactly two people; once paired, nobody else can link to either account. Unlinking deletes the pair and rotates both codes. Code tries are rate limited.
- Privacy: no public feed, no chat text, no lists of users. The server only returns the data of your own pair.
- Games (server decides all rules and hides secrets): Tic-tac-toe, Rock-paper-scissors (both choose, result revealed after 2 s, partner's choice never sent before reveal), Connect 4, Memory match, Word guess (Arabic, English or French letters), "How well do you know me" quiz (answers hidden until both finish), shared drawing.
- Expressions: 8 "miss you" messages, 6 duas, "thinking of you" tap (vibrates the partner's phone), stickers. Wording adapts to the receiver's and sender's gender and to couple vs friends (زوجي/زوجتي/صديقي/صديقتي, husband/wife/friend, mari/femme/ami/amie). Each side reads it in their own language.
- Daily question: both answer, the two answers appear together.
- Home: both local times (each device's own time zone), online / last seen, shared streak, today's completeness badge (5 categories x 2 people = 10 slots, 100% when both do everything), countdown to next meeting.
- Languages: Arabic (default, RTL), English, French. Switch any time.
- Store: coin packs 10 / 30 / 100 MAD = 10 / 30 / 100 coins (1 coin = 1 MAD), gifts priced per send (heart 3, rose 5, bear 7, ... necklace 25, ring 40). Rewards: badges at 1/5/10/25/50 gifts sent; every 5 paid gifts sent gives 1 free-gift credit (covers gifts up to 10 coins).
- Ads (stubs): test banner placeholder, rewarded ad with a 5 s fake player. Reward = 3-hour premium window (no banner + extra stickers) or extra stickers for 24 h. AdMob test IDs only: banner `ca-app-pub-3940256099942544/6300978111`, rewarded `ca-app-pub-3940256099942544/5224354917`.

## Honest list of what is stubbed or missing

| Area | Status |
|---|---|
| Payments | MOCK only. `payments.js` is a provider interface (`createOrder`, `verify`); coins are credited only after the provider verifies. Google Play / PayPal / CMI adapters are empty stubs that throw. No card or bank data is handled anywhere. |
| Ads | Fake. No AdMob SDK. The client simply tells the server a reward was watched (rate limited, 12 per day). A real build needs the AdMob Capacitor plugin and server-side reward verification (SSV). |
| Accounts | Device token in localStorage. Clear browser data = account lost; no recovery, no second device. Needs email/phone login or a recovery code before real use. |
| Storage | One JSON file. Fine for a demo. Free hosts wipe it on redeploy (see below). |
| Realtime | Server-Sent Events ping + refetch. Works on Render/Fly/Node hosts. Not on Cloudflare Pages alone. |
| Push notifications | None. The partner only sees things when the app is open. (Needs FCM via Capacitor.) |
| Online/last seen | Based on open connections and last request. Cannot see "in background". |
| Duas | Short common phrases, Arabic gendered. Please have a knowledgeable person review the wording. |
| Translations | Written by AI, not reviewed by native editors (Arabic and French especially). |
| Time zones | Each device's own zone. Daily question and streak days use the UTC day. |
| Safety | No block/report (not needed with 2 people), no age gate, no privacy policy/terms yet (stores require them). Data is not encrypted at rest. |
| Icons | SVG only. App stores need PNG sets (generate with `@capacitor/assets`). |
| Tests | One API smoke test, no UI tests. Screenshots were taken with `tools/screenshots.js` (dev-only, needs puppeteer-core). |

## Deploy for free

The server needs a long-running Node process (for live updates), so use Render, not Cloudflare Pages.

### Render (easiest, free)
1. Create a free GitHub account, push this folder as a repo (private is fine).
2. Create a free Render account, New > Web Service, pick the repo. `render.yaml` is included (Node, free plan, `node server.js`).
3. Open the `https://<name>.onrender.com` URL on both phones. Chrome: menu > Install app. iPhone Safari: Share > Add to Home Screen.
4. Caveats of the free plan: the service sleeps after ~15 min idle (first open takes ~30-60 s) and the disk is wiped on every redeploy/restart, so accounts and pairs are lost. Fine for demos with friends; not for real users. To keep data: add a free hosted database (adapter work needed in `server.js`, about 1 day) or pay for a disk.

### Cloudflare (later, needs a rewrite)
Static files on Cloudflare Pages, API on Workers with Durable Objects (one object per pair gives real-time and storage). Needs a port of `server.js`; Durable Objects on the free plan use SQLite storage. Do this when you want it always-on and free.

### Later: Android/iOS with Capacitor
`npm i @capacitor/core @capacitor/cli`, `npx cap init`, set `webDir: public`, point the app's API base to the deployed server, `npx cap add android`. Add AdMob and push plugins. Store accounts are paid or have constraints (see the payment research in the report).

## Files
`server.js` API + SSE + game rules, `payments.js` provider interface, `public/` the PWA (`app.js`, `i18n.js`, `theme.css`, `style.css`), `test/smoke.js`, `tools/screenshots.js`, `screenshots/`.

## PayPal (sandbox) coin-pack payments

`paypal.js` implements PayPal Orders API v2 (redirect checkout). Default provider stays `mock`; set `PAYMENT_PROVIDER=paypal` to use it.

Env vars (set in the Render dashboard or a local shell, never in git):
`PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` (from a sandbox REST app at developer.paypal.com), `PUBLIC_URL` (e.g. `https://your-app.onrender.com`), optional `PAYPAL_USD_PER_MAD` (default 0.10), `PAYPAL_ENV=sandbox`.
Live mode is refused unless `ALLOW_LIVE=1` is also set. Do not set it until you have tested in sandbox.

Flow: tap a pack, server creates the order, user approves on paypal.com, returns to `/?pp=return`, the server captures the order and credits coins only if status is COMPLETED, amount, currency and our reference match. Replays and other users' orders are rejected. `node test/paypal.test.js` checks all of that against a fake PayPal API (no network, no credentials). Not yet tested against the real sandbox because no credentials exist.

Currency: PayPal's supported-currency list has no MAD, so packs are charged in USD (10 / 30 / 100 MAD = $1 / $3 / $10 at the default rate; adjust the rate to the real MAD/USD rate and PayPal fees). PayPal's fixed fee makes a $1 sale expensive; check the micropayments rate on your account. Payout: money lands in the PayPal balance, then withdrawal to a Moroccan bank (see report).
Note: on Android, Google Play requires Play Billing for digital goods inside the app, so PayPal fits the web/PWA version only.
