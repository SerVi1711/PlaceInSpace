/* ============================================================
   results.js — підпис перигелій/афелій над малюнком (1 закон)
   Підключається ПІСЛЯ kepler.js.
   Усі формули, кроки й пояснення (і бічний блок «Розрахунок», і блок кроків під галактикою)
   тепер живуть лише в нижній панелі — див. formulas.js.
   ============================================================ */
(() => {
  const {S, T, $} = window.CosmicUI, R = T.results, K = T.kepler;
  const API = window.COSMIC_API || 'http://localhost:8000';
  const f2 = v => (+v).toFixed(2);
  let ell = null, tm, ctl = null;

  const cap = () => $('#cap2').textContent = S.law === 1 && ell
    ? `${R.peri}: ${f2(ell.perihelion_au)} ${K.au} · ${R.aph}: ${f2(ell.aphelion_au)} ${K.au}` : '';

  /* З паузою 250 мс, щоб не засипати сервер під час руху повзунка; новий запит скасовує старий */
  addEventListener('kepler:state', () => { clearTimeout(tm); tm = setTimeout(async () => {
    if (S.law !== 1) { ell = null; cap(); return; }
    try {
      ctl && ctl.abort(); ctl = new AbortController();
      const r = await fetch(API + '/api/kepler/ellipse?' + new URLSearchParams({a: S.a, e: S.e}), {signal: ctl.signal});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      ell = await r.json(); cap();
    } catch (err) { if (err.name !== 'AbortError') { console.error(err); ell = null; cap(); } }
  }, 250); });

  window.dispatchEvent(new CustomEvent('kepler:state'));
})();
