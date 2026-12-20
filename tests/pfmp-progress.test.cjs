/* Progress equivalence and write minimization. No browser timing claims. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=html.match(/<script src="\.\/(v\d+-app\.js)"><\/script>/)?.[1];
assert.ok(active);
const source=fs.readFileSync(path.join(root,active),'utf8');
const start=source.indexOf('function progressSnapshot('),end=source.indexOf('function activeProgress()',start);
assert.ok(start>=0&&end>start,'progress core');
const calculate=vm.runInNewContext(source.slice(start,end)+';progressSnapshot');
const percent=(n,total)=>total>0?(n===total?100:Math.min(99,Math.floor(n/total*100))):0;
const sections=[['student','company'],['a','b','a'],['note'],['sigTutor','sigTeacher','sigStudent'],[]];
let n=0;function check(v,label){assert.ok(v,label);n++}
const done=(data,k)=>Array.isArray(data[k])?data[k].length>0:typeof data[k]==='string'&&data[k].trim().length>0;
for(const data of [{},{student:'ÉLÈVE FICTIF 01',company:'Entreprise fictive',a:'Non observé',b:'',note:[]},{student:'ÉLÈVE FICTIF 01',company:'Entreprise fictive',a:'Non observé',b:'Satisfaisant',note:['Test'],sigTutor:'fictif',sigTeacher:'fictif',sigStudent:'fictif'},{a:' ',b:[],note:['Test'],sigTutor:'fictif'}]){
 const calls=new Map(),p=calculate(sections,s=>s,k=>{calls.set(k,(calls.get(k)||0)+1);return done(data,k)},percent);
 const all=sections.flat(),expected=all.filter(k=>done(data,k)).length;
 check(p.n===expected,'answered count');
 check(p.total===all.length,'required count');
 check(p.pct===percent(expected,all.length),'percentage');
 check(p.complete===(expected===all.length),'completion');
 check(p.completeSections===sections.filter(s=>s.every(k=>done(data,k))).length,'completed sections');
 check(p.counts.every((c,i)=>c.n===sections[i].filter(k=>done(data,k)).length),'section counts');
 for(const k of all)p.has(k);
 check([...calls.values()].every(v=>v===1),'evaluate each criterion at most once per refresh');
}
const data={sigTutor:'fictif',student:'ÉLÈVE FICTIF 02'};
let p=calculate(sections,s=>s,k=>done(data,k),percent);
check(p.has('sigTutor'),'signature initially present');
delete data.sigTutor;
p=calculate(sections,s=>s,k=>done(data,k),percent);
check(!p.has('sigTutor'),'fresh snapshot after signature invalidation');
data.company='Entreprise fictive';
p=calculate(sections,s=>s,k=>done(data,k),percent);
check(p.counts[0].complete,'fresh snapshot after input');
const empty=calculate([],s=>s,()=>false,percent);
check(empty.pct===0&&empty.total===0,'empty configuration');
check(source.includes('invalidateSignatures();d[k]=v;persist()'),'synchronous invalidation and persistence retained');
check(source.includes('if(uiReady)refreshJourney(p)'),'same snapshot passed to journey');
check(source.includes('refreshWorkspace(p,list)'),'same snapshot passed to workspace');
check(source.includes('const perRecord=new Map()'),'request-local record metrics');
// V0.82 : vue d'ensemble épurée. La ligne « Brouillon · % · signatures » du pied de page répétait l'anneau,
// et « Replier » doublait le repli rubrique par rubrique ; l'alerte de stockage reste sous le nom de l'élève.
const scripts=[...html.matchAll(/<script src="\.\/([^"]+\.js)"><\/script>/g)].map(m=>fs.readFileSync(path.join(root,m[1]),'utf8')).join('\n');
const sheets=[...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+\.css)">/g)].map(m=>fs.readFileSync(path.join(root,m[1]),'utf8')).join('\n');
check(!/id="footerinfo"|class="footerinfo"/.test(html)&&!/footerinfo/.test(scripts)&&!/footerinfo/.test(sheets),'ligne de pied de page « Brouillon · % · signatures » retirée (HTML, JS, CSS)');
check(!/id="overview"/.test(html)&&!/overview-tools/.test(html+sheets)&&!/\$\('#overview'\)|q\('overview'\)|#overview\b/.test(scripts+sheets),'bouton « Replier » retiré avec son code');
check(/<span id="sectionProgress">/.test(html)&&source.includes("setText($('#signatureCount'),"),'compteur de rubriques et compte des signatures conservés');
check(source.includes("storageOK?'✓ Démonstration · mémoire temporaire':'⚠ Non sauvegardé'")&&/id="storageWarning"/.test(html),'alerte « Non sauvegardé » toujours visible sous le nom et en bandeau');
console.log(n+' progress assertions passed (logic and source contracts; no runtime timing or physical test).');
