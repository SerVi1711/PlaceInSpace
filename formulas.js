/* ============================================================
   formulas.js — SCRUM-47: панель «Формули та пояснення» внизу сторінки
   Підключається ПІСЛЯ configs.js. Існуючі файли не змінює.
   • панель під галактикою, висоту регулює «ручка» (мишею/пальцем або стрілками ↑ ↓; подвійний клік — згорнути);
   • вміст залежить від розділу: 1/2/3 закон Кеплера, Екскурс, Конфігурації планет;
   • формули, кроки й пояснення беруться з бекенда (main.py):
       /api/kepler/ellipse · /api/kepler/second-law · /api/kepler/periods · /api/kepler/velocity ·
       /api/planets/configurations/synodic та короткі повідомлення про події з /api/planets/configurations/check|step
   • на сайті НЕМАЄ копії формул чи розрахунків: усе приходить із сервера. Щойно сторінка завантажилась,
     панель одразу підтягує формули з бекенда; якщо сервер не відповів — це видно в заголовку, а запит повторюється.
   ============================================================ */
(() => {
  if (!window.CosmicUI || !window.TEXTS.fx) { console.error('formulas.js: підключіть app.js і texts.js'); return; }
  const {S, $, h} = window.CosmicUI, X = window.TEXTS.fx;
  const API = window.COSMIC_API || 'http://localhost:8000';
  const KEY = {'Меркурій': 'mercury', 'Венера': 'venus', 'Земля': 'earth', 'Марс': 'mars', 'Юпітер': 'jupiter', 'Сатурн': 'saturn', 'Уран': 'uranus', 'Нептун': 'neptune'};
  const INNER = ['mercury', 'venus'];
  const r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4;

  /* ===== СТИЛІ ===== */
  const st = document.createElement('style');
  st.textContent = `
.main{--fx-h:200px}
.fx-grip{flex:none;height:14px;cursor:ns-resize;display:grid;place-items:center;touch-action:none;background:#241b45;border-top:1px solid #4a3f78}
.fx-grip::before{content:"";width:46px;height:4px;border-radius:2px;background:#6d6a92;transition:background .15s}
.fx-grip:hover::before,.fx-grip:focus-visible::before,.fx-grip.drag::before{background:var(--cy)}
.fx-grip:focus-visible{outline:2px solid var(--cy);outline-offset:-2px}
.fx{flex:none;height:var(--fx-h);display:flex;flex-direction:column;background:#241b45;min-height:0}
.fx-hd{flex:none;display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:2px 18px 8px;flex-wrap:wrap}
.fx-hd h2{margin:0;font-size:15px}.fx-hd h2 span{color:var(--cy);font-weight:600}
.fx-hd small{font-size:11px;color:var(--mu)}.fx-hd small.bad{color:#ffb86b}
.fx-bd{flex:1;min-height:0;overflow:auto;padding:0 18px 14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px;align-content:start}
.fx-bd h3{margin:0 0 8px;font-size:12px;color:var(--mu);font-weight:600;text-transform:uppercase;letter-spacing:.05em}
.fx-fm{display:flex;flex-direction:column;gap:7px}
.fx-fm div{display:flex;flex-direction:column;gap:1px}
.fx-fm code{font:600 13px ui-monospace,Consolas,monospace;color:var(--cy)}.fx-fm span{font-size:11px;color:var(--mu)}
.fx-sv{font:600 14px ui-monospace,Consolas,monospace;color:var(--cy);margin-bottom:8px}
.fx-st{display:flex;flex-direction:column;gap:2px;border:1px solid #5a4f8c;background:#2d2250;border-radius:8px;padding:7px 10px;margin-bottom:6px;font-size:12px;line-height:1.4}
.fx-st b{font-size:11px;color:var(--mu);font-weight:600}.fx-st em{font-style:normal;color:var(--cy);font-weight:600}
.fx-sub{font-size:12px;color:var(--cy);margin:0 0 6px}
.fx-ex{display:flex;flex-direction:column;gap:8px;font-size:13px;line-height:1.5}.fx-ex p{margin:0}
.fx-ex .ev{border-left:3px solid var(--cy);padding-left:10px}
.fx-ex .mu{color:var(--mu);font-size:12px}
.fx-gl{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:7px;font-size:12px;line-height:1.45}.fx-gl li{color:var(--mu)}.fx-gl b{color:var(--cy);margin-right:6px}
.fx.min .fx-bd{display:none}
.pc{bottom:calc(var(--fx-h) + 24px)}
@media(max-width:800px){.pc{bottom:0}}`;
  document.head.appendChild(st);

  /* ===== РОЗМІТКА: ручка + панель під блоком .work ===== */
  const main = $('.main'), work = $('.work');
  const grip = h('div', 'fx-grip'); grip.tabIndex = 0; grip.title = X.resize;
  grip.setAttribute('role', 'separator'); grip.setAttribute('aria-orientation', 'horizontal'); grip.setAttribute('aria-label', X.resize);
  const panel = h('section', 'fx'); panel.setAttribute('aria-live', 'polite');
  const hd = h('div', 'fx-hd'), ttl = h('h2'), status = h('small'), bd = h('div', 'fx-bd');
  hd.append(ttl, status); panel.append(hd, bd); work.after(grip, panel);

  /* ===== РЕГУЛЮВАННЯ ВИСОТИ ===== */
  const MIN = 44, DEF = 200;
  let height = DEF;
  try { const v = +localStorage.getItem('fxHeight'); if (v >= MIN) height = v; } catch (e) {}
  const maxH = () => Math.max(MIN, main.clientHeight - 44 - 14 - 140);          // лишаємо місце для галактики
  const setH = v => {
    height = Math.round(Math.min(maxH(), Math.max(MIN, v)));
    main.style.setProperty('--fx-h', height + 'px'); panel.classList.toggle('min', height <= MIN + 4);
    grip.setAttribute('aria-valuenow', height); grip.setAttribute('aria-valuemin', MIN);
    try { localStorage.setItem('fxHeight', height); } catch (e) {}
  };
  let y0 = 0, h0 = 0;
  grip.addEventListener('pointerdown', e => { y0 = e.clientY; h0 = height; grip.setPointerCapture(e.pointerId); grip.classList.add('drag'); });
  grip.addEventListener('pointermove', e => { if (grip.hasPointerCapture(e.pointerId)) setH(h0 + (y0 - e.clientY)); });
  const endDrag = () => grip.classList.remove('drag');
  grip.addEventListener('pointerup', endDrag); grip.addEventListener('pointercancel', endDrag);
  grip.addEventListener('dblclick', () => setH(height <= MIN + 4 ? DEF : MIN));
  grip.addEventListener('keydown', e => {
    const k = {ArrowUp: 24, ArrowDown: -24}[e.key];
    if (k) { e.preventDefault(); setH(height + k); }
    else if (e.key === 'Home') { e.preventDefault(); setH(MIN); } else if (e.key === 'End') { e.preventDefault(); setH(9999); }
  });
  addEventListener('resize', () => setH(height));
  setH(height);

  /* ===== МАЛЮВАННЯ ===== */
  /* Крок від сервера «Крок N: опис = результат» → картка: заголовок + кожна формула окремим рядком, результат підсвічено */
  const split = s => { s = String(s); const j = s.indexOf(':'); return j > 0 && j < 12 ? [s.slice(0, j).trim(), s.slice(j + 1).trim()] : ['', s.trim()]; };
  function stepEl(s) {
    const [t, b] = split(s), d = h('div', 'fx-st');
    if (t) d.append(h('b', '', t));
    b.split(/;\s+/).forEach(part => {                                // на випадок кількох виразів в одному кроці
      const f = h('span'), i = part.lastIndexOf('=');
      if (i > 0) f.append(part.slice(0, i + 1) + ' ', h('em', '', part.slice(i + 1).trim())); else f.textContent = part;
      d.append(f);
    });
    return d;
  }
  const sec = (title, ...nodes) => { const d = h('div'); d.append(h('h3', '', title), ...nodes); return d; };

  /* model: {formulas:[[вираз, пояснення]], groups:[{head, steps}], explain:[рядки], gloss:[[термін, текст]], event} */
  function paint(model, note, bad) {
    ttl.replaceChildren(X.title + ' · ', h('span', '', X.sec[currentSection()]));
    status.textContent = note || ''; status.className = bad ? 'bad' : '';
    const cols = [], fm = h('div', 'fx-fm');
    (model.formulas || []).forEach(([f, d]) => { const x = h('div'); x.append(h('code', '', f), h('span', '', d)); fm.append(x); });   // одна формула — один рядок
    if (model.formulas && model.formulas.length) cols.push(sec(X.formulas, fm));
    if (model.groups && model.groups.length) {
      const g = h('div');
      model.groups.forEach(gr => { if (gr.head) g.append(h('p', 'fx-sub', gr.head)); gr.steps.forEach(s => g.append(stepEl(s))); });
      cols.push(sec(X.steps, g));
    }
    const ex = h('div', 'fx-ex');
    (model.explain || []).filter(Boolean).forEach(t => ex.append(h('p', '', t)));
    if (model.event) ex.append(h('p', 'ev', `${X.cfgEvent}: ${model.event}`));
    if (model.note) ex.append(h('p', 'mu', model.note));
    if (ex.childNodes.length) cols.push(sec(X.explain, ex));
    if (model.gloss && model.gloss.length) {
      const ul = h('ul', 'fx-gl');
      model.gloss.forEach(([t, d]) => { const li = h('li'); li.append(h('b', '', t), d); ul.append(li); });
      cols.push(sec(X.glossary, ul));
    }
    bd.replaceChildren(...cols);
  }

  /* ===== ДАНІ: спершу відповіді сервера (main.py) ===== */
  async function get(path, p, signal) {
    const r = await fetch(API + path + (p ? '?' + new URLSearchParams(p) : ''), {signal});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const ANG = 0;                                                // кут точки орбіти, для якої сервер рахує швидкість в екскурсі

  /* Формули й позначення беремо лише з відповіді сервера (поля formulas / glossary) */
  const fmls = d => Array.isArray(d && d.formulas) ? d.formulas.map(o => [o.expr, o.desc || '']) : [];
  const gls = d => Array.isArray(d && d.glossary) ? d.glossary.map(o => [o.term, o.text]) : [];

  /* Сервер «прокидається» довго (Render), тому всі розділи запитуємо одразу при завантаженні сторінки.
     Відповіді з порожнім вибором (формули без чисел) кладемо в кеш і показуємо, поки користувач нічого не обрав. */
  const BASE = {l1: ['/api/kepler/ellipse'], l2: ['/api/kepler/second-law'], l3: ['/api/kepler/periods'],
                tour: ['/api/kepler/velocity'], cfg: ['/api/planets/configurations/synodic', {planet: 'mars'}]};
  const cache = {};
  const prefetch = k => cache[k] || (cache[k] = get(BASE[k][0], BASE[k][1]).catch(e => { delete cache[k]; throw e; }));
  const warm = () => Object.keys(BASE).forEach(k => prefetch(k).then(() => { if (currentSection() === k) schedule(0); }).catch(() => {}));
  async function base(k) { try { return await prefetch(k); } catch (e) { return {}; } }

  let retry = 0;
  async function load(name, path, p, signal) {                 // → [дані, true, якщо відповів сервер]
    const d = await get(path, p, signal); retry = 0; return [d, true];
  }

  /* ===== ЩО ПОКАЗУВАТИ ===== */
  let tourPlanet = null, evt = null;                           // планета в картці екскурсу; остання подія конфігурації
  const tourBtn = $('.side').querySelectorAll('.bt')[1];
  const tourOpen = () => { const w = tourBtn.nextElementSibling; return !!w && !w.hidden; };
  const currentSection = () => S.cfg && S.cfg.on ? 'cfg' : S.law ? 'l' + S.law : tourOpen() ? 'tour' : 'none';
  let ctl = null, token = 0, tm;
  let calc3 = null;                                            // 3 закон: значення на момент натискання «Розрахувати період»

  async function refresh() {
    ctl && ctl.abort(); ctl = new AbortController(); const sig = ctl.signal, my = ++token, s = currentSection();
    const show = (m, ok) => { if (my === token) paint(m, ok ? '' : X.err, !ok); };
    try {
      if (s === 'none') return paint({formulas: [], explain: [X.none]});
      if (s === 'l1') {
        paint({formulas: []}, X.loading);
        const [d, ok] = await load('ellipse', '/api/kepler/ellipse', {a: S.a, e: S.e}, sig);
        show({formulas: fmls(d), groups: [{steps: d.steps}], explain: [d.explanation]}, ok);
      } else if (s === 'l2') {
        paint({formulas: []}, X.loading);
        const [d, ok] = await load('second', '/api/kepler/second-law', {angle_deg: S.theta, e: S.e, sectors: S.n, days: S.dt, a: S.a}, sig);
        show({formulas: fmls(d), groups: [{head: d.formula_text, steps: d.steps}], explain: [d.explanation, d.velocity_note]}, ok);
      } else if (s === 'l3') {
        if (!calc3) return paint({formulas: fmls(await base('l3')), explain: [X.calcWait]});            // до натискання кнопки розрахунку немає
        const c = calc3;
        paint({formulas: []}, X.loading);
        const [d, ok] = await load('periods', '/api/kepler/periods', {a1: c.a1, a2: c.a2}, sig);
        show({formulas: fmls(d), explain: [d.comparison],
          groups: [{head: `${X.planet} 1 · ${c.p1} · a₁ = ${c.a1} а.о.`, steps: d.planet1.steps}, {head: `${X.planet} 2 · ${c.p2} · a₂ = ${c.a2} а.о.`, steps: d.planet2.steps}]}, ok);
      } else if (s === 'tour') {
        if (!tourPlanet) return my === token && paint({formulas: fmls(await base('tour')), explain: [X.pick]});
        paint({formulas: [], explain: [X.pick]}, X.loading);
        const [d, ok] = await load('velocity', '/api/kepler/velocity', {planet: KEY[tourPlanet], angle_deg: ANG}, sig);
        show({formulas: fmls(d), groups: [{head: tourPlanet, steps: d.steps}], explain: [d.explanation], note: X.tourNote.replace('{a}', ANG)}, ok);
      } else {
        const key = KEY[S.cfg.planet];
        if (!key) { const b = await base('cfg'); return my === token && paint({formulas: fmls(b), gloss: gls(b), explain: [X.cfgPick], note: X.cfgNote}); }
        paint({formulas: [], explain: [X.cfgPick]}, X.loading);
        const [d, ok] = await load('synodic', '/api/planets/configurations/synodic', {planet: key}, sig);
        const e = evt && evt.planet === S.cfg.planet ? evt.explanation : '';          // коротке повідомлення про подію (від сервера)
        show({formulas: fmls(d), gloss: gls(d), groups: [{head: S.cfg.planet, steps: d.steps}], explain: [d.explanation], event: e, note: X.cfgNote}, ok);
      }
    } catch (e) {
      if (e.name === 'AbortError' || my !== token) return;
      console.warn('[formulas]', e); paint({formulas: []}, X.err, true);
      if (retry++ < 6) schedule(4000);                          // сервер ще прокидається — пробуємо ще раз
    }
  }

  const schedule = (ms = 300) => { clearTimeout(tm); tm = setTimeout(refresh, ms); };
  let prevSec = currentSection();
  const isStale = () => calc3 && (S.a1 !== calc3.a1 || S.a2 !== calc3.a2 || S.p1 !== calc3.p1 || S.p2 !== calc3.p2);
  addEventListener('kepler:state', () => {
    const cur = currentSection(), was = prevSec; prevSec = cur;
    if (cur === 'l3' && was === 'l3') { if (isStale()) { status.textContent = X.stale; status.className = 'bad'; } else if (calc3) { status.textContent = ''; status.className = ''; } return; }   // у 3 законі розрахунок оновлює лише кнопка
    if (cur !== 'l3') calc3 = null;
    if (!S.cfg.on || (evt && evt.planet !== S.cfg.planet)) evt = null; schedule(); });

  /* Вибір планети в конфігураціях (список або клік у галактиці) сам по собі стан S не сповіщає — оновлюємо панель */
  document.addEventListener('click', e => { if (e.target.closest('.pl-list button')) schedule(60); });
  addEventListener('message', e => { if (e.data && e.data.type === 'focus') schedule(120); });

  /* Планета, відкрита в картці екскурсу (planetcard.js) */
  const card = $('.pc');
  if (card) new MutationObserver(() => {
    const n = card.classList.contains('open') ? (card.querySelector('h2') || {}).textContent : null;
    if ((n || null) !== tourPlanet) { tourPlanet = n || null; if (currentSection() === 'tour') schedule(80); }
  }).observe(card, {attributes: true, attributeFilter: ['class'], childList: true});

  /* Пояснення подій конфігурацій (відповіді сервера, які вже запитує configs.js) */
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (...a) => {
    const p = nativeFetch(...a);
    try {
      if (String(a[0]).includes('/api/planets/configurations/'))
        p.then(r => r.clone().json()).then(j => {
          if (j && j.configuration && j.explanation && (!evt || evt.explanation !== j.explanation)) { evt = j; if (currentSection() === 'cfg') schedule(60); }
        }).catch(() => {});
    } catch (e) {}
    return p;
  };

  $('.side').addEventListener('click', e => { if (e.target.closest('.bt')) schedule(60); });   // відкрили/згорнули розділ
  addEventListener('kepler:calc', () => { calc3 = {a1: S.a1, a2: S.a2, p1: S.p1, p2: S.p2}; if (height <= MIN + 4) setH(DEF); schedule(0); });      // «Розрахувати період» (3 закон) відкриває панель
  warm(); refresh();
})();
