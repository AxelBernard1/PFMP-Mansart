/* Lot 0.60.3-claude.9 — avertir avant de quitter une session qui contient des fiches commencées.
   Les fiches ne vivent qu'en mémoire : un rechargement ou une fermeture accidentelle les efface.
   Exécute le gestionnaire réel de l'interface active avec un window simulé. Safari sur iPhone et iPad
   n'affiche pas cette alerte : ce test ne prouve rien pour iOS. Données fictives uniquement. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const iface=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>m[1]).find(s=>/-interface\.js$/.test(s));
const src=fs.readFileSync(path.join(root,iface),'utf8');
const start=src.indexOf('/* Avertir avant de quitter');
assert.ok(start>=0,'gestionnaire présent dans '+iface);
const end=src.indexOf('})();',start)+5;
const code=src.slice(start,end);
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++};
function scenario(records){
 const listeners={};
 const sandbox={db:{records},metrics:data=>({started:!!(data&&(data.student||data.company))}),
  addEventListener:(t,f)=>{listeners[t]=f}};
 sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(code,sandbox);
 ok(typeof listeners.beforeunload==='function','écouteur beforeunload installé');
 const event={prevented:false,returnValue:undefined,preventDefault(){this.prevented=true}};
 listeners.beforeunload(event);
 return event;
}
let e=scenario({});
ok(!e.prevented&&e.returnValue===undefined,'session vide : aucune alerte, rechargement libre');
e=scenario({a:{data:{}}});
ok(!e.prevented,'fiche créée mais vide : aucune alerte');
e=scenario({a:{data:{student:'ÉLÈVE FICTIF 01'}}});
ok(e.prevented&&e.returnValue==='','fiche commencée : alerte du navigateur demandée');
e=scenario({a:{data:{}},b:{data:{company:'Entreprise fictive'}}});
ok(e.prevented,'une seule fiche commencée suffit');
ok(!/localStorage|sessionStorage|indexedDB|fetch\(/.test(code),'aucun stockage ni envoi : la confidentialité est inchangée');
console.log(n+' leave-guard assertions passed (real handler, simulated window; iOS Safari does not show this prompt).');
