/* V1.0-D — classe d'exemple : dates calculées autour du jour, noms fictifs, comptes annoncés. Données synthétiques, aucun navigateur. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const visits=read('v100-visites.js'),example=read('v100-exemple.js'),app=read('v058-app.js');
const ctx=vm.createContext({});
vm.runInContext(visits.slice(0,visits.indexOf('(function visitUI'))+example.slice(0,example.indexOf('(function exampleUI'))+app.slice(app.indexOf('const scales='),app.indexOf('const sigs='))+';globalThis.V=visitCore();globalThis.E=exampleCore(V);globalThis.scales=scales;',ctx);
const {V,E,scales}=ctx;let n=0;const ok=(v,m)=>{assert.ok(v,m);n++};
const build=today=>JSON.parse(JSON.stringify(E.build({today,config:()=>[{ratings:Array.from({length:17},(_,i)=>['r'+i,''])}],draft:()=>'Texte fictif',period:(a,b)=>a+b,mark:'marque',school:'Lycée fictif',logo:'',scales})));
/* Chaque jour de décembre 2026 à mars 2027 : changement d'année, week-ends et changement de mois compris. */
for(let day='2026-12-01';day<='2027-03-31';day=V.addDays(day,1)){
 const x=build(day),v=Object.values(x.visits),open=s=>![0,6].includes(V.parts(s).getDay());
 ok(x.stage.start<=day&&day<=x.stage.end,'stage en cours le '+day);
 ok(v.filter(a=>a.done).length===6&&v.filter(a=>a.done).every(a=>a.date<=day&&a.date>=x.stage.start&&open(a.date)),'visites faites : passées, dans le stage, en semaine');
 ok(v.filter(a=>!a.done).length===3&&v.filter(a=>!a.done).every(a=>a.date>day&&a.date<=x.stage.end&&open(a.date)&&!a.record),'visites prévues : à venir, dans le stage, en semaine');
}
const x=build('2027-01-15'),r=Object.values(x.records);
ok(x.roster.length===12&&r.length===6,'12 élèves, 6 fiches');
ok(r.filter(a=>a.data.sigTutor==='marque'&&a.data.sigTeacher==='marque'&&a.data.sigStudent==='marque').length===5&&r.filter(a=>!a.data.sigTutor&&!a.data.sigTeacher&&!a.data.sigStudent).length===1,'5 fiches complètes, 1 sans signature');
ok(x.roster.every(a=>/^ÉLÈVE FICTIF \d\d$/.test(a.name))&&r.every(a=>/fictive/.test(a.data.company)&&/fictif/.test(a.data.tutor)&&/fictif/.test(a.data.teacher)),'aucun nom réel');
ok(r.every(a=>Object.entries(a.data).filter(([k])=>/^r\d/.test(k)).every(([,v])=>scales.includes(v)))&&new Set(r.map(a=>JSON.stringify(Object.entries(a.data).filter(([k])=>/^r\d/.test(k))))).size===6,'évaluations valides et différentes');
ok(/fillText\('SPÉCIMEN'/.test(example)&&!/lineTo|quadraticCurveTo|bezierCurveTo/.test(example),'aucune signature imitée');
console.log(n+' example class checks passed (synthetic data, no browser).');
