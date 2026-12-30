/* Standalone regression checks: node tests/pfmp-current.test.cjs
   Uses fictional data exclusively. No dependencies or network. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..','preview',name),'utf8');
const html=read('index.html');
const scriptTags=[...html.matchAll(/<script\b[^>]*\bsrc="\.\/([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
assert.equal(scriptTags.length,(html.match(/<script\b/g)||[]).length,'Only local external scripts are permitted');
assert.equal(new Set(scriptTags).size,scriptTags.length,'No duplicate script loads');
function moduleName(kind){const found=scriptTags.filter(n=>new RegExp('^v[0-9]+-'+kind+'\\.js$').test(n));assert.equal(found.length,1,'Expected one '+kind+' module');return found[0]}
for(const name of scriptTags)new vm.Script(read(name),{filename:name});
const rs=read(moduleName('classes')),js=read(moduleName('journey')),vs=read(moduleName('viewport'));

const classes=JSON.parse(read(moduleName('mansart')).match(/const MANSART_CLASSES = (\{[^\n]+\});/)[1]);
const classGroup=x=>Object.keys(classes).find(k=>classes[k].includes(String(x).trim().toUpperCase()))||'';
const profiles=Object.fromEntries(Object.keys(classes).map(k=>[k,{label:k}]));
const ctx=vm.createContext({classGroup,MANSART_CLASSES:classes,profiles,document:{documentElement:{}},window:{visualViewport:null}});
vm.runInContext(rs.slice(0,rs.indexOf('(function rosterUI'))+';globalThis.R=rosterCore();',ctx);
vm.runInContext(js.slice(0,js.indexOf('(function journeyUI'))+';globalThis.C=journeyCore();',ctx);
vm.runInContext(vs,ctx);
const {R,C,pfmpKeyboardGeometry:K}=ctx;
const roster=R.demoList(classes),one=new Set([R.classKey('cap','1C-MAC')]);
let count=0;
function check(value,label){assert.ok(value,label);count++}
check(C.searchStudents(roster,one,'mine','03 élève').length===1,'search own classes');
check(C.searchStudents(roster,one,'all','03 élève').length===Object.values(classes).flat().length,'search all classes');
check(C.restoredScope(false,'all')==='all','cancel preserves all scope');
check(C.restoredScope(false,'mine')==='mine','cancel preserves mine scope');
check(C.restoredScope(true,'all')==='mine','apply selects mine');
check(!C.sameIdentity(null,{}),'null identity');
check(!C.sameIdentity({level:'cap',class:'1C-MAC'},{level:'cap',class:'1C-MAC'}),'empty student');
const identity={student:'ÉLÈVE FICTIF 03',class:'1C-MAC',level:'cap',visit:'2026-12-17'};
const records={a:{id:'a',data:{...identity,student:'eleve fictif 03'}}};
check(C.duplicateVisit(records,identity)?.id==='a','same-day duplicate');
check(!C.duplicateVisit(records,{...identity,visit:''}),'empty date');
check(!C.duplicateVisit(records,{...identity,class:'1C-MEN'}),'different class');
const k={layoutHeight:800,height:450,top:40,scale:1,editing:true,touch:true};
check(K(k)?.height===450&&K(k)?.inset===310,'keyboard dimensions');
check(!K({...k,scale:1.5}),'user zoom not overridden');
check(!K({...k,editing:false}),'no editable field');
check(!K({...k,touch:false}),'desktop');
check(!K({...k,height:760}),'browser toolbar');
check(!K({...k,height:0}),'invalid dimensions');
check(K({...k,top:-10})?.top===0,'negative offset');
check(C.initialPreferred(C.preferredCatalog(roster,one),null)===R.classKey('cap','1C-MAC'),'single-class priority');
const ids=[...new Set([...rs.matchAll(/q\('([^']+)'\)/g),...js.matchAll(/q\('([^']+)'\)/g)].map(x=>x[1]))];
check(ids.every(id=>html.includes('id="'+id+'"')),'HTML references');
check(/PFMP Mansart · Version \d+\.\d+/.test(html),'version label');
const documentIds=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
check(new Set(documentIds).size===documentIds.length,'unique HTML identifiers');
check(roster.every(x=>/^ÉLÈVE FICTIF \d+$/.test(x.name)),'only synthetic demo students');
check(html.includes('Données fictives uniquement'),'demo notice');
check(html.includes("connect-src 'none'")&&html.includes("form-action 'none'"),'CSP restrictions');
const baseStyle=html.match(/<link rel="stylesheet" href="\.\/(v\d+-base\.css)">/)?.[1];
check(!!baseStyle&&read(baseStyle).includes('dialog[open]:not(#signatureDialog):not(#privacyDialog)'),'signature and privacy excluded');
console.log(count+' regression checks passed; all '+scriptTags.length+' active scripts parsed (no browser rendering).');
