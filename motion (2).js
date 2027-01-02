// Design aur animation. Trading logic ko nahi chherta.
(function () {
  const css = `html{background:#050506!important;overflow-x:clip}body{background:transparent!important;overflow-x:clip}body::before{display:none!important}
  :root{--pn:rgba(18,18,20,.9);--ln:rgba(255,255,255,.1);--tx:#f4f4f5;--mu:#9b9ba3;--am:#f4f4f5;--ac:#f4f4f5}
  #fx{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none}
  .pn{border-radius:18px}.rv{opacity:0;translate:-90px 0}.rv.r{translate:90px 0}.rv.in{opacity:1;translate:0;transition:opacity .7s,translate .7s}
  .m{color:#f4f4f5;font-family:system-ui;text-align:center;max-width:930px;margin:0 auto;padding:10px 12px;box-sizing:border-box}
  #hero{padding-top:28px;perspective:700px}
  #hero h1{font:600 clamp(36px,7vw,72px)/1.1 system-ui;margin:12px 0 4px;letter-spacing:-.03em}
  #hero h1 span{display:inline-block;white-space:pre;animation:up 1s both}
  @keyframes up{from{opacity:0;transform:translateY(40px) rotateX(-90deg)}}
  #coin{width:96px;height:96px;margin:auto;animation:spin 5s linear infinite}#coin canvas{width:100%;height:100%}
  @keyframes spin{to{transform:rotateY(360deg)}}
  #chart{display:block;width:100%;height:300px;background:#0c0c0f;border:1px solid #2a2a30;border-radius:18px}
  #cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
  .card,.box{background:#0e0e11;border:1px solid #2a2a30;border-radius:16px;padding:14px;text-align:left}
  .card svg{width:100%;height:auto}.card b{font-size:20px}.card p{color:#9b9ba3;margin:4px 0 0}
  #stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}#stats .box{text-align:center}#stats strong{font-size:38px;display:block}
  #stats section{display:flex;align-items:flex-end;gap:4px;height:70px;margin-top:8px}
  #stats i{flex:1;background:linear-gradient(#f7c65a,#6b470a);border-radius:3px;transform-origin:bottom;animation:grow 1.2s ease-in-out infinite alternate}
  @keyframes grow{from{transform:scaleY(.3)}}
  #done{max-height:340px;overflow:auto;padding:0 14px}#done table{width:100%;border-collapse:collapse;font-size:13px}#done td,#done th{padding:8px 4px;border-bottom:1px solid #222228;text-align:left}#done th{position:sticky;top:0;background:#0e0e11}
  .card{cursor:pointer}.card:hover,.card:focus-visible{border-color:#f7b52c}.card em{display:block;margin-top:8px;color:#f7b52c;font-style:normal;font-size:13px}
  #pop{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.85);overflow:auto;padding:16px;display:none;color:#f4f4f5;font:15px/1.55 system-ui}
  #pop>div{max-width:620px;margin:20px auto;background:#101013;border:1px solid #33333a;border-radius:18px;padding:18px}
  #pop svg{display:block;width:100%!important;height:auto!important;max-height:none!important;max-width:none!important;aspect-ratio:240/115;background:#08080a;border-radius:12px;margin:10px 0}#pop h2{margin:0}#pop figcaption,#pop small{color:#9b9ba3}#pop figure{margin:0 0 14px}
  #pop button{float:right;border:0;border-radius:20px;padding:8px 16px;background:#f4f4f5;color:#111;font-weight:700;cursor:pointer}
  @media(prefers-reduced-motion:reduce){#coin,#hero span,#stats i{animation:none}}`;
  const add = (tag, id, html, cls) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; if (cls) e.className = cls; return e; };
  document.head.append(add('style', 'mcss', css));
  document.querySelectorAll('h1').forEach(h => { if (h.textContent.trim().startsWith('Trade With UMAR')) h.style.display = 'none'; });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Sone ka Bitcoin, khud draw kiya hua, is liye har size par saaf.
  const coin = document.createElement('canvas'); coin.width = coin.height = 256;
  const q = coin.getContext('2d'), gold = q.createLinearGradient(30, 10, 220, 250);
  [[0, '#fff3a6'], [.35, '#f2b41f'], [.6, '#a76d08'], [.8, '#ffd84d'], [1, '#8a5a05']].forEach(s => gold.addColorStop(...s));
  const disc = (r, fill) => { q.beginPath(); q.arc(128, 128, r, 0, 7); q.fillStyle = fill; q.fill(); };
  disc(127, gold); disc(112, '#1a1203'); disc(104, gold); disc(97, '#171003');
  q.strokeStyle = gold; q.lineWidth = 9; q.setLineDash([13, 7]); q.beginPath(); q.arc(128, 128, 86, 0, 7); q.stroke(); q.setLineDash([]); q.lineWidth = 3;
  for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, r = i % 2 ? 66 : 74; q.beginPath(); q.moveTo(128 + 52 * Math.cos(a), 128 + 52 * Math.sin(a)); q.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); q.stroke(); q.fillStyle = gold; q.fillRect(124 + r * Math.cos(a), 124 + r * Math.sin(a), 8, 8); }
  disc(54, '#171003'); q.fillStyle = gold; q.font = '900 112px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('₿', 128, 134);

  const hero = add('section', 'hero', `<div id="coin"></div><h1>${[...'Trade With UMAR'].map((c, i) => `<span style="animation-delay:${i * .06}s">${c}</span>`).join('')}</h1>`, 'm');
  const big = document.createElement('canvas'); big.width = big.height = 256; big.getContext('2d').drawImage(coin, 0, 0); hero.firstChild.append(big);
  const top = add('section', 'chartsec', '<canvas id="chart"></canvas>', 'm');
  document.body.prepend(hero, top);

  const path = (d, c, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" ${extra}/>`;
  const line = (y, c) => path(`M10 ${y}H230`, c, 'stroke-dasharray="6 5"');
  const candle = (x, y, h, c) => `<path d="M${x + 7} ${y - 10}v${h + 20}" stroke="${c}" stroke-width="2"/><rect x="${x}" y="${y}" width="14" height="${h}" fill="${c}"/>`;
  const G = '#3ecf9a', Red = '#ff6b57', Y = '#f7b52c';
  const cards = [
    ['Liquidity sweep', 'Price stops utha kar wapas aati hai.', line(42, Y) + path('M10 95L50 45L85 80L130 22L150 60L190 85L228 100', '#fff') + `<circle cx="130" cy="22" r="11" fill="none" stroke="${Red}" stroke-width="3"/>`],
    ['Structure shift', 'Mazboot candle rukh badalne ka ishara deti hai.', line(78, Y) + candle(30, 55, 22, G) + candle(65, 35, 25, G) + candle(100, 22, 18, G) + candle(135, 35, 28, Red) + candle(170, 58, 48, Red)],
    ['Fair value gap', 'Entry gap ke darmiyan se.', `<rect x="10" y="45" width="220" height="28" fill="${Y}" opacity=".3"/>` + candle(60, 20, 25, Red) + candle(110, 35, 55, Red) + candle(160, 73, 25, Red)],
    ['Risk pehle', 'Har trade ka stop loss pehle se tay.', `<rect x="20" y="15" width="200" height="45" fill="${G}" opacity=".3"/><rect x="20" y="60" width="200" height="25" fill="${Red}" opacity=".4"/>` + line(60, '#fff') + path('M25 60L70 72L120 45L160 52L215 18', '#fff')],
    ['Email alerts', 'Naya signal seedha inbox mein.', `<rect x="60" y="25" width="120" height="75" rx="8" fill="none" stroke="#fff" stroke-width="3"/>` + path('M62 30L120 70L178 30', '#fff') + `<circle cx="180" cy="25" r="13" fill="${Y}"/>`]
  ];
  const list = add('section', 'cardsec', `<div id="cards">${cards.map(([a, b, s]) => `<div class="card"><svg viewBox="0 0 240 115">${s}</svg><b>${a}</b><p>${b}</p></div>`).join('')}</div>`, 'm');
  // Card dabane par tafseel. Tasveerein khud draw ki hui, samjhane ke liye (asli price nahi).
  const tx = (x, y, s, c = '#fff') => `<text x="${x}" y="${y}" fill="${c}" font-size="9" font-family="system-ui">${s}</text>`;
  const dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${c}" stroke-width="2"/>`;
  const more = [
    { p: ['Liquidity woh jagah hai jahan bohat se stop loss jama hote hain, aam tor par purane high ke upar aur low ke neeche.', 'Kitab ke mutabiq bari liquidity: pichhle din, hafte aur mahine ke high aur low. Bara timeframe zyada ahem hai.', 'Price level ke paar ja kar wapas band ho to isay sweep kehte hain. Sirf sweep par trade nahi, structure shift ka intezar karo.'], ref: 'PDF pages 2 se 12',
      f: [['Upar ki sweep: short ka ishara', line(40, Y) + tx(12, 34, 'Pichhle din ka high', Y) + path('M10 98L50 45L85 78L135 22L155 60L190 88L228 106', '#fff') + dot(135, 22, Red) + tx(146, 20, 'Stops uthaye', Red)],
        ['Neeche ki sweep: long ka ishara', line(75, Y) + tx(12, 88, 'Pichhle din ka low', Y) + path('M10 20L50 72L85 40L135 98L155 58L190 32L228 12', '#fff') + dot(135, 98, G) + tx(146, 100, 'Stops uthaye', G)]] },
    { p: ['Structure high aur low ki tarteeb hai. Uptrend mein high aur low dono upar jate hain.', 'Sweep ke baad candle pichhle swing ke paar band ho to rukh badalne ka ishara hai. Sirf wick kaafi nahi.', 'Kitab kehti hai ke mazboot structure woh hai jo gehri retracement ke baad toota ho.'], ref: 'PDF pages 37 se 46',
      f: [['Uptrend se downtrend', line(68, Y) + tx(12, 80, 'Aakhri higher low', Y) + path('M10 100L40 60L60 80L95 35L120 68L145 15L190 95L205 78L230 108', '#fff') + dot(185, 86, Red) + tx(150, 108, 'Band neeche', Red)]] },
    { p: ['Teen candles mein tez move ho aur pehli aur teesri candle ki wick aapas mein na milen, to beech mein khali jagah reh jati hai.', 'Price aksar yeh jagah bharne wapas aati hai. Bot gap ke darmiyan ko entry banata hai.', 'Har gap nahi bharta, is liye stop loss zaroori hai.'], ref: 'PDF pages 107 se 113',
      f: [['Bearish gap', `<rect x="10" y="45" width="220" height="28" fill="${Y}" opacity=".25"/>` + candle(60, 20, 25, Red) + candle(110, 35, 55, Red) + candle(160, 83, 20, Red) + tx(188, 62, 'FVG', Y) + line(59, '#fff') + tx(14, 56, 'Entry')]] },
    { p: ['Stop loss trade lagate waqt hi tay karo aur usay door mat khiskao.', 'Har trade par account ka chhota hissa risk karo, masalan 1%. 10% risk par lagatar 5 loss se account takreeban 41% gir jata hai.', 'Kitab ke mutabiq price structure tor de to stop ko entry par le aao (break even).'], ref: 'PDF pages 169 se 170',
      f: [['Short trade: stop, entry, target', `<rect x="20" y="12" width="200" height="28" fill="${Red}" opacity=".35"/><rect x="20" y="40" width="200" height="65" fill="${G}" opacity=".25"/>` + line(40, '#fff') + tx(24, 24, 'Stop loss') + tx(24, 52, 'Entry') + tx(24, 100, 'Target') + path('M30 62L75 40L110 66L150 58L215 100', '#fff')]] },
    { p: ['Naya signal milne par email mein coin, entry, stop loss, target aur wajah aati hai.', 'GitHub ka schedule late ho sakta hai, is liye trade se pehle maujooda price dekho.', 'Yeh research ke liye hai, munafe ki guarantee nahi.'], ref: '',
      f: [['Signal se inbox tak', [['Scan', 10], ['Signal', 90], ['Email', 170]].map(([n, x]) => `<rect x="${x}" y="42" width="60" height="32" rx="8" fill="none" stroke="${Y}" stroke-width="2"/>` + tx(x + 17, 61, n)).join('') + path('M72 58h16M152 58h16', '#fff')]] }
  ];
  const pop = add('div', 'pop', ''); document.body.append(pop);
  const shut = () => { pop.style.display = 'none'; document.documentElement.style.overflow = ''; };
  const show = i => {
    const m = more[i];
    pop.innerHTML = `<div role="dialog" aria-modal="true"><button>Band karo</button><h2>${cards[i][0]}</h2>${m.f.map(([c, s]) => `<figure><svg viewBox="0 0 240 115">${s}</svg><figcaption>${c}</figcaption></figure>`).join('')}<ul>${m.p.map(x => `<li>${x}</li>`).join('')}</ul>${m.ref ? `<small>Kitab mein dekho: ${m.ref}</small>` : ''}</div>`;
    pop.style.display = 'block'; pop.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; pop.querySelector('button').focus();
  };
  pop.onclick = e => { if (e.target === pop || e.target.tagName === 'BUTTON') shut(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  list.querySelectorAll('.card').forEach((c, i) => {
    c.tabIndex = 0; c.setAttribute('role', 'button'); c.insertAdjacentHTML('beforeend', '<em>Kholne ke liye dabao</em>');
    c.onclick = () => show(i); c.onkeydown = e => { if (e.key === 'Enter') show(i); };
  });
  const stats = add('section', 'stats', '', 'm'), done = add('section', 'donesec', '', 'm');
  document.body.append(list, stats, done);

  // Upar se girte, ghoomte Bitcoin
  const bg = add('canvas', 'fx', ''), b = bg.getContext('2d'); document.body.prepend(bg);
  const coins = Array.from({ length: innerWidth < 700 ? 35 : 80 }, () => ({ x: Math.random(), y: Math.random(), s: 18 + Math.random() * 28, v: .5 + Math.random(), a: Math.random() * 7 }));
  const cv = top.firstChild, g = cv.getContext('2d');
  const wave = i => .5 + Math.sin(i / 7) * .2 + Math.sin(i / 2.3) * .08 + Math.sin(i * 1.7) * .03;
  const fit = (c, x) => { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return [w, h]; };
  function frame(t) {
    if (calm) t = 0;
    const [W, H] = fit(bg, b);
    b.globalAlpha = .75;
    for (const c of coins) {
      const y = ((c.y + t * .00005 * c.v) % 1) * (H + 100) - 50, x = c.x * W + Math.sin(t / 900 * c.v + c.a) * 30;
      b.save(); b.translate(x, y); b.rotate(Math.sin(t / 700 + c.a) * .7); b.scale(Math.max(.15, Math.abs(Math.cos(t / 600 * c.v + c.a))), 1);
      b.drawImage(coin, -c.s / 2, -c.s / 2, c.s, c.s); b.restore();
    }
    // Sajawati chart, asli price nahi
    const [w, h] = fit(cv, g), s = t / 180, off = s % 1, step = w / 48;
    for (let i = 0; i < 49; i++) {
      const k = Math.floor(s) + i, o = wave(k) * h, c = wave(k + 1) * h, x = (i - off) * step, y = Math.min(o, c), len = Math.max(3, Math.abs(o - c));
      g.fillStyle = c < o ? G : Red;
      g.fillRect(x + step * .35, y - 10, 2, len + 20); g.fillRect(x, y, step * .7, len);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const slideIn = els => els.forEach((el, i) => {
    el.classList.add('rv'); if (i % 2) el.classList.add('r');
    new IntersectionObserver(es => el.classList.toggle('in', es[es.length - 1].isIntersecting)).observe(el);
  });
  slideIn([...document.querySelectorAll('.pn,.card')]);

  // Sirf khatam ho chuki trades
  fetch('sent.json?t=' + Date.now()).then(r => r.json()).then(d => {
    const c = d.trades.filter(t => ['win', 'loss', 'timeout'].includes(t.st)).sort((x, y) => y.end - x.end), w = c.filter(t => t.r > 0).length;
    stats.innerHTML = [[c.length ? Math.round(w / c.length * 100) + '%' : '0%', 'Win ratio'], [w, 'Jeeti'], [c.length - w, 'Haari']].map(([n, l], j) => `<div class="box"><strong>${n}</strong>${l}<section>${Array.from({ length: 10 }, (_, i) => `<i style="height:${30 + (i * 37 + j * 23) % 70}%;animation-delay:-${(i * 3 % 10) / 5}s"></i>`).join('')}</section></div>`).join('');
    const esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
    done.innerHTML = `<div class="box" id="done"><table><tr><th>Date</th><th>Coin</th><th>TF</th><th>Side</th><th>Result</th><th>R</th></tr>${c.map(t => `<tr><td>${new Date(t.end).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</td><td>${esc(t.sym)}</td><td>${esc(t.tf || '15m')}</td><td>${t.d > 0 ? 'LONG' : 'SHORT'}</td><td style="color:${t.r > 0 ? G : Red}">${t.r > 0 ? 'Win' : 'Loss'}</td><td>${t.r > 0 ? '+' : ''}${(+t.r).toFixed(2)}</td></tr>`).join('')}</table></div>`;
    slideIn([...stats.children, done.firstChild]);
  }).catch(() => {});
})();
