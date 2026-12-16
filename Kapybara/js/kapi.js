/* =====================================================================
   KAPYBARA – společné jádro pro web i všechny hry
   Autor projektu: Mgr. Jan Liška

   Co tu je:
     Kapi.svg(nálada, {cls, mandarinek})  – kreslený maskot, jen pro nálady bez 3D obrázku
     Kapi.foto(póza)              – 3D maskot z obrázku ('zive' se hýbe)
     Kapi.vez(prvek, nálada, n)   – 3D Buřtík s věží n mandarinek na hlavě
     Kapi.nacti('radost', 'udiv') – stáhne pózy předem
     Kapi.zvuk('ok'|'ne'|'klik'|'plop'|'vyhra')
     Kapi.rekni('text', 'cs'|'en')– řekne text Buřtíkovým hlasem (viz hlas/namluv.sh)
     Kapi.domluv()                – počká, až domluví
     Kapi.hra({id, nazev, kol, svet, urovne, start}) – lišta, postup, výhra
     Kapi.cast                    – číslo hráče, když hra běží jen v části obrazovky (2 až 4 hráči, viz vice.js), jinak 0
     Kapi.tazeni({cil, pust})     – přetahování všeho, co má data-tah (myš, prst, víc dětí najednou)
     Kapi.nahodne(a,b), Kapi.vyber(pole), Kapi.zamichej(pole), Kapi.pockej(ms)
   ===================================================================== */
const Kapi = (() => {
  const dotaz = new URLSearchParams(location.search), CAST = Math.min(4, +dotaz.get('hrac') || 0);

  /* ---------- maskot ---------- */
  const OCI = {
    klid:  `<g class="k-oci"><ellipse cx="91" cy="119" rx="9" ry="10"/><ellipse cx="209" cy="119" rx="9" ry="10"/></g>
            <g fill="#fff"><circle cx="94" cy="115" r="3"/><circle cx="212" cy="115" r="3"/></g>
            <g fill="#8f5429"><path d="M78 117q13-17 27-5l-1 4q-13-6-25 3z"/><path d="M222 117q-13-17-27-5l1 4q13-6 25 3z"/></g>`,
    radost:`<g fill="none" stroke="#2b1a12" stroke-width="7" stroke-linecap="round"><path d="M79 122q12-17 25 0"/><path d="M196 122q12-17 25 0"/></g>`,
    smutek:`<g><ellipse cx="91" cy="122" rx="9" ry="10"/><ellipse cx="209" cy="122" rx="9" ry="10"/></g>
            <g fill="#fff"><circle cx="94" cy="118" r="3.5"/><circle cx="212" cy="118" r="3.5"/></g>
            <g fill="none" stroke="#6d3d1e" stroke-width="7" stroke-linecap="round"><path d="M76 107l24-11"/><path d="M224 107l-24-11"/></g>
            <path d="M80 138q-11 17 0 22q12-4 0-22z" fill="#7fdcf2"/>`,
    vztek: `<g><ellipse cx="93" cy="122" rx="9" ry="9"/><ellipse cx="207" cy="122" rx="9" ry="9"/></g>
            <g fill="none" stroke="#6d3d1e" stroke-width="9" stroke-linecap="round"><path d="M76 99l29 13"/><path d="M224 99l-29 13"/></g>`,
    strach:`<g fill="#fff"><circle cx="91" cy="118" r="17"/><circle cx="209" cy="118" r="17"/></g>
            <g><circle cx="91" cy="119" r="6"/><circle cx="209" cy="119" r="6"/></g>
            <g fill="none" stroke="#6d3d1e" stroke-width="6" stroke-linecap="round"><path d="M74 94q12-11 27-8"/><path d="M226 94q-12-11-27-8"/></g>`,
    udiv:  `<g fill="#fff"><circle cx="91" cy="117" r="16"/><circle cx="209" cy="117" r="16"/></g>
            <g><circle cx="91" cy="117" r="10"/><circle cx="209" cy="117" r="10"/></g>
            <g fill="#fff"><circle cx="95" cy="112" r="4"/><circle cx="213" cy="112" r="4"/></g>
            <g fill="none" stroke="#6d3d1e" stroke-width="6" stroke-linecap="round"><path d="M76 89q14-13 28-4"/><path d="M224 89q-14-13-28-4"/></g>`,
    unava: `<g fill="none" stroke="#2b1a12" stroke-width="6" stroke-linecap="round"><path d="M79 119q12 9 25 0"/><path d="M196 119q12 9 25 0"/></g>`
  };
  const PUSA = {
    klid:  `<path d="M150 176v12M126 190q12 10 24-2q12 12 24 2" class="k-pusa"/>`,
    radost:`<path d="M150 174v8" class="k-pusa"/><path d="M118 182q32 10 64 0q-3 34-32 34t-32-34z" fill="#6e1f2a"/><path d="M133 206q17-14 34 0q-7 10-17 10t-17-10z" fill="#ff7f93"/><path d="M139 184h22v9q-11 4-22 0z" fill="#fff"/>`,
    smutek:`<path d="M150 176v9M126 203q24-21 48 0" class="k-pusa"/>`,
    vztek: `<path d="M150 176v9M127 198q11-9 23 0q12 8 23 0" class="k-pusa"/>`,
    strach:`<path d="M150 176v6" class="k-pusa"/><path d="M124 200q7-12 13 0t13 0t13 0t13-2" class="k-pusa"/>`,
    udiv:  `<path d="M150 176v6" class="k-pusa"/><ellipse cx="150" cy="200" rx="13" ry="16" fill="#6e1f2a"/><ellipse cx="150" cy="209" rx="8" ry="6" fill="#ff7f93"/>`,
    unava: `<path d="M150 176v10M134 194q16 8 32 0" class="k-pusa"/>`
  };
  const KOREN = document.currentScript.src.replace(/js\/kapi\.js.*$/, ''), VERZE = document.currentScript.src.match(/\?.*$/)?.[0] || '';
  /* 3D mandarinka do libovolného SVG: střed plodu je v bodě x, y a r je jeho poloměr */
  const mandarinka = (x, y, r = 26, rot = 0) => { const m = r / 95; return `<image href="${KOREN}img/kapi/mandarinka.webp" x="${-102 * m}" y="${-128 * m}" width="${267 * m}" height="${196 * m}" transform="translate(${x} ${y}) rotate(${rot})"/>`; };

  let uid = 0;
  function svg(nalada = 'klid', o = {}) {
    const id = 'k' + (++uid), n = o.mandarinek ?? 0;
    const hlavicka = Array.from({length: n}, (_, i) => mandarinka(150 + (i ? (i % 2 ? 4 : -3) : 0), 33 - i * 47, 27, i % 2 ? 9 : -7)).join('');
    const nad = n > 1 ? (n - 1) * 47 : 0, vyska = 310 + nad + 22;
    const tvare = nalada === 'vztek' ? '#e2533f' : '#f0906a';
    return `<svg class="kapi ${o.cls || ''}" viewBox="0 ${-22 - nad} 300 ${vyska}" role="img" aria-label="${o.popis || 'Kapybara Buřtík'}">
      <defs>
        <linearGradient id="${id}t" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#c58349"/><stop offset="1" stop-color="#99592f"/></linearGradient>
        <linearGradient id="${id}h" x1=".2" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#d4955a"/><stop offset="1" stop-color="#b06d3b"/></linearGradient>
        <linearGradient id="${id}c" x1=".3" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#c48550"/><stop offset="1" stop-color="#8d5430"/></linearGradient>
      </defs>
      <g class="k-telo">
        <path d="M44 300Q22 196 78 156h144q56 40 34 144q-106 10-212 0z" fill="url(#${id}t)"/>
        <path d="M256 300Q278 196 222 156h-20q38 60 14 147q22-1 40-3z" fill="#834a26" opacity=".55"/>
        <g fill="#7b4525"><path d="M76 305q-6-28 22-28t24 28z"/><path d="M178 305q-4-28 24-28t22 28z"/></g>
        <g fill="none" stroke="#5a3019" stroke-width="4" stroke-linecap="round"><path d="M91 303v-9M105 303v-9M195 303v-9M209 303v-9"/></g>
      </g>
      <g class="k-hlava">
        <g class="k-usi"><path d="M78 78q-22-30-2-40q20-7 30 22z" fill="#99592f"/><path d="M83 68q-12-18-3-22q10-2 14 13z" fill="#5f341b"/>
          <path d="M222 78q22-30 2-40q-20-7-30 22z" fill="#8a4e29"/><path d="M217 68q12-18 3-22q-10-2-14 13z" fill="#5f341b"/></g>
        <path d="M88 72Q104 51 150 51t62 21q26 30 29 82q4 78-91 78T59 154q3-52 29-82z" fill="url(#${id}h)"/>
        <path d="M212 72q26 30 29 82q4 78-91 78q-18 0-32-3q97-6 98-74q1-48-18-91q8 3 14 8z" fill="#8f5429" opacity=".35"/>
        <g fill="none" stroke="#e8b580" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M128 63l-3 11M144 60l-1 12M160 60l2 12"/></g>
        <path d="M108 134q8-26 42-26t42 26q20 18 20 46q0 47-62 47t-62-47q0-28 20-46z" fill="url(#${id}c)"/>
        <path d="M119 135q-1-21 31-21t31 21q-2 24-31 24t-31-24z" fill="#4a2a1a"/>
        <path d="M128 127q4-8 20-8" stroke="#8b6048" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g fill="#1d0f08"><ellipse cx="136" cy="142" rx="6" ry="5" transform="rotate(-20 136 142)"/><ellipse cx="164" cy="142" rx="6" ry="5" transform="rotate(20 164 142)"/></g>
        <g fill="${tvare}" opacity="${nalada === 'vztek' ? .8 : .55}"><ellipse cx="76" cy="152" rx="13" ry="9"/><ellipse cx="224" cy="152" rx="13" ry="9"/></g>
        <g fill="#2b1a12">${OCI[nalada] || OCI.klid}</g>
        ${PUSA[nalada] || PUSA.klid}
        <g class="k-mandarinka">${hlavicka}</g>
      </g>
      ${nalada === 'unava' ? '<g class="k-zzz" fill="#0f5e63" font-family="Grandstander,sans-serif" font-weight="800"><text x="238" y="70" font-size="34">z</text><text x="262" y="42" font-size="26">z</text></g>' : ''}
    </svg>`;
  }

  /* 3D Buřtík z obrázku. 'zive' dýchá a mrká (i na PC s vypnutými „Efekty animace“, ve školách je to běžné).
     Pózy: klid radost udiv premysli ukazuje pohar plave koupel spi vor prodavac detektiv chodec zachranar zima bubnuje.
     Další pózu přidáš jako img/kapi/<nazev>.webp. */
  const foto = (n = 'zive', popis = 'Kapybara Buřtík') => `<span class="foto"><img src="${KOREN}img/kapi/${n === 'zive' ? 'kapi' : n}.webp" ${n === 'zive' ? 'onload="Kapi.ozij(this)"' : ''} alt="${popis}" decoding="sync" draggable="false"></span>`;
  /* stáhne pózy předem, aby při změně nálady Buřtík neproblikl */
  const nacti = (...p) => p.forEach(n => { new Image().src = `${KOREN}img/kapi/${n}.webp`; });
  /* nejdřív je hned vidět malý nehybný obrázek, pohyblivý ho vystřídá, až se celý stáhne */
  function ozij(img) {
    img.onload = null;
    const z = new Image(); z.onload = () => img.src = z.src; z.src = KOREN + 'img/kapi/kapi-zive.webp';
  }

  /* Buřtík s věží n mandarinek na hlavě, nakreslí se do prvku el. Nálady: klid, radost, udiv. */
  const HLAVA = {klid: [512, 193, 0], radost: [503, 191, 0], udiv: [438, 200, -11]};
  function vez(el, nalada, n, popis = 'Kapybara Buřtík') {
    let v = el.querySelector('.vez');
    if (!v) { el.innerHTML = `<svg class="vez" role="img" preserveAspectRatio="xMidYMax meet">${Object.keys(HLAVA).map(k => `<image data-n="${k}" href="${KOREN}img/kapi/bez-${k}.webp" x="142" y="130" width="740" height="824"/>`).join('')}<g></g></svg>`; v = el.firstChild; }
    v.querySelectorAll('[data-n]').forEach(i => i.style.display = i.dataset.n === nalada ? '' : 'none');
    const [x, y, sklon] = HLAVA[nalada], r = 66, krok = 84, vrch = Math.min(130, 60 - (n - 1) * krok), g = v.querySelector('g');
    v.setAttribute('viewBox', `142 ${vrch} 740 ${954 - vrch}`); v.setAttribute('aria-label', popis);
    g.setAttribute('transform', `translate(${x} ${y}) rotate(${sklon})`);
    g.innerHTML = Array.from({length: n}, (_, i) => mandarinka(i ? (i % 2 ? 6 : -5) : 0, -34 - i * krok, r, i % 2 ? 6 : -4)).join('');
  }

  /* ---------- pomocníci ---------- */
  const nahodne = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const vyber = p => p[nahodne(0, p.length - 1)];
  const zamichej = p => { p = [...p]; for (let i = p.length - 1; i > 0; i--) { const j = nahodne(0, i); [p[i], p[j]] = [p[j], p[i]]; } return p; };
  const pockej = ms => new Promise(r => setTimeout(r, ms));
  const zde = new Map();                                  // při hře více dětí si každá část pamatuje své jen do konce hry
  const pamet = {
    cti(k, v) { if (CAST && zde.has(k)) return zde.get(k); if (CAST && !['ticho', 'slovni-druhy', 'word-pond'].includes(k)) return v; try { return JSON.parse(localStorage.getItem('kapybara:' + k)) ?? v; } catch { return v; } },
    uloz(k, v) { if (CAST) return void zde.set(k, v); try { localStorage.setItem('kapybara:' + k, JSON.stringify(v)); } catch {} }
  };

  /* ---------- zvuky a řeč ---------- */
  /* Tablety pustí zvuk, až když se dítě stránky dotkne, a to na každé stránce znovu. Hra proto běží v rámu nad webem
     (viz „hra nad webem“) a mluví přehrávačem webu, který povolilo už ťuknutí na její obrázek. */
  const nad = (() => { try { return parent !== window && parent.KapiZvuk ? parent : null; } catch { return null; } })(), RAM = nad?.KapiRam || null;
  const Z = window.KapiZvuk = nad ? nad.KapiZvuk : {prehravac: new Audio(), ctx: null, okno: window};
  let ticho = pamet.cti('ticho', false);
  const ton = (f, t, d, typ = 'sine', v = .16, f2) => {
    const o = Z.ctx.createOscillator(), g = Z.ctx.createGain(), z = Z.ctx.currentTime + t;
    o.type = typ; o.frequency.setValueAtTime(f, z); if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + d);
    g.gain.setValueAtTime(.0001, z); g.gain.exponentialRampToValueAtTime(v, z + .015); g.gain.exponentialRampToValueAtTime(.0001, z + d);
    o.connect(g).connect(Z.ctx.destination); o.start(z); o.stop(z + d + .03);
  };
  const ZVUKY = {
    klik: () => ton(520, 0, .07, 'triangle', .1),
    plop: () => ton(260, 0, .14, 'sine', .25, 620),
    ok:   () => { ton(660, 0, .14, 'triangle'); ton(880, .1, .22, 'triangle'); },
    ne:   () => { ton(250, 0, .18, 'sine', .16, 190); },
    vyhra:() => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => ton(f, i * .12, .24, 'triangle', .16))
  };
  const pripravTony = () => { const w = Z.okno || window; Z.ctx = Z.ctx || new (w.AudioContext || w.webkitAudioContext)(); Z.ctx.resume(); };
  function zvuk(n) {
    if (ticho || vicero()) return;
    try { pripravTony(); ZVUKY[n]?.(); } catch {}
  }
  /* Řeč: nahrané věty Buřtíkova hlasu jsou ve zvuk/, seznam je zvuk/hlas.json (věta → soubor).
     Text se rozdělí na věty; když některá nahraná není, přečte celý text hlas zařízení.
     Nové věty namluví `hlas/namluv.sh`. rekni() vrací příslib, který se splní po domluvení. */
  const HLAS = fetch(`${KOREN}zvuk/hlas.json${VERZE}`).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const prehravac = Z.prehravac; let rec = 0, odlozeno = null, rada = [], mluvi = Promise.resolve();
  const naVety = t => (t.replace(/[„“*]/g, '').match(/[^.!?…]+[.!?…]*/g) || []).map(v => v.trim().replace(/\.+$/, '')).filter(Boolean);
  function umlkni() { rec++; prehravac.pause(); window.speechSynthesis?.cancel(); }
  function robot(text, jazyk) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text), h = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(jazyk));
    u.lang = jazyk === 'cs' ? 'cs-CZ' : 'en-GB'; if (h) u.voice = h; u.rate = .9; u.pitch = 1.08;
    return new Promise(r => { u.onend = u.onerror = r; speechSynthesis.speak(u); });
  }
  async function prehraj(text, jazyk, moje) {
    window.KapiSlysi?.(text, jazyk);   // jen pro test hlasu
    const seznam = await HLAS; if (moje !== rec) return;
    const casti = naVety(text).map(v => seznam[v] && `${KOREN}zvuk/${seznam[v]}.m4a`);
    if (!casti.length || casti.some(c => !c)) return robot(text, jazyk);
    casti.slice(1).forEach(c => fetch(c).catch(() => {}));
    for (const c of casti) {
      const konec = new Promise(r => prehravac.onended = prehravac.onpause = prehravac.onerror = r);
      prehravac.src = c;
      try { await prehravac.play(); } catch (e) { if (moje !== rec) return; if (e.name === 'NotAllowedError') { odlozeno = {moje, casti: rada}; rec++; return; } return e.name === 'NotSupportedError' ? robot(text, jazyk) : undefined; }
      await konec; if (moje !== rec) return;
    }
  }
  /* Když hraje víc dětí najednou, mluvit sám od sebe Buřtík nemůže (všichni by slyšeli všechno). Řekne jen to, na co někdo ťukne. */
  const nahlas = () => performance.now() - tuknuto < 500;
  let tuknuto = -1e9; if (CAST) document.addEventListener('click', e => { const b = e.target.closest('button,[role=button]'); if (b?.querySelector('[data-ik=zvuk]') || b?.id === 'zadani') tuknuto = performance.now(); }, true);
  function rekni(text, jazyk = 'cs') { if (ticho || vicero() || CAST && !nahlas()) return Promise.resolve(); if (CAST) try { parent.Kapi_mluvi?.(window); } catch {} umlkni(); return mluvi = prednes(Array.isArray(text) ? text : [[text, jazyk]], rec); }
  /* text může být i řada [[věta, jazyk], …], třeba české zadání a po něm anglická věta */
  async function prednes(casti, moje) { rada = casti; for (const [t, j = 'cs'] of casti) { if (moje !== rec) return; await prehraj(t, j, moje); } }
  /* Hra otevřená přímo z odkazu ještě mluvit nesmí: co nešlo říct hned, řekne se při prvním dotyku kdekoli na obrazovce. */
  const dorekni = () => { const o = odlozeno; odlozeno = null; if (!o || ticho || vicero() || o.moje !== rec - 1) return; prehravac.play().catch(() => {}); rec++; mluvi = prednes(o.casti, rec); };
  if (!CAST) for (const u of ['touchend', 'click', 'keydown']) document.addEventListener(u, dorekni, true);
  /* počká, až Buřtík domluví, nejdéle však max ms */
  const domluv = (max = 7000) => ticho ? Promise.resolve() : Promise.race([mluvi, pockej(max)]);
  /* počká aspoň ms, a když Buřtík ještě mluví, nechá ho domluvit */
  const dorec = ms => Promise.all([pockej(ms), domluv(9000)]);
  /* Zadání: napíše ho do #zadani a přečte. navic = co se má po něm ještě přečíst (text nebo [text, jazyk]), cti = jiné znění pro hlas.
     Když se v jedné hře opakuje stejné zadání, samo se znovu nečte; ťuknutím na reproduktor ano. Hláška: totéž pro #zprava, jen bez opakování. */
  let minuleZad = '', kolikata = 0;
  function zad(t, navic, cti = t) {
    const z = dok.querySelector('#zadani'), dal = navic ? [Array.isArray(navic) ? navic : [navic]] : [], vse = [[cti], ...dal], klic = kolikata + cti;
    z.innerHTML = `<span>${t}</span>${ikona('zvuk')}`; z.onclick = () => rekni(vse);
    const nove = klic !== minuleZad; minuleZad = klic; if (nove || dal.length) rekni(nove ? vse : dal);
  }
  function hlaska(t, cti = t) { const z = dok.querySelector('#zprava'); if (z) z.textContent = t; if (cti) rekni(cti); }
  if ('speechSynthesis' in window) speechSynthesis.getVoices();

  /* ---------- ikonky ovládání ---------- */
  const IK = {
    zpet: '<path d="M14 5l-7 7 7 7"/>',
    zvuk: '<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9q2.500 3 0 6M18 6.500q5 5.500 0 11"/>',
    ticho:'<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
    cela: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    okno: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
    hraci:'<circle cx="8" cy="7.500" r="3"/><path d="M2.500 19q0-6 5.500-6t5.500 6M15.500 4.700a3 3 0 0 1 0 5.600M17 13.300q4.500.700 4.500 5.700"/>',
    znovu:'<path d="M19 12a7 7 0 1 1-2.200-5.100M19 3.500V8h-4.500"/>'
  };
  const ikona = n => `<svg class="ik" viewBox="0 0 24 24" data-ik="${n}" aria-hidden="true">${IK[n]}</svg>`;
  /* ---------- tlačítka Ztlumit a Celá obrazovka (vpravo nahoře na webu i ve hrách) ---------- */
  const dok = document, koren = dok.documentElement;
  const vrch = RAM ? nad.document : dok, naCelou = koren.requestFullscreen || koren.webkitRequestFullscreen;          // iPhone to neumí, tlačítko se tam neukáže
  const jeCela = () => !!(vrch.fullscreenElement || vrch.webkitFullscreenElement);
  const relace = {cti: () => { try { return sessionStorage.getItem('kapybara:cela') === '1'; } catch { return false; } }, uloz: v => { try { sessionStorage.setItem('kapybara:cela', v ? '1' : '0'); } catch {} }};
  const ovladac = (co, ik, popis) => `<button class="kul ovl" type="button" data-ovl="${co}" aria-label="${popis}" title="${popis}">${ikona(ik)}</button>`;
  const tlacitka = () => (ticho ? ovladac('zvuk', 'ticho', 'Zapnout zvuk') : ovladac('zvuk', 'zvuk', 'Ztlumit'))
    + (naCelou ? (jeCela() ? ovladac('cela', 'okno', 'Ukončit celou obrazovku') : ovladac('cela', 'cela', 'Celá obrazovka')) : '');
  const ovladani = () => `<div class="ovladani">${tlacitka()}</div>`;
  const obnov = () => dok.querySelectorAll('.ovladani').forEach(o => o.innerHTML = tlacitka());
  function zvetsi() { try { const p = naCelou.call(vrch.documentElement, {navigationUI: 'hide'}); if (p) p.catch(() => {}); } catch {} }
  function prepniZvuk() { ticho = !ticho; pamet.uloz('ticho', ticho); if (ticho) umlkni(); else zvuk('ok'); obnov(); if (vicero()) KapiVice.ticho(ticho); }
  function prepniCelou() { if (jeCela()) { relace.uloz(false); (vrch.exitFullscreen || vrch.webkitExitFullscreen).call(vrch); } else { relace.uloz(true); zvetsi(); } }
  /* Prohlížeč při přechodu na jinou stránku celou obrazovku sám ukončí. Pamatujeme si ji a vrátíme při prvním ťuknutí. */
  let odchazim = false; addEventListener('pagehide', () => odchazim = true); addEventListener('pageshow', () => odchazim = false);
  dok.addEventListener('click', e => {
    const b = e.target.closest('[data-ovl]');
    if (b) return b.dataset.ovl === 'zvuk' ? prepniZvuk() : prepniCelou();
    if (e.target.closest('a[href]')) { odchazim = true; setTimeout(() => odchazim = false, 5000); return; }
    if (naCelou && relace.cti() && !jeCela()) zvetsi();
  });
  const konecRamu = new AbortController(); if (RAM) addEventListener('pagehide', () => konecRamu.abort());
  for (const u of ['fullscreenchange', 'webkitfullscreenchange']) vrch.addEventListener(u, () => { obnov(); if (!jeCela()) setTimeout(() => { if (!odchazim && !jeCela()) relace.uloz(false); }, 300); }, {signal: konecRamu.signal});
  /* dlouhý stisk na dotykovém panelu by otevřel nabídku prohlížeče a přerušil hru */
  dok.addEventListener('contextmenu', e => { if (dok.body.classList.contains('hra') || e.target.closest('img')) e.preventDefault(); });
  dok.addEventListener('dragstart', e => e.preventDefault());

  /* ---------- hra nad webem ----------
     Odkaz na hru stránku neopustí: hra se otevře v rámu přes ni, adresa dostane #hra-<id> a tlačítko Zpět rám zavře. */
  const TICHO_WAV = 'data:audio/wav;base64,' + btoa('RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0@\x1f\0\0@\x1f\0\0\x01\0\x08\0data\x90\x01\0\0' + '\x80'.repeat(400));
  let ram = null, titulek = '';
  const hraZAdresy = () => location.hash.match(/^#hra-([a-z0-9-]+)$/)?.[1];
  function srovnejRam() {
    const id = hraZAdresy(); if (id === ram?.dataset.id) return;
    if (ram) { ram.remove(); ram = null; Object.assign(prehravac, {onended: null, onpause: null, onerror: null}); umlkni(); koren.classList.remove('ma-hru'); dok.title = titulek; ticho = pamet.cti('ticho', false); obnov(); }
    if (!id) return;
    umlkni(); titulek = dok.title; ram = dok.createElement('iframe'); ram.className = 'ram'; ram.dataset.id = id; ram.title = 'Hra'; ram.allow = 'autoplay; fullscreen'; ram.allowFullscreen = true;
    ram.onload = () => { try { if (ram) dok.title = ram.contentDocument.title; ram?.contentWindow.focus(); } catch {} };
    ram.src = `${KOREN}hry/${id}/index.html`; koren.classList.add('ma-hru'); dok.body.append(ram);
  }
  if (!nad && !/\/hry\//.test(location.pathname)) {
    window.KapiRam = {zavri() { if (history.state?.hra) history.back(); else { history.replaceState(null, '', location.pathname + location.search); srovnejRam(); } }};
    dok.addEventListener('click', e => {
      const a = e.target.closest('a[href]'), id = a && a.origin === location.origin && a.pathname.match(/\/hry\/([a-z0-9-]+)\/(index\.html)?$/)?.[1];
      if (!id || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault();
      umlkni(); prehravac.src = TICHO_WAV; prehravac.play().catch(() => {}); try { pripravTony(); } catch {}      // tímhle ťuknutím se zvuk povolí i pro hru
      history.pushState({hra: id}, '', '#hra-' + id); srovnejRam();
    });
    addEventListener('popstate', srovnejRam); addEventListener('hashchange', srovnejRam); dok.body ? srovnejRam() : addEventListener('DOMContentLoaded', srovnejRam);
  }
  if (RAM) dok.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a && /\.html$/.test(a.pathname) && !/\/hry\//.test(a.pathname)) { e.preventDefault(); umlkni(); RAM.zavri(); } });

  /* ---------- přetahování ----------
     Táhne se vše s atributem data-tah, pouští se na prvky podle selektoru cil (stačí trefit se poblízku).
     smi(el)         – vrátí false, když se teď táhnout nemá
     pust(el, kam)   – vrátí true, když to na místo patří; jinak se věc vrátí zpátky
     Z klávesnice: Enter na věci zavolá tuk(el), jinak se zkusí první cíl, který ji přijme.
     Vrací {ukaz(el, kam)} = průhledná ukázka, kudy se táhne; nahradí ji první dotek. */
  function tazeni({cil, pust, smi = () => true, tuk}) {
    const tahy = new Map(); let ukazka;
    const duch = el => {
      const q = el.getBoundingClientRect(), d = el.cloneNode(true); d.removeAttribute('id'); d.removeAttribute('data-tah'); d.classList.add('k-duch');
      Object.assign(d.style, {left: q.left + 'px', top: q.top + 'px', width: q.width + 'px', height: q.height + 'px'}); dok.body.append(d);
      d.kam = (x, y, z = 1.12) => d.style.transform = `translate(${x}px,${y}px) scale(${z})`; return d;
    };
    const blizko = (x, y) => {
      const okraj = 2.5 * parseFloat(getComputedStyle(koren).fontSize); let nej = null, min = okraj;
      dok.querySelectorAll(cil).forEach(c => { const q = c.getBoundingClientRect(), v = Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)), stred = Math.hypot(x - q.left - q.width / 2, y - q.top - q.height / 2) / 1e5; if (v + stred < min) { min = v + stred; nej = c; } });
      return nej;
    };
    const uklid = () => { ukazka?.remove(); ukazka = null; };
    dok.addEventListener('pointerdown', e => {
      uklid(); const el = e.target.closest('[data-tah]'); if (!el || e.button > 0 || el.disabled || [...tahy.values()].some(t => t.el === el) || smi(el) === false) return;
      e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch {}
      const d = duch(el); d.kam(0, 0); el.classList.add('k-vzato'); zvuk('klik'); tahy.set(e.pointerId, {el, d, x: e.clientX, y: e.clientY});
    });
    addEventListener('pointermove', e => { const t = tahy.get(e.pointerId); if (t) t.d.kam(e.clientX - t.x, e.clientY - t.y); });
    const konec = e => {
      const t = tahy.get(e.pointerId); if (!t) return; tahy.delete(e.pointerId); const {el, d} = t; el.classList.remove('k-vzato');
      const kam = e.type === 'pointerup' && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10 && el.isConnected && blizko(e.clientX, e.clientY);
      if (!el.isConnected || kam && pust(el, kam)) return d.remove();
      el.classList.add('k-vzato'); d.classList.add('k-leti'); d.kam(0, 0, 1); setTimeout(() => { d.remove(); el.classList.remove('k-vzato'); }, 260);
    };
    addEventListener('pointerup', konec); addEventListener('pointercancel', konec);
    dok.addEventListener('click', e => { const el = e.target.closest('[data-tah]'); if (!el || e.detail || el.disabled || smi(el) === false) return; if (tuk) tuk(el); else [...dok.querySelectorAll(cil)].some(c => pust(el, c)); });
    return {
      tahne: () => tahy.size > 0,
      ukaz(el, kam) {
        if (tahy.size || !el || !kam) return; uklid(); const d = ukazka = duch(el), a = el.getBoundingClientRect(), b = kam.getBoundingClientRect(); d.classList.add('k-ukazka'); d.offsetWidth;
        d.kam(b.left + b.width / 2 - a.left - a.width / 2, b.top + b.height / 2 - a.top - a.height / 2, 1); setTimeout(() => { d.remove(); if (ukazka === d) ukazka = null; }, 1700);
      }
    };
  }

  /* ---------- rámec hry ---------- */
  function konfety() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const b = document.createElement('div'); b.className = 'konfety';
    b.innerHTML = Array.from({length: 26}, (_, i) => `<i style="left:${nahodne(2, 96)}%;animation-delay:${i * .05}s;--r:${nahodne(-260, 260)}deg"><svg viewBox="-30 -46 60 78">${mandarinka(0, 0, 28)}</svg></i>`).join('');
    document.body.append(b); setTimeout(() => b.remove(), 4200);
  }

  /* ---------- víc hráčů na jedné obrazovce (dělení a dotyky dělá vice.js) ---------- */
  const SPOLECNE = ['bubny', 'dychej', 'kapi-cvici', 'pohybova-kostka', 'poslechni', 'listen', 'zvukove-pexeso', 'pruzkum', 'jiny-konec', 'pribehove-kostky', 'animak'];  // hraje celá třída společně, poslouchá se nebo se píše
  let viceNactene; const vicero = () => !!viceNactene && typeof KapiVice !== 'undefined' && KapiVice.pocet() > 0;
  const nactiVice = () => viceNactene ||= new Promise((ok, ne) => { const s = dok.createElement('script'); s.src = `${KOREN}js/vice.js${VERZE}`; s.onload = ok; s.onerror = ne; dok.head.append(s); });
  const nejvic = () => innerHeight < 500 ? 1 : Math.max(1, Math.min(4, Math.floor(innerWidth / 300)));
  /* v části: synteticky poslané prsty neumí prohlížeč „chytit“, pamatuje si je vice.js */
  function pripravCast(api) {
    const prsty = new Map(), P = Element.prototype;
    P.setPointerCapture = function (i) { prsty.set(i, this); }; P.releasePointerCapture = i => { prsty.set(i, null); }; P.hasPointerCapture = function (i) { return prsty.get(i) === this; };
    window.KapiCast = {prsty, umlkni, uroven: u => api.nastavUroven(u), znovu: () => api.znovu(), ticho: t => { ticho = t; if (t) umlkni(); }};
  }

  function hra({id, nazev, kol = 8, svet = 'skolka', urovne = [], zadani = '', start}) {
    document.documentElement.classList.add('ve-hre'); document.body.dataset.hra = id; document.body.classList.add('hra'); nacti('pohar');
    document.title = nazev + ' – Kapybara';
    let hotovo = 0, uroven = Math.min(CAST ? +dotaz.get('u') || 0 : pamet.cti('uroven:' + id, 0), Math.max(0, urovne.length - 1));
    const spolu = !CAST && !SPOLECNE.includes(id);
    const lista = document.createElement('header'); lista.className = 'lista';
    lista.innerHTML = `<a class="kul" href="../../${svet}.html" aria-label="Zpátky na výběr her">${ikona('zpet')}</a>
      <h1>${nazev}</h1>
      ${urovne.length ? `<div class="urovne" role="group" aria-label="Obtížnost">${urovne.map((u, i) => `<button type="button" data-u="${i}">${u}</button>`).join('')}</div>` : ''}
      <div class="postup" role="img" aria-label="Postup"></div>
      ${spolu ? `<button class="hraci-b" type="button" id="bZnovu" hidden aria-label="Nová hra pro všechny" title="Nová hra pro všechny">${ikona('znovu')}</button>
      <button class="hraci-b" type="button" id="bHraci" aria-haspopup="true" aria-expanded="false" aria-label="Počet hráčů" title="Počet hráčů">${ikona('hraci')}<b>1</b></button>` : ''}
      ${ovladani()}`;
    if (CAST) {
      const [zv, jm, barva] = [['zaba', 'Žába', '#8fd67a'], ['liska', 'Liška', '#ffb066'], ['kachna', 'Kachna', '#ffe06a'], ['mys', 'Myška', '#c9b6ff']][CAST - 1];
      koren.classList.add('v-casti'); lista.className = 'lista cast'; lista.style.setProperty('--c', barva);
      lista.innerHTML = `<img src="${KOREN}img/zvirata/${zv}.webp" alt=""><h1>${jm}</h1><div class="postup" role="img" aria-label="Postup"></div>`;
    }
    document.body.prepend(lista);
    const $ = s => lista.querySelector(s);
    const kresli = () => {
      $('.postup').innerHTML = Array.from({length: api.kol}, (_, i) => `<i class="${i < hotovo ? 'ma' : ''}"></i>`).join('');
      $('.postup').setAttribute('aria-label', `Hotovo ${hotovo} z ${api.kol}`);
      lista.querySelectorAll('[data-u]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.u === uroven));
    };
    const spust = () => { kolikata++; hotovo = 0; api.kol = kolik(); document.querySelector('.vyhra')?.remove(); api.beh++; kresli(); start(api); };
    const kolik = () => Array.isArray(kol) ? kol[uroven] : kol;      // kol může být pole: počet kol pro každou úroveň
    const api = {
      kol: kolik(), beh: 0,
      get uroven() { return uroven; }, get hotovo() { return hotovo; },
      /* zavolej po správně splněném kole; vrací true, když hra skončila */
      bod() {
        if (vicero()) return false;
        hotovo++; kresli(); zvuk('ok');
        if (hotovo < api.kol) return false;
        const v = pamet.cti('hotovo', {}); v[id] = (v[id] || 0) + 1; pamet.uloz('hotovo', v);
        const beh = api.beh; setTimeout(async () => { await domluv(); if (beh === api.beh) vyhra(); }, 900); return true;
      },
      nastavUroven(u) { uroven = u; pamet.uloz('uroven:' + id, u); if (vicero()) { kresli(); KapiVice.uroven(u); } else spust(); }, znovu: spust
    };
    if (CAST) pripravCast(api);
    if (spolu) pocetHracu(lista, () => uroven, api);
    function vyhra() {
      zvuk('vyhra'); konfety(); rekni('Hotovo! Buřtík má z tebe radost.');
      const d = document.createElement('div'); d.className = 'vyhra'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Hotovo');
      const dalsi = uroven < urovne.length - 1;
      d.innerHTML = `<div>${foto('pohar')}<h2>Hotovo!</h2><p>Buřtík má z tebe radost.</p>
        ${dalsi ? `<button class="velke" type="button" id="vDalsi">Zkusit těžší: ${urovne[uroven + 1]}</button>` : ''}
        <button class="velke ${dalsi ? 'svetle' : ''}" type="button" id="vZnovu">Hrát znovu</button>
        ${CAST ? '' : `<a class="velke svetle" href="../../${svet}.html">Jiná hra</a>`}</div>`;
      document.body.append(d);
      d.querySelector('#vZnovu').onclick = spust;
      if (dalsi) d.querySelector('#vDalsi').onclick = () => api.nastavUroven(uroven + 1);
      d.querySelector('button').focus();
    }
    lista.onclick = e => { const b = e.target.closest('[data-u]'); if (b) { zvuk('klik'); api.nastavUroven(+b.dataset.u); } };
    spust();
    if (zadani && !CAST) setTimeout(() => rekni(zadani), 300);
    return api;
  }

  /* tlačítko Počet hráčů v liště */
  function pocetHracu(lista, uroven, api) {
    const b = lista.querySelector('#bHraci'), z = lista.querySelector('#bZnovu'); let pocet = 1, okno;
    const zavri = () => { okno?.remove(); okno = null; b.setAttribute('aria-expanded', false); };
    const ukaz = () => { b.hidden = nejvic() < 2 && pocet === 1; }; ukaz(); addEventListener('resize', () => { ukaz(); zavri(); });
    async function nastav(n) {
      zavri(); if (n === pocet && n === 1) return; umlkni();
      if (n > 1) { try { await nactiVice(); } catch { viceNactene = null; return; } window.Kapi_mluvi = w => KapiVice.mluvi(w); api.beh++; dok.querySelector('.vyhra')?.remove(); dok.body.classList.add('je-vice'); KapiVice.otevri(n, uroven()); }
      else { KapiVice.zavri(); dok.body.classList.remove('je-vice'); }
      pocet = n; b.querySelector('b').textContent = n; z.hidden = n === 1; if (n === 1) api.znovu(); else KapiVice.rozmer();
    }
    z.onclick = () => { zvuk('klik'); KapiVice.znovu(); };
    b.onclick = () => {
      if (okno) return zavri(); const max = nejvic(); okno = dok.createElement('div'); okno.className = 'kolik-hracu'; okno.setAttribute('role', 'dialog'); okno.setAttribute('aria-label', 'Počet hráčů');
      okno.innerHTML = `<h2>Kolik dětí bude hrát?</h2><div>${[1, 2, 3, 4].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === pocet}" ${n > max ? 'disabled' : ''}><span>${'<i></i>'.repeat(n)}</span><b>${n}</b></button>`).join('')}</div><p>${max < 4 ? `Na tuhle obrazovku se vejdou nejvýš ${max === 1 ? 'jeden hráč' : max + ' hráči'}.` : 'Každý hraje ve své části obrazovky, všichni najednou.'}</p>`;
      dok.body.append(okno); b.setAttribute('aria-expanded', true); okno.style.top = lista.offsetHeight + 'px';
      okno.onclick = e => { const t = e.target.closest('[data-n]'); if (t) nastav(+t.dataset.n); }; okno.querySelector('[aria-pressed=true]').focus();
    };
    dok.addEventListener('pointerdown', e => { if (okno && !okno.contains(e.target) && !b.contains(e.target)) zavri(); }, true);
    dok.addEventListener('keydown', e => { if (okno && e.key === 'Escape') { zavri(); b.focus(); } });
  }

  return {cast: CAST, svg, foto, nacti, ozij, vez, mandarinka, zvuk, rekni, domluv, dorec, zad, hlaska, tazeni, hra, konfety, ikona, ovladani, prepniZvuk, nahodne, vyber, zamichej, pockej, pamet, get ticho() { return ticho; }};
})();
