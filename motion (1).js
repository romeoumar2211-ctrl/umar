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
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); el.classList.add('in'); } }); io.observe(el);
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
