// Naya design aur animation. Trading logic ko nahi chherta.
(function () {
  const css = `:root{--pn:rgba(18,18,20,.86);--ln:rgba(255,255,255,.1);--tx:#f4f4f5;--mu:#9b9ba3;--am:#f4f4f5;--ac:#f4f4f5}
  html,body{background:#050506!important}
  .pn{border-radius:18px;transition:transform .35s,border-color .35s}
  .pn:hover{transform:translateY(-3px);border-color:rgba(255,255,255,.3)}
  .rv{opacity:0;translate:0 36px}.rv.in{opacity:1;translate:0 0;transition:opacity .8s,translate .8s,transform .35s}
  #hero{text-align:center;padding:48px 16px 28px;color:#f4f4f5;perspective:700px}
  #hero h1{font:600 clamp(30px,7vw,60px)/1.1 system-ui;margin:18px 0;letter-spacing:-.02em}
  #hero h1 span{display:inline-block;margin:0 .14em;opacity:0;animation:up .8s forwards}
  @keyframes up{from{opacity:0;transform:translateY(30px);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
  #coin{width:96px;height:96px;margin:auto;border-radius:50%;display:grid;place-items:center;font:700 56px system-ui;color:#fff;background:radial-gradient(circle at 32% 28%,#ffc46b,#f7931a 55%,#a85d08);box-shadow:0 0 50px rgba(247,147,26,.45),inset 0 0 0 6px rgba(255,255,255,.18);animation:spin 5s linear infinite}
  @keyframes spin{to{transform:rotateY(360deg)}}
  #nums{display:flex;justify-content:center;gap:28px;flex-wrap:wrap}#nums b{display:block;font:600 38px system-ui}#nums small{color:#9b9ba3}
  #bars{display:flex;align-items:flex-end;justify-content:center;gap:5px;height:80px;margin-top:22px}
  #bars i{width:9px;border-radius:3px;background:linear-gradient(#fff,#333);transform-origin:bottom;animation:grow 1.4s ease-in-out infinite alternate}
  @keyframes grow{from{transform:scaleY(.35)}}
  @media(prefers-reduced-motion:reduce){#coin,#bars i{animation:none}}`;
  const add = (tag, id, html) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; return e; };
  document.head.append(add('style', 'mcss', css));
  const words = 'Trade With UMAR. Signals jo aap samajh sako.'.split(' ').map((w, i) => `<span style="animation-delay:${i * .12}s">${w}</span>`).join(' ');
  const hero = add('section', 'hero', `<div id="coin">₿</div><h1>${words}</h1><div id="nums"></div><div id="bars">${Array.from({ length: 22 }, (_, i) => `<i style="height:${30 + (i * 37) % 50}px;animation-delay:-${(i % 7) * .2}s"></i>`).join('')}</div>`);
  document.body.prepend(hero);
  const count = (el, end, suffix) => { const t0 = performance.now(); (function step(t) { const k = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(step); })(t0); };
  fetch('sent.json?t=' + Date.now()).then(r => r.json()).then(d => {
    const c = d.trades.filter(t => ['win', 'loss', 'timeout'].includes(t.st)), w = c.filter(t => t.r > 0).length;
    [[d.trades.length, '', 'Signals (30 din)'], [c.length ? w / c.length * 100 : 0, '%', 'Win ratio'], [c.length, '', 'Khatam trades']].forEach(([n, s, label]) => {
      const box = document.createElement('div'); box.innerHTML = '<b></b><small>' + label + '</small>'; hero.querySelector('#nums').append(box); count(box.firstChild, n, s);
    });
  }).catch(() => {});
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }));
    document.querySelectorAll('.pn').forEach(p => { p.classList.add('rv'); io.observe(p); });
  }
})();
