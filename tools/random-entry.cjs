// Gestes aléatoires dans la visite (données fictives) : chaque réponse saisie doit rester affichée et enregistrée.
// Usage : servir la racine sur le port 8000, puis node tools/random-entry.cjs <graine> <sessions>. Rien n'est affiché avant « fini » si tout va bien ;
// « GESTE » signale un geste impossible au moment choisi (question déjà passée), pas une perte. « PERTE », « NON ENREGISTRÉ » ou « DOUBLON » sont des défauts.
const {chromium,devices}=require('playwright');
let seed=+process.argv[2]||1;const R=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff,I=n=>Math.floor(R()*n),pick=a=>a[I(a.length)];
(async()=>{const b=await chromium.launch({executablePath:process.env.PFMP_BROWSER_EXECUTABLE});const issues={};const note=(k,x)=>{issues[k]=issues[k]||[];if(issues[k].length<3)issues[k].push(x);issues[k].n=(issues[k].n||0)+1};
for(let run=0;run<(+process.argv[3]||12);run++){const c=await b.newContext({...devices['iPhone 13'],viewport:pick([{width:390,height:844},{width:320,height:568},{width:844,height:390}]),reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>note('ERR',e.message));p.on('dialog',d=>d.accept());await p.goto(process.env.URL||'http://127.0.0.1:8000/preview/');
await p.click('#homeNew');await p.locator('#quickSearchPanel summary').click();await p.fill('#quickSearch',pick(['02 eleve','03 eleve','01 eleve']));await p.locator('#quickSearchResults button').nth(I(3)).click();await p.click('#quickSubmit');await p.waitForSelector('#visitView:not([hidden])');
const exp={};const log=[];
const read=()=>p.evaluate(()=>JSON.parse(JSON.stringify({d,rec:db.records[db.active]?.data,screen,open:[...document.querySelectorAll('dialog[open]')].map(x=>x.id),mode:document.body.classList.contains('guide-mode')})));
const verify=async w=>{const s=await read();for(const k in exp){const a=JSON.stringify(s.d[k]),z=JSON.stringify(exp[k]);if(a!==z)note('PERTE '+w,[run,k,a,z,log.slice(-5)]);const r=JSON.stringify(s.rec?.[k]);if(r!==z)note('NON ENREGISTRÉ '+w,[run,k,r,z,log.slice(-5)])}return s};
const vis=async sel=>{const l=p.locator(sel);const n=await l.count(),o=[];for(let i=0;i<n;i++)if(await l.nth(i).isVisible())o.push(l.nth(i));return o};
const T={timeout:2500};
for(let step=0;step<70;step++){const a=pick(['text','text','rate','rate','rate','choice','choice','mode','next','prev','jump','theme','mask','verify','doc','home','date','section']);log.push(a);
 try{
 if(a==='text'){const f=await vis('#sections [data-field]:is(input:not([type=date]):not([type=radio]):not([type=checkbox]),textarea)');if(f.length){const e=pick(f),k=await e.getAttribute('data-field');const v='Texte fictif '+I(9999)+pick(['',' é œ','\nligne'].slice(0,(await e.evaluate(x=>x.tagName))==='TEXTAREA'?3:2));await e.fill(v,T);exp[k]=v;if(k==='class')delete exp.job;log[log.length-1]+=':'+k}}
 else if(a==='rate'||a==='choice'){const ls=await vis('#sections :is(.rating,.choices) label:has(input)');if(ls.length){const l=pick(ls);const info=await l.evaluate(x=>{const i=x.querySelector('input');return {n:i.name||i.dataset.field||i.dataset.key,t:i.type,v:i.value,c:i.checked}});await l.scrollIntoViewIfNeeded(T);await l.click(T);await p.waitForTimeout(20);const s=await read();const key=Object.keys(s.d).find(k=>k===info.n)||info.n;if(info.t==='radio'&&!info.c){if(s.d[key]!==info.v)note('CHOIX IGNORÉ',[run,info,s.d[key],log.slice(-4)])}if(s.d[key]!==undefined)exp[key]=s.d[key];else delete exp[key];log[log.length-1]+=':'+key}}
 else if(a==='mode')await pick(await vis('#modeGuide,#modeOverview,#visitView>.viewtabs button,#backHome'))?.click(T);
 else if(a==='next')await (await vis('#guideNext'))[0]?.click(T);
 else if(a==='prev'){const e=(await vis('#guidePrev'))[0];if(e&&await e.isEnabled())await e.click(T)}
 else if(a==='jump'){const e=(await vis('#openSectionJump'))[0];if(e){await e.click(T);await p.locator('.section-jump-row').nth(I(8)).click(T)}}
 else if(a==='section'){const e=await vis('#sections>.section>summary');if(e.length)await pick(e).click(T)}
 else if(a==='theme')await p.evaluate(()=>document.querySelector('[data-appearance="'+['dark','light','system'][Date.now()%3]+'"]').click());
 else if(a==='mask'){await p.evaluate(()=>document.querySelector('#concealHome').click());await p.waitForTimeout(30);await p.click('#privacyResume',T)}
 else if(a==='verify'){await p.evaluate(()=>showReview());const g=await vis('#reviewDialog .reviewrow,#reviewDialog button[data-i]');if(g.length&&R()<.6)await pick(g).click(T);else await p.keyboard.press('Escape')}
 else if(a==='doc'){await p.evaluate(()=>showReview());await p.locator('#reviewPDF').evaluate(e=>e.click());await p.waitForSelector('#finishLinks:not([hidden])',{state:'attached',...T});await p.keyboard.press('Escape');await p.keyboard.press('Escape')}
 else if(a==='date'){const f=await vis('#sections input[type=date][data-field]');if(f.length){const e=pick(f),k=await e.getAttribute('data-field'),v='2026-12-'+String(1+I(28)).padStart(2,'0');await e.fill(v,T);if(k==='visit')exp[k]=v}}
 else if(a==='home'){await p.evaluate(()=>{for(const x of document.querySelectorAll('dialog[open]'))x.close()});for(let i=0;i<2;i++){const s=await read();if(s.screen!=='visit')break;await (await vis('#backHome'))[0]?.click(T);await p.waitForTimeout(40)}const s=await read();if(s.screen!=='visit'){await p.locator('.home-recent-row').first().click(T)}}
 }catch(e){note('GESTE '+a,[run,e.message.split('\n')[0].slice(0,160),log.slice(-4)])}
 await p.waitForTimeout(10);let s=await verify(a);
 for(let i=0;i<3&&s.open.length;i++){await p.keyboard.press('Escape');await p.waitForTimeout(30);s=await read()}
 if(s.open.length){note('FENÊTRE BLOQUÉE',[run,s.open,log.slice(-4)]);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(x=>x.close()))}
 if(s.screen!=='visit')await p.locator('.home-recent-row').first().click(T).catch(e=>note('RETOUR',[run,log.slice(-4)]));
}
const dup=await p.evaluate(()=>Object.keys(db.records).length);if(dup!==1)note('DOUBLON',[run,dup]);await c.close()}
for(const k in issues)console.log(k,'×'+issues[k].n,JSON.stringify(issues[k],null,0).slice(0,900));console.log('fini');await b.close()})()
