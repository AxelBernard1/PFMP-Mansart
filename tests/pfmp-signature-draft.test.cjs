/* Lot 0.60.3-claude.1 — insertion de la proposition d'appréciation et signatures.
   Exécute le gestionnaire réel « Utiliser cette proposition » et les fonctions réelles
   changeData / invalidateSignatures, extraits du script actif, avec un DOM minimal simulé.
   Données fictives uniquement. Ce test ne remplace ni le parcours WebKit ni un essai sur iPhone. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=html.match(/<script src="\.\/(v\d+-app\.js)"><\/script>/)?.[1];
assert.ok(active,'script applicatif actif');
const source=fs.readFileSync(path.join(root,active),'utf8');
function slice(from,to){const a=source.indexOf(from),b=source.indexOf(to,a+1);assert.ok(a>=0&&b>a,'extrait introuvable : '+from);return source.slice(a,b)}
const core=slice('function invalidateSignatures(','const dataDone=')+slice('const dataDone=','function completionPercent(');
const helper=source.includes('function draftConfirmation(')?slice('function draftConfirmation(','function generate('):'';
const handler=slice("$('#useDraft').onclick=",'\nlet pendingLogo');

let n=0;function check(v,label){assert.ok(v,label);n++}
const SIG='data:image/png;base64,AAAA';
/* Récupère le gestionnaire affecté par le script : on remplace l'affectation par une capture. */
function scenario(opts){
 const r=opts;
 const elements={'#draftPreview':{value:r.proposal},'#draftDialog':{closed:0,close(){this.closed++}},'[data-field="summary"]':{value:r.summary||''}};
 const handlers={};
 const sandbox={d:{student:'ÉLÈVE FICTIF 01',...(r.summary!==undefined?{summary:r.summary}:{}),...(r.signed?{sigTutor:SIG,sigTeacher:SIG}:{})},
  sigs:[['sigTutor','Tuteur / employeur'],['sigTeacher','Enseignant référent'],['sigStudent','Élève']],prompts:[],toasts:[],persisted:0};
 sandbox.$=s=>s==='#useDraft'?{set onclick(f){handlers.useDraft=f}}:(elements[s]??null);
 sandbox.document={querySelector:s=>elements[s]??null};
 sandbox.confirm=m=>{sandbox.prompts.push(m);return r.answer};sandbox.toast=t=>sandbox.toasts.push(t);sandbox.persist=()=>{sandbox.persisted++};
 vm.createContext(sandbox);vm.runInContext(core+helper+handler,sandbox);
 assert.equal(typeof handlers.useDraft,'function','gestionnaire « Utiliser cette proposition » affecté');
 handlers.useDraft();
 return {s:sandbox,el:elements,signedNow:['sigTutor','sigTeacher'].every(k=>!!sandbox.d[k])};
}
const P='Le bilan de la période en entreprise est positif.';

// A. Fiche signée, appréciation vide, refus : rien ne doit changer (règle transactionnelle).
let x=scenario({signed:true,summary:undefined,proposal:P,answer:false});
check(x.s.prompts.length===1,'A : confirmation demandée avant d’effacer les signatures (appréciation vide)');
check(/signatures/.test(x.s.prompts[0]||''),'A : la question mentionne les signatures');
check(x.signedNow,'A : refus → signatures conservées');
check(!x.s.d.summary,'A : refus → appréciation inchangée');
check(x.el['#draftDialog'].closed===0,'A : refus → proposition conservée à l’écran');

// B. Fiche signée, appréciation vide, acceptation : insertion et invalidation annoncée.
x=scenario({signed:true,summary:undefined,proposal:P,answer:true});
check(x.s.prompts.length===1,'B : une seule confirmation');
check(x.s.d.summary===P,'B : appréciation insérée');
check(!x.s.d.sigTutor&&!x.s.d.sigTeacher,'B : acceptation → signatures invalidées');
check(x.s.toasts.some(t=>/signatures ont été effacées/.test(t)),'B : effacement signalé');

// C. Fiche non signée, appréciation vide : insertion directe, sans question inutile.
x=scenario({signed:false,summary:undefined,proposal:P,answer:false});
check(x.s.prompts.length===0,'C : aucune confirmation si rien n’est remplacé ni effacé');
check(x.s.d.summary===P,'C : appréciation insérée');

// D. Fiche non signée, appréciation existante, refus : comportement V0.60.3 conservé.
x=scenario({signed:false,summary:'Texte fictif existant.',proposal:P,answer:false});
check(x.s.prompts.length===1&&/existante/.test(x.s.prompts[0]),'D : confirmation de remplacement conservée');
check(x.s.d.summary==='Texte fictif existant.','D : refus → texte existant conservé');

// E. Fiche signée, appréciation existante, refus : comportement V0.60.3 conservé.
x=scenario({signed:true,summary:'Texte fictif existant.',proposal:P,answer:false});
check(x.s.prompts.length===1&&/signatures/.test(x.s.prompts[0]),'E : confirmation mentionnant les signatures');
check(x.signedNow&&x.s.d.summary==='Texte fictif existant.','E : refus → état intact');

// F. Fiche signée, proposition identique au texte existant : aucune modification, aucune question.
x=scenario({signed:true,summary:P,proposal:P,answer:false});
check(x.s.prompts.length===0,'F : pas de confirmation sans modification');
check(x.signedNow,'F : signatures conservées sans modification');

// G. Proposition vide : refus explicite, rien ne change.
x=scenario({signed:true,summary:undefined,proposal:'   ',answer:true});
check(x.s.prompts.length===0&&x.signedNow&&!x.s.d.summary,'G : proposition vide sans effet');
check(x.s.toasts.some(t=>/Renseignez une appréciation/.test(t)),'G : message explicite');

console.log(n+' signature/appreciation assertions passed (real handler, simulated DOM; no browser or physical test).');
