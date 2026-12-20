/* Root of the published site: the legacy Cap Stage 0.5.1 service worker must not take over /preview/.
   Synthetic files only. Engine: PFMP_BROWSER=webkit (CI, default) or chromium; PFMP_BROWSER_EXECUTABLE for a locally installed browser. Not a physical iOS test. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const playwright=require('playwright');
const repo=path.resolve(__dirname,'..');
const fixtures=path.join(__dirname,'fixtures');
const engine=process.env.PFMP_BROWSER||'webkit',launchOptions=process.env.PFMP_BROWSER_EXECUTABLE?{executablePath:process.env.PFMP_BROWSER_EXECUTABLE}:{};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webmanifest':'application/manifest+json'};
// "legacy" serves the root as published in V0.60.3 (Cap Stage registration + its sw.js); "current" serves this branch.
let site='legacy';
const legacy={'/':'cap-stage-0.5.1-index.html','/index.html':'cap-stage-0.5.1-index.html','/sw.js':'cap-stage-0.5.1-sw.js','/register-legacy.js':'cap-stage-0.5.1-register.js'};
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  let file;
  if(site==='legacy'&&legacy[pathname])file=path.join(fixtures,legacy[pathname]);
  else file=path.resolve(repo,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(repo+path.sep)||req.method!=='GET'||file.includes(path.sep+'.git'+path.sep)){res.writeHead(403);res.end();return}
  const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end()}
});
let checks=0;const ok=(value,message)=>{assert.ok(value,message);checks++};
async function offlineTitle(context,page,url){
 await context.setOffline(true);
 let title=null,failed=false;
 try{await page.goto(url,{waitUntil:'load',timeout:8000});title=await page.title()}catch{failed=true}
 await context.setOffline(false);
 return {title,failed};
}
async function registrations(page){return page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length)}
async function capCaches(page){return page.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('cap-stage-static-')))}
async function waitFor(fn,label,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,200))}throw Error('Délai dépassé : '+label)}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await playwright[engine].launch(launchOptions);
 try{
  const context=await browser.newContext({serviceWorkers:'allow'});
  const page=await context.newPage();page.setDefaultTimeout(12000);
  // 1. Reproduction: a device that opened the legacy root once.
  await page.goto(origin+'/',{waitUntil:'load'});
  ok(await page.evaluate(()=>'serviceWorker' in navigator),engine+' expose les service workers');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await waitFor(async()=>(await capCaches(page)).length===1,'cache Cap Stage créé');
  await page.goto(origin+'/preview/?v=0603',{waitUntil:'load'});
  ok(/PFMP Mansart/.test(await page.title()),'démonstration servie en ligne');
  const before=await offlineTitle(context,page,origin+'/preview/?v=0603');
  ok(before.title&&/Cap Stage/.test(before.title),'reproduction : hors connexion, /preview/ affiche Cap Stage ('+JSON.stringify(before)+')');
  // 2. The corrected root is deployed; the teacher only opens the demonstration, online.
  site='current';
  await page.goto(origin+'/preview/?v=0603',{waitUntil:'load'});
  ok(/PFMP Mansart/.test(await page.title()),'démonstration servie en ligne après mise à jour');
  await page.evaluate(()=>{window.__pfmpMarker='saisie en cours'});
  await waitFor(async()=>(await registrations(page))===0,'désinscription du service worker hérité');
  ok(true,'le service worker hérité se désinscrit depuis /preview/');
  await waitFor(async()=>(await capCaches(page)).length===0,'suppression du cache Cap Stage');
  ok(true,'cache Cap Stage supprimé');
  ok(await page.evaluate(()=>window.__pfmpMarker)==='saisie en cours','la page ouverte n’est pas rechargée (saisie en mémoire préservée)');
  const after=await offlineTitle(context,page,origin+'/preview/?v=0603');
  ok(!(after.title&&/Cap Stage/.test(after.title)),'après correction : Cap Stage n’est plus servi hors connexion ('+JSON.stringify(after)+')');
  await context.close();
  // 3. A new device opening the corrected root: redirection, no worker, no storage.
  const fresh=await browser.newContext({serviceWorkers:'allow'});
  const p2=await fresh.newPage();
  const external=[];p2.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url())});
  await p2.goto(origin+'/',{waitUntil:'load'});
  await p2.waitForURL(/\/preview\//);
  ok(/PFMP Mansart/.test(await p2.title()),'la racine redirige vers la démonstration');
  ok(await registrations(p2)===0,'aucun service worker enregistré par la nouvelle racine');
  ok(await p2.evaluate(()=>localStorage.length)===0,'aucun stockage persistant créé');
  ok(external.length===0,'aucune requête externe '+JSON.stringify(external));
  await fresh.close();
  console.log(checks+' root/service-worker checks passed on '+engine+' (simulated offline; not a physical iOS test).');
 }finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1;server.close()});
