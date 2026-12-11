/* ============================================================
   kepler.js — TASK-15: поля введення та повзунки для кожного закону
   Підключається ПІСЛЯ app.js. Пише значення в спільний стан S
   і кличе emit(): на це реагує галактика (galaxy.js).
   ============================================================ */
(() => {
  if (!window.CosmicUI) { console.error('kepler.js: підключіть app.js перед цим файлом'); return; }
  const {S, T, PL, DATA, $, esc, emit} = window.CosmicUI, K = T.kepler;

  /* Межі: [мін, макс, крок] */
  const LIM = {e: [0, .9, .01], a: [.3, 5, .01], speed: [.1, 5, .1], theta: [0, 360, 1], n: [1, 12, 1],
               dt: [1, 365, 1], a1: [.3, 31, .01], a2: [.3, 31, .01]};
  /* Межі e та a беруться із сервера (/api/kepler/limits); решта — параметри інтерфейсу */
  const applyLimits = () => { const [e0, e1] = DATA.limits.e, [a0, a1] = DATA.limits.a;
    LIM.e = [e0, e1, .01]; ['a', 'a1', 'a2'].forEach(k => LIM[k] = [a0, a1, .01]); };
  applyLimits();

  const fld = (k, label, unit, slider = true) => { const [m, M, st] = LIM[k];
    return `<div class="f"><div class="fr"><span>${esc(label)}</span><span class="n"><input type="number" inputmode="decimal" data-n="${k}" min="${m}" max="${M}" step="${st}" value="${S[k]}">${unit ? `<i>${esc(unit)}</i>` : ''}</span></div>${slider ? `<input type="range" data-r="${k}" min="${m}" max="${M}" step="${st}" value="${S[k]}" aria-label="${esc(label)}">` : ''}</div>`; };
  const tog = (k, label) => `<label class="fr tg"><span>${esc(label)}</span><input type="checkbox" data-t="${k}" ${S[k] ? 'checked' : ''}></label>`;
  const sel = k => `<select data-p="${k}">${Object.keys(PL).map(n => `<option ${S[k] === n ? 'selected' : ''}>${n}</option>`).join('')}</select>`;

  const duo = t => `<div class="card"><h3>${t}</h3><div class="f">${K.planet1}${sel('p1')}</div><div class="f">${K.planet2}${sel('p2')}</div>${fld('a1', K.r1, K.au)}${fld('a2', K.r2, K.au)}<button class="go" data-go>${K.calc}</button></div>`;

  function render() {
    if (S.law === 1) S.res = null;                              // у 1 законі більше немає розрахунку двох планет
    if (!S.law) { $('#set').innerHTML = ''; return; }          // режим «Екскурс»: без налаштувань
    const hint = `<div class="fr" style="font-size:10px;color:var(--mu)"><span>${K.eHintMin.replace('{v}', LIM.e[0])}</span><span>${K.eHintMax.replace('{v}', LIM.e[1])}</span></div>`;
    $('#set').innerHTML = `<div class="cap">${esc(T.settings.replace('{n}', S.law))}</div>` + ({
      1: `<div class="card"><h3>${K.orbitShape} · ${esc(S.focus)}</h3>${fld('e', K.eccentricity, '')}${hint}${fld('a', K.semiMajor, K.au)}${fld('speed', K.timeSpeed, 'x')}${tog('sec', K.sectors)}</div>`,
      2: `<div class="card"><h3>${K.equalAreas} · ${esc(S.focus)}</h3>${fld('theta', K.theta, K.deg)}${fld('e', K.e2, '')}${fld('n', K.count, '', false)}${fld('dt', K.dt, K.days, false)}${tog('hl', K.highlight)}</div>`,
      3: duo(K.twoPlanets)
    })[S.law];
  }

  const set = $('#set');
  /* Друк у полі й рух повзунка */
  set.addEventListener('input', e => {
    const t = e.target, k = t.dataset.n || t.dataset.r; if (!k) return;
    const v = parseFloat(String(t.value).replace(',', '.')), [m, M] = LIM[k];
    const ok = Number.isFinite(v) && v >= m && v <= M && (k === 'e' || v > 0);
    if (t.dataset.n) { t.parentElement.classList.toggle('bad', !ok); if (!ok) return; }
    S[k] = v;
    set.querySelectorAll(`[data-n="${k}"],[data-r="${k}"]`).forEach(x => { if (x !== t) x.value = v; });
    if (k === 'a1' || k === 'a2' || (S.law === 1 && (k === 'e' || k === 'a'))) S.res = null;          // радіус змінився — старий розрахунок застарів
    emit();
  });
  /* Кінець редагування (притискаємо до меж), перемикачі, списки планет */
  set.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.n) { const k = t.dataset.n, [m, M] = LIM[k]; let v = parseFloat(String(t.value).replace(',', '.'));
      v = Number.isFinite(v) ? Math.min(M, Math.max(m, v)) : S[k]; S[k] = Math.round(v * 100) / 100;
      set.querySelectorAll(`[data-n="${k}"],[data-r="${k}"]`).forEach(x => x.value = S[k]);
      t.parentElement.classList.remove('bad'); emit(); }
    if (t.dataset.t) { S[t.dataset.t] = t.checked; emit(); }
    if (t.dataset.p) { const k = t.dataset.p; S[k] = t.value; S[k === 'p1' ? 'a1' : 'a2'] = PL[t.value]; S.res = null; render(); emit(); }
  });
  set.addEventListener('click', e => { if (e.target.dataset.go !== undefined) window.dispatchEvent(new Event('kepler:calc')); });

  /* Клік по планеті в галактиці змінює S.focus — оновлюємо поля */
  window.addEventListener('galaxy:focus', render);


  /* e та a міняються лише в 1 і 2 законі. При будь-якій зміні розділу вони повертаються до базових
     значень вибраної планети (їх надсилає сервер) — тож в іншому розділі e завжди «рідний» */
  const secKey = () => (S.cfg && S.cfg.on) ? 'cfg' : S.law;
  let prevSec = secKey();
  const resetBase = () => { const b = DATA.planets[S.focus]; if (b) S.e = b.e; if (DATA.visual[S.focus] != null) S.a = DATA.visual[S.focus]; S.res = null; };
  window.addEventListener('kepler:state', () => {
    const cur = secKey(), left = cur !== prevSec && (prevSec === 1 || prevSec === 2); prevSec = cur;
    if (!left) return;
    resetBase(); render(); emit();
  });
  /* Прийшли дані сервера: оновлюємо межі полів і повзунків */
  window.addEventListener('cosmic:data', () => { applyLimits(); render(); });

  window.CosmicKepler = {render};
  render();
})();
