/* Test celého webu ve skutečném prohlížeči (Chrome i Edge, Mac i Windows), bez knihoven.
   node test.mjs [--koren=../../Kapybara | --web=https://…/Kapybara/] [--prohlizec=cesta] [--ven=složka] [--co=obrazky,velikosti,hry,tah] [--stranky=a,b] [--lupa=1.25] [--bez-animaci]
   Kontroluje: zploštělé a rozbité obrázky, jestli se Buřtík hýbe, přetékání stránek, všechny úrovně her, přetahování myší i dotykem. */
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import os from 'node:os'; import {fileURLToPath} from 'node:url';
const A = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const TADY = path.dirname(fileURLToPath(import.meta.url)), KOREN = path.resolve(A.koren || path.join(TADY, '../../Kapybara')), VEN = path.resolve(A.ven || path.join(TADY, 'vysledky')); fs.mkdirSync(VEN, {recursive: true});
const KDE = process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CO = (A.co || 'obrazky,velikosti,hry,tah').split(','), chyby = [], vypis = (...x) => console.log(...x), vada = t => { chyby.push(t); vypis('CHYBA', t); };
let WEB = A.web, server;
if (!WEB) {
  const TYP = {html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', m4a: 'audio/mp4'};
  server = http.createServer((q, o) => { const f = path.join(KOREN, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(KOREN) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { o.writeHead(404); return o.end(); } o.writeHead(200, {'content-type': TYP[path.extname(f).slice(1)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(o); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); WEB = `http://127.0.0.1:${server.address().port}/`;
}
const sl = ms => new Promise(r => setTimeout(r, ms)), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kapi-')), port = 9500 + Math.floor(Math.random() * 400);
const ch = spawn(A.prohlizec || KDE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--mute-audio', '--no-first-run', '--disable-extensions', ...(A['bez-animaci'] ? ['--force-prefers-reduced-motion'] : []), 'about:blank'], {stdio: 'ignore'});
let cil; for (let i = 0; i < 120 && !cil; i++) { try { cil = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} await sl(250); }
if (!cil) { console.log('Prohlížeč se nespustil'); process.exit(2); }
const ws = new WebSocket(cil.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0, bezOdp = 0; const ceka = {};
ws.onmessage = m => { m = JSON.parse(m.data); if (m.id) { ceka[m.id]?.(m.result || m.error); delete ceka[m.id]; } if (m.method === 'Runtime.exceptionThrown') vada('JS ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') vada(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
const c = (method, params = {}) => new Promise(r => { const i = ++n; ceka[i] = r; setTimeout(() => { if (ceka[i]) { delete ceka[i]; if (++bezOdp > 3) { vypis('CHYB: prohlížeč neodpovídá, končím'); ch.kill(); process.exit(3); } vypis('bez odpovědi', method, JSON.stringify(params).slice(0, 140)); r({}); } }, 20000); ws.send(JSON.stringify({id: n, method, params})); });
const ev = async x => { const r = await c('Runtime.evaluate', {expression: x, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) vada('VÝRAZ ' + r.exceptionDetails.exception?.description?.slice(0, 200)); return r.result?.value; };
const jdi = async (u, po = 450) => { await c('Page.navigate', {url: WEB + u}); for (let i = 0; i < 160; i++) { await sl(100); if (await ev('document.readyState') === 'complete') break; } await ev('document.fonts.ready.then(()=>1)'); await sl(po); };
const foto = async f => { const r = await c('Page.captureScreenshot', {format: 'png'}); fs.writeFileSync(path.join(VEN, f + '.png'), Buffer.from(r.data, 'base64')); return r.data; };
const okno = (w, h) => c('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: +A.lupa || 1, mobile: w < 700});
await c('Page.enable'); await c('Runtime.enable'); await c('Log.enable'); await okno(1366, 650); await jdi('index.html'); await ev("localStorage.setItem('kapybara:ticho','true')");
vypis(await ev('navigator.userAgent'), WEB);

/* jak se která hra sama odehraje: kód pro jedno kolo */
const VYHRA = "document.querySelector('.vyhra,.hraci.konec')";
const HRY = {
  mandarinky: [3, `if(!stoji&&!${VYHRA}){while(pocet<cil)$('#kos').click();$('#ok').click()}`],
  cesticky: [3, `if(!hotovo){P.setPointerCapture=()=>{};const m=P.getScreenCTM(),e=(t,l)=>{const b=cesta.getPointAtLength(l),q=new DOMPoint(b.x,b.y).matrixTransform(m);P.dispatchEvent(new PointerEvent(t,{clientX:q.x,clientY:q.y,pointerId:1}))};e('pointerdown',0);for(let l=0;l<=delka+30;l+=30)e('pointermove',Math.min(l,delka))}`],
  emoce: [2, `{const d=$('#bDal');if(d)d.click();else if(!vybrano)$('[data-k='+s.a.find(k=>$('[data-k='+k+']'))+']').click()}`],
  'dva-brehy': [3, `if(!stoji)odpoved(w.mekke)`],
  trh: [3, `if(!stoji){let z=cena;for(const m of [...U.mince].reverse())while(z>=m){$('[data-dej="'+m+'"]').click();z-=m}$('#plat').click()}`],
  naprogramuj: [3, `if(!bezi&&!${VYHRA}){const R=[['p2','n2','n2p2','pn2l','n3p3'],['p4','n4p4','n4p4','n4p4d4l2','p2d2l2d2p4n4'],['p2n2p2n2','n1p2n2p3n2','n6p2d2p2n2p2','p4n2l4n4p4d2p2n2','n4p2d4p4n2l2n2p2n2']][G.uroven][G.hotovo];prog=[];for(const [,k,n] of R.matchAll(/(.)(\\d?)/g)){if(M.x)prog.push({k,n:+n||1});else for(let i=0;i<(+n||1);i++)prog.push({k,n:1})}kresliProg();$('#jed').click()}`],
  'plna-koupel': [4, `if(!stoji){if(G.uroven===3)zkusZnak(document.querySelector('.zn[data-tah="'+spravne.znak+'"]'));else if(spravne.l==='stejne')$('.volba[data-k=stejne]').click();else{const b=$('.volba[data-s='+(urceno.l?'p':'l')+'][data-k='+spravne[urceno.l?'p':'l']+']');b.click()}}else if(pocitat){while(carek<cilCarek)$('#carky').click();$('#ok').click()}`],
  koralky: [4, `if(!stoji){if(vlastni&&dalsi>2)$('#dal').click();else navlekni(vlastni?document.querySelectorAll('.zk')[dalsi%2]:$('[data-tah='+vzor[dalsi%vzor.length]+']'),$('.mis.ted'))}`],
  houpacka: [3, `if(!stoji)pust($(G.uroven?'.cis:nth-child('+(celek-zname)+')':'.vkosi'))`],
  'pismenkova-polevka': [3, `if(!stoji){const o=$('.okno:not(.plne)');if(o)pust($('.pis[data-tah="'+dily[+o.dataset.i]+'"]'),o)}`],
  'co-nepatri': [3, `if($('#bProc'))$('#bProc').click();else if(!stoji){const b=[...document.querySelectorAll('.vec:not(.ven)')].find(x=>duvody[x.dataset.k]);if(b)b.click()}`],
  rymy: [3, `if(!stoji){const a=prvni||document.querySelector('.list:not(.ma)');if(a){if(!prvni)a.click();const b=[...document.querySelectorAll('.list:not(.ma)')].find(x=>x!==a&&x.dataset.i===a.dataset.i);if(b)b.click()}}`],
  'oblekni-kapi': [3, `if(!stoji)for(const v of chce)if(!ma(v)){const el=document.querySelector('#skrin [data-tah="'+v+'"]');if(pust(el))break}`],
  semafor: [3, `if(!stoji){if(!videl.l)$('.clona.l').click();else if(!videl.p)$('.clona.p').click();else $(volno()?'#jdi':'#stuj').click()}`],
  'vyjmenovany-les': [3, `if(!stoji)document.querySelector('.strom[data-k="'+(s.k||'')+'"]').click()`],
  pizzerie: [3, `if(!stoji){if(G.uroven<2){n=[2,3,4,5,6,8].find(k=>ukol.every(([x])=>x[0]*k%x[1]===0));dily=ukol.flatMap(([x,p])=>Array(x[0]*n/x[1]).fill(p));while(dily.length<n)dily.push(null);kresli()}else odpoved=ukol.plus?ukol.a+ukol.b:n-ukol.a;$('#ok').click()}`],
  listen: [4, `if(!stoji){if(ukol.c)document.querySelector('#karty [data-w="'+ukol.c+'"]').click();else $('#nic').click()}`],
  'mala-zachranka': [3, `if(!stoji){const L=G.uroven;if(L===0)document.querySelector('.cislo[data-c="'+s[2]+'"]').click();else if(L===1)[...document.querySelectorAll('.veta')].find(b=>b.textContent===s[1]).click();else [...document.querySelectorAll('.veta')].find(b=>b.querySelector('span').textContent===s[2][krok]).click()}`],
  rodinka: [3, `if(!stoji){const i=document.querySelectorAll('.misto .vec').length;if(i<n)pust($('#louka [data-tah="'+poradi[i]+'"]'),document.querySelectorAll('.misto')[i])}`],
  'kde-je-kapi': [3, `if(!stoji){const el=$('#cekarna .tah');if(el)pust(el,$('.bod[data-m="'+ukol[el.dataset.tah]+'"]'))}`],
  hodiny: [4, `if(!stoji){cas=ukol[2];kresli();$('#ok').click()}`],
  zahony: [3, `if(faze==='sad'){r=a;s=b;kresli();zasazeno()}else if(faze==='pocet'){vstup=String(a*b);tukni('ok')}`],
  'kapi-cvici': [1, `if(!bezi&&!${VYHRA}){dob=40;Kapi.domluv=async()=>{};$('#start').click()}`],
  slabiky: [3, `if(!stoji){while(skok<s.n)$('#buben').click();$('#ok').click()}`],
  tvary: [3, `if(!stoji){const b=document.querySelector('#plocha [data-d="'+co+'"]:not(.ma)');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}))}`],
  'ctu-a-delam': [3, `if(!stoji){for(const v in cil)pust($('[data-tah="'+v+'"]'),$('[data-m="'+cil[v]+'"]'));$('#ok').click()}`],
  'zelvi-zavod': [3, `if($('#jeden'))$('#jeden').click();else{const h=hraci[0];if(!h.ceka&&!konec&&h.S[h.n]){h.zapis=String(h.S[h.n].v);znak(h,'ok')}}`],
  rady: [4, `if(!stoji){if(G.uroven===0)$('[data-x="'+rada[skryte[0]]+'"]').click();else if(G.uroven<3){spr=pravidlo.map(x=>[...x]);zkus()}else if(faze==='stavim')$('#dal').click();else if(faze==='schovavam'){$('[data-v="2"]').click();$('#predej').click()}else{zapisy[2]=String(rada[2]);$('#kontrola').click()}}`],
  dychej: [3, `if(!$('#start').hidden){rychlost=.01;$('#start').click()}`],   // bez bodů a bez výhry: končí otázkou Jak se teď cítíš?
  poslechni: [3, `if(!stoji){const el=[...document.querySelectorAll('.vec[data-tah]')].find(e=>hodi(e.dataset.tah));if(el)pust(el)}`],
  'moje-telo': [3, `if(!stoji){const k=ukol.k[0],m=casti[k][3][0],q=$('#telo').getBoundingClientRect();$('#telo').dispatchEvent(new MouseEvent('click',{clientX:q.left+q.width*m[0]/100,clientY:q.top+q.height*m[1]/100}))}`],
  svacina: [2, `if(!stoji){(prani?prani[4]:['jablko','rohlik','mrkev']).forEach((x,i)=>pust($('[data-tah='+x+']'),document.querySelectorAll('.mis')[i]));$('#ok').click()}`],
  motyl: [3, `if(!stoji){vzor.forEach((x,i)=>{if(x)pust($('#miska [data-tah='+x+']'),$('.cil[data-i="'+i+'"]'))});$('#ok').click()}`],
  'zuby-zupy': [3, `if(!stoji)$(faze===1?'.v[data-d="1"]':'.v[data-p="'+hl(s[0])+'"]').click()`],
  vahy: [3, `if(!stoji)$('[data-n="'+v+'"]').click()`],
  'pod-hladinou': [3, `if(!stoji){y=u.kam;kresli();$('#ok').click()}`],
  bubny: [2, `if(faze==='cekam'){faze='ty';zapis=[];let t=performance.now();const r=rytmus,P=performance.now;for(const d of r){performance.now=()=>t;uder();t+=d*210+(Math.random()-.5)*60}delete performance.now}`],
  kostky: [3, `if(!stoji){const c=seznam(cil);stav=prazdna();c.forEach(([x,y,z,b])=>poloz(x,y,b))}`],
  'muze-nemuze': [2, `if(!stoji)$('[data-a="'+s[4]+'"]').click()`],
  malovani: [3, `if(!${VYHRA}){cara([200,300],[700,300]);kreslil=true;pust()}`],
  'kouzelna-slova': [2, `if(!stoji)$('[data-k="'+s[5]+'"]').click()`],
  'slovni-druhy': [3, `if(!stoji)for(const w of document.querySelectorAll('.w:not(.pryc)'))pust(w,$('.ohrada[data-d="'+s[+w.dataset.tah].d+'"]'))`],
  'rozbal-krychli': [3, `if(!stoji){if(G.uroven===0)$('[data-a="'+u.ano+'"]').click();else if(G.uroven===1)$('button.sit[data-s="1"]').click();else{nakres=SITE[nalezene.length];slozVlastni()}}`],
  'word-pond': [4, `if(!stoji){if(G.uroven<2)$('.li[data-w="'+s[0]+'"]').click();else if(G.uroven===2)$('.sl[data-w="'+s[0]+'"]').click();else for(const p of s[0].replace(/ /g,''))[...document.querySelectorAll('.pi:not(.pryc)')].find(b=>b.textContent===p).click()}`],
  detektiv: [3, `if(!stoji){sel=pachatel;$('#obvin').disabled=false;$('#obvin').click()}`],
  'mama-mlade': [3, `if(!stoji){const m=$('.ml:not(.pryc)');m&&pust(m,$('.cil[data-k="'+m.dataset.tah+'"]'))}`], 'co-bylo-driv': [3, `if(!stoji){const S=spravne();for(let i=0;i<S.length;i++)pust($('.obr[data-tah="'+S[i]+'"]'),sloty()[i])}`],
  zoubky: [3, `if(!stoji){if(G.uroven===0){const q=$('#pusa').getBoundingClientRect();for(const s of spiny)for(let i=0;i<30&&s.h>0;i++)cisti({clientX:q.left+q.width*(s.x+(i%2?.03:-.03)),clientY:q.top+q.height*s.y})}else if(G.uroven===1){trvani=2;$('#start')&&$('#start').click()}else for(let i=0;i<4;i++)pust($('.ve[data-tah="'+i+'"]'),sloty()[i])}`],
  'uklid-u-vody': [3, `if(!stoji){const o=$('.od');o&&pust(o,G.uroven?$('.ko[data-k="'+ODPAD[o.dataset.tah][0]+'"]'):$('.ko'))}`], 'vyprava-do-tela': [3, `if(!stoji){if(G.uroven===0)$('#volby [data-k="'+CESTA[krok]+'"]').click();else if(G.uroven===1)$('.org[data-k="'+u+'"]').click();else for(const k in KDE)pust($('.v[data-tah="'+k+'"]'),$('.cil[data-k="'+k+'"]'))}`],
  'k-planetam': [3, `if(!stoji){if(G.uroven===0)$('.pl[data-k="'+u+'"]').click();else if(G.uroven===1)PORADI.forEach((k,i)=>pust($('.p[data-tah="'+k+'"]'),document.querySelectorAll('.slot')[i]));else{uhel=u[1];$('#ok').click()}}`],
  'na-kole': [3, `if(!stoji){if(G.uroven===0){VYBAVA.forEach(v=>{const b=$('.vec[data-n="'+v[1]+'"]'),m=v[2]==='d'||(u&&v[2]==='t');if((b.getAttribute('aria-pressed')==='true')!==!!m)b.click()});$('#ok').click()}else if(G.uroven===1)$('.od[data-n="'+u[0]+'"]').click();else $('[data-jed="'+u.jed+'"]').click()}`],
  'stroj-casu': [3, `if(!stoji){if(G.uroven===0){const v=$('.m .v');v&&pust(v,$('.cil[data-k="'+v.dataset.tah+'"]'))}else $('.w[data-k="1"]').click()}`], 'kdo-tu-bydli': [3, `if(!stoji){if(G.uroven===2)$('.mo[data-k="'+u[1]+'"]').click();else if(G.uroven===1)u.forEach((k,i)=>pust($('#zasoba .v[data-tah="'+k+'"]'),document.querySelectorAll('.slot')[i]));else{const v=$('#zasoba .v:not(.pryc)');v&&pust(v,$('.cil[data-k="'+KDO[v.dataset.tah][2]+'"]'))}}`],
  'zvukove-pexeso': [3, `if(!stoji){$('#bezzvuku').hidden=true;const v=[...document.querySelectorAll('.px:not(.ma)')];if(v.length){if(!prvni)v[0].click();v.find(x=>x!==prvni&&x.dataset.k===prvni.dataset.k).click()}}`], 'dlouhe-kratke': [3, `if(!stoji){gumy.forEach((g,i)=>nastav(i,g.spravne));$('#ok').click()}`],
  pruzkum: [0, ''], pytlik: [3, `if(!stoji){if(G.uroven===2&&!celkem)$('[data-n="10"]').click();else{const b=$('.tip[data-t="'+u.sp+'"]');b&&b.click()}}`], pozemek: [3, `if(!stoji){if(G.uroven<2){psane=String(G.uroven?pole.size:plot().length)}else{const c={plot:0,plocha:0};for(let i=0;i<u.length;i+=2)c[u[i]]=u[i+1];for(let a=1;a<10;a++)for(let b=1;b<7;b++)if((!c.plot||2*(a+b)===c.plot)&&(!c.plocha||a*b===c.plocha)){s=a;v=b}obd();miry()}$('#bok [data-n=ok]').click()}`],
  'led-voda-para': [3, `if(!stoji){if(G.uroven===0)$('[data-o="'+u[3]+'"]').click();else if(G.uroven===1)$('[data-p="'+u[1]+'"]').click();else{for(T=-25;T<=100&&!u[1](T);T++);$('[data-h]').click()}}`], 'michani-barev': [3, `if(!stoji){if(G.uroven===0)$('[data-s="'+u[0]+'"]').click();else{moje='';for(const k of u[0])$('[data-k="'+k+'"]').click();$('[data-a=ok]').click()}}`], 'pohybova-kostka': [0, ''],
  'jiny-konec': [3, `if(!stoji){const d=$('[data-d]')||$('[data-v]')||$('[data-o="'+poradi+'"]');d&&d.click()}`], 'nenapal-me': [3, `if(!stoji){if(G.uroven===0){const i=u.findIndex((x,n)=>x[1]&&!$('[data-i="'+n+'"]').disabled);$('[data-i="'+i+'"]').click()}else[...document.querySelectorAll('[data-o]')].find(b=>b.dataset.o===u[1]).click()}`],
  'pribehove-kostky': [0, ''], animak: [0, ''], 'at-the-shop': [3, `if(!stoji){if(G.uroven===0)[...document.querySelectorAll('[data-o]')].find(b=>b.dataset.o===u[1]).click();else if(G.uroven===1){for(const[k,n]of nakup)for(let i=kos[k]||0;i<n;i++)$('[data-k="'+k+'"]').click();$('[data-c=ok]').click()}else{const w=u[0].replace(/[.?]$/,'').split(' ')[slozeno.length];[...document.querySelectorAll('#slova .sl')].find(b=>b.textContent===w).click()}}`],
  pevnost: [3, `if(!stoji){if(G.uroven===0){dily.forEach((d,i)=>{if(!d[1]&&vybrano.length<4&&!vybrano.includes(i))$('[data-d="'+i+'"]').click()});$('[data-ok]').click()}else $('[data-o="'+u[G.uroven===1?2:1]+'"]').click()}`], kapesne: [3, `{const k=$('[data-koupit]');if(k)k.click();else if(!stoji){const b=[...document.querySelectorAll('.rec .od')];(u[0]==='l'?b[1].disabled?b[2]:b[1]:b[0]).click()}}`],
  talir: [3, `if(!stoji){if(G.uroven===2)$('[data-n="1"]').click();else{const j=[...document.querySelectorAll('#zasoba .j:not(.pryc)')].find(e=>[...document.querySelectorAll('.cil')].some(c=>c.dataset.k===J[e.dataset.tah][1]&&!c.querySelector(':scope>.j')));if(j){oznac(j);[...document.querySelectorAll('.cil')].find(c=>c.dataset.k===J[j.dataset.tah][1]&&!c.querySelector(':scope>.j')).click()}}}`],
  'oprav-robota': [3, `if(!jede&&!hotovo&&!krokuje){prog=M.d.map(x=>({...x}));blok=M.dA&&M.dA.map(x=>({...x}));naStart();kresliProg();$('#jed').click()}`]
};
const STRANKY = A.stranky ? A.stranky.split(',') : ['index', 'skolka', 'skola', 'ucitele', ...Object.keys(HRY).map(h => `hry/${h}/index`)];
const VADY = `JSON.stringify((()=>{const H=document.body.classList.contains('hra'),v=q=>q.width&&(q.right>innerWidth+1||q.left<-1||(H&&(q.bottom>innerHeight+1||q.top<-1))),posuvne=e=>{for(;e;e=e.parentElement)if(/auto|scroll/.test(getComputedStyle(e).overflowX)&&e!==document.body)return true},jm=e=>e.id||String(e.className.baseVal??e.className)||e.tagName;
 return{sirka:document.documentElement.scrollWidth-innerWidth,ven:[...document.querySelectorAll('button,a,h1,.hlas,#karta,#mapa,#slovo,.bedna')].filter(e=>getComputedStyle(e).visibility!=='hidden'&&v(e.getBoundingClientRect())&&!posuvne(e)).map(jm).slice(0,5),
 ploche:[...document.images].filter(i=>{const q=i.getBoundingClientRect();return i.naturalWidth&&q.width>4&&getComputedStyle(i).objectFit==='fill'&&getComputedStyle(i).rotate==='none'&&Math.abs(i.offsetWidth/i.offsetHeight/(i.naturalWidth/i.naturalHeight)-1)>.04}).map(i=>i.src.split('/').slice(-2).join('/')).slice(0,5),
 rozbite:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute("src")).map(i=>i.src).slice(0,5)}})())`;
const zkontroluj = async kde => { await ev(`Promise.race([Promise.allSettled(document.getAnimations().filter(a=>a.effect.getComputedTiming().endTime<3000).map(a=>a.finished)),new Promise(r=>setTimeout(r,3000))]).then(()=>1)`); const r = JSON.parse(await ev(VADY)); if (r.sirka > 0) vada(`${kde}: stránka je o ${r.sirka} px širší než okno`); for (const k of ['ven', 'ploche', 'rozbite']) if (r[k].length) vada(`${kde}: ${{ven: 'mimo obrazovku', ploche: 'zdeformovaný obrázek', rozbite: 'chybí obrázek'}[k]} ${r[k].join(', ')}`);  const t = await ev(TESNO); if (t) vada(`${kde}: ${t}`); };
/* ve hře se nemá nic posouvat a žádné tlačítko nesmí být zakryté jiným */
const TESNO = `(()=>{const H=document.querySelector('body.hra .hraci');if(!H||document.querySelector('#bezzvuku')?.checkVisibility())return'';const o=[],j=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:e.classList.length?'.'+e.classList[0]:'');
  for(const e of [H,...H.querySelectorAll('*')]){const s=getComputedStyle(e);if(/auto|scroll|hidden/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+6&&e.clientHeight&&e.querySelector('button,[data-tah]')&&[...e.querySelectorAll('button,[data-tah]')].some(b=>b.getBoundingClientRect().bottom>e.getBoundingClientRect().bottom+3&&b.checkVisibility()))o.push('posouvá se '+j(e)+' o '+(e.scrollHeight-e.clientHeight));}
  for(const b of H.querySelectorAll('button,[data-tah]')){const q=b.getBoundingClientRect();if(q.width<4||!b.checkVisibility({opacityProperty:true,visibilityProperty:true})||getComputedStyle(b).pointerEvents==='none')continue;const z=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(!z||!(b.contains(z)||z.contains(b)||z.closest('button,[data-tah]')===b)){o.push('zakryté '+j(b)+' '+b.textContent.trim().slice(0,12)+' pod '+(z?j(z):'ničím'));}}
  return [...new Set(o)].slice(0,4).join(', ')})()`;

if (CO.includes('obrazky')) {                                  // hýbe se Buřtík na úvodní stránce?
  await okno(1920, 950); await jdi('index.html', 2500);
  const src = await ev("[...document.images].map(i=>i.src).find(s=>s.includes('kapi-zive'))||''"); if (!src) vada('úvod: nenačetla se pohyblivá kapybara');
  const q = JSON.parse(await ev("JSON.stringify((i=>{const q=i.getBoundingClientRect();return{x:q.left,y:q.top,width:q.width,height:q.height,scale:1}})([...document.images].find(i=>i.src.includes('img/kapi/kapi'))))")); const videt = new Set();
  for (let i = 0; i < 8; i++) { videt.add((await c('Page.captureScreenshot', {format: 'png', clip: q})).data); await sl(350); }
  if (videt.size < 3) vada('úvod: kapybara stojí'); else vypis('úvod: kapybara se hýbe');
}
/* zátěž: každou úroveň spustí mnohokrát za sebou; zasekne-li se losování úkolu, karta přestane odpovídat */
/* velikost písma na projektoru: pro každou úroveň nejmenší texty v procentech výšky okna (--co=pismo [--velikosti=1920x950] [--mez=3]) */
if (CO.includes('pismo')) { const [pw, ph] = (A.velikosti || '1920x950').split(',')[0].split('x').map(Number), mez = +(A.mez || 3); await okno(pw, ph);
  for (const p of STRANKY.filter(x => x.startsWith('hry/'))) { await jdi(p + '.html' + (A.dotaz > '' ? A.dotaz : '')); const n = await ev("document.querySelectorAll('[data-u]').length");
    for (let i = 0; i < Math.max(1, n); i++) { if (n) await ev(`document.querySelectorAll('[data-u]')[${i}].click()`); await sl(700); if (A.fotky) await foto(`pismo-${p.split('/')[1]}-${i}`);
      const t = await ev(`(()=>{const o={};const w=document.createTreeWalker(document.querySelector('.hraci'),4);while(w.nextNode()){const t=w.currentNode.textContent.trim(),e=w.currentNode.parentElement;if(!/[\\wá-ž]/i.test(t)||['STYLE','SCRIPT','TITLE','OPTION'].includes(e.tagName)||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;const r=document.createRange();r.selectNodeContents(w.currentNode);const q=r.getClientRects()[0];if(!q||q.width<2||q.bottom<0||q.top>innerHeight)continue;let f=parseFloat(getComputedStyle(e).fontSize);const m=e.ownerSVGElement&&e.getScreenCTM&&e.getScreenCTM();if(m)f*=Math.hypot(m.c,m.d);const v=Math.round(f/innerHeight*1000)/10;if(v<${mez})(o[v]=o[v]||[]).push(t.slice(0,22))}return Object.entries(o).sort((a,b)=>a[0]-b[0]).slice(0,4).map(([v,t])=>v+'% '+[...new Set(t)].slice(0,3).join(' / ')).join(' ; ')})()`);
      vypis('písmo', p.split('/')[1], i, t || 'ok'); } } }
if (CO.includes('zatez')) for (const p of STRANKY.filter(x => x.startsWith('hry/'))) { await jdi(p + '.html' + (A.dotaz > '' ? A.dotaz : '')); const k = await ev(`(()=>{const n=document.querySelectorAll('[data-u]').length;let k=0;if(!n)return 'hra nemá úrovně';const poradi=[];for(let u=0;u<n;u++)for(let i=0;i<${A.krat || 150};i++)poradi.push(u);for(let i=0;i<20;i++)for(let u=0;u<n;u++)poradi.push(u);for(const u of poradi){document.querySelectorAll('[data-u]')[u].click();k++}return k})()`); if (k) vypis('zátěž ok', p, k); else { vada(`${p}: při opakovaném spouštění se zasekla`); break; } }
if (CO.includes('velikosti')) {
  const V = A.velikosti ? A.velikosti.split(',').map(v => v.split('x').map(Number)) : [[1920, 1080], [1920, 950], [3840, 2160], [1366, 650], [1280, 720], [1536, 730], [1093, 500], [1280, 800], [1024, 768], [768, 1024], [844, 390], [390, 844], [360, 640]];
  for (const [w, h] of V) { await okno(w, h); for (const p of STRANKY) { await jdi(p + '.html' + (A.dotaz > '' ? A.dotaz : '')); if (A.uroven && p.startsWith('hry/')) { await ev(`document.querySelectorAll('[data-u]')[${A.uroven}]?.click()`); await sl(300); if (A.akce) { await ev(A.akce); await sl(+A.po || 700); } } await zkontroluj(`${w}x${h} ${p}`); await foto(`${w}x${h}-${p.replaceAll('/', '-')}`); } } vypis('velikosti hotové');
}
/* hlas: odehraje hry, proklikne je i naslepo a vypíše věty, které nemají nahrávku (--seznam=cesta k hlas.json nebo vety.json), a zadání, která se nečtou */
if (CO.includes('hlas')) {
  const seznam = A.seznam ? JSON.parse(fs.readFileSync(A.seznam, 'utf8')) : await (await fetch(WEB + 'zvuk/hlas.json')).json(), naVety = t => (t.replace(/[„“*]/g, '').match(/[^.!?…]+[.!?…]*/g) || []).map(v => v.trim().replace(/\.+$/, '')).filter(Boolean), chybi = new Map(), tiche = new Map(); let vet = new Set();
  await jdi('index.html'); await ev("localStorage.setItem('kapybara:ticho','false')"); await okno(1366, 650);
  const skript = await c('Page.addScriptToEvaluateOnNewDocument', {source: `{const st=setTimeout.bind(window);window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/6,...a);window.__r=[];window.__t=[];window.KapiSlysi=(t,j)=>__r.push([t,j]);window.print=()=>{};window.confirm=()=>true;
    speechSynthesis.speak=u=>st(()=>u.onend&&u.onend(),5);HTMLMediaElement.prototype.play=function(){st(()=>this.onended&&this.onended(),5);return Promise.resolve()};
    st(()=>{const z=()=>{for(const q of['#zadani','#zprava']){const e=document.querySelector(q);if(e&&e.textContent.trim().length>3)__t.push(q+' '+e.textContent.trim())}};new MutationObserver(z).observe(document,{childList:true,subtree:true,characterData:true})},0)}`});
  for (const [id, [n, kod]] of Object.entries(HRY).filter(([h]) => !A.stranky || STRANKY.some(p => p.includes(h)))) {
    const rek = new Set(), vid = new Set(), sber = async () => { const [r, t] = JSON.parse(await ev('JSON.stringify([__r.splice(0),__t.splice(0)])') || '[[],[]]'); r.forEach(([t, j]) => naVety(t).forEach(v => { rek.add(v); vet.add(v); if (!seznam[v]) chybi.set(v, id + ' ' + j); })); t.forEach(x => vid.add(x)); };
    await jdi(`hry/${id}/index.html`, 300); const U = Math.max(1, await ev("document.querySelectorAll('[data-u]').length"));
    for (let i = 0; i < U; i++) for (let k = 0; k < (+A.krat || 2); k++) {
      const start = () => ev(`document.querySelector('[data-u="${i}"]')?.click()`); await start();
      if (n && kod) for (let z = Date.now(); Date.now() - z < (+A.cas || 12000);) { await ev(`try{${kod}}catch{}`); await sl(60); await sber(); if (await ev(`!!${VYHRA}`)) break; }
      await start(); for (let j = 0; j < (+A.kliku || 60); j++) { await ev(`{const b=[...document.querySelectorAll('.hraci button:not(:disabled),.hraci [data-tah]')].filter(b=>!/tisk|uloz|vlastni/.test(b.id+(b.dataset.c||'')));const x=b[Math.random()*b.length|0];try{x&&x.click();${`const t=[...document.querySelectorAll('[data-tah]')],m=[...document.querySelectorAll('.cil,.misto,.slot,.ohrada,.ko')];if(typeof pust==='function'&&t.length&&m.length&&pust.length===2)pust(t[Math.random()*t.length|0],m[Math.random()*m.length|0])`}}catch{};if(${VYHRA})document.querySelector('#vZnovu')?.click()}`); await sl(45); if (j % 10 === 9) await sber(); }
    }
    await sber(); const cte = [...vid].filter(x => !naVety(x.replace(/^#\S+ /, '')).some(v => rek.has(v))); if (cte.length) tiche.set(id, cte); vypis('hlas', id, 'vět', rek.size, cte.length ? 'nečte se ' + cte.length : '');
  }
  await c('Page.removeScriptToEvaluateOnNewDocument', {identifier: skript.identifier}); await jdi('index.html'); await ev("localStorage.setItem('kapybara:ticho','true')");
  for (const [id, t] of tiche) vypis('NEČTE SE', id, '|', t.slice(0, 12).join(' | ')); for (const [v, kde] of chybi) vypis('BEZ NAHRÁVKY', kde, '|', v); vypis(`hlas: slyšeno ${vet.size} vět, bez nahrávky ${chybi.size}`); fs.writeFileSync(path.join(VEN, 'bez-nahravky.json'), JSON.stringify(Object.fromEntries(chybi), null, 1)); if (A.prisne && chybi.size) vada(`bez nahrávky ${chybi.size} vět`);
}
const hrane = Object.entries(HRY).filter(([h]) => !A.stranky || STRANKY.some(p => p.includes(h)));
if (CO.includes('hry')) { await okno(1366, 650); for (const [id, [u, kod]] of hrane) { await jdi(`hry/${id}/index.html`); for (let i = 0; i < u; i++) { await ev(`document.querySelector('[data-u="${i}"]').click()`); const z = Date.now(); let ok = false; while (Date.now() - z < 90000) { await ev(kod); await sl(250); if (await ev(`!!${VYHRA}`)) { ok = true; break; } } if (ok) vypis('VÝHRA', id, 'úroveň', i + 1, Math.round((Date.now() - z) / 1000) + ' s'); else vada(`${id}: úroveň ${i + 1} se nedohrála`); } } }
/* opravdové přetažení: [úroveň, co, kam, co musí po puštění platit] */
const TAH = {
  mandarinky: [0, "$('#kos')", "$('#kapi')", 'pocet===1'], 'plna-koupel': [0, "$('.zv')", "$('#lavka')", "odlozene.l+odlozene.p===1"], koralky: [0, "$('[data-tah='+vzor[dalsi%vzor.length]+']')", "$('.mis.ted')", "dalsi===8"],
  houpacka: [0, "$('.vkosi')", "$('#prava')", 'dano===1'], 'pismenkova-polevka': [0, "$('.pis[data-tah=\"'+dily[0]+'\"]')", "$('.okno')", "!!$('.okno.plne')"],
  'oblekni-kapi': [0, "$('#skrin [data-tah=\"'+chce[0]+'\"]')", "$('#ja')", "ma(chce[0])"],
  hodiny: [0, "document.querySelectorAll('#hodiny text')[11]", "document.querySelectorAll('#hodiny text')[2]", "cas%60===15"],
  'ctu-a-delam': [0, "$('[data-tah=\"'+Object.keys(cil)[0]+'\"]')", "$('[data-m=\"'+Object.values(cil)[0]+'\"]')", "!!$('.misto .vec')"],
  poslechni: [0, "[...document.querySelectorAll('.vec')].find(e=>hodi(e.dataset.tah))", "$('#batoh')", "!!$('#uvnitr .ma')"], svacina: [0, "$('#stul .j')", "$('.mis')", "!!$('.mis .j')"], motyl: [0, "$('#miska .sk')", "$('.cil')", "!!$('.cil .sk')"],
  'pod-hladinou': [0, "$('#kapi')", "document.querySelectorAll('.d')[2]", "y===6"],
  kostky: [0, "$('.kos')", "document.querySelectorAll('.pole')[4]", "seznam(stav).length===1"], 'slovni-druhy': [0, "$('.w')", "$('.ohrada[data-d=\"'+s[+$('.w').dataset.tah].d+'\"]')", "!!$('.w.pryc')"],
  'mama-mlade': [1, "$('.ml')", "$('.cil[data-k=\"'+$('.ml').dataset.tah+'\"]')", "!!$('.tady')"], 'co-bylo-driv': [0, "$('.obr')", "$('.slot')", "!!$('.slot .obr')"], zoubky: [2, "$('.ve')", "$('.slot')", "!!$('.slot .ve')"], 'uklid-u-vody': [1, "$('.od')", "$('.ko[data-k=\"'+ODPAD[$('.od').dataset.tah][0]+'\"]')", "zbyva===4"],
  'vyprava-do-tela': [2, "$('.v[data-tah=mozek]')", "$('.cil[data-k=mozek]')", "!!$('.cil.ma')"], 'k-planetam': [1, "$('.p[data-tah=merkur]')", "$('.slot')", "!!$('.slot .p')"], 'stroj-casu': [0, "$('.v')", "$('.cil[data-k=\"'+$('.v').dataset.tah+'\"]')", "!!$('.cil.ma')"], 'kdo-tu-bydli': [0, "$('.v')", "$('.misto[data-k=\"'+KDO[$('.v').dataset.tah][2]+'\"]')", "!!$('.misto img')"],
  talir: [0, "$('#zasoba .j')", "$('.cil[data-k=\"'+J[$('#zasoba .j').dataset.tah][1]+'\"]')", "!!$('.j.pryc')"],
  rodinka: [0, "$('.vec')", "$('.misto')", "!!$('.misto .vec')"], 'kde-je-kapi': [0, "$('.tah')", "$('.bod[data-m=\"'+ukol.ja+'\"]')", "!!$('.bod .tah')"], zahony: [0, "$('#zahon span')", "document.querySelectorAll('#zahon span')[max*(a-1)+b-1]", "r===a&&s===b"]
};
if (CO.includes('tah')) for (const [id, [u, co, kam, plati]] of Object.entries(TAH).filter(([h]) => !A.stranky || STRANKY.some(p => p.includes(h)))) for (const dotyk of [false, true]) for (const [w, h] of [[1920, 1080], [390, 844]]) {
  await okno(w, h); await c('Emulation.setTouchEmulationEnabled', {enabled: dotyk}); await jdi(`hry/${id}/index.html`); await ev(`document.querySelector('[data-u="${u}"]').click()`); await sl(300);
  const [a, b] = JSON.parse(await ev(`JSON.stringify([${co},${kam}].map(e=>{const q=e.getBoundingClientRect();return{x:q.left+q.width/2,y:q.top+q.height/2}}))`));
  for (let i = 0; i <= 12; i++) { const x = a.x + (b.x - a.x) * i / 12, y = a.y + (b.y - a.y) * i / 12; if (dotyk) await c('Input.dispatchTouchEvent', {type: i ? 'touchMove' : 'touchStart', touchPoints: [{x, y, id: 1}]}); else await c('Input.dispatchMouseEvent', {type: i ? 'mouseMoved' : 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1}); if (i === 8) await foto(`tah-${id}-${w}`); await sl(16); }
  if (dotyk) await c('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); else await c('Input.dispatchMouseEvent', {type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1}); await sl(120);
  if (!await ev(plati)) vada(`${id}: přetažení ${dotyk ? 'prstem' : 'myší'} na ${w}x${h} nefunguje`); else vypis('tah ok', id, dotyk ? 'prst' : 'myš', w);
}
vypis(chyby.length ? `\nCHYB ${chyby.length}:\n` + [...new Set(chyby)].join('\n') : '\nVŠE V POŘÁDKU'); ch.kill(); server?.close(); await sl(300); try { fs.rmSync(profil, {recursive: true, force: true}); } catch {} process.exit(chyby.length ? 1 : 0);
