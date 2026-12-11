/* ============================================================
   planetcard.js — TASK-24 (верстка бічної картки) + TASK-25 (дані із сервера)
   Підключається ПІСЛЯ results.js. Нічого в існуючих файлах не ламає:
   • картка виїжджає справа при кліку по планеті в галактиці або в списку «Планети»;
   • дані беруться з бекенда, а якщо його немає — з довідкової таблиці нижче.
   Адресу сервера та шлях можна змінити:
     window.COSMIC_API = 'https://placeinspace-backend.onrender.com';
     window.COSMIC_PLANET_PATH = '/api/planets/{name}';   // {name} — назва планети
   ============================================================ */
(() => {
  if (!window.CosmicUI || !window.TEXTS.card) { console.error('planetcard.js: підключіть app.js і texts.js'); return; }
  const {S, $, h, emit, renderLaws} = window.CosmicUI, C = window.TEXTS.card;
  const API = window.COSMIC_API || 'http://localhost:8000';
  const PATH = window.COSMIC_PLANET_PATH || '/api/planets/{name}';

  /* Довідкові дані (NASA fact sheet): маса ×10²⁴ кг, діаметр км, густина кг/м³,
     відстань а.о., рік у добах, швидкість км/с, кількість супутників */
  const P = [
    {n: 'Меркурій', en: 'Mercury', sym: '☿', col: '#8f857c', mass: .330, d: 4879,   rho: 5427, au: .39,  yr: 87.97,   v: 47.4, moons: 0},
    {n: 'Венера',   en: 'Venus',   sym: '♀', col: '#b98a4d', mass: 4.87, d: 12104,  rho: 5243, au: .72,  yr: 224.7,   v: 35.0, moons: 0},
    {n: 'Земля',    en: 'Earth',   sym: '⊕', col: '#2f5f95', mass: 5.97, d: 12756,  rho: 5514, au: 1.00, yr: 365.25,  v: 29.8, moons: 1},
    {n: 'Марс',     en: 'Mars',    sym: '♂', col: '#a3482c', mass: .642, d: 6792,   rho: 3933, au: 1.52, yr: 687,     v: 24.1, moons: 2},
    {n: 'Юпітер',   en: 'Jupiter', sym: '♃', col: '#a8855f', mass: 1898, d: 142984, rho: 1326, au: 5.20, yr: 4331,    v: 13.1, moons: 95},
    {n: 'Сатурн',   en: 'Saturn',  sym: '♄', col: '#b3a273', mass: 568,  d: 120536, rho: 687,  au: 9.58, yr: 10747,   v: 9.7,  moons: 146},
    {n: 'Уран',     en: 'Uranus',  sym: '♅', col: '#5fa9ae', mass: 86.8, d: 51118,  rho: 1271, au: 19.2, yr: 30589,   v: 6.8,  moons: 28},
    {n: 'Нептун',   en: 'Neptune', sym: '♆', col: '#3f56b8', mass: 102,  d: 49528,  rho: 1638, au: 30.05, yr: 59800,  v: 5.4,  moons: 16}
  ];

  /* ===== СТИЛІ (в тому ж дусі, що й app.js; існуючі правила не чіпаємо) ===== */
  const st = document.createElement('style');
  st.textContent = `
.main{position:relative;overflow:hidden}
.pl-list{background:var(--panel);border-radius:8px;padding:10px 12px;margin:-2px 0 14px;display:flex;flex-direction:column;gap:2px}
.pl-list button{display:flex;align-items:center;gap:10px;background:none;border:0;color:var(--tx);text-align:left;font:600 12px ui-monospace,Consolas,monospace;padding:7px 2px;cursor:pointer;border-radius:6px}
.pl-list button i{width:14px;text-align:center;font-style:normal;color:var(--cy)}
.pl-list button:hover,.pl-list button.on{background:#4a4770}
.pl-cap{margin-top:0}
.pc{position:absolute;z-index:20;top:52px;right:0;bottom:8px;width:min(340px,100%);background:rgba(38,43,69,.94);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:14px 0 0 14px;box-shadow:-8px 10px 40px rgba(0,0,10,.5);padding:20px 20px 16px;overflow:auto;display:flex;flex-direction:column;gap:18px;
  transform:translateX(105%);visibility:hidden;transition:transform .38s cubic-bezier(.22,.8,.25,1),visibility 0s .38s}
.pc.open{transform:none;visibility:visible;transition:transform .38s cubic-bezier(.22,.8,.25,1),visibility 0s}
.pc-x{position:absolute;top:12px;right:12px;width:38px;height:34px;border:0;border-radius:6px;background:#4f6683;color:var(--cy);font-size:20px;line-height:1;cursor:pointer}
.pc-x:hover{background:#5d7898}
.pc-hd{display:flex;align-items:center;gap:16px;padding-right:44px;margin-top:6px}
.pc-ic{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:30px;color:#fff;background:#3a5b87}
.pc-hd h2{margin:0;font-size:24px}.pc-hd small{display:block;margin-top:4px;font:11px ui-monospace,Consolas,monospace;color:var(--mu)}
.pc-g{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pc-t{background:#5d5a78;border-radius:10px;padding:12px 12px 14px;min-height:92px;display:flex;flex-direction:column;justify-content:space-between;gap:8px}
.pc-t b{font-weight:500;font-size:13px;line-height:1.25}
.pc-t .v{font-size:15px}.pc-t .v small{font-size:10px;color:#d2d0e6;margin-left:3px}
.pc-t .sy{font-size:32px;color:var(--cy);line-height:1}
.pc-r{display:flex;flex-direction:column;gap:9px;font-size:11px;padding:0 2px}
.pc-r div{display:flex;justify-content:space-between;gap:12px;color:var(--mu)}.pc-r span:last-child{color:var(--tx);font-weight:600;text-align:right}
.pc-s{font-size:10px;color:var(--mu);margin-top:auto}
@media(max-width:800px){.pc{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-height:72vh;border-radius:14px 14px 0 0;transform:translateY(105%)}.pc.open{transform:none}}
@media(prefers-reduced-motion:reduce){.pc,.pc.open{transition:none}}`;
  document.head.appendChild(st);

  /* ===== РОЗМІТКА ===== */
  const side = $('.side'), tourBtn = side.querySelectorAll('.bt')[1];
  const wrap = h('div'), arrow = tourBtn.lastElementChild; wrap.hidden = true; arrow.textContent = '>';   // після «Старт» жоден розділ не ввімкнений
  const list = h('div', 'pl-list');
  P.forEach(p => { const b = h('button'); b.dataset.n = p.n; b.append(h('i', '', p.sym), p.n); list.append(b); });
  wrap.append(h('div', 'cap pl-cap', C.planetsCap), list);
  tourBtn.after(wrap);
  tourBtn.onclick = () => {
    wrap.hidden = !wrap.hidden; arrow.textContent = wrap.hidden ? '>' : '^';
    if (wrap.hidden) close();
    if (!wrap.hidden && S.law) { S.law = 0; S.cur = 0; renderLaws(); window.CosmicKepler.render(); emit(); }   // повертаємось в «Екскурс»
  };

  const card = h('aside', 'pc'); card.setAttribute('aria-label', 'Картка планети'); card.setAttribute('aria-hidden', 'true');
  $('.main').append(card);

  /* ===== ФОРМАТУВАННЯ ===== */
  const num = (v, d = 2) => (+v).toLocaleString('uk-UA', {maximumFractionDigits: d});
  const massTxt = m => m >= 100 ? num(m, 0) : num(m, m < 1 ? 3 : 2);
  const daysTxt = v => {
    const i = Number.isInteger(+v), s = `${num(v, 2)} ${i ? (+v % 10 === 1 && +v % 100 !== 11 ? C.day1 : C.days) : C.daysFrac}`;
    return v >= 1000 ? `${num(v / 365.25, 2)} ${C.years} (${num(v, 0)} ${C.days})` : s;
  };

  /* Відповідь сервера → наш формат. Імена полів підбираємо гнучко, бо схема бекенда може відрізнятись. */
  const pick = (o, ks) => { for (const k of ks) if (o && o[k] != null && o[k] !== '' && !isNaN(+o[k])) return +o[k]; };
  function fromApi(d, base) {
    d = d && (d.planet || d.data || d.result) || d; const r = {...base}; if (!d || typeof d !== 'object') return r;
    let v = pick(d, ['mass_10_24_kg', 'mass_1e24_kg', 'mass', 'mass_kg']); if (v != null) r.mass = v > 1e6 ? v / 1e24 : v;
    v = pick(d, ['diameter_km', 'diameter', 'size_km', 'size']); if (v != null) r.d = v;
    else { v = pick(d, ['radius_km', 'radius']); if (v != null) r.d = v < 1e5 ? v * 2 : v / 500; }
    v = pick(d, ['density_kg_m3', 'density']); if (v != null) r.rho = v;
    v = pick(d, ['distance_au', 'distance_from_sun_au', 'semi_major_axis_au', 'a_au', 'au']); if (v != null) r.au = v;
    v = pick(d, ['orbital_period_days', 'period_days', 'year_days', 'year', 'orbital_period']); if (v != null) r.yr = v;
    v = pick(d, ['mean_velocity_kms', 'orbital_speed_km_s', 'orbital_speed', 'speed_km_s', 'speed', 'velocity']); if (v != null) r.v = v;
    v = pick(d, ['moons_count', 'moons', 'satellites', 'satellites_count']); if (v != null) r.moons = v;
    return r;
  }

  /* ===== МАЛЮВАННЯ КАРТКИ ===== */
  const tile = (t, body) => { const e = h('div', 'pc-t'); e.append(h('b', '', t), body); return e; };
  const val = (v, u) => { const e = h('div', 'v', v); if (u) e.append(h('small', '', u)); return e; };
  const row = (l, v) => { const e = h('div'); e.append(h('span', '', l), h('span', '', v)); return e; };

  function draw(p, status) {
    const x = h('button', 'pc-x', '✕'); x.title = x.ariaLabel = C.close; x.onclick = close;
    const ic = h('div', 'pc-ic', p.sym); ic.style.background = p.col;
    const t = h('div'); t.append(h('h2', '', p.n), h('small', '', C.planetNo.replace('{n}', (window.CosmicUI.rank(p.n) || P.indexOf(P.find(q => q.n === p.n)) + 1))));
    const hd = h('div', 'pc-hd'); hd.append(ic, t);

    const sy = h('div', 'sy', p.sym);
    const mass = val(massTxt(p.mass), ''); mass.append(h('small', '', `×10²⁴ ${C.kg}`));
    const g = h('div', 'pc-g');
    g.append(tile(C.symbol, sy), tile(C.mass, mass), tile(C.size, val(num(p.d, 0), C.diameter)), tile(C.density, val(num(p.rho, 0), 'кг/м³')));

    /* Відстань, рік, швидкість і супутники — такі самі плитки, як «Символ», «Маса», «Розмір», «Густина» */
    const yrBig = p.yr >= 1000, yr = h('div', 'v', yrBig ? num(p.yr / 365.25, 2) : num(p.yr, 2));
    yr.append(h('small', '', yrBig ? `${C.years} · ${num(p.yr, 0)} ${C.days}` : (+p.yr % 10 === 1 && +p.yr % 100 !== 11 && Number.isInteger(+p.yr) ? C.day1 : C.days)));
    g.append(tile(C.distance, val((+p.au).toLocaleString('uk-UA', {minimumFractionDigits: 2, maximumFractionDigits: 2}), C.au)),
             tile(C.year, yr), tile(C.speed, val(num(p.v, 1), C.kms)), tile(C.moons, val(num(p.moons, 0), '')));
    card.replaceChildren(x, hd, g, h('div', 'pc-s', status || ''));
  }

  /* ===== ДАНІ З СЕРВЕРА (TASK-25) ===== */
  let token = 0, ctl = null;
  /* Шлях точно не відомий, тому пробуємо кілька поширених; перший, що відповів, виграє (див. консоль).
     Свій шлях можна задати: window.COSMIC_PLANET_PATH = '/api/...{name}' */
  const PATHS = window.COSMIC_PLANET_PATH ? [window.COSMIC_PLANET_PATH]
    : ['/api/planets/{name}', '/api/planet/{name}', '/api/planets', '/api/solar-system/planets/{name}'];
  const findIn = (j, base) => {                                   // відповідь може бути об'єктом або списком планет
    const arr = Array.isArray(j) ? j : (j && (j.planets || j.data || j.items || j.results));
    if (!Array.isArray(arr)) return j;
    return arr.find(o => [o.name, o.name_uk, o.title, o.id].some(v => v != null && [base.n, base.en].map(x => x.toLowerCase()).includes(String(v).toLowerCase())));
  };
  async function load(base) {
    const my = ++token; ctl?.abort(); ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 60000);            // Render на безкоштовному плані «прокидається» до ~50 с
    const tried = []; let net = false;
    try {
      outer: for (const path of PATHS) for (const name of [base.en, base.n]) {
        if (!path.includes('{name}') && name !== base.n) continue;
        const url = API + path.replace('{name}', encodeURIComponent(name));
        let r;
        try { r = await fetch(url, {signal: ctl.signal}); }
        catch (e) { if (e.name === 'AbortError') throw e; tried.push(url + ' → ' + e.message); net = true; break outer; }
        tried.push(url + ' → HTTP ' + r.status);
        if (!r.ok) continue;
        const j = findIn(await r.json(), base); if (!j) continue;
        if (my === token) { console.info('[planetcard] дані з', url); draw(fromApi(j, base), ''); }
        return;
      }
      console.warn('[planetcard] сервер не дав даних:\n' + tried.join('\n'));
      if (my === token) draw(base, net ? C.netErr : C.noEndpoint);
    } catch (err) {
      if (my !== token) return;
      console.warn('[planetcard]', err); draw(base, C.netErr);
    } finally { clearTimeout(timer); }
  }

  /* ===== ВІДКРИТИ / ЗАКРИТИ ===== */
  /* Картка доступна лише в розділі «Екскурс»: список відкрито, закони й конфігурації вимкнені */
  const active = () => !wrap.hidden && !S.law && !(S.cfg && S.cfg.on);
  function open(name, fly) {
    if (!active()) return;
    const base = P.find(p => p.n === name); if (!base) return;
    list.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.n === name));
    draw(base, C.loading); card.classList.add('open'); card.setAttribute('aria-hidden', 'false'); load(base);
    if (fly) { const f = $('#gal'); f.contentWindow && f.contentWindow.postMessage({type: 'fly', name}, '*'); }
  }
  function close() { if (card.classList.contains('open')) { const f = $('#gal'); f.contentWindow && f.contentWindow.postMessage({type: 'home'}, '*'); }
    token++; ctl?.abort(); card.classList.remove('open'); card.setAttribute('aria-hidden', 'true'); list.querySelectorAll('.on').forEach(b => b.classList.remove('on')); }

  list.onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.n, true); };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  /* Клік по планеті в галактиці (те саме повідомлення, що слухає app.js) */
  addEventListener('message', e => {
    if (e.source !== $('#gal').contentWindow) return;
    const m = e.data || {}; if (m.type === 'focus') { if (!active()) return; open(m.name, false); if (!S.law) setTimeout(() => $('#gal').contentWindow.postMessage({type: 'fly', name: m.name}, '*'), 60); }
  });
  addEventListener('kepler:state', () => { if (card.classList.contains('open') && !active()) close(); });   // вийшли з екскурсу — картка ховається
  window.CosmicPlanetCard = {open, close};
})();
