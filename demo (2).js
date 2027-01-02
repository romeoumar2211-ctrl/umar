// Email wale signals ko sirf Binance DEMO par lagata hai.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const BASE = 'https://demo-fapi.binance.com'; // sirf demo
const SIGNALS = 'https://raw.githubusercontent.com/romeoumar2211-ctrl/umar/main/sent.json';
const RISK_USD = 1, MAX_LEV = 10, MAX_OPEN = 20;
const WAIT_MS = 5 * 36e5; // 5 ghante mein entry na lage to order cancel
const HOLD_MS = 30 * 36e5; // trade 30 ghante se zyada khuli na rahe
// Aam dinon mein sirf A aur A+. Hafta aur Itwar (Pakistan time): LONG sirf A+, SHORT A+, A aur B.
const GOOD = t => {
  const day = new Date(t.sent + 5 * 36e5).getUTCDay(), weekend = day === 6 || day === 0;
  if (weekend) return t.d > 0 ? t.g === 'A+' : ['A+', 'A', 'B'].includes(t.g);
  return t.g === 'A' || t.g === 'A+';
};
const file = n => path.join(__dirname, n);
const [KEY, SECRET] = fs.readFileSync(file('keys.txt'), 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
let S = {}; try { S = JSON.parse(fs.readFileSync(file('state.json'), 'utf8')); } catch (e) {}
const save = () => fs.writeFileSync(file('state.json'), JSON.stringify(S, null, 1));
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
let skew = 0, info = {}, beat = 0;

async function api(method, p, q = {}, signed = true) {
  let s = new URLSearchParams(q).toString();
  if (signed) {
    s += (s ? '&' : '') + 'recvWindow=10000&timestamp=' + (Date.now() + skew);
    s += '&signature=' + crypto.createHmac('sha256', SECRET).update(s).digest('hex');
  }
  const r = await fetch(BASE + p + '?' + s, { method, headers: { 'X-MBX-APIKEY': KEY }, signal: AbortSignal.timeout(15000) });
  const d = await r.json();
  if (!r.ok) throw new Error(p + ' ' + d.code + ' ' + d.msg);
  return d;
}
const price = async sym => +(await api('GET', '/fapi/v1/ticker/price', { symbol: sym }, false)).price;
const position = async sym => (await api('GET', '/fapi/v3/positionRisk', { symbol: sym })).reduce((a, p) => a + +p.positionAmt, 0);
const round = (v, step, fn = Math.round) => (fn(v / step + 1e-9) * step).toFixed((String(+step).split('.')[1] || '').length);

async function open(t) {
  const f = info[t.sym], px = await price(t.sym);
  const skip = why => { S[t.id] = { sym: t.sym, st: 'done' }; log('SKIP', t.sym, why); };
  if (!f) return skip('demo par ye coin nahi');
  if (Date.now() > t.sent + WAIT_MS) return skip('signal 5 ghante se purana hai');
  // Entry abhi aani baqi ho: long mein price entry se upar, short mein neeche.
  if (!(t.d > 0 ? px > t.en && px < t.tp : px < t.en && px > t.tp)) return skip('entry ka waqt nikal gaya');
  const dist = Math.abs(t.en - t.sl), q = round(RISK_USD / dist, f.step, Math.floor);
  if (+q < f.minQty || q * t.en < f.minNot) return skip('$' + RISK_USD + ' risk par size Binance ke minimum se chhota hai');
  const lev = Math.max(1, Math.min(MAX_LEV, Math.floor(0.5 * t.en / dist)));
  await api('POST', '/fapi/v1/leverage', { symbol: t.sym, leverage: lev });
  const o = await api('POST', '/fapi/v1/order', { symbol: t.sym, side: t.d > 0 ? 'BUY' : 'SELL', type: 'LIMIT', timeInForce: 'GTC', quantity: q, price: round(t.en, f.tick) });
  S[t.id] = { sym: t.sym, sent: t.sent, d: t.d, sl: round(t.sl, f.tick), tp: round(t.tp, f.tick), oid: o.orderId, st: 'wait', until: t.sent + WAIT_MS };
  log('ORDER', t.sym, t.d > 0 ? 'LONG' : 'SHORT', 'entry', t.en, 'SL', t.sl, 'TP', t.tp, 'qty', q, lev + 'x');
}

async function closeNow(x) {
  const amt = await position(x.sym);
  if (amt) await api('POST', '/fapi/v1/order', { symbol: x.sym, side: amt > 0 ? 'SELL' : 'BUY', type: 'MARKET', quantity: Math.abs(amt), reduceOnly: 'true' });
  await api('DELETE', '/fapi/v1/algoOpenOrders', { symbol: x.sym });
}

async function protect(x) {
  try {
    for (const [type, triggerPrice] of [['STOP_MARKET', x.sl], ['TAKE_PROFIT_MARKET', x.tp]])
      await api('POST', '/fapi/v1/algoOrder', { algoType: 'CONDITIONAL', symbol: x.sym, side: x.d > 0 ? 'SELL' : 'BUY', type, triggerPrice, closePosition: 'true' });
    x.st = 'live'; x.filled = Date.now(); log('FILLED', x.sym, 'stop aur target lag gaye');
  } catch (e) {
    log('Stop/target nahi laga, position band kar raha hoon:', e.message);
    await closeNow(x); x.st = 'done';
  }
}

async function watch(x) {
  if (x.st === 'live') {
    if (await position(x.sym)) {
      x.filled = x.filled || Date.now();
      if (Date.now() < x.filled + HOLD_MS) return;
      await closeNow(x); x.st = 'done'; return log('CLOSED', x.sym, '30 ghante poore ho gaye');
    }
    await api('DELETE', '/fapi/v1/algoOpenOrders', { symbol: x.sym });
    x.st = 'done'; return log('CLOSED', x.sym);
  }
  const ref = { symbol: x.sym, orderId: x.oid };
  let o = await api('GET', '/fapi/v1/order', ref);
  const px = await price(x.sym);
  const dead = Date.now() > x.until || (x.d > 0 ? px >= +x.tp || px <= +x.sl : px <= +x.tp || px >= +x.sl);
  if (o.status === 'NEW' && !dead) return;
  if (o.status === 'NEW' || o.status === 'PARTIALLY_FILLED') {
    await api('DELETE', '/fapi/v1/order', ref);
    o = await api('GET', '/fapi/v1/order', ref);
  }
  if (+o.executedQty > 0) return protect(x);
  x.st = 'done'; log('CANCEL', x.sym, 'entry nahi lagi');
}

// Entry abhi nahi lagi to order cancel. Lag chuki ho to stop/target lagao aur trade rehne do.
async function drop(x, why) {
  const ref = { symbol: x.sym, orderId: x.oid };
  let o = await api('GET', '/fapi/v1/order', ref);
  if (o.status === 'NEW' || o.status === 'PARTIALLY_FILLED') {
    await api('DELETE', '/fapi/v1/order', ref);
    o = await api('GET', '/fapi/v1/order', ref);
  }
  if (+o.executedQty > 0) return protect(x);
  x.st = 'done'; log('CANCEL', x.sym, why);
}

async function tick() {
  if (Date.now() - beat > 6e5) { beat = Date.now(); log('Zinda hoon. Chalti/pending trades:', Object.values(S).filter(x => x.st !== 'done').length); }
  skew = (await api('GET', '/fapi/v1/time', {}, false)).serverTime - Date.now();
  for (const x of Object.values(S)) if (x.st !== 'done') await watch(x).catch(e => log(x.sym, e.message));
  const data = await (await fetch(SIGNALS + '?t=' + Date.now(), { signal: AbortSignal.timeout(15000) })).json();
  const all = data.trades || [];
  for (const [id, x] of Object.entries(S)) {
    const t = all.find(v => v.id === id);
    if (t) x.sent = t.sent;
    if (x.st === 'wait' && t) x.until = t.sent + WAIT_MS; // purane orders par bhi
    if (x.st === 'wait' && t && !GOOD(t)) await drop(x, 'grade ' + t.g + ' is din ke rule mein nahi').catch(e => log(x.sym, e.message));
  }
  // Har coin ka sirf sab se naya qabool signal.
  const latest = {};
  for (const t of all) if (GOOD(t) && (!latest[t.sym] || t.sent > latest[t.sym].sent)) latest[t.sym] = t;
  for (const t of Object.values(latest)) {
    if (S[t.id] || t.st !== 'pending' || Date.now() > t.sent + WAIT_MS) continue;
    await (async () => {
      const old = Object.values(S).find(x => x.sym === t.sym && x.st !== 'done');
      if (old && old.st === 'wait') await drop(old, 'naya signal aa gaya');
      if (old && old.sent >= t.sent) return;
      if (old && old.st === 'live') { // naya signal: chalti trade band
        await closeNow(old); old.st = 'done'; log('CLOSED', old.sym, 'naya signal aa gaya');
      }
      if (old && old.st !== 'done') return;
      if (Object.values(S).filter(x => x.st !== 'done').length >= MAX_OPEN || await position(t.sym)) return;
      await open(t);
    })().catch(e => log(t.sym, e.message));
    save();
  }
  save();
}

(async () => {
  for (const s of (await api('GET', '/fapi/v1/exchangeInfo', {}, false)).symbols) {
    const f = n => s.filters.find(x => x.filterType === n) || {};
    info[s.symbol] = { tick: +f('PRICE_FILTER').tickSize, step: +f('LOT_SIZE').stepSize, minQty: +f('LOT_SIZE').minQty, minNot: +f('MIN_NOTIONAL').notional || 0 };
  }
  log('Demo trader chal raha hai. Ye window band mat karna.');
  for (;;) { await tick().catch(e => log('Error:', e.message, (e.cause && e.cause.code) || '')); await new Promise(r => setTimeout(r, 30000)); }
})().catch(e => log('FAILED:', e.message));
