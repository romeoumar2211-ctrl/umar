// Scans coins like the bot page does and emails every NEW trade. Runs on GitHub Actions (see .github/workflows/scan.yml).
// Also remembers every emailed trade (in sent.json), checks what happened to it (learn.js) and emails a weekly report.
const fs = require('fs'), path = require('path');
const E = require('./engine.js');
const L = require('./learn.js');
const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? process.env[k] : d);
const COINS = env('COINS', 'BTCUSDT,ETHUSDT,BNBUSDT,SOLUSDT,XRPUSDT,DOGEUSDT,ADAUSDT,AVAXUSDT,LINKUSDT,LTCUSDT,TRXUSDT,PAXGUSDT,DOTUSDT,NEARUSDT,ATOMUSDT,UNIUSDT,BCHUSDT,ETCUSDT,SHIBUSDT,SUIUSDT').toUpperCase().split(/[\s,;]+/).filter(Boolean);
const BAL = +env('BALANCE', 4), RISK = +env('RISK_PCT', 10), FEE = +env('FEE_PCT', 0.12), MAXF = +env('MAX_FEE_R', 0.3);
const TO = env('EMAIL_TO', ''), KEY = env('RESEND_API_KEY', ''), FROM = env('EMAIL_FROM', 'Trade With UMAR <onboarding@resend.dev>');
const SITE = env('SITE_URL', '').replace(/\/?$/, '/'), DRY = env('DRY_RUN', '') === 'true', TEST = env('TEST_EMAIL', '') === 'true';
const RUNNING = env('INCLUDE_RUNNING', 'false') === 'true', FORCE = env('FORCE_LAST', '') === 'true', MAXMAIL = +env('MAX_EMAILS', 6);
const FORCE_REPORT = env('FORCE_REPORT', '') === 'true';
const NTFY = env('NTFY_TOPIC', '').trim();
const Pre = require('./prealert.js');
// Early warning ("heads-up") before a trade forms. Turn off with PRE_ALERT=false.
const PRE = env('PRE_ALERT', 'true') !== 'false', MAXPRE = +env('MAX_PRE', 4), PRE_ATR = +env('PRE_MAX_ATR', 1), PRE_W = +env('PRE_MIN_W', 2);
// Timeframes to scan. Each trade email is tagged with its timeframe, so you can see which trade belongs to which one.
const TF_MS = { '1d': 864e5, '4h': 144e5, '1h': 36e5, '30m': 18e5, '15m': 9e5 };
const TFS = env('TIMEFRAMES', '1d,4h,1h,30m,15m').toLowerCase().split(/[\s,;]+/).filter(x => TF_MS[x]);
const SENT_FILE = path.join(__dirname, 'sent.json');
const DAY = 864e5;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tm = t => new Date(t).toISOString().slice(5, 16).replace('T', ' ');
const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// sent.json now holds: { sent: {key: time}, trades: [...], lastReport: time }.
// The old format (just {key: time}) is still read, and is upgraded on the next save.
function loadState() {
  let o = {};
  try { o = JSON.parse(fs.readFileSync(SENT_FILE, 'utf8')) || {}; } catch (e) { o = {}; }
  if (o.sent && typeof o.sent === 'object') return { sent: o.sent, trades: Array.isArray(o.trades) ? o.trades : [], lastReport: o.lastReport || 0, pre: o.pre && typeof o.pre === 'object' ? o.pre : {} };
  return { sent: o, trades: [], lastReport: 0, pre: {} };
}
function saveState(S) {
  const cut = Date.now() - 30 * DAY; // big timeframes keep a trade waiting for days, so remember emailed trades for 30 days
  for (const k in S.sent) if (S.sent[k] < cut) delete S.sent[k];
  const old = Date.now() - 180 * DAY;
  S.trades = S.trades.filter(x => x.st === 'pending' || x.st === 'open' || (x.end || x.sent) > old);
  for (const k in S.pre) if ((S.pre[k].until || S.pre[k].sent) < Date.now() - 3 * DAY) delete S.pre[k];
  fs.writeFileSync(SENT_FILE, JSON.stringify({ sent: S.sent, trades: S.trades, lastReport: S.lastReport, pre: S.pre }, null, 1) + '\n');
}

const LEVMAX = { BTCUSDT: 150, ETHUSDT: 150, SOLUSDT: 100, XRPUSDT: 100, BNBUSDT: 75, DOGEUSDT: 75, ADAUSDT: 75, AVAXUSDT: 10, LINKUSDT: 75, LTCUSDT: 75, TRXUSDT: 75, PAXGUSDT: 75, DOTUSDT: 75, NEARUSDT: 75, ATOMUSDT: 75, UNIUSDT: 75, BCHUSDT: 75, ETCUSDT: 75, SHIBUSDT: 75, SUIUSDT: 75 };
function link(sym, t) {
  const q = new URLSearchParams({ coin: sym, dir: t.dir, en: t.en, sl: t.sl, tp: t.tp, g: t.grade, s: t.score, t: t.t });
  return SITE ? SITE + '?' + q.toString() : '';
}
function build(sym, t, px, tf) {
  tf = tf || '15m';
  const TFU = tf.toUpperCase(), bigTf = tf !== '15m';
  const E_ = E.fmt, d = t.dir, side = d > 0 ? 'LONG (buy)' : 'SHORT (sell)', risk = BAL * RISK / 100, un = risk / t.sd, nt = un * t.en, run = t.res === 'open';
  const status = run ? 'already running (entry touched)' : 'waiting for entry (limit order)';
  const col = d > 0 ? '#12805c' : '#c2412f', url = bigTf ? '' : link(sym, t); // the bot page only opens 15m trades
  const LM = LEVMAX[sym] || 0, LV = Math.max(1, Math.ceil(nt / BAL - 1e-9)), LOK = !LM || LV <= LM, LP = risk / BAL * 100;
  const levHtml = `<div style="border:2px solid ${LOK ? '#f7931a' : '#c2412f'};border-radius:8px;padding:10px 14px;margin:10px 0"><div style="font:700 26px Consolas,monospace;color:${LOK ? '#12805c' : '#c2412f'}">Leverage ${LV}x</div><div style="font-size:13px;margin-top:4px">Max on Binance for ${esc(sym)}: ${LM ? LM + 'x' : 'unknown'} | Margin to put in: ${money(BAL)} | If the stop hits you lose ${money(risk)} (${LP.toFixed(1)}% of your dollars). If the target hits you win about ${money(risk * t.rr)}.</div>${LOK ? '' : `<div style="color:#c2412f;font-size:13px;margin-top:4px">Not possible with your dollars: this coin allows only ${LM}x. You need at least ${money(nt / LM)} margin for this risk. Skip this trade.</div>`}<div style="font-size:12px;color:#5d6873;margin-top:4px">On Binance use Isolated margin. Fees add a little to the loss.</div></div>`;
  const rows = [['Entry', E_(t.en), '#161c22'], ['Stop loss', E_(t.sl), '#c2412f'], ['Take profit', E_(t.tp), '#12805c'], ['Risk : reward', '1 : ' + t.rr.toFixed(1), '#161c22'],
    ['Now price', E_(px), '#161c22'], ['Size (units)', un.toFixed(5), '#161c22'], ['Risk', money(risk), '#c2412f'], ['Position value', money(nt), nt > BAL ? '#c2412f' : '#161c22']];
  const cells = rows.map(r => `<td style="padding:8px 14px 8px 0;vertical-align:top"><div style="font:600 17px Consolas,monospace;color:${r[2]}">${esc(r[1])}</div><div style="font-size:12px;color:#5d6873">${r[0]}</div></td>`);
  const grid = '<table cellpadding="0" cellspacing="0" style="margin:12px 0"><tr>' + cells.slice(0, 4).join('') + '</tr><tr>' + cells.slice(4).join('') + '</tr></table>';
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;color:#161c22;border:1px solid #d9dee3;border-radius:10px;padding:18px">
<div style="font:700 24px Consolas,monospace;color:${col}">${esc(sym)} ${side} <span style="background:#161c22;color:#fff;border-radius:6px;padding:2px 9px;font-size:16px;vertical-align:3px">${esc(TFU)}</span></div>
<div style="color:#5d6873;font-size:13px;margin-top:4px">${esc(TFU)} timeframe, grade ${esc(t.grade)}, score ${t.score}/10, ${status}, signal ${tm(t.t)} UTC</div>${bigTf ? `<div style="color:#a8730a;font-size:13px;margin-top:6px">This is a ${esc(TFU)} trade. It is slower and bigger than the 15m trades: it can take days to play out, and the stop is wider.</div>` : ''}${grid}
${levHtml}
${run ? '<div style="color:#a8730a;font-size:13px">The entry price was already touched, so entering now is late. Only take it if price is still close to the entry.</div>' : ''}
<div style="font-weight:700;margin:14px 0 4px">Why this trade</div><ul style="margin:0;padding-left:20px;line-height:1.5">${t.why.map(x => '<li>' + esc(x) + '</li>').join('')}</ul>
${url ? `<div style="margin:18px 0 6px"><a href="${esc(url)}" style="background:#f7931a;color:#1a1205;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:8px;display:inline-block">Open this trade in the bot</a></div>` : ''}
<div style="font-size:12px;color:#5d6873;margin-top:14px">Sent by your Trade With UMAR scanner (${esc(tf)} candles). Size uses balance ${money(BAL)} and risk ${RISK}%. Research only, not financial advice. You can lose money trading.</div></div>`;
  const text = [`${sym} ${side} [${TFU}]`, `${TFU} timeframe, grade ${t.grade}, score ${t.score}/10, ${status}, signal ${tm(t.t)} UTC`, `Entry ${E_(t.en)} | Stop ${E_(t.sl)} | Target ${E_(t.tp)} | R:R 1:${t.rr.toFixed(1)}`,
    `Now ${E_(px)} | Size ${un.toFixed(5)} | Risk ${money(risk)} | Position ${money(nt)}`, `Leverage ${LV}x${LOK ? '' : ' - NOT POSSIBLE (max ' + LM + 'x)'} | Margin ${money(BAL)} | Loss at stop ${money(risk)} (${LP.toFixed(1)}%)`, '', 'Why this trade:', ...t.why.map(x => '- ' + x), '', url ? 'Open this trade in the bot: ' + url : ''].join('\n');
  return { subject: `[${TFU}] ${sym} ${d > 0 ? 'LONG' : 'SHORT'} - Grade ${t.grade} - entry ${E_(t.en)} - ${LV}x${run ? ' (running)' : ''}`, html, text };
}
async function send(m) {
  if (!KEY || !TO) { console.log('No RESEND_API_KEY / EMAIL_TO set, so nothing is emailed. Subject:', m.subject); return false; }
  if (DRY) { console.log('DRY RUN, would send:', m.subject); return false; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: FROM, to: [TO], subject: m.subject, html: m.html, text: m.text }) });
  if (!r.ok) { console.error('Email failed:', r.status, (await r.text()).slice(0, 300)); return false; }
  console.log('Emailed:', m.subject); return true;
}
// Heads-up message: a setup is FORMING. It is not a trade yet.
function buildPre(sym, p) {
  const sw = p.dir < 0, side = sw ? 'SHORT' : 'LONG', E_ = E.fmt, col = sw ? '#c2412f' : '#12805c', cmp = sw ? 'below' : 'above';
  const lines = [
    `Price just grabbed ${p.lv} (${E_(p.lp)}) at ${tm(p.st)} UTC.${p.kz ? ' This happened in the ' + p.kz + ' session.' : ''}`,
    `If a 15m candle CLOSES ${cmp} ${E_(p.ref)} before ${tm(p.until)} UTC, a ${side} setup is likely to form.`,
    `Price now ${E_(p.px)}, which is ${p.distAtr.toFixed(1)} ATR away from that level.`,
    'This is only a heads-up, NOT a trade. Do not enter yet. If the setup forms you get a normal trade email with entry, stop and target. If price does not close there before the time above, nothing happens.'];
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;color:#161c22;border:1px solid #d9dee3;border-radius:10px;padding:18px">
<div style="font:700 13px Segoe UI,Arial;color:#a8730a;letter-spacing:1px">HEADS-UP, NOT A TRADE YET</div>
<div style="font:700 24px Consolas,monospace;color:${col};margin-top:4px">${esc(sym)} possible ${side}</div>
<ul style="margin:12px 0 0;padding-left:20px;line-height:1.55">${lines.map(x => '<li>' + esc(x) + '</li>').join('')}</ul>
<div style="font-size:12px;color:#5d6873;margin-top:14px">Sent by your Trade With UMAR scanner. Research only, not financial advice.</div></div>`;
  return { subject: `HEADS-UP ${sym} possible ${side} - close ${cmp} ${E_(p.ref)} (not a trade yet)`, html, text: lines.join('\n') };
}
async function ntfy(title, body, extra) {
  if (!NTFY || DRY) return false;
  try {
    const r = await fetch('https://ntfy.sh/' + encodeURIComponent(NTFY), { method: 'POST', headers: Object.assign({ Title: title }, extra || {}), body });
    if (!r.ok) { console.error('Push failed:', r.status, (await r.text()).slice(0, 200)); return false; }
    console.log('Push sent:', title); return true;
  } catch (e) { console.error('Push error:', String(e).slice(0, 120)); return false; }
}
// Phone push notification through the free ntfy app (works when the page is closed). Needs the NTFY_TOPIC secret.
async function push(sym, t, px, tf) {
  if (!NTFY || DRY) return false;
  tf = tf || '15m';
  try {
    const d = t.dir, side = d > 0 ? 'LONG' : 'SHORT', E_ = E.fmt, url = tf === '15m' ? link(sym, t) : '';
    const body = `Entry ${E_(t.en)} | Stop ${E_(t.sl)} | Target ${E_(t.tp)} | R:R 1:${t.rr.toFixed(1)}\nGrade ${t.grade}, score ${t.score}/10, now ${E_(px)}`;
    const h = { Title: `[${tf.toUpperCase()}] ${sym} ${side} - Grade ${t.grade}`, Priority: (tf === '15m' || tf === '30m') ? 'high' : 'default', Tags: d > 0 ? 'chart_with_upwards_trend' : 'chart_with_downwards_trend' };
    if (url) h.Click = url;
    const r = await fetch('https://ntfy.sh/' + encodeURIComponent(NTFY), { method: 'POST', headers: h, body });
    if (!r.ok) { console.error('Push failed:', r.status, (await r.text()).slice(0, 200)); return false; }
    console.log('Push sent:', sym, side); return true;
  } catch (e) { console.error('Push error:', String(e).slice(0, 120)); return false; }
}
(async () => {
  if (TEST) {
    const t = { dir: 1, en: 100, sl: 98.5, tp: 103, rr: 2, sd: 1.5, grade: 'A', score: 6, t: Date.now(), res: 'pending', why: ['This is a TEST email. If you can read it, your email setup works.', 'Real trades will look like this, with the reasons from the bot.'] };
    const ok = await send(build('TESTUSDT', t, 100.2, '4h')), okp = await push('TESTUSDT', t, 100.2, '4h'); // shows how a bigger timeframe trade looks
    const hp = { dir: -1, lv: 'PDH (previous day high)', lp: 101.2, ref: 99.4, px: 100.1, distAtr: 0.7, st: Date.now() - 9e5, until: Date.now() + 9e5 * 10, kz: 'London' };
    await send(buildPre('TESTUSDT', hp)); await ntfy('HEADS-UP TESTUSDT possible SHORT', 'This is a TEST heads-up. Not a trade.', { Priority: 'default', Tags: 'eyes' });
    process.exit(ok || okp || DRY ? 0 : 1);
  }
  const S = loadState(), sent = S.sent, found = [], candles = {}, pres = []; let bad = 0;
  // Every coin on every timeframe is one job. Jobs run 6 at a time so the email goes out right after the candle closes.
  const queue = [];
  for (const tf of TFS) for (const sym of COINS) queue.push({ sym, tf });
  const total = queue.length;
  const worker = async () => {
    while (queue.length) {
      const { sym, tf } = queue.shift(), tag = sym + '|' + tf;
      try {
        let C = await E.candlesDeep(sym, tf, 2); C = C.slice(0, -1);
        if (C.length < 700) { bad++; console.log(tag, 'not enough candles'); continue; }
        candles[tag] = C;
        const P = E.smcPrep(C), T = E.smcBacktest(P, E.feeCfg(FEE, MAXF)), l = T.length ? T[T.length - 1] : null;
        const live = l && (l.res === 'pending' || l.res === 'open');
        if (l && (FORCE || l.res === 'pending' || (RUNNING && l.res === 'open'))) found.push({ sym, tf, t: l, px: C[C.length - 1].c });
        if (PRE && tf === '15m' && !live) { const pf = Pre.forming(P, PRE_ATR, PRE_W); if (pf) pres.push(Object.assign({ sym }, pf)); }
      } catch (e) { bad++; console.log(tag, 'failed:', String(e).slice(0, 80)); }
      await sleep(50);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (bad === total) { console.error('Binance data could not be loaded for any coin (blocked or down).'); process.exit(1); }
  found.sort((a, b) => b.t.score - a.t.score);
  console.log(`Scanned ${COINS.length} coins on ${TFS.join(', ')} (${bad} of ${total} failed). Trades now: ${found.length}.`);
  const now = Date.now();
  let mails = 0, fresh = 0, changed = false;

  // 1) Check what happened to the trades we emailed before.
  let resolved = 0;
  for (const tr of S.trades) {
    const cd = candles[tr.sym + '|' + (tr.tf || '15m')];
    if (!cd) continue;
    try { if (L.resolveTrade(tr, cd, now, FEE)) { changed = true; if (tr.st !== 'open') resolved++; } } catch (e) { console.log('resolve failed:', tr.id, String(e).slice(0, 80)); }
  }
  const waiting = S.trades.filter(x => x.st === 'pending' || x.st === 'open').length;
  console.log(`Tracked trades: ${S.trades.length}, finished this run: ${resolved}, still waiting or running: ${waiting}.`);

  // 2) Email new trades and remember each one.
  for (const o of found) {
    const key = o.tf === '15m' ? o.sym + ':' + o.t.t : o.sym + ':' + o.tf + ':' + o.t.t; // 15m keeps the old key so nothing is emailed twice
    if (sent[key]) { console.log('Already emailed:', key); continue; }
    fresh++; if (mails >= MAXMAIL) { console.log('Email limit reached for this run, will send next run:', key); continue; }
    const okMail = await send(build(o.sym, o.t, o.px, o.tf)), okPush = await push(o.sym, o.t, o.px, o.tf);
    if (okMail || okPush) {
      sent[key] = now; mails++; changed = true;
      if (!S.trades.some(x => x.id === key)) {
        S.trades.push({ id: key, sym: o.sym, tf: o.tf, tfms: TF_MS[o.tf], d: o.t.dir, en: o.t.en, sl: o.t.sl, tp: o.t.tp, rr: o.t.rr, g: o.t.grade, sig: o.t.t, sent: now, st: o.t.res === 'open' ? 'open' : 'pending' });
      }
    }
  }

  // 2b) Heads-up alerts: a setup is forming but no trade yet. One alert per setup.
  let pm = 0;
  pres.sort((a, b) => b.w - a.w || a.distAtr - b.distAtr);
  for (const p of pres) {
    const key = p.sym + ':' + p.dir + ':' + p.st;
    if (S.pre[key]) continue;
    if (pm >= MAXPRE) { console.log('Heads-up limit reached for this run:', key); continue; }
    const m = buildPre(p.sym, p), okMail = await send(m), okPush = await ntfy('HEADS-UP ' + p.sym + ' possible ' + (p.dir < 0 ? 'SHORT' : 'LONG'), `Close ${p.dir < 0 ? 'below' : 'above'} ${E.fmt(p.ref)} before ${tm(p.until)} UTC. Not a trade yet.`, { Priority: 'default', Tags: 'eyes' });
    if (okMail || okPush) { S.pre[key] = { sym: p.sym, dir: p.dir, ref: p.ref, sent: now, until: p.until, st: 'active' }; pm++; changed = true; }
  }
  // Close old heads-ups: did the trade form or did the time run out?
  for (const k of Object.keys(S.pre)) {
    const v = S.pre[k]; if (v.st !== 'active') continue;
    if (S.trades.some(t => t.sym === v.sym && (t.tf || '15m') === '15m' && t.d === v.dir && t.sent >= v.sent)) { v.st = 'trade'; changed = true; }
    else if (now > v.until) { v.st = 'expired'; changed = true; await ntfy('Cancelled: ' + v.sym + ' ' + (v.dir < 0 ? 'SHORT' : 'LONG') + ' setup', 'The setup did not form in time. Nothing to do.', { Priority: 'low', Tags: 'x' }); }
  }
  if (PRE) console.log(`Heads-ups: ${pres.length} forming now, ${pm} sent.`);

  // 3) Weekly report (first run only starts the 7 day clock).
  if (FORCE_REPORT || now - S.lastReport >= 7 * DAY) {
    if (!S.lastReport && !FORCE_REPORT) { S.lastReport = now; changed = true; console.log('Weekly report clock started.'); }
    else {
      const rep = L.buildReport(S.trades, now, BAL * RISK / 100);
      if (!rep) console.log('Weekly report skipped: no finished trades yet.');
      else if (await send(rep)) { S.lastReport = now; changed = true; }
    }
  }

  if (changed) saveState(S);
  console.log(`New trades: ${fresh}. Emails sent: ${mails}.`);
})().catch(e => { console.error(e); process.exit(1); });
