import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import assert from 'node:assert/strict';
const names=['index.html','mansart.js','pdf.js','app.js','classes.js','organisation.js','journey.js','interface.js'];
const files=Object.fromEntries(names.map(n=>[n,readFileSync(new URL('../'+n,import.meta.url),'utf8')]));
async function auditDemo(files){
 const checks=[];function check(name,condition){if(!condition)throw Error(name);checks.push(name)}
 const h=files["index.html"],names=["mansart.js","pdf.js","app.js","classes.js","organisation.js","journey.js","interface.js"],source=names.map(n=>files[n]).join("\n");
 new Function(source);check("Syntaxe combinée",true);
 const scripts=[...h.matchAll(/<script\b([^>]*)>/g)].map(x=>x[1]);check("Sept scripts locaux uniquement",scripts.length===names.length&&scripts.every((s,i)=>s.trim()==='src="./'+names[i]+'"'));
 const csp=h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]||"";
 for(const rule of ["script-src 'self'","script-src-attr 'none'","connect-src 'none'","worker-src 'none'","object-src 'none'","base-uri 'none'","form-action 'none'"])check("CSP : "+rule,csp.split(";").map(x=>x.trim()).includes(rule));
 check("Pas de script inline ni d’événement inline",!/<script\s*>|<[^>]+\son[a-z]+\s*=/i.test(h));
 check("Pas de stockage persistant ni de lecture de fichiers",!/\b(?:localStorage|sessionStorage|indexedDB|FileReader)\b|\.files\s*\[|\.text\(\)/.test(source));
 check("Pas de nouveau service worker",!/\bserviceWorker\s*\.\s*register/.test(source));
 check("Toutes les entrées fichier désactivées",[...h.matchAll(/<input\b[^>]*type="file"[^>]*>/g)].every(x=>/\bdisabled\b/.test(x[0])));
 check("Aucun import de sauvegarde dans l’interface",!/id="(?:fullImport|fullInspect|fullRestore|restorePassword)"/.test(h));
 check("Mode démonstration explicite",h.includes("Données fictives uniquement")&&source.includes("const DEMO_MODE=true"));
 const ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);check("Identifiants HTML uniques",ids.length===new Set(ids).size);
 const refs=[...new Set([...source.matchAll(/(?:\$\('#|q\(')([a-zA-Z][\w-]*)'\)/g)].map(x=>x[1]))];check("Identifiants référencés présents",refs.every(x=>ids.includes(x)||["visitClassManual","visitJobPicker","visitJobManual","resumeButton","signatureCount"].includes(x)));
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

function auditPrivacy(files){
 const checks=[];function check(n,v){if(!v)throw Error(n);checks.push(n)}
 const i=files["interface.js"],source=i.slice(i.indexOf("function privacyController("),i.indexOf("\nprivacyController({doc:document"));
 const make=new Function(source+"\nreturn privacyController")();
 let clock=0,tasks=new Map(),seq=0,events={},wevents={},masked=new Set(),sensitive=0,focused=0;let nodes=new Map();
 function el(id){if(!nodes.has(id))nodes.set(id,{open:false,isConnected:true,addEventListener(k,f){this[k]=f},showModal(){this.open=true},close(){this.open=false},focus(){focused++}});return nodes.get(id)}
 const doc={hidden:false,activeElement:el("previous"),documentElement:{classList:{add:k=>masked.add(k),remove:k=>masked.delete(k)}},getElementById:el,addEventListener:(k,f)=>events[k]=f},win={addEventListener:(k,f)=>wevents[k]=f};
 let control=make({doc,win,now:()=>clock,schedule:(f,t)=>{tasks.set(++seq,{f,at:clock+t});return seq},unschedule:id=>tasks.delete(id),idle:300000,closeSensitive:()=>sensitive++});
 function tick(ms){clock+=ms;for(const [id,t] of [...tasks])if(t.at<=clock){tasks.delete(id);t.f()}}
 check("Session visible au départ",!control.isPaused()&&!masked.size);
 tick(299999);check("Pas de masquage prématuré",!control.isPaused());events.pointerdown({isTrusted:true});tick(299999);check("Activité réelle prolonge la session",!control.isPaused());events.pointerdown({isTrusted:false});tick(1);check("Masquage après inactivité malgré événement synthétique",control.isPaused()&&masked.has("privacy-paused")&&el("privacyDialog").open&&sensitive===1);
 let cancelled=false;el("privacyDialog").cancel({preventDefault(){cancelled=true}});check("Échap ne révèle pas la session",cancelled&&control.isPaused());el("privacyResume").onclick();check("Reprise explicite et retour du focus",!control.isPaused()&&!masked.size&&focused>1);
 doc.hidden=true;events.visibilitychange();check("Arrière-plan masqué immédiatement",control.isPaused()&&masked.size===1&&!el("privacyDialog").open&&sensitive===2);
 el("privacyResume").onclick();check("Reprise refusée en arrière-plan",control.isPaused());doc.hidden=false;events.visibilitychange();check("Retour exige une action explicite",el("privacyDialog").open&&control.isPaused());el("privacyResume").onclick();
 wevents.pageshow({persisted:true});check("Restauration historique masquée",control.isPaused());el("privacyResume").onclick();el("concealVisit").onclick();check("Masquage manuel",control.isPaused());
 const h=files["index.html"];check("Impression directe désactivée",h.includes("@media print{body>*,#printout{display:none!important}"));
 check("Cadres et médias interdits",h.includes("frame-src 'none'; media-src 'none'"));
 return checks
}
async function auditPDF(files){
 const m=files["app.js"],src=files["pdf.js"]+"\n"+m.slice(m.indexOf("async function makePDF()"),m.indexOf("\n$('#pdf').onclick"));
 const d={student:"ELEVE FICTIF AVANT",school:"ECOLE TEST",level:"cap",logo:"data:image/jpeg;base64,AA=="};
 const cfg=[{}],profiles={cap:{label:"CAP",subtitle:"TEST"}};
 const reportSections=()=>[{title:"Identité",rows:[["Élève",d.student],["Observations",("texte de démonstration ").repeat(450)]]}];
 const document={createElement:()=>({getContext:()=>({measureText:t=>({width:String(t).length*6})})})};
 let resolve;const imageLoad=()=>new Promise(r=>resolve=r);
 const make=new Function("d","cfg","keys","done","reportSections","profiles","profileOf","document","imageLoad","Blob","atob","TextEncoder","structuredClone",src+"\nreturn makePDF")(d,cfg,()=>[],()=>true,reportSections,profiles,x=>x.level,document,imageLoad,class {constructor(parts){this.parts=parts}},s=>"\0",class {encode(s){return Uint8Array.from(Array.from(s,c=>c.charCodeAt(0)&255))}},x=>JSON.parse(JSON.stringify(x)));
 const pending=make();d.student="ELEVE FICTIF APRES";resolve({naturalWidth:1,naturalHeight:1});const pdf=await pending;let raw=pdf.parts.map(p=>String.fromCharCode(...p)).join("");
 const hex=s=>Array.from(s,c=>c.charCodeAt(0).toString(16).padStart(2,"0")).join("");
 const marker=hex("DÉMONSTRATION");const pageCount=Number(raw.match(/\/Type \/Pages \/Count (\d+)/)?.[1]);if(!(pageCount>1))throw Error("PDF multipage attendu");
 if(raw.split(marker).length-1<pageCount*2)throw Error("Marquage PDF incomplet");
 if(!raw.includes(hex("ELEVE FICTIF AVANT"))||raw.includes(hex("ELEVE FICTIF APRES")))throw Error("Instantané PDF incohérent");
 if(!raw.includes(hex("Observations"))||!raw.includes(hex("suite")))throw Error("Paragraphes et repères de continuation PDF manquants");
 return ["PDF multipage avec marquage haut et bas","Instantané figé avant traitement asynchrone","Paragraphes longs et repères de continuation"];
}
for(const c of [...auditPrivacy(files),...await auditPDF(files)])console.log('PASS '+c);
await assert.rejects(C.encrypt(payload,'x'.repeat(257)));console.log('PASS Longueur maximale du mot de passe');
