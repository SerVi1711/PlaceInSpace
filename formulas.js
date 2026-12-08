/* ============================================================
   formulas.js — SCRUM-47: панель «Формули та пояснення» внизу сторінки
   Підключається ПІСЛЯ configs.js. Існуючі файли не змінює.
   • панель під галактикою, висоту регулює «ручка» (мишею/пальцем або стрілками ↑ ↓; подвійний клік — згорнути);
   • вміст залежить від розділу: 1/2/3 закон Кеплера, Екскурс, Конфігурації планет;
   • формули, кроки й пояснення беруться з бекенда (main.py):
       /api/kepler/ellipse · /api/kepler/second-law · /api/kepler/periods · /api/kepler/velocity ·
       /api/planets/{name} та пояснення подій з /api/planets/configurations/*
   • якщо сервер не відповідає — ті самі формули рахуються на сайті, і це видно в заголовку.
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
.fx-ex ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:3px;font-size:12px}.fx-ex li b{color:var(--cy);display:inline-block;min-width:74px}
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
  const split = s => { s = String(s); const j = s.indexOf(':'); return j > 0 && j < 12 ? [s.slice(0, j).trim(), s.slice(j + 1).trim()] : ['', s.trim()]; };
  function stepEl(s) {                                          // «Крок N: опис = результат» → заголовок + формула з підсвіченим результатом
    const [t, b] = split(s), d = h('div', 'fx-st'), i = b.lastIndexOf('=');
    if (t) d.append(h('b', '', t));
    const f = h('span'); if (i > 0) f.append(b.slice(0, i + 1) + ' ', h('em', '', b.slice(i + 1).trim())); else f.textContent = b;
    d.append(f); return d;
  }
  const sec = (title, ...nodes) => { const d = h('div'); d.append(h('h3', '', title), ...nodes); return d; };

  /* model: {formulas:[[ф, пояснення]], sv: рядок-формула від сервера, groups:[{head, steps}], explain:[рядки], list:[[кут, назва]], event, note} */
  function paint(model, note, bad) {
    const name = X.sec[currentSection()];
    ttl.replaceChildren(X.title + ' · ', h('span', '', name));
    status.textContent = note || ''; status.className = bad ? 'bad' : '';
    const cols = [];
    const fm = h('div', 'fx-fm');
    (model.formulas || []).forEach(([f, d]) => { const x = h('div'); x.append(h('code', '', f), h('span', '', d)); fm.append(x); });
    cols.push(sec(X.formulas, ...(model.sv ? [h('div', 'fx-sv', model.sv)] : []), fm));
    if (model.groups && model.groups.length) {
      const g = h('div');
      model.groups.forEach(gr => { if (gr.head) g.append(h('p', 'fx-sub', gr.head)); gr.steps.forEach(s => g.append(stepEl(s))); });
      cols.push(sec(X.steps, g));
    }
    const ex = h('div', 'fx-ex');
    (model.explain || []).forEach(t => ex.append(h('p', '', t)));
    if (model.list) { const ul = h('ul'); model.list.forEach(([a, n]) => { const li = h('li'); li.append(h('b', '', a), n); ul.append(li); }); ex.append(ul); }
    if (model.event) ex.append(h('p', 'ev', `${X.cfgEvent}: ${model.event}`));
    if (model.note) ex.append(h('p', 'mu', model.note));
    if (ex.childNodes.length) cols.push(sec(X.explain, ex));
    bd.replaceChildren(...cols);
  }

  /* ===== ДАНІ: сервер, а за його відсутності — той самий розрахунок на сайті ===== */
  async function get(path, p, signal) {
    const r = await fetch(API + path + (p ? '?' + new URLSearchParams(p) : ''), {signal});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const MU = 887.128;
  const LOCAL = {                                              // дзеркало формул main.py (лише запасний варіант)
    ellipse({a, e}) {
      const b = r4(a * Math.sqrt(1 - e * e)), c = r4(a * e), q = r4(a * (1 - e)), Q = r4(a * (1 + e));
      return {formula: 'b = a · √(1 - e²);  c = a · e', steps: [
        `Крок 1: Обчислюємо малу піввісь еліпса: b = ${a} · √(1 - ${e}²) = ${b} а.о.`, `Крок 2: Знаходимо зміщення Сонця від центру у фокус: c = ${a} · ${e} = ${c} а.о.`,
        `Крок 3: Найближча точка до Сонця (перигелій): ${a} · (1 - ${e}) = ${q} а.о.`, `Крок 4: Найвіддаленіша точка від Сонця (афелій): ${a} · (1 + ${e}) = ${Q} а.о.`],
        explanation: `За 1-м законом Кеплера орбіта планети є еліпсом, у одному з фокусів якого розташоване Сонце (зміщене на ${c} а.о. від центру). Через це планета то наближається до Сонця на ${q} а.о., то віддаляється на ${Q} а.о.`};
    },
    second({angle_deg: ang, e, sectors: n, days: d, a}) {
      const b = a * Math.sqrt(1 - e * e), S0 = Math.PI * a * b, T = a ** 1.5 * 365.25, A = r4(S0 * d / T), r = r4(a * (1 - e * e) / (1 + e * Math.cos(ang * Math.PI / 180)));
      return {formula_text: `A₁ = A₂ = ... = A${n} = ${A} а.о.²`, steps: [
        `Крок 1: Знаходимо повну площу еліпса: S = π · ${a} · ${r4(b)} = ${r4(S0)} а.о.²`, `Крок 2: Визначаємо повний період обертання планети: T = ${a}^1.5 · 365.25 = ${Math.round(T * 10) / 10} діб`,
        `Крок 3: Обчислюємо площу сектора за ${d} діб: ${r4(S0)} · (${d} / ${Math.round(T * 10) / 10}) = ${A} а.о.²`, `Крок 4: Знаходимо поточну відстань до Сонця на куті ${ang}°: r = ${r} а.о.`],
        explanation: `За кожні ${d} діб радіус-вектор планети замітає однакову площу ${A} а.о.². На куті ${ang}° відстань до Сонця становить ${r} а.о. — чим ближче до Сонця (менше r), тим швидше рухається планета, щоб встигнути покрити ту саму площу.`};
    },
    periods({a1, a2}) {
      const P = a => ({steps: [`Крок 1: Підносимо радіус до кубу: ${a}³ = ${r4(a ** 3)}`, `Крок 2: Добуваємо квадратний корінь: √${r4(a ** 3)} = ${r4(Math.sqrt(a ** 3))} земних років`]});
      return {formula: 'T² = a³  ⇒  T = √(a³)', planet1: P(a1), planet2: P(a2),
        comparison: `Період другої планети у ${r4(Math.sqrt(a2 ** 3) / Math.sqrt(a1 ** 3))} разів більший за період першої, оскільки чим далі планета від Сонця, тим довший її шлях і менша орбітальна швидкість.`};
    }
  };
  async function load(name, path, p, signal) {                  // → [дані, true, якщо взято із сервера]
    try { return [await get(path, p, signal), true]; }
    catch (e) { if (e.name === 'AbortError') throw e; if (!LOCAL[name]) throw e; return [LOCAL[name](p), false]; }
  }

  /* ===== ЩО ПОКАЗУВАТИ ===== */
  let tourPlanet = null, evt = null;                           // планета в картці екскурсу; остання подія конфігурації
  const currentSection = () => S.cfg && S.cfg.on ? 'cfg' : S.law ? 'l' + S.law : 'tour';
  let ctl = null, token = 0, tm;

  async function refresh() {
    ctl && ctl.abort(); ctl = new AbortController(); const sig = ctl.signal, my = ++token, s = currentSection();
    const done = (m, ok) => { if (my === token) paint(m, ok === false ? X.err : '', ok === false); };
    try {
      if (s === 'l1') {
        paint({formulas: X.f.l1}, X.loading);
        const [d, ok] = await load('ellipse', '/api/kepler/ellipse', {a: S.a, e: S.e}, sig);
        done({formulas: X.f.l1, sv: d.formula, groups: [{steps: d.steps}], explain: [d.explanation]}, ok);
      } else if (s === 'l2') {
        paint({formulas: X.f.l2}, X.loading);
        const [d, ok] = await load('second', '/api/kepler/second-law', {angle_deg: S.theta, e: S.e, sectors: S.n, days: S.dt, a: S.a}, sig);
        done({formulas: X.f.l2, sv: d.formula_text, groups: [{steps: d.steps}], explain: [d.explanation]}, ok);
      } else if (s === 'l3') {
        paint({formulas: X.f.l3}, X.loading);
        const [d, ok] = await load('periods', '/api/kepler/periods', {a1: S.a1, a2: S.a2}, sig);
        done({formulas: X.f.l3, sv: d.formula, explain: [d.comparison],
          groups: [{head: `${X.planet} 1 · ${S.p1} · a₁ = ${S.a1} а.о.`, steps: d.planet1.steps}, {head: `${X.planet} 2 · ${S.p2} · a₂ = ${S.a2} а.о.`, steps: d.planet2.steps}]}, ok);
      } else if (s === 'tour') {
        if (!tourPlanet) return paint({formulas: X.f.tour, explain: [X.pick]});
        paint({formulas: X.f.tour, explain: [X.pick]}, X.loading);
        const d = await get('/api/kepler/velocity', {planet: KEY[tourPlanet], angle_deg: 0}, sig);
        done({formulas: X.f.tour, sv: d.formula, groups: [{head: `${tourPlanet}`, steps: d.steps}], explain: [d.explanation], note: X.tourNote});
      } else {
        await cfgView(sig, my);
      }
    } catch (e) {
      if (e.name === 'AbortError' || my !== token) return;
      console.warn('[formulas]', e);
      paint({formulas: X.f[s], explain: s === 'cfg' ? [X.cfgPick] : []}, X.err, true);
    }
  }

  async function cfgView(sig, my) {                            // дані планет із сервера → ті самі формули, що й у main.py
    const key = KEY[S.cfg.planet];
    if (!key) return paint({formulas: X.f.cfg, explain: [X.cfgPick], note: X.cfgNote});
    paint({formulas: X.f.cfg, explain: [X.cfgPick]}, X.loading);
    const [pl, ea] = await Promise.all([get('/api/planets/' + key, null, sig), get('/api/planets/earth', null, sig)]);
    if (my !== token) return;
    const Te = ea.orbital_period_days, Tp = pl.orbital_period_days, we = 360 / Te, wp = 360 / Tp, wr = Math.abs(wp - we), inner = INNER.includes(key);
    const steps = [`Крок 1: Кутова швидкість Землі: ω_З = 360° / ${Te} = ${r4(we)} °/добу`, `Крок 2: Кутова швидкість планети (${S.cfg.planet}): ω_пл = 360° / ${Tp} = ${r4(wp)} °/добу`,
      `Крок 3: Відносна кутова швидкість: |ω_пл − ω_З| = |${r4(wp)} − ${r4(we)}| = ${r4(wr)} °/добу`, `Крок 4: Час між однаковими конфігураціями: S = 360° / ${r4(wr)} = ${r2(360 / wr)} діб`];
    let list = X.cfgOuter;
    if (inner) {
      const th = r2(Math.acos(pl.semi_major_axis_au / ea.semi_major_axis_au) * 180 / Math.PI);
      steps.push(`Крок 5: Найбільша елонгація: θ = arccos(${pl.semi_major_axis_au} / ${ea.semi_major_axis_au}) = ${th}°`);
      list = X.cfgInner.map(([a, n]) => [a === 'θ' ? th + '°' : a === '360° − θ' ? r2(360 - th) + '°' : a, n]);
    }
    const e = evt && evt.planet === S.cfg.planet ? evt.explanation : '';
    paint({formulas: X.f.cfg, groups: [{head: S.cfg.planet, steps}], list, event: e, note: X.cfgNote});
  }

  const schedule = (ms = 300) => { clearTimeout(tm); tm = setTimeout(refresh, ms); };
  addEventListener('kepler:state', () => { if (!S.cfg.on || (evt && evt.planet !== S.cfg.planet)) evt = null; schedule(); });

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

  refresh();
})();
