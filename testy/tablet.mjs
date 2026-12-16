/* Tablet: promluví Buřtík hned po ťuknutí na hru? Prohlížeč má přísná pravidla pro zvuk a používají se jen skutečné dotyky.
   node tablet.mjs [--web=http://localhost:8123/] */
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')]; })), W = A.web || 'http://localhost:8123/', sl = ms => new Promise(r => setTimeout(r, ms));
const KDE = process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9500 + Math.floor(Math.random() * 300), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kapi-tablet-'));
const ch = spawn(A.prohlizec || KDE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--mute-audio', '--autoplay-policy=document-user-activation-required', '--no-first-run', 'about:blank'], {stdio: 'ignore'});
let cil; for (let i = 0; i < 120 && !cil; i++) { try { cil = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} await sl(250); }
const ws = new WebSocket(cil.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const ceka = {}, chyby = []; ws.onmessage = m => { m = JSON.parse(m.data); if (m.method === 'Runtime.exceptionThrown') chyby.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); ceka[m.id]?.(m.result); };
const c = (method, params = {}) => new Promise(r => { ceka[++n] = r; ws.send(JSON.stringify({id: n, method, params})); }), ev = async x => { const r = await c('Runtime.evaluate', {expression: x, awaitPromise: true, returnByValue: true}); return r.exceptionDetails ? 'CHYBA ' + r.exceptionDetails.exception?.description : r.result?.value; };
await c('Page.enable'); await c('Runtime.enable'); await c('Emulation.setDeviceMetricsOverride', {width: 1180, height: 760, deviceScaleFactor: 1, mobile: true}); await c('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
const tuk = async (x, y) => { await c('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]}); await sl(40); await c('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); };
const tukNa = async (sel, okno = 'document') => { let q = await ev(`(()=>{const e=${okno}.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});return 1})()`); await sl(250); if (q === 1) q = await ev(`(()=>{const q=${okno}.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]})()`); if (!q || typeof q === 'string') return zle(`nenalezeno ${sel} ${q}`); await sl(250); await tuk(...q); };
let vad = 0; const zle = t => { vad++; console.log('CHYBA', t); if (A.ladit) ev('JSON.stringify([window.__u,innerWidth,scrollY,document.readyState])').then(x => console.log('   ', x)); }, ok = (p, t) => p ? console.log('ok', t) : zle(t);
const hraje = async (ms = 6000) => { for (let i = 0; i < ms / 100; i++) { const s = await ev(`(()=>{const p=KapiZvuk.prehravac;return !p.paused&&p.currentTime>.05&&p.src.endsWith('.m4a')?p.src.split('/').pop():''})()`); if (s) return s; await sl(100); } return ''; };
if (A.ladit) await c('Page.addScriptToEvaluateOnNewDocument', {source: `for(const u of ['touchstart','touchend','click'])addEventListener(u,e=>(window.__u=window.__u||[]).push(u+' '+(e.target.id||e.target.className||e.target.tagName)+' '+navigator.userActivation.hasBeenActive),true)`});
const jdi = async u => { await c('Page.navigate', {url: 'about:blank'}); await c('Page.navigate', {url: W + u}); await sl(1500); };
const R = "document.querySelector('.ram').contentDocument";
for (const [stranka, hra] of [['skolka.html', 'mandarinky'], ['skolka.html', 'plna-koupel'], ['skola.html', 'kapesne'], ['skola.html', 'k-planetam']]) {
  await jdi(stranka); await tukNa(`a[href*="hry/${hra}/"]`); ok(await hraje(), `${stranka} → ${hra}: mluví hned po otevření`);
  await sl(400); ok(await ev('location.hash') === '#hra-' + hra, 'adresa ' + await ev('location.hash'));
  if (A.ven) { fs.mkdirSync(A.ven, {recursive: true}); fs.writeFileSync(path.join(A.ven, hra + '.png'), Buffer.from((await c('Page.captureScreenshot')).data, 'base64')); }
  await tukNa('.lista .kul', R); await sl(700); ok(await ev("!document.querySelector('.ram')&&!location.hash&&KapiZvuk.prehravac.paused"), 'zpátky na web, ticho');
  await tukNa(`a[href*="hry/${hra}/"]`); ok(await hraje(), 'znovu otevřená hra mluví'); await ev('history.back()'); await sl(600); ok(await ev("!document.querySelector('.ram')"), 'tlačítko Zpět v prohlížeči hru zavře');
}
/* ztlumení ve hře platí i na webu a naopak */
await jdi('skolka.html'); await tukNa('a[href*="hry/mandarinky/"]'); await hraje(); await tukNa('[data-ovl=zvuk]', R); await sl(200); await tukNa('.lista .kul', R); await sl(600); ok(await ev('Kapi.ticho') === true, 'ztlumení ze hry platí i na webu');
await tukNa('a[href*="hry/mandarinky/"]'); ok(!await hraje(2500), 'ztlumená hra mlčí'); await tukNa('[data-ovl=zvuk]', R); await sl(300); await tukNa('#karta', R); ok(await hraje(), 'po zapnutí zvuku ve hře mluví'); 
/* více hráčů uvnitř rámu */
await jdi('skolka.html'); await tukNa('a[href*="hry/plna-koupel/"]'); await hraje(); await ev(`${R}.querySelector('#bHraci').click();${R}.querySelector('[data-n="2"]').click()`); await sl(2500);
ok(await ev(`${R}.querySelectorAll('.vice iframe').length`) === 2, 'dva hráči'); const q = await ev(`(()=>{const f=${R}.querySelectorAll('.vice iframe')[1],p=f.getBoundingClientRect(),m=f.mer,e=f.contentDocument.querySelector('#zadani').getBoundingClientRect();return [p.left+(e.left+e.width/2)*m,p.top+(e.top+e.height/2)*m]})()`); await sl(500); await tuk(...q); ok(await hraje(), 'druhý hráč si nechá přečíst zadání');
/* hra otevřená přímo z odkazu nebo znovu načtená */
for (const u of ['skolka.html#hra-mandarinky', 'hry/mandarinky/index.html']) { await jdi(u); await sl(1500); const hned = await hraje(500); await tuk(1000, 700); ok(await hraje(), `${u}: ${hned ? 'mluví hned' : 'promluví při prvním dotyku'}`); }
if (chyby.length) zle('JS ' + [...new Set(chyby)].join(' | ')); console.log(vad ? `CHYB ${vad}` : 'VŠE V POŘÁDKU'); ch.kill(); await sl(300); try { fs.rmSync(profil, {recursive: true, force: true}); } catch {} process.exit(vad ? 1 : 0);
