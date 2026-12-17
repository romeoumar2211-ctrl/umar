// Scans coins like the bot page does and emails every NEW trade. Runs on GitHub Actions (see .github/workflows/scan.yml).
const fs = require('fs'), path = require('path');
const E = require('./engine.js');
const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? process.env[k] : d);
const COINS = env('COINS', 'BTCUSDT,ETHUSDT,BNBUSDT,SOLUSDT,XRPUSDT,DOGEUSDT,ADAUSDT,AVAXUSDT,LINKUSDT,LTCUSDT,TRXUSDT,PAXGUSDT,DOTUSDT,NEARUSDT,ATOMUSDT,UNIUSDT,BCHUSDT,ETCUSDT,SHIBUSDT,SUIUSDT').toUpperCase().split(/[\s,;]+/).filter(Boolean);
const BAL = +env('BALANCE', 4), RISK = +env('RISK_PCT', 10), FEE = +env('FEE_PCT', 0.12), MAXF = +env('MAX_FEE_R', 0.3);
const TO = env('EMAIL_TO', ''), KEY = env('RESEND_API_KEY', ''), FROM = env('EMAIL_FROM', 'Trade With UMAR <onboarding@resend.dev>');
const SITE = env('SITE_URL', '').replace(/\/?$/, '/'), DRY = env('DRY_RUN', '') === 'true', TEST = env('TEST_EMAIL', '') === 'true';
const RUNNING = env('INCLUDE_RUNNING', 'false') === 'true', FORCE = env('FORCE_LAST', '') === 'true', MAXMAIL = +env('MAX_EMAILS', 6);
const SENT_FILE = path.join(__dirname, 'sent.json');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tm = t => new Date(t).toISOString().slice(5, 16).replace('T', ' ');
const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
function loadSent() { try { return JSON.parse(fs.readFileSync(SENT_FILE, 'utf8')) || {}; } catch (e) { return {}; } }
function saveSent(o) { const cut = Date.now() - 7 * 864e5; for (const k in o) if (o[k] < cut) delete o[k]; fs.writeFileSync(SENT_FILE, JSON.stringify(o, null, 1) + '\n'); }

const LEVMAX = { BTCUSDT: 150, ETHUSDT: 150, SOLUSDT: 100, XRPUSDT: 100, BNBUSDT: 75, DOGEUSDT: 75, ADAUSDT: 75, AVAXUSDT: 10, LINKUSDT: 75, LTCUSDT: 75, TRXUSDT: 75, PAXGUSDT: 75, DOTUSDT: 75, NEARUSDT: 75, ATOMUSDT: 75, UNIUSDT: 75, BCHUSDT: 75, ETCUSDT: 75, SHIBUSDT: 75, SUIUSDT: 75 };
function link(sym, t) {
  const q = new URLSearchParams({ coin: sym, dir: t.dir, en: t.en, sl: t.sl, tp: t.tp, g: t.grade, s: t.score, t: t.t });
  return SITE ? SITE + '?' + q.toString() : '';
}
function build(sym, t, px) {
  const E_ = E.fmt, d = t.dir, side = d > 0 ? 'LONG (buy)' : 'SHORT (sell)', risk = BAL * RISK / 100, un = risk / t.sd, nt = un * t.en, run = t.res === 'open';
  const status = run ? 'already running (entry touched)' : 'waiting for entry (limit order)';
  const col = d > 0 ? '#12805c' : '#c2412f', url = link(sym, t);
  const LM = LEVMAX[sym] || 0, LV = Math.max(1, Math.ceil(nt / BAL - 1e-9)), LOK = !LM || LV <= LM, LP = risk / BAL * 100;
  const levHtml = `<div style="border:2px solid ${LOK ? '#f7931a' : '#c2412f'};border-radius:8px;padding:10px 14px;margin:10px 0"><div style="font:700 26px Consolas,monospace;color:${LOK ? '#12805c' : '#c2412f'}">Leverage ${LV}x</div><div style="font-size:13px;margin-top:4px">Max on Binance for ${esc(sym)}: ${LM ? LM + 'x' : 'unknown'} | Margin to put in: ${money(BAL)} | If the stop hits you lose ${money(risk)} (${LP.toFixed(1)}% of your dollars). If the target hits you win about ${money(risk * t.rr)}.</div>${LOK ? '' : `<div style="color:#c2412f;font-size:13px;margin-top:4px">Not possible with your dollars: this coin allows only ${LM}x. You need at least ${money(nt / LM)} margin for this risk. Skip this trade.</div>`}<div style="font-size:12px;color:#5d6873;margin-top:4px">On Binance use Isolated margin. Fees add a little to the loss.</div></div>`;
  const rows = [['Entry', E_(t.en), '#161c22'], ['Stop loss', E_(t.sl), '#c2412f'], ['Take profit', E_(t.tp), '#12805c'], ['Risk : reward', '1 : ' + t.rr.toFixed(1), '#161c22'],
    ['Now price', E_(px), '#161c22'], ['Size (units)', un.toFixed(5), '#161c22'], ['Risk', money(risk), '#c2412f'], ['Position value', money(nt), nt > BAL ? '#c2412f' : '#161c22']];
  const cells = rows.map(r => `<td style="padding:8px 14px 8px 0;vertical-align:top"><div style="font:600 17px Consolas,monospace;color:${r[2]}">${esc(r[1])}</div><div style="font-size:12px;color:#5d6873">${r[0]}</div></td>`);
  const grid = '<table cellpadding="0" cellspacing="0" style="margin:12px 0"><tr>' + cells.slice(0, 4).join('') + '</tr><tr>' + cells.slice(4).join('') + '</tr></table>';
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;color:#161c22;border:1px solid #d9dee3;border-radius:10px;padding:18px">
<div style="font:700 24px Consolas,monospace;color:${col}">${esc(sym)} ${side}</div>
<div style="color:#5d6873;font-size:13px;margin-top:4px">Grade ${esc(t.grade)}, score ${t.score}/10, ${status}, signal ${tm(t.t)} UTC</div>${grid}
${levHtml}
${run ? '<div style="color:#a8730a;font-size:13px">The entry price was already touched, so entering now is late. Only take it if price is still close to the entry.</div>' : ''}
<div style="font-weight:700;margin:14px 0 4px">Why this trade</div><ul style="margin:0;padding-left:20px;line-height:1.5">${t.why.map(x => '<li>' + esc(x) + '</li>').join('')}</ul>
${url ? `<div style="margin:18px 0 6px"><a href="${esc(url)}" style="background:#f7931a;color:#1a1205;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:8px;display:inline-block">Open this trade in the bot</a></div>` : ''}
<div style="font-size:12px;color:#5d6873;margin-top:14px">Sent by your Trade With UMAR scanner (15m candles). Size uses balance ${money(BAL)} and risk ${RISK}%. Research only, not financial advice. You can lose money trading.</div></div>`;
  const text = [`${sym} ${side}`, `Grade ${t.grade}, score ${t.score}/10, ${status}, signal ${tm(t.t)} UTC`, `Entry ${E_(t.en)} | Stop ${E_(t.sl)} | Target ${E_(t.tp)} | R:R 1:${t.rr.toFixed(1)}`,
    `Now ${E_(px)} | Size ${un.toFixed(5)} | Risk ${money(risk)} | Position ${money(nt)}`, `Leverage ${LV}x${LOK ? '' : ' - NOT POSSIBLE (max ' + LM + 'x)'} | Margin ${money(BAL)} | Loss at stop ${money(risk)} (${LP.toFixed(1)}%)`, '', 'Why this trade:', ...t.why.map(x => '- ' + x), '', url ? 'Open this trade in the bot: ' + url : ''].join('\n');
  return { subject: `${sym} ${d > 0 ? 'LONG' : 'SHORT'} - Grade ${t.grade} - entry ${E_(t.en)} - ${LV}x${run ? ' (running)' : ''}`, html, text };
}
async function send(m) {
  if (!KEY || !TO) { console.log('No RESEND_API_KEY / EMAIL_TO set, so nothing is emailed. Subject:', m.subject); return false; }
  if (DRY) { console.log('DRY RUN, would send:', m.subject); return false; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: FROM, to: [TO], subject: m.subject, html: m.html, text: m.text }) });
  if (!r.ok) { console.error('Email failed:', r.status, (await r.text()).slice(0, 300)); return false; }
  console.log('Emailed:', m.subject); return true;
}
(async () => {
  if (TEST) {
    const t = { dir: 1, en: 100, sl: 98.5, tp: 103, rr: 2, sd: 1.5, grade: 'A', score: 6, t: Date.now(), res: 'pending', why: ['This is a TEST email. If you can read it, your email setup works.', 'Real trades will look like this, with the reasons from the bot.'] };
    const ok = await send(build('TESTUSDT', t, 100.2)); process.exit(ok || DRY ? 0 : 1);
  }
  const sent = loadSent(), found = []; let bad = 0;
  for (const sym of COINS) {
    try {
      let C = await E.candlesDeep(sym, '15m', 2); C = C.slice(0, -1);
      if (C.length < 700) { bad++; console.log(sym, 'not enough candles'); continue; }
      const P = E.smcPrep(C), T = E.smcBacktest(P, E.feeCfg(FEE, MAXF)), l = T.length ? T[T.length - 1] : null;
      if (l && (FORCE || l.res === 'pending' || (RUNNING && l.res === 'open'))) found.push({ sym, t: l, px: C[C.length - 1].c });
    } catch (e) { bad++; console.log(sym, 'failed:', String(e).slice(0, 80)); }
    await sleep(150);
  }
  if (bad === COINS.length) { console.error('Binance data could not be loaded for any coin (blocked or down).'); process.exit(1); }
  found.sort((a, b) => b.t.score - a.t.score);
  console.log(`Scanned ${COINS.length} coins (${bad} failed). Trades now: ${found.length}.`);
  let mails = 0, fresh = 0, changed = false;
  for (const o of found) {
    const key = o.sym + ':' + o.t.t;
    if (sent[key]) { console.log('Already emailed:', key); continue; }
    fresh++; if (mails >= MAXMAIL) { console.log('Email limit reached for this run, will send next run:', key); continue; }
    if (await send(build(o.sym, o.t, o.px))) { sent[key] = Date.now(); mails++; changed = true; }
  }
  if (changed) saveSent(sent);
  console.log(`New trades: ${fresh}. Emails sent: ${mails}.`);
})().catch(e => { console.error(e); process.exit(1); });
