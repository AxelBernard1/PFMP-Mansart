/* Lot 0.60.3-claude.3 — fiche signée : choisir « Autre classe » ou « Autre métier » ne modifie rien
   et ne doit pas annoncer l'effacement des signatures ; toute modification réelle reste protégée.
   Exécute le garde-fou réel de l'interface active (écouteurs en capture) avec un DOM minimal simulé.
   Données fictives uniquement. Ne remplace ni le parcours WebKit ni un essai sur iPhone. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>m[1]);
const iface=scripts.find(s=>/-interface\.js$/.test(s)),app=scripts.find(s=>/-app\.js$/.test(s));
assert.ok(iface&&app,'scripts actifs');
const ifaceSrc=fs.readFileSync(path.join(root,iface),'utf8'),appSrc=fs.readFileSync(path.join(root,app),'utf8');
function slice(src,from,to){const a=src.indexOf(from),b=src.indexOf(to,a+1);assert.ok(a>=0&&b>a,'extrait introuvable : '+from);return src.slice(a,b)}
const guard=slice(ifaceSrc,'/* Prévenir avant toute correction manuelle','/* Préférence de lecture volatile');
let n=0;function check(v,label){assert.ok(v,label);n++}
const SIG='data:image/png;base64,AAAA';
function element({picker,choice,field,value,options}){
 return {dataset:{...(choice?{choice}:{}),...(field?{field}:{})},value,checked:false,options:(options||[]).map(v=>({value:v})),
  matches(sel){return picker==='class'?/data-class-picker/.test(sel):picker==='job'?/data-job-picker/.test(sel):false}};
}
function scenario({signed,type='change',el,answer}){
 const listeners={};
 const d={student:'ÉLÈVE FICTIF 03',class:'1C-MAC',job:'Menuisier fictif',...(signed?{sigTutor:SIG,sigTeacher:SIG}:{})};
 const sandbox={d,sigs:[['sigTutor','Tuteur'],['sigTeacher','Enseignant'],['sigStudent','Élève']],prompts:[],
  done:k=>!!d[k],confirm:m=>{sandbox.prompts.push(m);return answer},
  document:{getElementById:id=>id==='sections'?{addEventListener:(t,f,c)=>{assert.equal(c,true,'écouteur en capture');listeners[t]=f}}:null,querySelectorAll:()=>[]}};
 vm.createContext(sandbox);vm.runInContext(guard,sandbox);
 let stopped=false;listeners[type]({target:el,stopImmediatePropagation(){stopped=true}});
 return {prompts:sandbox.prompts,stopped,el,signedNow:!!d.sigTutor&&!!d.sigTeacher};
}
const classes=['1C-MAC','1C-MEN','__custom__'],jobs=['Menuisier fictif','Agenceur fictif','__custom_job__'];

let x=scenario({signed:true,el:element({picker:'class',value:'__custom__',options:classes}),answer:false});
check(x.prompts.length===0,'A : « Autre classe » sur fiche signée → aucune annonce d’effacement');
check(!x.stopped,'A : le gestionnaire de l’application affiche la saisie libre');
check(x.signedNow,'A : signatures conservées');

x=scenario({signed:true,el:element({picker:'job',value:'__custom_job__',options:jobs}),answer:false});
check(x.prompts.length===0,'B : « Autre métier » sur fiche signée → aucune annonce d’effacement');
check(!x.stopped,'B : la saisie libre s’ouvre');

x=scenario({signed:true,el:element({picker:'class',value:'1C-MEN',options:classes}),answer:false});
check(x.prompts.length===1&&/effacera les signatures/.test(x.prompts[0]),'C : changer réellement de classe → confirmation');
check(x.stopped&&x.el.value==='1C-MAC','C : refus → modification bloquée, classe d’origine réaffichée');

x=scenario({signed:true,el:element({picker:'job',value:'Agenceur fictif',options:jobs}),answer:true});
check(x.prompts.length===1&&!x.stopped,'D : changer réellement de métier, accepté → l’application applique (et invalide)');

x=scenario({signed:false,el:element({picker:'class',value:'__custom__',options:classes}),answer:false});
check(x.prompts.length===0&&!x.stopped,'E : fiche non signée → aucune question');

x=scenario({signed:true,type:'input',el:element({field:'class',value:'1C-MAC X'}),answer:false});
check(x.prompts.length===1&&x.stopped&&x.el.value==='1C-MAC','F : saisie libre d’une autre classe sur fiche signée → confirmation, refus restaure');

x=scenario({signed:true,type:'input',el:element({field:'job',value:'Métier fictif libre'}),answer:true});
check(x.prompts.length===1&&!x.stopped,'G : saisie libre du métier acceptée → transmise à l’application');

x=scenario({signed:true,el:element({choice:'travel',value:'oui'}),answer:false});
check(x.prompts.length===1&&x.stopped,'H : autre choix réel sur fiche signée → confirmation conservée');

// L'application ne modifie pas les données quand « Autre » est choisi : elle ouvre seulement la saisie libre.
const jobBranch=slice(appSrc,"if(e.target.value==='__custom_job__'){",'}else{');
const classBranch=slice(appSrc,"if(e.target.value==='__custom__'){",'}else{');
check(!/changeData|invalidateSignatures/.test(jobBranch)&&/hidden=false/.test(jobBranch),'I : « Autre métier » ne modifie pas la fiche');
check(!/changeData|invalidateSignatures/.test(classBranch)&&/hidden=false/.test(classBranch),'I : « Autre classe » ne modifie pas la fiche');
console.log(n+' signed-sheet "Other" picker assertions passed (real guard, simulated DOM; no browser or physical test).');
