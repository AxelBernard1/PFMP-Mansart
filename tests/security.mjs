import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import assert from 'node:assert/strict';
const names=['index.html','mansart.js','app.js','classes.js','organisation.js','journey.js','interface.js'];
const files=Object.fromEntries(names.map(n=>[n,readFileSync(new URL('../'+n,import.meta.url),'utf8')]));
async function auditDemo(files){
 const checks=[];function check(name,condition){if(!condition)throw Error(name);checks.push(name)}
 const h=files["index.html"],names=["mansart.js","app.js","classes.js","organisation.js","journey.js","interface.js"],source=names.map(n=>files[n]).join("\n");
 new Function(source);check("Syntaxe combinée",true);
 const scripts=[...h.matchAll(/<script\b([^>]*)>/g)].map(x=>x[1]);check("Six scripts locaux uniquement",scripts.length===names.length&&scripts.every((s,i)=>s.trim()==='src="./'+names[i]+'"'));
 const csp=h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]||"";
 for(const rule of ["script-src 'self'","script-src-attr 'none'","connect-src 'none'","worker-src 'none'","object-src 'none'","base-uri 'none'","form-action 'none'"])check("CSP : "+rule,csp.split(";").map(x=>x.trim()).includes(rule));
 check("Pas de script inline ni d’événement inline",!/<script\s*>|<[^>]+\son[a-z]+\s*=/i.test(h));
 check("Pas de stockage persistant ni de lecture de fichiers",!/\b(?:localStorage|sessionStorage|indexedDB|FileReader)\b|\.files\s*\[|\.text\(\)/.test(source));
 check("Pas de nouveau service worker",!/\bserviceWorker\s*\.\s*register/.test(source));
 check("Toutes les entrées fichier désactivées",[...h.matchAll(/<input\b[^>]*type="file"[^>]*>/g)].every(x=>/\bdisabled\b/.test(x[0])));
 check("Aucun import de sauvegarde dans l’interface",!/id="(?:fullImport|fullInspect|fullRestore|restorePassword)"/.test(h));
 check("Mode démonstration explicite",h.includes("Données fictives uniquement")&&source.includes("const DEMO_MODE=true"));
 const ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);check("Identifiants HTML uniques",ids.length===new Set(ids).size);
 const refs=[...new Set([...source.matchAll(/(?:\$\('#|q\(')([a-zA-Z][\w-]*)'\)/g)].map(x=>x[1]))];check("Identifiants référencés présents",refs.every(x=>ids.includes(x)||["visitClassManual","resumeButton"].includes(x)));
 const org=files["organisation.js"],begin=org.indexOf(" const V=validateBackupCore(),crypt=backupCrypto();"),end=org.indexOf("})();",begin);
 const fragment=org.slice(begin,end);
 function setup(){
   let resolve,reject;let results=[],nodes=new Map();const q=id=>{if(!nodes.has(id))nodes.set(id,{open:false,value:"",disabled:false,textContent:"",showModal(){this.open=true},close(){this.open=false},addEventListener(k,f){this[k]=f}});return nodes.get(id)};
   const crypt={encrypt:()=>new Promise((res,rej)=>{resolve=res;reject=rej})};const db={records:{}};new Function("q","validateBackupCore","backupCrypto","db","download","Blob",fragment)(q,()=>({state:p=>p.state}),()=>crypt,db,(...args)=>results.push(args),class MockBlob{constructor(parts,options){this.parts=parts;this.options=options}});
   function open(){q("openFullBackup").onclick();q("exportPassword").value=q("exportPasswordConfirm").value="demo-password-test";}
   return {q,open,results,finish:()=>resolve({format:"mansart-encrypted-1"}),fail:()=>reject(Error("test"))}
 }
 let t=setup();t.open();let task=t.q("fullExport").onclick();check("Mot de passe retiré immédiatement de l’interface",t.q("exportPassword").value===""&&t.q("exportPasswordConfirm").value==="");t.finish();await task;check("Export uniquement après chiffrement",t.results.length===1);
 t=setup();t.open();task=t.q("fullExport").onclick();t.q("closeFullBackup").onclick();t.finish();await task;check("Aucun téléchargement après fermeture",t.results.length===0);
 t=setup();t.open();task=t.q("fullExport").onclick();t.q("closeFullBackup").onclick();t.open();t.finish();await task;check("Un ancien export ne fuit pas dans une nouvelle fenêtre",t.results.length===0&&!t.q("fullExport").disabled);
 t=setup();t.open();task=t.q("fullExport").onclick();t.fail();await task;check("Échec du chiffrement : aucun export",t.results.length===0&&t.q("fullBackupStatus").textContent.includes("impossible"));
 return checks;
}
const checks=await auditDemo(files);for(const c of checks)console.log('PASS '+c);
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const src=files['organisation.js'];const a=src.indexOf('function backupCrypto()'),b=src.indexOf('(function organisationUI',a);assert.ok(a>=0&&b>a);const C=new Function(src.slice(a,b)+'\nreturn backupCrypto()')();
const password='synthetic-passphrase-2026',payload={format:'test',state:{name:'FICTIF'}};
const envelope=await C.encrypt(payload,password);assert.equal(envelope.cipher,'AES-256-GCM');assert.equal(envelope.iterations,600000);assert.deepEqual(await C.decrypt(envelope,password),payload);await assert.rejects(C.decrypt(envelope,'incorrect-password'));await assert.rejects(C.encrypt(payload,'short'));const altered={...envelope,ciphertext:(envelope.ciphertext[0]==='A'?'B':'A')+envelope.ciphertext.slice(1)};await assert.rejects(C.decrypt(altered,password));const second=await C.encrypt(payload,password);assert.notEqual(second.salt,envelope.salt);assert.notEqual(second.iv,envelope.iv);console.log('PASS Web Crypto: aller-retour, intégrité, mauvais mot de passe, aléa, longueur minimale');
