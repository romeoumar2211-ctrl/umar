'use strict';
// Remembers every emailed trade, checks what happened to it, and builds the weekly report.
const H = 36e5, DAY = 864e5;
const sess = t => { const h = new Date(t).getUTCHours(); return h >= 7 && h < 21 ? 'London/New York hours' : 'Other hours'; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function resolveTrade(tr, C, now, feePct) {
  if (tr.st !== 'pending' && tr.st !== 'open') return false;
  const d = tr.d, risk = Math.abs(tr.en - tr.sl), feeR = feePct / 100 * tr.en / risk;
  let st = tr.st, changed = false;
  // Candle length of the trade's timeframe (15m by default). Bigger timeframes get more time to fill and to play out.
  const tfms = tr.tfms || 9e5, waitMax = Math.max(24 * H, 20 * tfms), holdMax = Math.max(72 * H, 96 * tfms);
  for (const c of C) {
    if (c.t < tr.sent - tfms) continue;
    let fillBar = false;
    if (st === 'pending') {
      if (!(d > 0 ? c.l <= tr.en : c.h >= tr.en)) {
        // Target reached before entry: the setup is cancelled (same rule as the backtest).
        if (d > 0 ? (c.h >= tr.tp || c.l <= tr.sl) : (c.l <= tr.tp || c.h >= tr.sl)) { tr.st = 'expired'; tr.end = c.t; return true; }
        continue;
      }
      st = 'open'; tr.st = 'open'; changed = true; fillBar = true;
    }
    const hitSl = d > 0 ? c.l <= tr.sl : c.h >= tr.sl, hitTp = d > 0 ? c.h >= tr.tp : c.l <= tr.tp;
    if (hitSl) { tr.st = 'loss'; tr.r = -1 - feeR; tr.end = c.t; return true; }
    if (hitTp && !fillBar) { tr.st = 'win'; tr.r = tr.rr - feeR; tr.end = c.t; return true; }
  }
  if (st === 'pending' && now - tr.sent > waitMax) { tr.st = 'expired'; tr.end = now; return true; }
  if (st === 'open' && now - tr.sent > holdMax && C.length) { tr.st = 'timeout'; tr.r = d * (C[C.length - 1].c - tr.en) / risk - feeR; tr.end = now; return true; }
  return changed;
}
const stats = l => { const n = l.length, w = l.filter(x => x.r > 0).length, tot = l.reduce((a, x) => a + x.r, 0); return { n, w, wr: n ? w / n * 100 : 0, tot, avg: n ? tot / n : 0 }; };
const groupBy = (l, f) => { const m = {}; l.forEach(x => { (m[f(x)] = m[f(x)] || []).push(x); }); return Object.entries(m).map(([k, v]) => [k, stats(v)]).sort((a, b) => b[1].tot - a[1].tot); };
const R = n => (n >= 0 ? '+' : '') + n.toFixed(2) + 'R';
function buildReport(trades, now, riskUsd) {
  const closed = trades.filter(x => x.st === 'win' || x.st === 'loss' || x.st === 'timeout');
  if (!closed.length) return null;
  const all = stats(closed), wk = stats(closed.filter(x => now - x.end <= 7 * DAY)), exp = trades.filter(x => x.st === 'expired').length, wait = trades.filter(x => x.st === 'pending' || x.st === 'open').length;
  const tbl = (title, g) => `<div style="font-weight:700;margin:14px 0 4px">${title}</div><table cellpadding="4" style="border-collapse:collapse;font-size:13px"><tr style="color:#5d6873"><td>Group</td><td>Trades</td><td>Win rate</td><td>Average</td><td>Total</td></tr>${g.map(([k, s]) => `<tr><td>${esc(k)}</td><td>${s.n}</td><td>${s.wr.toFixed(0)}%</td><td>${R(s.avg)}</td><td style="color:${s.tot >= 0 ? '#12805c' : '#c2412f'}">${R(s.tot)}</td></tr>`).join('')}</table>`;
  const order = ['1d', '4h', '1h', '30m', '15m'], byTf = groupBy(closed, x => (x.tf || '15m')).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])), byCoin = groupBy(closed, x => x.sym), byGrade = groupBy(closed, x => 'Grade ' + x.g), bySess = groupBy(closed, x => sess(x.sig));
  const good = byCoin.filter(([, s]) => s.n >= 5), notes = [];
  if (all.n < 30) notes.push(`Only ${all.n} finished trades so far. This is too few to trust. Wait for 30 or more before changing anything.`);
  else if (all.avg <= 0) notes.push('After fees this strategy is losing money on your real signals. Do not use real money until the result improves.');
  else notes.push('After fees the result is positive so far. Keep the risk small and keep watching.');
  if (good.length > 1) notes.push(`Best coin (5+ trades): ${good[0][0]} (${R(good[0][1].tot)}). Weakest: ${good[good.length - 1][0]} (${R(good[good.length - 1][1].tot)}).`);
  const money = n => (n < 0 ? '-$' : '$') + Math.abs(n * riskUsd).toFixed(2);
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;color:#161c22;border:1px solid #d9dee3;border-radius:10px;padding:18px"><div style="font:700 22px Segoe UI,Arial">Weekly report: Trade With UMAR</div>
<div style="margin:10px 0">All time: <b>${all.n}</b> finished trades, <b>${all.wr.toFixed(0)}%</b> won, average <b>${R(all.avg)}</b>, total <b>${R(all.tot)}</b> (about ${money(all.tot)} at your risk size). This week: ${wk.n} trades, ${R(wk.tot)}.</div>
<div style="font-size:13px;color:#5d6873">${wait} still waiting or running, ${exp} never filled (price did not reach the entry in time). Results are after fees.</div>
${tbl('By timeframe', byTf)}${tbl('By coin', byCoin)}${tbl('By grade', byGrade)}${tbl('By time of signal', bySess)}
<div style="font-weight:700;margin:14px 0 4px">What this means</div><ul style="margin:0;padding-left:20px;line-height:1.5">${notes.map(x => '<li>' + esc(x) + '</li>').join('')}</ul>
<div style="font-size:12px;color:#5d6873;margin-top:14px">A past result does not promise a future one. Research only, not financial advice.</div></div>`;
  const text = `Weekly report: ${all.n} finished trades, ${all.wr.toFixed(0)}% won, average ${R(all.avg)}, total ${R(all.tot)}. This week ${wk.n} trades, ${R(wk.tot)}.\n` + notes.join('\n');
  return { subject: `Weekly report: ${all.n} trades, ${all.wr.toFixed(0)}% won, ${R(all.tot)}`, html, text };
}
module.exports = { resolveTrade, buildReport };
