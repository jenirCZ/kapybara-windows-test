/* Kreslí sdílené části webu: hlavičku, patičku, lekníny, karty a okno s popisem hry. */
const $ = s => document.querySelector(s);
/* ošetří text do HTML a přilepí jednopísmenné předložky k dalšímu slovu, aby nezůstaly na konci řádku */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/(^|[\s(„])([kvszouaiKVSZOUAI]) /g, '$1$2\u00a0');
const KVET = `<svg class="kvet" viewBox="0 0 60 48" aria-hidden="true"><g fill="#ff6f9c"><path d="M30 44Q6 42 3 22q17 0 27 22z"/><path d="M30 44q24-2 27-22q-17 0-27 22z"/></g><g fill="#ff9dbb"><path d="M30 44Q11 32 15 10q15 10 15 34z"/><path d="M30 44q19-12 15-34q-15 10-15 34z"/></g><path d="M30 44Q19 24 30 4q11 20 0 40z" fill="#ffd0de"/><path d="M22 42q8-8 16 0q-8 6-16 0z" fill="#ffd23f"/></svg>`;
const POUPE = `<svg class="kvet" viewBox="0 0 60 48" aria-hidden="true"><path d="M30 45q-13-14 0-34q13 20 0 34z" fill="#ff9dbb"/><path d="M30 46q-17-4-12-21q11 6 12 21z" fill="#2c8a45"/><path d="M30 46q17-4 12-21q-11 6-12 21z" fill="#3fae5a"/></svg>`;
const PAD = v => `<svg class="pad" viewBox="0 0 206 112" aria-hidden="true">${v
  ? `<ellipse cx="100" cy="66" rx="97" ry="43" fill="#0c5a60" opacity=".3"/><path d="M100 54L166 22A97 43 0 1 1 138 15z" fill="#2c8a45"/><path d="M100 47L166 15A97 43 0 1 1 138 8z" fill="#4fc065"/><g fill="none" stroke="#8fe08f" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M92 47L22 34M92 51L26 68M98 54L78 84M108 53l34 25M112 49l68 3"/></g>`
  : `<ellipse cx="100" cy="62" rx="82" ry="36" fill="#0c5a60" opacity=".16"/><path d="M100 50L156 24A82 36 0 1 1 132 17z" fill="#62c3a0"/><g fill="none" stroke="#9fe6cb" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M92 51L34 42M98 55L80 80M112 52l56 3"/></g>`}</svg>`;
const tridy = t => !t.length ? 'školka' : t.length === 1 ? `${t[0]}. třída` : `${t[0]}.–${t[t.length - 1]}. třída`;

/* hlavička a patička */
const tady = location.pathname.split('/').pop() || 'index.html';
$('#hlavicka').innerHTML = `<div class="sirka"><a class="logo" href="index.html"><img src="img/kapi/hlava.webp" width="58" height="58" alt=""><span>Kapybara</span></a>
  <nav aria-label="Hlavní">${[['skolka.html', 'Mateřská škola'], ['skola.html', '1. stupeň'], ['ucitele.html', 'Pro učitele']].map(([u, n]) => `<a href="${u}" ${u === tady ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>${Kapi.ovladani()}</div>`;
$('#pata').innerHTML = `<div class="sirka"><span>Kapybara, vzdělávací hry pro školky a 1. stupeň. Bez reklam a bez registrace.</span><a class="autor" href="https://honzauci.cz/" target="_blank" rel="noopener">Autor: Mgr. Jan Liška</a></div>`;

/* karta hry, která už jde hrát */
const kartaHraj = h => `<a class="hra-karta" href="${h.url}"><img src="img/${h.img}.webp" alt="" width="92" height="92"><div><h3>${esc(h.n)}</h3><p>${esc(h.p)}</p><small>${h.s === 'ms' ? 'Mateřská škola' : tridy(h.t)}</small></div></a>`;

/* okno s popisem chystané hry */
function ukazHru(id) {
  const h = HRY.find(x => x.id === id); let d = $('#okno');
  if (!d) { d = document.createElement('dialog'); d.id = 'okno'; document.body.append(d); d.onclick = e => { if (e.target === d || e.target.closest('[data-zavri]')) d.close(); }; }
  d.setAttribute('aria-label', h.n);
  d.innerHTML = `<div class="hl"><img src="img/${h.img}.webp" alt=""><div><h2>${esc(h.n)}</h2><span>${OBLASTI[h.s][h.o]}, ${h.s === 'ms' ? 'mateřská škola' : tridy(h.t)}</span></div><button class="kul" data-zavri aria-label="Zavřít"><svg class="ik" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="tel"><p><b>Tahle hra ještě roste.</b> ${esc(h.p)}</p><div><h3>Jak se bude hrát</h3><p>${esc(h.jak)}</p></div>
    <div><h3>Co rozvíjí podle RVP</h3><ul>${h.rvp.map(c => `<li>${esc(RVP[c])} <small>(${c})</small></li>`).join('')}</ul></div></div>`;
  d.showModal(); Kapi.rekni(`${h.n}${/[?!]$/.test(h.n) ? '' : '.'} Tahle hra ještě roste.`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-hra]'); if (b) { Kapi.zvuk('plop'); ukazHru(b.dataset.hra); } });
