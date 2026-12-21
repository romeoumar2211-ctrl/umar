'use strict';
// Early warning ("heads-up") for the bot's strategy: finds setups that are FORMING, meaning the liquidity sweep already happened
// but the structure-shift candle has not closed yet. It reuses the strategy functions inside engine.js without editing that file.
const fs = require('fs'), path = require('path');
const M = { exports: {} };
new Function('module', 'exports', 'require', fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8') +
  '\nmodule.exports.__i={smcSweep:smcSweep,smcDetect:smcDetect,smcPrep:smcPrep};')(M, M.exports, require);
const I = M.exports.__i;
const CANDLE = 9e5; // 15 minutes
const mxH = (C, a, b) => { let m = -Infinity; for (let i = a; i <= b; i++) if (C[i].h > m) m = C[i].h; return m; };
const mnL = (C, a, b) => { let m = Infinity; for (let i = a; i <= b; i++) if (C[i].l < m) m = C[i].l; return m; };

// P comes from smcPrep(C). Returns the best forming setup for this coin or null.
// A trade can only form if a candle closes beyond `ref` within 12 candles after the sweep candle, so `until` is a hard expiry.
function forming(P, maxAtr, minW) {
  const C = P.C, i = C.length - 1, c = C[i], at = P.atr[i];
  if (i < 400 || !at) return null;
  let best = null;
  for (const dir of [-1, 1]) {
    for (let s = i; s >= i - 11 && s >= 10; s--) {
      const lv = I.smcSweep(P, s, dir); if (!lv || lv.w < (minW || 0)) continue;
      const ref = dir < 0 ? mnL(C, s - 10, s - 1) : mxH(C, s - 10, s - 1);
      let bad = false;
      for (let k = s + 1; k <= i; k++) {
        if (dir < 0 ? C[k].h > C[s].h : C[k].l < C[s].l) { bad = true; break; }   // sweep was taken out, setup is dead
        if (dir < 0 ? C[k].c < ref : C[k].c > ref) { bad = true; break; }          // shift already closed: the normal trade logic handles it
      }
      if (bad) continue;
      if (s === i && (dir < 0 ? c.c < ref : c.c > ref)) continue;
      const dist = dir < 0 ? c.c - ref : ref - c.c, distAtr = dist / at;
      if (!(dist > 0) || distAtr > maxAtr) continue;
      const hr = C[s].hr, kz = (hr >= 7 && hr < 11) ? 'London' : (hr >= 12 && hr < 16) ? 'New York' : '';
      const o = { dir, lv: lv.n, lp: lv.p, w: lv.w, st: C[s].t, ref, px: c.c, atr: at, dist, distAtr, until: C[s].t + 13 * CANDLE, kz };
      if (!best || o.w > best.w || (o.w === best.w && o.distAtr < best.distAtr)) best = o;
    }
  }
  return best;
}
module.exports = { forming, __internals: I };
