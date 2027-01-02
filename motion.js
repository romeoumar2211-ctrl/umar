// Naya design aur heavy animation. Trading logic ko nahi chherta.
(function () {
  const css = `html{background:#050506!important}body{background:transparent!important}html,body{overflow-x:clip}
  :root{--pn:rgba(18,18,20,.86);--ln:rgba(255,255,255,.1);--tx:#f4f4f5;--mu:#9b9ba3;--am:#f4f4f5;--ac:#f4f4f5}
  #fx{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
  .pn{border-radius:18px;transition:border-color .35s}.pn:hover{border-color:rgba(255,255,255,.3)}
  .rv{opacity:0;translate:0 50px;scale:.96}.rv.in{opacity:1;translate:0;scale:1;transition:opacity .9s,translate .9s,scale .9s}
  .m{color:#f4f4f5;font-family:system-ui;text-align:center;position:relative}
  #hero{padding:56px 16px 10px;perspective:700px}
  #hero h1{font:600 clamp(36px,8vw,84px)/1.1 system-ui;margin:28px 0;letter-spacing:-.03em}
  #hero h1 span{display:inline-block;white-space:pre;animation:up 1s cubic-bezier(.2,.8,.2,1) both}
  @keyframes up{from{opacity:0;transform:translateY(50px) rotateX(-90deg);filter:blur(10px)}}
  #coin{width:110px;height:110px;margin:auto;border-radius:50%;display:grid;place-items:center;font:700 64px system-ui;color:#fff;background:radial-gradient(circle at 32% 28%,#ffc46b,#f7931a 55%,#a85d08);box-shadow:0 0 60px rgba(247,147,26,.5),inset 0 0 0 7px rgba(255,255,255,.18);animation:spin 5s linear infinite}
  @keyframes spin{to{transform:rotateY(360deg)}}
  .tall{height:240vh}.stick{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;overflow:hidden}
  #lap{width:min(760px,88vw);perspective:1400px}
  #lid{aspect-ratio:16/10;background:#0c0c0e;border:10px solid #1c1c20;border-radius:18px 18px 4px 4px;transform-origin:bottom;overflow:hidden;box-shadow:0 0 90px rgba(255,255,255,.12)}
  #lid canvas{width:100%;height:100%}
  #base{height:16px;margin:0 -5%;background:linear-gradient(#55555c,#17171a);border-radius:0 0 30px 30px}
  #say{max-width:900px;padding:0 20px;font:500 clamp(24px,4vw,44px)/1.35 system-ui}#say span{opacity:.12;transition:opacity .25s}
  #row{display:flex;gap:22px;align-self:flex-start;padding:0 6vw;will-change:transform}
  .card{flex:0 0 min(440px,80vw);height:300px;border-radius:22px;border:1px solid #2a2a30;background:linear-gradient(150deg,#1b1b20,#08080a);padding:28px;text-align:left;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end}
  .card b{font:600 30px system-ui}.card p{color:#9b9ba3;margin:8px 0 0}
  #big{padding:100px 16px}#big b{display:block;font:600 clamp(90px,22vw,260px)/1 system-ui;background:linear-gradient(#fff,#444);-webkit-background-clip:text;color:transparent}
  #stats{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;padding:0 16px 120px}
  #stats div{width:260px;border:1px solid #2a2a30;border-radius:18px;padding:20px;background:#0c0c0f}#stats strong{font:600 44px system-ui}
  #stats section{display:flex;align-items:flex-end;gap:5px;height:130px;margin-top:16px}
  #stats i{flex:1;background:linear-gradient(#eee,#222);border-radius:3px;transform:scaleY(0);transform-origin:bottom;transition:transform 1s cubic-bezier(.2,.8,.2,1)}#stats .go i{transform:none}
  @media(prefers-reduced-motion:reduce){#coin,#hero span{animation:none}}`;
  const add = (tag, id, html, cls) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; if (cls) e.className = cls; return e; };
  document.head.append(add('style', 'mcss', css));
  // Page ka purana naam wala heading chhupa do, naam ab sirf upar hai.
  document.querySelectorAll('h1').forEach(h => { if (h.textContent.trim().startsWith('Trade With UMAR')) h.style.display = 'none'; });

  const name = [...'Trade With UMAR'].map((c, i) => `<span style="animation-delay:${i * .07}s">${c}</span>`).join('');
  const hero = add('section', 'hero', `<div id="coin">₿</div><h1>${name}</h1>`, 'm');
  const lap = add('section', 'lapsec', `<div class="stick"><div id="lap"><div id="lid"><canvas width="960" height="600"></canvas></div><div id="base"></div></div></div>`, 'm tall');
  const say = add('section', 'saysec', `<div class="stick"><div id="say">${'Har signal ke saath entry, stop loss, target aur wajah. Pehle samjho, phir faisla karo. Risk chhota rakho aur record dekhte raho.'.split(' ').map(w => `<span>${w}</span>`).join(' ')}</div></div>`, 'm tall');
  const cards = [['Liquidity sweep', 'Price stops utha kar wapas aati hai.'], ['Structure shift', 'Mazboot candle rukh badalne ka ishara deti hai.'], ['Fair value gap', 'Entry gap ke darmiyan se.'], ['Risk pehle', 'Har trade ka stop loss pehle se tay.'], ['Email alerts', 'Naya signal seedha inbox mein.']];
  const slide = add('section', 'slidesec', `<div class="stick"><div id="row">${cards.map(([a, b]) => `<div class="card"><b>${a}</b><p>${b}</p></div>`).join('')}</div></div>`, 'm tall');
  const big = add('section', 'big', '<b>0</b>Signals (pichhle 30 din)', 'm');
  const stats = add('section', 'stats', '', 'm');
  document.body.prepend(hero, lap);
  document.body.append(say, slide, big, stats);

  // Sitare jo upar ki taraf behte hain
  const bg = add('canvas', 'fx', ''), b = bg.getContext('2d'); document.body.prepend(bg);
  const dots = Array.from({ length: 110 }, () => [Math.random(), Math.random(), Math.random()]);
  // Laptop screen ka chalta chart (sirf sajawat, asli price nahi)
  const cv = lap.querySelector('canvas'), g = cv.getContext('2d');
  const wave = i => 300 + Math.sin(i / 7) * 110 + Math.sin(i / 2.3) * 40 + Math.sin(i * 1.7) * 18;
  const prog = el => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); };
  const lid = lap.querySelector('#lid'), words = say.querySelectorAll('span'), row = slide.querySelector('#row');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function frame(t) {
    if (calm) t = 0;
    if (bg.width !== innerWidth || bg.height !== innerHeight) { bg.width = innerWidth; bg.height = innerHeight; }
    b.clearRect(0, 0, bg.width, bg.height);
    for (const [x, y, z] of dots) { b.fillStyle = `rgba(255,255,255,${.15 + z * .5})`; b.fillRect(x * bg.width, (((y - t * .00002 * (z + .3) - scrollY * z * .0003) % 1 + 1) % 1) * bg.height, z * 2.4, z * 2.4); }
    const p = prog(lap), open = Math.min(1, p * 1.8);
    lid.style.transform = `rotateX(${calm ? 0 : -85 * (1 - open)}deg)`;
    lap.querySelector('#lap').style.transform = `scale(${.85 + p * .25})`;
    g.clearRect(0, 0, 960, 600);
    const s = t / 180, off = s % 1;
    for (let i = 0; i < 49; i++) {
      const k = Math.floor(s) + i, o = wave(k), c = wave(k + 1), x = (i - off) * 20;
      g.fillStyle = c < o ? '#3ecf9a' : '#ff6b57';
      g.fillRect(x + 6, Math.min(o, c) - 22, 2, Math.abs(o - c) + 44);
      g.fillRect(x, Math.min(o, c), 14, Math.max(4, Math.abs(o - c)));
    }
    const n = Math.round(prog(say) * 1.15 * words.length);
    words.forEach((w, i) => w.style.opacity = i < n ? 1 : .12);
    row.style.transform = `translateX(${-prog(slide) * Math.max(0, row.scrollWidth - innerWidth)}px)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const count = (el, end, suffix) => { const t0 = performance.now(); (function step(t) { const k = Math.max(0, Math.min(1, (t - t0) / 2000)); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(step); })(t0); };
  const see = (el, fn) => { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }); io.observe(el); };
  document.querySelectorAll('.pn').forEach(p => { p.classList.add('rv'); see(p, () => p.classList.add('in')); });
  fetch('sent.json?t=' + Date.now()).then(r => r.json()).then(d => {
    const c = d.trades.filter(t => ['win', 'loss', 'timeout'].includes(t.st)), w = c.filter(t => t.r > 0).length;
    see(big, () => count(big.firstChild, d.trades.length, ''));
    [[c.length ? w / c.length * 100 : 0, '%', 'Win ratio'], [c.length, '', 'Khatam trades'], [w, '', 'Jeeti hui trades']].forEach(([n, s, label], j) => {
      const box = document.createElement('div');
      box.innerHTML = `<strong>0</strong><br>${label}<section>${Array.from({ length: 12 }, (_, i) => `<i style="height:${25 + (i * 37 + j * 23) % 75}%;transition-delay:${i * .06}s"></i>`).join('')}</section>`;
      stats.append(box); see(box, () => { box.classList.add('go'); count(box.firstChild, n, s); });
    });
  }).catch(() => big.remove());
})();
