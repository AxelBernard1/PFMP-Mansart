/* Root of the site: no legacy application, no caching worker. Logic and source checks; browser proof in pfmp-browser-root.test.cjs. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const repo=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(repo,f),'utf8');
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++};
(async()=>{
 const sw=read('sw.js'),index=read('index.html'),manifest=JSON.parse(read('manifest.webmanifest'));
 // Run sw.js against a simulated worker scope.
 const listeners={},deleted=[],calls=[];
 const self={addEventListener:(t,f)=>{listeners[t]=f},skipWaiting:()=>calls.push('skipWaiting'),registration:{unregister:async()=>{calls.push('unregister');return true}},clients:{matchAll:async()=>{calls.push('matchAll');return []},claim:async()=>calls.push('claim')}};
 const caches={keys:async()=>['cap-stage-static-v0.5.1','cap-stage-static-v0.4','autre-cache'],delete:async k=>{deleted.push(k);return true}};
 vm.runInNewContext(sw,{self,caches,Promise});
 ok(!listeners.fetch,'aucun gestionnaire fetch : rien n’est servi depuis un cache');
 ok(!listeners.message&&!listeners.push&&!listeners.sync,'aucun autre gestionnaire');
 listeners.install({});ok(calls.includes('skipWaiting'),'activation immédiate');
 let wait;listeners.activate({waitUntil:p=>{wait=p}});await wait;
 assert.deepEqual(deleted.sort(),['cap-stage-static-v0.4','cap-stage-static-v0.5.1']);checks++;
 ok(calls.includes('unregister'),'désinscription');
 ok(!calls.includes('matchAll')&&!/navigate|reload/.test(sw),'aucune page rechargée (saisies en mémoire préservées)');
 ok(!/caches\.open|addAll|\.put\(/.test(sw),'aucune mise en cache');
 // Root page.
 ok(!/<script/i.test(index),'racine sans script');
 ok(!/serviceWorker|localStorage|indexedDB/.test(index),'racine sans service worker ni stockage');
 ok(!/Cap Stage|capstage/i.test(index),'ancienne application retirée');
 ok(/http-equiv="Content-Security-Policy"[^>]*default-src 'none'[^>]*connect-src 'none'/.test(index),'CSP stricte');
 ok(/http-equiv="refresh" content="0; url=\.\/preview\/"/.test(index)&&/href="\.\/preview\/"/.test(index),'redirection et lien vers preview/');
 ok(/min-height:44px/.test(index)&&/focus-visible/.test(index)&&/prefers-color-scheme:dark/.test(index),'lien tactile, focus visible, sombre');
 ok(Buffer.byteLength(index)<4096,'racine légère ('+Buffer.byteLength(index)+' octets)');
 ok(!/link rel="manifest"/.test(index),'racine non installable');
 ok(manifest.start_url==='./preview/'&&!/Cap Stage/.test(manifest.name),'manifeste orienté vers la démonstration');
 // Legacy fixture used by the browser reproduction must stay the published 0.5.1 worker.
 const legacy=read('tests/fixtures/cap-stage-0.5.1-sw.js');
 ok(/cap-stage-static-v0\.5\.1/.test(legacy)&&/addEventListener\('fetch'/.test(legacy),'fixture : ancien service worker 0.5.1');
 console.log(checks+' site-root checks passed (simulated worker scope; offline behaviour checked in browser test).');
})().catch(e=>{console.error(e);process.exitCode=1});
