/* ============================================================
   home.js — SCRUM-46: головна сторінка за макетом дизайнера
   Підключається ПІСЛЯ app.js. Малює повноекранний шар поверх сайту;
   кнопка «Старт» (або Enter) плавно його ховає. Сам сайт під ним уже завантажується.
   ============================================================ */
(() => {
  if (!window.CosmicUI || !window.TEXTS.home) { console.error('home.js: підключіть app.js і texts.js'); return; }
  const {h} = window.CosmicUI, H = window.TEXTS.home;

  const st = document.createElement('style');
  st.textContent = `
.home{position:fixed;inset:0;z-index:1000;background:#0f1829;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;overflow:auto;
  padding-top:max(16px,env(safe-area-inset-top,0px));padding-bottom:max(16px,env(safe-area-inset-bottom,0px));transition:opacity .45s ease,transform .45s ease}
.home.out{opacity:0;transform:scale(1.04);pointer-events:none}
.home svg{width:min(92vw,760px);height:auto;max-height:52vh;flex:none}
.home h2{margin:12px 0 0;font:700 clamp(36px,7vw,64px)/1 "Ubuntu","Segoe UI",system-ui,sans-serif;letter-spacing:.02em;text-align:center}
.home h2 b{color:#7ffcf4;margin-left:.3em}
.home p{margin:0;font-size:clamp(15px,2.2vw,19px)}
.home-go{margin-top:12px;border:0;border-radius:18px;background:#8ffff4;color:#000;font:600 clamp(18px,2.6vw,24px) "Ubuntu","Segoe UI",system-ui,sans-serif;padding:16px 56px;cursor:pointer;transition:transform .15s,box-shadow .15s}
.home-go:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(127,252,244,.35)}
.home-go:focus-visible{outline:3px solid #fff;outline-offset:3px}
@media(prefers-reduced-motion:reduce){.home{transition:none}}`;
  document.head.appendChild(st);

  /* Орбіти як у макеті: 5 еліпсів (rx, ry = 0.6·rx), планети рухаються по 2-й і 3-й */
  const RX = [80, 146, 213, 280, 346], ry = rx => Math.round(rx * .6);
  const path = rx => `M${-rx} 0a${rx} ${ry(rx)} 0 1 0 ${2 * rx} 0a${rx} ${ry(rx)} 0 1 0 ${-2 * rx} 0`;
  const NS = 'http://www.w3.org/2000/svg';
  const art = document.createElementNS(NS, 'svg');
  art.setAttribute('viewBox', '-360 -215 720 430'); art.setAttribute('aria-hidden', 'true');
  art.innerHTML = `
    <defs><radialGradient id="hg"><stop offset="0" stop-color="#f6b83d" stop-opacity=".55"/><stop offset="1" stop-color="#f6b83d" stop-opacity="0"/></radialGradient></defs>
    ${RX.map((rx, i) => `<ellipse id="ho${i}" cx="0" cy="0" rx="${rx}" ry="${ry(rx)}" fill="none" stroke="#2c4a75" stroke-width="1.4"/>`).join('')}
    <circle r="62" fill="url(#hg)"/><circle r="30" fill="#f6b83d"/>
    <circle r="7" fill="#e8613a"><animateMotion dur="26s" repeatCount="indefinite" rotate="0"><mpath href="#hp1"/></animateMotion></circle>
    <circle r="9" fill="#4aa3f0"><animateMotion dur="40s" repeatCount="indefinite" rotate="0"><mpath href="#hp2"/></animateMotion></circle>
    <path id="hp1" d="${path(RX[1])}" fill="none"/><path id="hp2" d="${path(RX[2])}" fill="none"/>`;

  const root = h('div', 'home'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', H.aria);
  const title = h('h2'); title.append(H.title1, h('b', '', H.title2));
  const go = h('button', 'home-go', H.start + ' →');
  root.append(art, title, h('p', '', H.sub), go);
  document.body.append(root); go.focus({preventScroll: true});
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) art.pauseAnimations();

  function start() {
    removeEventListener('keydown', onKey); root.classList.add('out');
    setTimeout(() => root.remove(), 500);
  }
  const onKey = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } };
  go.onclick = start; addEventListener('keydown', onKey);
})();
