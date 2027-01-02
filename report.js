// Trades ki report: bot ke andar button, aur GitHub Actions se email. Ek hi file.
(function () {
  const WF = 'https://github.com/romeoumar2211-ctrl/umar/actions/workflows/report.yml';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const R = n => (n >= 0 ? '+' : '') + n.toFixed(2) + 'R';
  const date = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const NAMES = { win: 'Win', loss: 'Loss', timeout: 'Time out', expired: 'Entry nahi lagi', open: 'Chal rahi', pending: 'Pending' };

  function build(all, full) {
    const list = all.filter(t => full || Date.now() - t.sent <= 7 * 864e5).sort((a, b) => b.sent - a.sent);
    const closed = list.filter(t => ['win', 'loss', 'timeout'].includes(t.st));
    const wins = closed.filter(t => t.r > 0).length, total = closed.reduce((a, t) => a + t.r, 0);
    const title = full ? 'Full report (pichhle 30 din)' : 'Weekly report (pichhle 7 din)';
    const line = `${list.length} trades, ${closed.length} khatam: ${wins} win, ${closed.length - wins} loss. Win ratio ${closed.length ? (wins / closed.length * 100).toFixed(0) : 0}%, total ${R(total)}.`;
    const rows = list.map(t => `<tr><td>${date(t.sent)}</td><td>${esc(t.sym)}</td><td>${esc(t.tf || '15m')}</td><td>${t.d > 0 ? 'LONG' : 'SHORT'}</td><td>${esc(t.g)}</td><td>${NAMES[t.st] || esc(t.st)}</td><td>${typeof t.r === 'number' ? R(t.r) : ''}</td></tr>`).join('');
    return { title, html: `<h3>${title}</h3><p><b>${line}</b></p><table cellpadding="5" style="border-collapse:collapse;font-size:13px;text-align:left"><tr><th>Date (PK)</th><th>Coin</th><th>TF</th><th>Side</th><th>Grade</th><th>Result</th><th>R</th></tr>${rows}</table><p style="font-size:12px">Ye email signals ka record hai, demo account ka nahi.</p>`, text: title + '\n' + line };
  }

  if (typeof document !== 'undefined') {
    const el = (tag, css, html) => { const e = document.createElement(tag); e.style.cssText = css; e.innerHTML = html; return e; };
    const btn = el('button', 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9998;padding:10px 16px;border-radius:20px;border:0;background:#f4f4f5;color:#111;font-weight:700', 'Report');
    const box = el('div', 'position:fixed;inset:0;z-index:9999;background:#0b0b0d;color:#f4f4f5;overflow:auto;padding:16px;display:none', '<button data-k="w">Weekly</button> <button data-k="f">Full</button> <button data-k="x">Band karo</button> <a href="' + WF + '" target="_blank" rel="noopener" style="color:#fff;margin-left:8px">Email par bhejo</a><div style="overflow-x:auto"></div>');
    const out = box.querySelector('div');
    const show = async full => {
      out.textContent = 'Load ho raha hai...';
      try { out.innerHTML = build((await (await fetch('sent.json?t=' + Date.now())).json()).trades || [], full).html; }
      catch (e) { out.textContent = 'Record load nahi hua. Internet check karo.'; }
    };
    btn.onclick = () => { box.style.display = 'block'; show(false); };
    box.onclick = e => { const k = e.target.dataset && e.target.dataset.k; if (k === 'x') box.style.display = 'none'; else if (k) show(k === 'f'); };
    document.body.append(btn, box);
    return;
  }

  (async () => {
    const S = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'sent.json'), 'utf8'));
    const full = process.env.TYPE === 'full', m = build(S.trades || [], full);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Trade With UMAR <onboarding@resend.dev>', to: [process.env.EMAIL_TO], subject: m.text.split('\n')[0], html: m.html, text: m.text }) });
    if (!r.ok) { console.log('Email nahi gayi:', r.status, await r.text()); process.exit(1); }
    console.log('Email chali gayi.', m.text);
  })();
})();
