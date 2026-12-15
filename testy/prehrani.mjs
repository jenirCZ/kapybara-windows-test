/* Skutečné přehrání Buřtíkova hlasu: otevře každou hru i úroveň se zapnutým zvukem a ověří, že nahrávka dohrála až do konce.
   node prehrani.mjs --web=http://localhost:8123/ [--prohlizec=cesta] [--stranky=a,b] */
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const A = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')]; })), W = A.web || 'http://localhost:8123/', sl = ms => new Promise(r => setTimeout(r, ms));
const KDE = process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const katalog = Function(await (await fetch(W + 'js/katalog.js')).text() + ';return HRY')(), hry = A.stranky ? A.stranky.split(',') : katalog.filter(h => h.hotovo).map(h => h.id);
const port = 9100 + Math.floor(Math.random() * 300), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kapi-zvuk-')), ch = spawn(A.prohlizec || KDE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', 'about:blank'], {stdio: 'ignore'});
let cil; for (let i = 0; i < 120 && !cil; i++) { try { cil = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} await sl(250); }
const ws = new WebSocket(cil.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const ceka = {}; ws.onmessage = m => { m = JSON.parse(m.data); ceka[m.id]?.(m.result); };
const c = (method, params = {}) => new Promise(r => { ceka[++n] = r; ws.send(JSON.stringify({id: n, method, params})); }), ev = async x => (await c('Runtime.evaluate', {expression: x, awaitPromise: true, returnByValue: true, userGesture: true})).result?.value;
await c('Page.enable'); await c('Emulation.setDeviceMetricsOverride', {width: 1366, height: 650, deviceScaleFactor: 1, mobile: false});
await c('Page.addScriptToEvaluateOnNewDocument', {source: `{window.__z={pust:0,konec:0,chyba:[],robot:[]};const hraj=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){__z.pust++;if(!this.__s){this.__s=1;this.addEventListener('ended',()=>__z.konec++);this.addEventListener('error',()=>__z.chyba.push(this.src.split('/').pop()+' '+this.error?.message))}return hraj.call(this)};speechSynthesis.speak=u=>{__z.robot.push(u.text);setTimeout(()=>u.onend&&u.onend(),30)}}`});
let vad = 0, celkem = 0;
for (const h of hry) {
  await c('Page.navigate', {url: `${W}hry/${h}/index.html`}); await sl(900); for (let i = 0; i < 80 && await ev("document.readyState") !== 'complete'; i++) await sl(100); const U = Math.max(1, await ev("document.querySelectorAll('[data-u]').length") || 0), zle = [];
  for (let u = 0; u < U; u++) {
    if (U > 1) await ev(`document.querySelector('[data-u="${u}"]').click()`); await ev('__z.pust=__z.konec=0;__z.chyba=[];__z.robot=[]');
    await ev(`(document.querySelector('#zadani')||[...document.querySelectorAll('.hraci button')].find(b=>b.querySelector('[data-ik=zvuk]'))||document.querySelector('.cist')||document.body).click()`);
    let z; for (let i = 0; i < 60; i++) { await sl(200); z = JSON.parse(await ev('JSON.stringify(__z)') || '{}'); if (z.konec || z.chyba?.length || z.robot?.length) break; }
    if (z.konec) celkem++; else if (z.chyba?.length || z.robot?.length || z.pust) zle.push(`úroveň ${u + 1}: ${JSON.stringify(z)}`); else zle.push(`úroveň ${u + 1}: po ťuknutí nemluví`);
  }
  const jenTicho = zle.every(x => x.endsWith('nemluví')); if (zle.length && !jenTicho) vad++; console.log(zle.length ? (jenTicho ? 'ticho' : 'CHYBA') : 'hlas ok', h, zle.join(' | '));
}
console.log(vad ? `CHYB V HLASU ${vad}` : `VŠE V POŘÁDKU, dohráno ${celkem} nahrávek`); ch.kill(); await sl(300); try { fs.rmSync(profil, {recursive: true, force: true}); } catch {} process.exit(vad ? 1 : 0);
