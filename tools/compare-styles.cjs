// Compare le style calculé de chaque élément (et de ::before/::after) entre deux versions de preview/.
// Usage : node compare-styles.cjs <dossier-preview-A> <dossier-preview-B>
const {chromium,devices}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');const crypto=require('crypto');
const [dirA,dirB]=process.argv.slice(2);
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'};
function serve(dir){return new Promise(r=>{const s=http.createServer((q,res)=>{let p=new URL(q.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(path.join(dir,p));res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});res.end(d)}catch{res.writeHead(404);res.end()}});s.listen(0,'127.0.0.1',()=>r(s))})}
const snapshot=()=>{const out=[];const props=[...getComputedStyle(document.body)].sort();for(const el of document.querySelectorAll('*')){for(const pseudo of [null,'::before','::after']){const cs=getComputedStyle(el,pseudo);if(pseudo&&(cs.content==='none'||cs.content==='normal'))continue;out.push((el.id||el.tagName)+(pseudo||'')+'|'+props.map(p=>p+':'+cs.getPropertyValue(p)).join(';'))}}return out};
async function run(origin,width,height){
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13'],viewport:{width,height},locale:'fr-FR',reducedMotion:'reduce'});const pg=await ctx.newPage();pg.on('dialog',d=>d.accept());
 const states={};const take=async n=>{await pg.waitForTimeout(80);states[n]=await pg.evaluate(snapshot)};
 const theme=async(t,r='normal')=>{await pg.click('#theme');await pg.click(`[data-appearance="${t}"]`);await pg.click(`[data-reading="${r}"]`);await pg.click('#closeAppearance')};
 await pg.goto(origin+'/');await pg.waitForSelector('#homeNew');
 // Freeze the date line so both runs render the same text.
 await pg.evaluate(()=>{const e=document.getElementById('homeDate');if(e)e.textContent='Date figée'});
 for(const [t,r] of [['light','normal'],['dark','normal'],['dark','large'],['light','large']]){await theme(t,r);await take('home-'+t+'-'+r)}
 await theme('light','normal');
 await pg.click('#openHomeMore');await take('reglages');await pg.keyboard.press('Escape');
 await pg.click('#homeRecords');await take('mes-fiches');await pg.keyboard.press('Escape');
 await pg.click('#homeNew');await take('nouvelle-fiche');
 await pg.click('#quickClassConfig');await take('choix-classes');await pg.getByLabel('1C-MAC',{exact:true}).check();await pg.click('#rosterApplyClasses');
 await pg.locator('#quickSearchPanel summary').click();await pg.fill('#quickSearch','02 eleve');await pg.locator('#quickSearchResults button').first().click();
 await pg.fill('#quickDate','2026-12-17');await take('nouvelle-fiche-prete');await pg.click('#quickSubmit');await pg.waitForSelector('#visitView:not([hidden])');
 await take('visite');await pg.click('#sections > .section:first-child > summary');await take('rubrique-ouverte');
 await theme('dark','large');await take('visite-sombre-agrandi');await theme('light','normal');
 await pg.click('#modeGuide');await take('guide');await pg.evaluate(()=>setMode('overview'));
 await pg.click('#reviewVisit');await take('verification');await pg.keyboard.press('Escape');
 await pg.click('#modeGuide');await pg.click('#openGuideOptions');await take('options-visite');await pg.keyboard.press('Escape');await pg.evaluate(()=>setMode('overview'));
 await pg.click('#sections > .section:last-child > summary');await pg.locator('[data-sign="sigTutor"]').first().click();await take('signature');await pg.click('#signatureCancel');
 await pg.evaluate(()=>scrollTo(0,0));await pg.click('#concealVisit');await take('confidentialite');await pg.click('#privacyResume');
 await pg.click('#backHome');await pg.evaluate(()=>{const e=document.getElementById('homeDate');if(e)e.textContent='Date figée'});await take('accueil-en-cours');
 for(const [opener,name] of [['moreSettings','preferences'],['openPlanning','planning'],['openGrid','grilles'],['openFullBackup','sauvegarde']]){await pg.click('#openHomeMore');if(!(await pg.locator('#'+opener).isVisible()))await pg.locator('#homeAdvancedTools summary').click();await pg.click('#'+opener);await take(name);for(let i=0;i<3;i++)await pg.keyboard.press('Escape')}
 await pg.click('#homeClasses');await pg.click('#rosterAll');await take('mes-classes');await pg.locator('#rosterDialog .roster-row').first().click();await take('fiche-eleve');for(let i=0;i<3;i++)await pg.keyboard.press('Escape');
 await pg.click('#homeClasses');await pg.click('#openRosterImport');await take('ajout-eleve');for(let i=0;i<3;i++)await pg.keyboard.press('Escape');
 await b.close();return states;
}
(async()=>{
 const sa=await serve(dirA),sb=await serve(dirB);let diffs=0,total=0;
 for(const [w,h] of [[320,568],[390,844],[1024,768]]){
  const A=await run('http://127.0.0.1:'+sa.address().port,w,h),B=await run('http://127.0.0.1:'+sb.address().port,w,h);
  for(const k of Object.keys(A)){total++;const a=A[k],bb=B[k];if(a.length!==bb.length){console.log('DIFF',w,k,'element count',a.length,bb.length);diffs++;continue}
   const bad=a.map((x,i)=>x===bb[i]?null:i).filter(i=>i!==null);
   if(bad.length){diffs++;const i=bad[0];const pa=a[i].split(';'),pb=bb[i].split(';');console.log('DIFF',w,k,bad.length,'elements, first',a[i].split('|')[0],pa.filter((p,j)=>p!==pb[j]).slice(0,4).join(' / '),'=>',pb.filter((p,j)=>p!==pa[j]).slice(0,4).join(' / '))}}
 }
 console.log(diffs?diffs+' état(s) différent(s) sur '+total:'Styles calculés identiques sur '+total+' états (3 tailles).');
 sa.close();sb.close();process.exitCode=diffs?1:0;
})().catch(e=>{console.error(e);process.exit(2)});
