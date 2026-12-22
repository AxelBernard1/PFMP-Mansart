/* V1.0-B — logique du suivi des visites : calendrier, états, périodes de stage. Données fictives, sans navigateur. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','preview','v100-visites.js'),'utf8'),end=src.indexOf('(function visitUI');assert.ok(end>0);
const V=vm.runInNewContext(src.slice(0,end)+';visitCore()',{Intl,Date});
let n=0;const eq=(a,b,m)=>{assert.deepEqual(JSON.parse(JSON.stringify(a)),b,m);n++};
// Dates
eq(V.long('2027-01-12'),'Mardi 12/01/2027','date longue');eq(V.long(''),'Date non renseignée');eq(V.spoken('2026-12-01'),'Mardi 1 décembre 2026','nom lu d’un jour du calendrier');eq(V.isDate('2027-02-30'),false,'date impossible');eq(V.isDate('2028-02-29'),true,'année bissextile');
eq(V.addDays('2027-03-27',2),'2027-03-29','passage à l’heure d’été');eq(V.addDays('2026-12-31',1),'2027-01-01');
eq([V.endOfWeek('2027-01-11'),V.endOfWeek('2027-01-17')],['2027-01-17','2027-01-17'],'semaine du lundi au dimanche');
eq(V.monthDays(2027,0).findIndex(Boolean),4,'le 1er janvier 2027 est un vendredi');eq(V.monthDays(2027,0).filter(Boolean).length,31);eq(V.monthDays(2027,1)[0],'2027-02-01','février 2027 commence un lundi');
eq(V.monthTitle(2027,7),'Août 2027');const stage={start:'2027-01-04',end:'2027-01-29'};
eq(['2027-01-03','2027-01-04','2027-01-29','2027-01-30'].map(d=>V.periodState(d,stage)),['out','in','in','out'],'bornes du stage comprises');eq(V.periodState('2027-01-12',null),'','stage inconnu : aucun avertissement');
// États
const same=(a,b)=>a.student===b.student&&a.class===b.class&&a.level===b.level,classKey=(l,c)=>l+'|'+c;
const metrics=d=>({started:!!d.student,complete:!!d.full,pct:d.full?100:40,n:d.full?10:d.sign?7:4,total:10});
const who=(i,extra={})=>({student:'ÉLÈVE FICTIF 0'+i,class:'2TMA',level:'bac',...extra}),roster=[1,2,3,4].map(i=>({name:'ÉLÈVE FICTIF 0'+i,class:'2TMA',level:'bac'}));
const visit=(id,i,extra)=>({id,...who(i),company:'',tutor:'',date:'2027-01-12',done:false,record:null,...extra}),rec=(id,i,extra)=>({id,data:who(i,{visit:'2027-01-12',...extra})});
const run=(visits,records={},stageOf=()=>null,followed=new Set(['bac|2TMA']),today='2027-01-11')=>V.board({roster,followed,items:V.list({visits,records,metrics,same}),stageOf,classKey,same,today});
let b=run({});eq([b.plan.length,b.next.length,b.done.length,b.total],[4,0,0,4],'aucune visite : tous à planifier');
eq(run({},{},()=>null,new Set()).total,0,'aucune classe suivie');
b=run({a:visit('a',1)});eq([b.plan.length,b.next.length,b.total],[3,1,4]);
b=run({a:visit('a',1,{date:'2027-01-08'})});eq([b.next.length,b.next[0].late,b.done.length],[1,true,0],'date passée : à confirmer, jamais faite seule');
b=run({a:visit('a',1,{record:'r'})},{r:rec('r',1,{full:true,sigTutor:'x',sigTeacher:'x',sigStudent:'x'})});eq([b.next.length,b.done.length,b.next[0].complete],[1,0,true],'fiche complète : la visite attend encore la confirmation');
b=run({a:visit('a',1,{done:true})});eq([b.plan.length,b.done.length,b.done[0].record],[3,1,null],'visite faite sans fiche');
b=run({a:visit('a',1,{record:'r',company:'Ancienne'})},{r:rec('r',1,{company:'Nouvelle',visit:'2027-01-14'})});eq([b.next[0].company,b.next[0].date],['Nouvelle','2027-01-14'],'la fiche fait foi');
b=run({a:visit('a',1,{record:'supprimée'})});eq([b.next.length,b.next[0].record],[1,null],'fiche supprimée : la visite reste');
b=run({},{r:rec('r',2)});eq([b.next.length,b.next[0].id,b.plan.length],[1,null,3],'fiche commencée sans visite fixée');
b=run({a:visit('a',2)},{r:rec('r',2)});eq([b.next.length,b.next[0].record],[1,'r'],'même élève, même date : une seule visite');
b=run({a:visit('a',2)},{r:rec('r',2,{visit:'2026-10-01'})});eq(b.next.length,2,'autre date : visites distinctes');
b=run({a:visit('a',1,{done:true,record:'r'})},{r:rec('r',1,{sign:true})});eq(b.done[0].contentDone,true,'contenu complet, signatures manquantes');
// Un nouveau stage remet l’élève à planifier
b=run({a:visit('a',1,{done:true,date:'2026-10-05'})},{},()=>stage);eq([b.plan.length,b.done.length],[4,0],'visite d’un stage précédent : élève de nouveau à planifier');
b=run({a:visit('a',1,{date:'2026-10-05'})},{},()=>stage);eq(b.next.length,1,'une visite non confirmée n’est jamais masquée');
b=run({a:visit('a',1,{date:'2027-01-20'}),b:visit('b',2,{date:'2027-01-13'}),c:visit('c',3,{date:''})});eq(b.next.map(v=>v.id),['b','a','c'],'ordre des dates, sans date en dernier');
// V1.0-C : bilan de classe
b=run({a:visit('a',2,{done:true,record:'r',date:'2027-01-12'}),b:visit('b',2,{date:'2027-01-20'}),c:visit('c',1,{date:'2027-01-13'})},{r:rec('r',2,{full:true,overall:'Très positive',sigTutor:'data:x',company:'Entreprise fictive'})});
const report=V.report(b);eq(report.count,{done:1,next:2,plan:2},'comptes par élève');eq(report.total,4,'un élève vu deux fois compte une fois');eq(report.next.map(v=>v.name),['ÉLÈVE FICTIF 01','ÉLÈVE FICTIF 02'],'prévues par date');eq(report.done,[{name:'ÉLÈVE FICTIF 02',company:'Entreprise fictive',date:'2027-01-12',on:true}],'ni évaluation ni signature transmises');eq(report.plan[0],{name:'ÉLÈVE FICTIF 03',company:'',date:null});
console.log(n+' visit follow-up assertions passed (real logic; no browser rendering).');
