/* =====================================================================
   KAPYBARA – víc hráčů na jedné obrazovce (dotykový panel)
   Autor projektu: Mgr. Jan Liška

   Plocha se rozdělí na 2 až 4 sloupce a v každém běží vlastní hra (tatáž stránka v rámu, ?hrac=1 až 4).
   Prohlížeč neumí posílat dotyky do několika rámů najednou a při více prstech sám nevytváří ťuknutí.
   Nad rámy proto leží průhledná vrstva: chytá všechny prsty i myš a každý posílá hráči, kterému patří.
   Soubor načte kapi.js, až když si třída zvolí víc hráčů.
   ===================================================================== */
const KapiVice = (() => {
  const BARVY = [['zaba', 'Žába', '#8fd67a'], ['liska', 'Liška', '#ffb066'], ['kachna', 'Kachna', '#ffe06a'], ['mys', 'Myška', '#c9b6ff']];
  const SIRKA = 360, VYSKA = 640;             // nejmenší rozměr, na který je každá hra připravená (telefon na výšku)
  let box, ramy = [], prsty = new Map();

  function rozmer() {
    if (!box) return;
    const l = document.querySelector('.lista').offsetHeight; box.style.top = l + 'px';
    ramy.forEach(f => { const p = f.parentNode, w = p.clientWidth, h = p.clientHeight, m = Math.min(w / SIRKA, h / VYSKA); Object.assign(f.style, {width: Math.ceil(w / m) + 'px', height: Math.ceil(h / m) + 'px', transform: `scale(${m})`}); f.mer = m; });
  }
  addEventListener('resize', rozmer);

  function otevri(n, uroven) {
    zavri(); box = document.createElement('div'); box.className = 'vice'; box.style.setProperty('--n', n);
    box.innerHTML = BARVY.slice(0, n).map(([, jmeno, b], i) => `<div class="cast-ram" style="--c:${b}"><iframe title="Hráč ${i + 1}: ${jmeno}" src="${location.pathname}?hrac=${i + 1}&u=${uroven}"></iframe></div>`).join('') + '<div class="vrstva"></div>';
    document.body.append(box); ramy = [...box.querySelectorAll('iframe')]; rozmer(); napoj(box.lastChild);
  }
  function zavri() { box?.remove(); box = null; ramy = []; prsty.clear(); }
  const hraci = f => ramy.forEach(r => { const h = r.contentWindow?.KapiCast; if (h) f(h, r); });

  /* ---------- prsty ---------- */
  function kde(e) {                          // který hráč a jaké místo v jeho hře
    for (const f of ramy) { const q = f.parentNode.getBoundingClientRect(); if (e.clientX >= q.left && e.clientX < q.right) return f; }
  }
  const misto = (f, e) => { const q = f.getBoundingClientRect(); return {x: (e.clientX - q.left) / f.mer, y: (e.clientY - q.top) / f.mer}; };
  const TLAC = 'button,a[href],[role=button],label,summary';
  function posli(p, typ, e, b, kam) {
    const w = p.w, o = {bubbles: typ !== 'pointerenter', cancelable: true, composed: true, view: w, clientX: b.x, clientY: b.y, screenX: e.screenX, screenY: e.screenY, pointerId: p.id, pointerType: e.pointerType, isPrimary: true, button: typ === 'pointermove' ? -1 : 0, buttons: typ === 'pointerup' || typ === 'pointercancel' ? 0 : 1, pressure: typ === 'pointerup' ? 0 : .5, width: 1, height: 1};
    return kam.dispatchEvent(new w.PointerEvent(typ, o));
  }
  function posuvnik(p, b, konec) {           // <input type=range> ovládá prohlížeč sám jen skutečným dotykem
    const r = p.rozsah, q = r.getBoundingClientRect(), pal = Math.min(q.height, q.width / 4), min = +r.min || 0, max = +(r.max || 100), krok = +r.step || 1;
    const t = Math.max(0, Math.min(1, (b.x - q.left - pal / 2) / (q.width - pal))), v = String(Math.round(t * (max - min) / krok) * krok + min);
    if (v !== r.value) { r.value = v; r.dispatchEvent(new p.w.Event('input', {bubbles: true})); }
    if (konec) r.dispatchEvent(new p.w.Event('change', {bubbles: true}));
  }
  const posouva = (el, w) => { for (; el && el !== w.document.body; el = el.parentElement) if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(w.getComputedStyle(el).overflowY)) return el; };

  function napoj(v) {
    v.addEventListener('pointerdown', e => {
      if (e.button > 0) return; e.preventDefault(); try { v.setPointerCapture(e.pointerId); } catch {}
      const f = kde(e), w = f?.contentWindow; if (!w?.KapiCast) return;
      const b = misto(f, e), el = w.document.elementFromPoint(b.x, b.y); if (!el) return;
      const p = {f, w, id: e.pointerId, el, od: b, dal: 0, b}; prsty.set(e.pointerId, p); w.KapiCast.prsty.delete(p.id);
      p.tlac = el.closest(TLAC); p.tlac?.classList.add('k-stisk');
      if (el.matches('input[type=range]')) { p.rozsah = el; return posuvnik(p, b); }
      p.rolo = !el.closest('[data-tah]') && w.getComputedStyle(el).touchAction !== 'none' && posouva(el, w);
      posli(p, 'pointerdown', e, b, el);
    });
    const pohyb = e => {
      const p = prsty.get(e.pointerId); if (!p) return; const b = misto(p.f, e);
      p.dal = Math.max(p.dal, Math.hypot(b.x - p.od.x, b.y - p.od.y)); if (p.dal > 15 && !p.tlac?.matches(':not([data-tah])')) p.tlac?.classList.remove('k-stisk');
      if (p.rozsah) posuvnik(p, b); else { if (p.rolo && p.dal > 12) p.rolo.scrollTop -= b.y - p.b.y; posli(p, 'pointermove', e, b, cil(p, b)); }
      p.b = b;
    };
    /* u dotyku patří celý tah prvku, na kterém začal (stejně to dělá prohlížeč), ledaže se ho hra sama vzdala */
    const cil = (p, b) => { if (p.w.KapiCast.prsty.get(p.id) === null) return p.w.document.elementFromPoint(b.x, b.y) || p.w.document.body; const z = p.w.KapiCast.prsty.get(p.id) || p.el; return z.isConnected ? z : p.w.document.body; };
    const konec = e => {
      const p = prsty.get(e.pointerId); if (!p) return; prsty.delete(e.pointerId); p.tlac?.classList.remove('k-stisk'); const b = misto(p.f, e);
      if (p.rozsah) return posuvnik(p, b, true);
      posli(p, e.type, e, b, cil(p, b)); p.w.KapiCast?.prsty.delete(p.id); if (e.type !== 'pointerup') return;
      /* ťuknutí: prst se zvedl na stejném prvku; tlačítku odpustí i malé sklouznutí, protože děti prstem často uhnou */
      const kon = p.w.document.elementFromPoint(b.x, b.y); if (!kon) return;
      const spol = p.tlac && p.tlac === kon.closest(TLAC) ? p.tlac : null, pevne = spol && !spol.matches('[data-tah]') && p.w.getComputedStyle(spol).touchAction !== 'none' && !p.rolo;
      if (!(spol || kon === p.el) || p.dal > 15 && !pevne || spol?.disabled) return;
      const c = kon === p.el ? p.el : spol; if (!c.isConnected) return;
      c.dispatchEvent(new p.w.MouseEvent('click', {bubbles: true, cancelable: true, composed: true, view: p.w, detail: 1, clientX: b.x, clientY: b.y, button: 0}));
    };
    v.addEventListener('pointermove', pohyb); v.addEventListener('pointerup', konec); v.addEventListener('pointercancel', konec);
    v.addEventListener('wheel', e => { const f = kde(e), w = f?.contentWindow; if (!w?.KapiCast) return; const b = misto(f, e), s = posouva(w.document.elementFromPoint(b.x, b.y), w); if (s) s.scrollTop += e.deltaY / f.mer; }, {passive: true});
    v.addEventListener('touchstart', e => e.preventDefault(), {passive: false}); v.addEventListener('contextmenu', e => e.preventDefault());
  }
  return {otevri, zavri, uroven: u => hraci(h => h.uroven(u)), znovu: () => hraci(h => h.znovu()), ticho: t => hraci(h => h.ticho(t)), mluvi: w => hraci((h, r) => r.contentWindow !== w && h.umlkni()), pocet: () => ramy.length, rozmer, BARVY};
})();
