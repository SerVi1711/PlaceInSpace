/* ============================================================
   configs.js — TASK-32 (прискорення часу) + TASK-33 (пауза за командою сервера і текст події)
   Підключається ПІСЛЯ planetcard.js. Існуючі файли не ламає.
   • пункт «Конфігурації планет»: список планет (без Землі) + кнопка «Далі»;
   • поки планету не обрано і не натиснуто «Далі», кнопки часу й кутів вимкнені;
   • Земля — точка відліку: кути планети рахуються відносно неї;
   • під час руху сайт опитує  GET /api/planets/configurations/check  і ставить паузу, коли should_pause = true;
   • стрілки ◀◀ ▶▶ → GET /api/planets/configurations/step (попередня / наступна конфігурація);
   • кнопки 0° / 90° / 180° ставлять планету під відповідним кутом до Землі.
   ============================================================ */
(() => {
  if (!window.CosmicUI || !window.TEXTS.cfg) { console.error('configs.js: підключіть app.js і texts.js'); return; }
  const {S, $, h, emit, renderLaws} = window.CosmicUI, X = window.TEXTS.cfg;
  const API = window.COSMIC_API || 'http://localhost:8000';

  /* Ключі планет для API (earth не використовується — це точка відліку) */
  const PLS = [
    {n: 'Меркурій', key: 'mercury', sym: '☿'}, {n: 'Венера', key: 'venus', sym: '♀'}, {n: 'Марс', key: 'mars', sym: '♂'},
    {n: 'Юпітер', key: 'jupiter', sym: '♃'}, {n: 'Сатурн', key: 'saturn', sym: '♄'}, {n: 'Уран', key: 'uranus', sym: '♅'},
    {n: 'Нептун', key: 'neptune', sym: '♆'}
  ];
  const SPEEDS = [1, 2, 3];                         // кнопка «×N» перебирає ці значення
  const SAMPLE_MS = 80;                             // як часто сайт питає сервер, чи не настала конфігурація
  S.cfg = {on: false, planet: null, run: false, play: false, speed: 1};   // потрапляє в галактику разом зі станом S

  /* ===== СТИЛІ ===== */
  const st = document.createElement('style');
  st.textContent = `
.cfg-hint{font-size:11px;line-height:1.4;color:var(--mu);margin:0 2px 8px}
.cfg-next{width:100%;margin:2px 0 14px}.cfg-next:disabled{opacity:.4;cursor:not-allowed}
.tc{flex:none;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.tcg{display:flex;gap:8px;background:#3b3858;border-radius:12px;padding:8px}
.tcb{display:grid;place-items:center;border:0;border-radius:8px;background:#5d5a78;color:#fff;width:56px;height:40px;cursor:pointer}
.tcb.pl{background:var(--cy);color:#06211f}
.tcb.sp{background:#1d1c2c;color:var(--cy);width:60px;font-weight:700;font-size:15px}
.tcb:disabled,.ang:disabled{opacity:.4;cursor:not-allowed}
.ang{display:flex;align-items:center;gap:10px;border:0;border-radius:10px;background:#5d5a78;padding:6px 12px 6px 6px;color:#fff;font-size:13px;cursor:pointer}
.ang.on{outline:2px solid var(--cy)}
.angs{display:flex;gap:10px;flex-wrap:wrap}
.cfg-note{position:absolute;z-index:3;top:14px;left:50%;transform:translateX(-50%);max-width:86%;text-align:center;background:rgba(20,16,44,.9);border:1px solid var(--cy);border-radius:12px;padding:10px 20px;pointer-events:none}
.cfg-note b{display:block;font-size:20px;color:var(--cy)}.cfg-note span{display:block;font-size:12px;color:var(--mu);margin-top:3px}
.cfg-cap{position:absolute;z-index:3;left:12px;bottom:10px;font-size:12px;color:var(--mu)}`;
  document.head.appendChild(st);

  /* ===== ІКОНКИ ===== */
  const svg = p => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${p}</svg>`;
  const ICON = {
    rew: svg('<path d="M12 6v12l-9-6zM21 6v12l-9-6z" fill="currentColor"/>'),
    fwd: svg('<path d="M12 6v12l9-6zM3 6v12l9-6z" fill="currentColor"/>'),
    pause: svg('<path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor"/>'),
    play: svg('<path d="M7 4v16l13-8z" fill="currentColor"/>')
  };
  const angIcon = deg => {                          // схема: Сонце в центрі, Земля праворуч, планета під кутом
    const r = 14, t = deg * Math.PI / 180, px = 20 + r * Math.cos(t), py = 20 - r * Math.sin(t);
    return `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><rect width="40" height="40" rx="5" fill="#0d1726"/>
      <circle cx="20" cy="20" r="${r}" fill="none" stroke="#3d5a80"/><line x1="20" y1="20" x2="34" y2="20" stroke="#7ffcf4"/>
      <line x1="20" y1="20" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#f2a93b"/>
      <circle cx="34" cy="20" r="2.6" fill="#4aa8ff"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6" fill="#ffe08a"/>
      <circle cx="20" cy="20" r="3" fill="#f2a93b"/></svg>`;
  };

  /* ===== РОЗМІТКА ===== */
  const btns = $('.side').querySelectorAll('.bt'), tourBtn = btns[1], cfgBtn = btns[2], arrow = cfgBtn.lastElementChild;
  const box = h('div'); box.hidden = true;
  const hint = h('div', 'cfg-hint', X.hint);
  const list = h('div', 'pl-list');                 // той самий вигляд, що й список «Планети» в екскурсі
  PLS.forEach(p => { const b = h('button'); b.dataset.n = p.n; b.append(h('i', '', p.sym), p.n); list.append(b); });
  const next = h('button', 'go cfg-next', X.next); next.disabled = true;
  box.append(h('div', 'cap pl-cap', X.planets), list, hint, next);
  cfgBtn.after(box);

  const bar = h('div', 'tc off'); bar.hidden = true;
  bar.innerHTML = `<div class="tcg">
      <button class="tcb" data-a="back" title="${X.rew}" aria-label="${X.rew}">${ICON.rew}</button>
      <button class="tcb pl" data-a="play" title="${X.pause}">${ICON.pause}</button>
      <button class="tcb" data-a="fwd" title="${X.fwd}" aria-label="${X.fwd}">${ICON.fwd}</button>
      <button class="tcb sp" data-a="spd" title="${X.speed}">×1</button></div>
    <div class="angs">${[0, 90, 180].map(a => `<button class="ang" data-ang="${a}">${angIcon(a)}<span>${a}°</span></button>`).join('')}</div>`;
  $('.work').append(bar);
  const note = h('div', 'cfg-note'); note.hidden = true;
  const capL = h('div', 'cfg-cap');
  $('#cv').append(note, capL);

  /* ===== СТАН І ДОПОМІЖНЕ ===== */
  let ang = null, epoch = 0, quiet = null, lastSend = 0, inflight = 0, busy = false, activeAng = null, srvOk = true;
  const key = () => (PLS.find(p => p.n === S.cfg.planet) || {}).key;
  const gal = () => $('#gal').contentWindow;
  const send = m => gal() && gal().postMessage(m, '*');
  const norm = d => ((d % 360) + 360) % 360;
  const fix = v => (+v).toFixed(2);
  const nice = n => n ? (X.names[String(n).toLowerCase()] || n) : '';

  async function api(path, p) {
    const r = await fetch(API + path + '?' + new URLSearchParams(p));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const params = (extra = {}) => ({planet: key(), earth_angle_deg: fix(ang.earth), planet_angle_deg: fix(ang.planet), ...extra});

  function showNote(title, sub) { note.replaceChildren(h('b', '', title), h('span', '', sub || '')); note.hidden = false; }
  function clearNote() { note.hidden = true; }
  function updateCap() {
    if (!S.cfg.run || !ang) { capL.textContent = ''; return; }
    const d = Math.round(norm(ang.planet - ang.earth));
    capL.textContent = X.angleLine.replace('{p}', S.cfg.planet).replace('{a}', d % 360) + (srvOk ? '' : '   ' + X.noServer);
  }

  function ui() {
    const c = S.cfg;
    list.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.n === c.planet));
    next.disabled = !c.planet || c.run;
    hint.textContent = c.planet ? X.hintReady : X.hint;
    bar.classList.toggle('off', !c.run);
    bar.querySelectorAll('button').forEach(b => b.disabled = !c.run);
    const pb = bar.querySelector('[data-a=play]'); pb.innerHTML = c.play ? ICON.pause : ICON.play; pb.title = c.play ? X.pause : X.play;
    bar.querySelector('[data-a=spd]').textContent = '×' + c.speed;
    bar.querySelectorAll('[data-ang]').forEach(b => b.classList.toggle('on', c.run && !c.play && activeAng === +b.dataset.ang));
  }

  /* ===== ВХІД / ВИХІД З РЕЖИМУ ===== */
  function enter() {
    const tw = tourBtn.nextElementSibling; if (tw) tw.hidden = true; tourBtn.lastElementChild.textContent = '>';   // згортаємо екскурс
    if (S.law) { S.law = 0; S.cur = 0; renderLaws(); window.CosmicKepler.render(); }
    window.CosmicPlanetCard && window.CosmicPlanetCard.close();
    S.cfg.on = true; box.hidden = bar.hidden = false; arrow.textContent = '^'; ui(); emit();
  }
  function exit() {
    if (!S.cfg.on) return;
    Object.assign(S.cfg, {on: false, run: false, play: false, planet: null}); epoch++; ang = null; activeAng = null; quiet = null;
    clearNote(); capL.textContent = ''; box.hidden = bar.hidden = true; arrow.textContent = '>'; ui();
    window.CosmicPlanetCard && window.CosmicPlanetCard.close(); emit();
  }
  cfgBtn.onclick = () => S.cfg.on ? exit() : enter();
  tourBtn.addEventListener('click', exit);                                           // перехід до екскурсу
  $('#laws').addEventListener('click', e => { if (e.target.dataset.law) exit(); });   // перехід до законів Кеплера

  /* ===== ВИБІР ПЛАНЕТИ І «ДАЛІ» ===== */
  function pick(name, openCard) {
    if (!PLS.some(p => p.n === name)) return;
    const c = S.cfg, wasRun = c.run;
    c.planet = name; if (wasRun) { c.run = false; c.play = false; epoch++; activeAng = null; ang = null; clearNote(); updateCap(); }
    ui(); if (wasRun) emit();
    if (openCard) send({type: 'fly', name});                                             // лише політ камери: картка планети є тільки в екскурсі
  }
  list.onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.n, true); };
  next.onclick = () => {
    if (!S.cfg.planet || S.cfg.run) return;
    window.CosmicPlanetCard && window.CosmicPlanetCard.close();
    Object.assign(S.cfg, {run: true, play: true}); epoch++; quiet = null; ang = null; activeAng = null; clearNote(); ui(); emit();
  };

  /* ===== ПАУЗА / ШВИДКІСТЬ / СТРІЛКИ / КУТИ ===== */
  function setPlay(v) {
    S.cfg.play = v; epoch++; if (v) { clearNote(); activeAng = null; }
    ui(); emit();
  }
  async function jump(dir) {                                                          // ◀◀ ▶▶ → /configurations/step
    if (busy || !ang || !S.cfg.run) return;
    busy = true; setPlay(false);
    try {
      const r = await api('/api/planets/configurations/step', params({direction: dir}));
      srvOk = true; ang = {earth: norm(+r.earth_angle_deg), planet: norm(+r.planet_angle_deg)};
      send({type: 'cfgSet', earth: ang.earth, planet: ang.planet});
      quiet = r.configuration || '*'; activeAng = null; ui();
      showNote(nice(r.configuration) || X.paused, X.paused);
    } catch (err) { console.warn('[configs]', err); srvOk = false; showNote(X.err, ''); }
    finally { busy = false; updateCap(); }
  }
  function setAngle(x) {                                                              // 0° / 90° / 180° між Землею і планетою
    if (!ang || !S.cfg.run) return;
    ang = {earth: ang.earth, planet: norm(ang.earth + x)}; quiet = '*'; activeAng = x;
    setPlay(false); send({type: 'cfgSet', earth: ang.earth, planet: ang.planet});
    showNote(X.angleSet.replace('{a}', x), X.paused); updateCap();
    api('/api/planets/configurations/check', params({tolerance_deg: 1.5}))              // якщо це й є конфігурація — підпишемо її
      .then(r => { if (r.configuration && activeAng === x && !S.cfg.play) showNote(nice(r.configuration), X.angleSet.replace('{a}', x)); })
      .catch(() => {});
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || !S.cfg.run) return;
    if (b.dataset.ang !== undefined) return setAngle(+b.dataset.ang);
    const a = b.dataset.a;
    if (a === 'play') setPlay(!S.cfg.play);
    else if (a === 'spd') { S.cfg.speed = SPEEDS[(SPEEDS.indexOf(S.cfg.speed) + 1) % SPEEDS.length]; ui(); emit(); }
    else if (a === 'back') jump('backward');
    else if (a === 'fwd') jump('forward');
  });

  /* ===== ПЕРЕВІРКА КОНФІГУРАЦІЇ ПІД ЧАС РУХУ (TASK-33) ===== */
  function hit(r, s) {                                                                // сервер сказав «зупинись»
    quiet = r.configuration; ang = s; setPlay(false);
    send({type: 'cfgSet', earth: s.earth, planet: s.planet});                          // точно в кут, де спрацювала перевірка
    showNote(nice(r.configuration), X.paused); updateCap();
  }
  function sample() {
    const now = performance.now();
    if (now - lastSend < SAMPLE_MS || inflight >= 8 || !ang) return;
    lastSend = now;
    const my = epoch, s = {...ang}; inflight++;
    api('/api/planets/configurations/check', params({tolerance_deg: 1.5}))
      .then(r => {
        if (!srvOk) { srvOk = true; updateCap(); }
        if (my !== epoch || !S.cfg.play) return;                                      // відповідь застаріла
        if (!r.configuration) { quiet = null; return; }                               // вийшли з конфігурації — знову «озброюємось»
        if (!r.should_pause || quiet === '*' || quiet === r.configuration) return;
        hit(r, s);
      })
      .catch(err => { if (srvOk) { console.warn('[configs]', err); srvOk = false; updateCap(); } })
      .finally(() => inflight--);
  }

  /* ===== ПОВІДОМЛЕННЯ З ГАЛАКТИКИ ===== */
  addEventListener('message', e => {
    if (e.source !== gal()) return;
    const m = e.data || {};
    if (m.type === 'angles' && S.cfg.run) { ang = {earth: m.earth, planet: m.planet}; updateCap(); if (S.cfg.play) sample(); }
    if (m.type === 'focus' && S.cfg.on && !S.cfg.run) pick(m.name, false);            // клік по планеті в галактиці теж вибирає її
  });
  ui();
})();
