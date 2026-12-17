/* Synthetic fixtures only. Tests logic, not browser rendering or authorization. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=html.match(/<script src="\.\/(v\d+-app\.js)"><\/script>/)?.[1];
assert.ok(active,'active app module');
const source=fs.readFileSync(path.join(root,active),'utf8'),start=source.indexOf('const recordsCore=function recordsCore()'),end=source.indexOf('\nlet recordStatus=',start);
assert.ok(start>=0&&end>start,'records core');
const C=vm.runInNewContext(source.slice(start,end)+';recordsCore()');
const fixture=(id,student,cls,level,company,job,visit,updated,started=true,complete=false)=>({id,data:{student,class:cls,level,company,job,visit,started,complete},updated});
const rows=[
 fixture('a','ÉLÈVE FICTIF 02','1C-MAC','cap','Entreprise fictive Alpha','Maçon','2026-12-10','2026-12-17',true,false),
 fixture('b','ÉLÈVE FICTIF 01','1C-MAC','cap','Entreprise fictive Beta','Maçon','2026-12-12','2026-12-16',true,true),
 fixture('c','ÉLÈVE FICTIF 03','1TMA','bac','Entreprise fictive Alpha','Menuisier','2026-12-14','2026-12-15',true,false),
 fixture('d','','','cap','','','','2026-12-18',false,false),
 fixture('e','ÉLÈVE FICTIF 04','','cap','','','2026-12-13','2026-12-13',true,false)
];
const pref=new Set([C.key('cap','1C-MAC')]),metrics=d=>({started:d.started,complete:d.complete}),level=d=>d.level;
const select=filters=>C.select(rows,filters,metrics,level);
const ids=x=>Array.from(x.visible,r=>r.record.id).join(',');
let n=0;function check(v,label){assert.ok(v,label);n++}
check(ids(select({}))==='a,b,c,e','updated order and empty drafts excluded');
check(ids(select({scope:'mine',preferred:pref}))==='a,b','own classes');
check(ids(select({scope:'mine',preferred:new Set()}))==='','empty preferred scope');
check(ids(select({scope:'all',preferred:pref}))==='a,b,c,e','explicit all scope');
check(ids(select({query:'MACON alpha 02'}))==='a','accent-insensitive cross-field token search');
check(ids(select({query:'02 élève'}))==='a','reordered terms');
check(ids(select({query:'   '}))==='a,b,c,e','whitespace query');
check(ids(select({query:'unknown'}))==='','no results');
check(ids(select({level:'bac'}))==='c','formation filter');
check(ids(select({cls:'class:1C-MAC'}))==='a,b','class filter');
check(ids(select({cls:'__none__'}))==='e','missing class');
check(ids(select({status:'complete'}))==='b','completed');
check(ids(select({status:'pending'}))==='a,c,e','unfinished');
check(ids(select({scope:'mine',preferred:pref,status:'complete'}))==='b','combined filters');
check(select({scope:'mine',preferred:pref,status:'complete'}).matches.length===2,'stats retain scope before status');
check(select({scope:'mine',preferred:pref}).complete===1,'completed count');
check(ids(select({sort:'name'}))==='b,a,c,e','alphabetical');
check(ids(select({sort:'visit'}))==='c,e,b,a','visit date');
check(C.frenchDate('2026-12-17')==='17/12/2026','French date');
check(C.frenchDate('')==='Date non renseignée','missing date');
check(C.key('cap',' 1C-MAC ')===C.key('cap','1c-mac'),'class normalization');
check(C.key('cap','1C-MAC')!==C.key('bac','1C-MAC'),'formation included in identity');
check(rows.map(r=>r.id).join(',')==='a,b,c,d,e','input order preserved');
for(const id of ['recordMine','recordSort','recordAdvanced','recordFilterSummary','recordList','backup','restore'])check(html.includes('id="'+id+'"'),'HTML id '+id);
check(html.includes('Les fiches de démonstration sont temporaires'),'privacy notice');
check(html.includes('les PDF ne le sont pas'),'PDF warning');
console.log(n+' record-library assertions passed (logic and HTML; no browser rendering).');
