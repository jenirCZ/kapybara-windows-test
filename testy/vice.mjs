/* Víc hráčů: skutečné dotyky několika prstů najednou (Chrome DevTools).
   node vice.mjs [--web=http://localhost:8123/] [--hra=svacina] [--n=4] [--okno=1920x950] [--uroven=0] [--ven=složka] [--co=foto|tah|tuk] */
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const A = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=') || true]; }));
const WEB = A.web || 'http://localhost:8123/', VEN = A.ven || '.'; fs.mkdirSync(VEN, {recursive: true}); const [W, H] = (A.okno || '1920x950').split('x').map(Number);
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kapi-')), port = 9900 + Math.floor(Math.random() * 90), sl = ms => new Promise(r => setTimeout(r, ms));
const ch = spawn(A.prohlizec || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'), ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--mute-audio', '--no-first-run', '--touch-events=enabled', 'about:blank'], {stdio: 'ignore'});
let cil; for (let i = 0; i < 80 && !cil; i++) { try { cil = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} await sl(250); }
const ws = new WebSocket(cil.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0, vad = 0; const ceka = {}, vada = t => { vad++; console.log('CHYBA', t); };
ws.onmessage = m => { m = JSON.parse(m.data); if (m.id) { ceka[m.id]?.(m.result || m.error); delete ceka[m.id]; } if (m.method === 'Runtime.exceptionThrown') vada('JS ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/fonts\./.test(m.params.entry.url || '')) vada(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
const c = (method, params = {}) => new Promise(r => { const i = ++n; ceka[i] = r; ws.send(JSON.stringify({id: i, method, params})); });
const ev = async x => { const r = await c('Runtime.evaluate', {expression: x, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) vada('VÝRAZ ' + r.exceptionDetails.exception?.description?.slice(0, 300)); return r.result?.value; };
const foto = async f => { const r = await c('Page.captureScreenshot', {format: 'png'}); fs.writeFileSync(path.join(VEN, f + '.png'), Buffer.from(r.data, 'base64')); };
await c('Page.enable'); await c('Runtime.enable'); await c('Log.enable'); await c('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false}); await c('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 10});
const dotek = (typ, body) => c('Input.dispatchTouchEvent', {type: typ, touchPoints: body.map(([x, y], id) => ({x, y, id}))});
const ramu = f => ev(`(()=>{const out=[];document.querySelectorAll('.vice iframe').forEach((f,i)=>{const w=f.contentWindow,d=w.document,q=f.getBoundingClientRect(),m=f.mer;const st=e=>{const r=e.getBoundingClientRect();return [q.left+(r.left+r.width/2)*m,q.top+(r.top+r.height/2)*m]};out.push((${f})(d,st,w,i))});return out})()`);
for (const hra of (A.hra || 'svacina').split(',')) for (const N of String(A.n || 4).split(',').map(Number)) {
  await c('Page.navigate', {url: `${WEB}hry/${hra}/index.html`}); for (let i = 0; i < 60 && !await ev("!!document.querySelector('#bHraci')"); i++) await sl(200); await sl(500); await ev("localStorage.setItem('kapybara:ticho','true')");
  /* tlačítko v liště i volba skutečným dotykem */
  const t = async s => { const b = await ev(`(()=>{const r=document.querySelector(${JSON.stringify(s)})?.getBoundingClientRect();return r&&r.width?[r.left+r.width/2,r.top+r.height/2]:null})()`); if (!b) { vada(hra + ': chybí ' + s); return; } await dotek('touchStart', [b]); await dotek('touchEnd', []); await sl(250); };
  await t('#bHraci'); if (A.co === 'menu') await foto(`menu-${hra}`); await t(`.kolik-hracu [data-n="${N}"]`); for (let i = 0; i < 60 && !(await ev("[...document.querySelectorAll('.vice iframe')].every(f=>f.contentWindow.KapiCast&&f.contentDocument.readyState==='complete')")); i++) await sl(200); await sl(900);
  if (A.uroven) { await t(`[data-u="${A.uroven}"]`); await sl(700); }
  const pocet = await ev("document.querySelectorAll('.vice iframe').length"); if (pocet !== N) vada(`${hra}: ${pocet} částí místo ${N}`);
  await foto(`vice-${hra}-${N}-${A.uroven || 0}`);
  if (A.co === 'tah') {                       // všichni naráz přetáhnou věc na místo (hra řekne, co kam patří)
    const pred = await ramu('d=>d.body.innerText.length+"|"+d.querySelectorAll("[data-tah]").length+"|"+d.querySelectorAll(".postup .ma").length');
    const b = await ramu(`(d,st)=>[st(d.querySelector(${JSON.stringify(A.od || '[data-tah]')})),st(d.querySelector(${JSON.stringify(A.kam || '.prihr')}))]`);
    await dotek('touchStart', b.map(x => x[0])); const duchu = await ramu('d=>d.querySelectorAll(".k-duch").length');
    for (let i = 1; i <= 12; i++) { await dotek('touchMove', b.map(([o, k]) => [o[0] + (k[0] - o[0]) * i / 12, o[1] + (k[1] - o[1]) * i / 12])); await sl(16); if (i === 7) await foto(`vice-${hra}-${N}-tah`); }
    await dotek('touchEnd', []); await sl(700); console.log(hra, N, 'najednou se táhlo:', duchu.join(','), '| před', pred.join(' '), '| po', (await ramu('d=>d.body.innerText.length+"|"+d.querySelectorAll("[data-tah]").length+"|"+d.querySelectorAll(".postup .ma").length')).join(' ')); if ((A.od || '[data-tah]').includes('data-tah') && duchu.some(x => x !== 1)) vada('některý hráč netáhne');
  }
  if (A.co === 'dohraj') {                    // první hráč hru dohraje, ostatní hrají dál
    for (let i = 0; i < 120 && !await ev("!!document.querySelector('.vice iframe').contentDocument.querySelector('.vyhra')"); i++) { await ev(`document.querySelector('.vice iframe').contentWindow.eval(${JSON.stringify(A.kod)})`); await sl(400); }
    await sl(800); await foto(`vice-${hra}-${N}-vyhra`); const v = await ramu("d=>!!d.querySelector('.vyhra')"); console.log(hra, 'výhra v částech:', v.join(',')); if (!v[0] || v[1]) vada('dohrání nesedí');
    const z = await ramu("(d,st)=>d.querySelector('#vZnovu')&&st(d.querySelector('#vZnovu'))"); await dotek('touchStart', [z[0]]); await dotek('touchEnd', []); await sl(500); if (await ev("!!document.querySelector('.vice iframe').contentDocument.querySelector('.vyhra')")) vada('Hrát znovu nefunguje');
    await t('[data-u="1"]'); await sl(300); await t('#bZnovu'); await t('#bHraci'); await t('.kolik-hracu [data-n="1"]'); await sl(400); if (await ev("document.querySelectorAll('.vice').length||getComputedStyle(document.querySelector('.hraci')).visibility!=='visible'||document.querySelector('[data-u=\"1\"]').getAttribute('aria-pressed')!=='true'")) vada('návrat k jednomu hráči'); await foto(`vice-${hra}-zpet`);
  }
  if (A.co === 'tuk') {                       // všichni naráz ťuknou
    const b = await ramu(`(d,st,w)=>{w.__t=0;d.addEventListener('click',()=>w.__t++,true);return st(d.querySelector(${JSON.stringify(A.od || 'button')}))}`);
    await dotek('touchStart', b); await sl(60); await dotek('touchEnd', []); await sl(300); const k = await ramu('(d,st,w)=>w.__t'); console.log(hra, N, 'ťuknutí:', k.join(',')); if (k.some(x => x !== 1)) vada('ťuknutí nedošlo všem');
  }
  if (A.co === 'tah' || A.co === 'tuk') await foto(`vice-${hra}-${N}-po`);
}
console.log(vad ? 'CHYB: ' + vad : 'VŠE V POŘÁDKU'); await c('Browser.close'); await sl(300); ch.kill(); process.exit(vad ? 1 : 0);
