/* PDF regression tests with synthetic input and deterministic canvas measurements.
   This checks the PDF binary structure and emitted text, not visual rendering. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=html.match(/<script src="\.\/(v\d+-pdf\.js)"><\/script>/)?.[1];
assert.ok(active,'active PDF generator');
const source=fs.readFileSync(path.join(root,active),'utf8');
const sandbox=vm.createContext({TextEncoder,Blob,atob});
vm.runInContext(source+';globalThis.generate=buildVisitPDF;',sandbox);
const document={createElement(){return {getContext(){return {font:'10px Arial',measureText(t){return {width:[...String(t)].length*(parseFloat(this.font.replace('bold ',''))||10)*.55}}}}}}};
const input={snapshot:{school:'Lycée fictif',student:'ÉLÈVE FICTIF 03',class:'1C-MAC'},profile:{label:'CAP',subtitle:'Maçonnerie'},sections:[{title:'Identité',rows:[['Date de la visite','2026-12-17'],['Élève','ÉLÈVE FICTIF 03']]}]};
const hex=t=>Buffer.from(t,'latin1').toString('hex');
const warning=hex('DÉMONSTRATION');
let count=0;
function check(condition,label){assert.ok(condition,label);count++}
async function inspect(data){
 const pdf=await sandbox.generate(data,{document,imageLoad:async()=>null});
 const raw=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
 const n=Number(raw.match(/\/Type \/Pages \/Count (\d+)/)[1]);
 check(pdf.type==='application/pdf','MIME');
 check(raw.startsWith('%PDF-1.4'),'PDF header');
 check(raw.endsWith('%%EOF\n'),'PDF trailer');
 check((raw.match(/\/Type \/Page\b/g)||[]).length===n,'page tree');
 const xref=Number(raw.match(/startxref\n(\d+)/)[1]);
 check(raw.slice(xref,xref+4)==='xref','xref location');
 const lines=raw.slice(xref).split('\n'),size=Number(lines[1].split(' ')[1]);
 for(let i=1;i<size;i++){const offset=Number(lines[i+2].slice(0,10));check(raw.slice(offset).startsWith(i+' 0 obj\n'),'xref object '+i)}
 check(raw.includes(hex('Fiche de visite de stage ')),'document title');
 check(raw.includes(hex('17/12/2026')),'French date');
 check(raw.includes(hex('ÉLÈVE FICTIF 03')),'accented text');
 check(raw.split(warning).length-1>=2*n,'demo notice in header and footer');
 for(let i=1;i<=n;i++)check(raw.includes(hex(i+' / '+n)),'page number '+i);check(raw.includes(hex('Page 1 sur '+n)),'page count in header');
 return {raw,n};
}
(async()=>{
 const short=await inspect({...input,missingCount:0});
 check(short.n===1,'short file fits one page');
 check(short.raw.includes(hex('Fiche complète')),'complete status');
 const long=await inspect({...input,missingCount:3,sections:[...input.sections,{title:'Appréciation',rows:[['Observations',Array(180).fill('Exemple fictif d’évaluation.').join(' ')],['Mot long','X'.repeat(800)]]}]});
 check(long.n>=2,'long content paginated');
 check(long.raw.includes(hex('Document provisoire')),'provisional status');
 check(long.raw.includes(hex('1C-MAC')),'class on continuation');
 check(long.raw.includes(hex('Observations (suite)')),'V0.74 : intitulé rappelé quand un texte continue sur la page suivante');
 // V0.74 : une rubrique courte qui ne tient pas en bas de page part entière sur la page suivante.
 const pageOf=(raw,t)=>raw.split('endstream').findIndex(part=>part.includes(hex(t)));
 const filler=Array.from({length:30},(_,i)=>['Critère fictif '+i,'Valeur']);
 const kept=await inspect({...input,missingCount:0,sections:[...input.sections,{title:'Remplissage',rows:filler},{title:'Rubrique courte',rows:[['Premier point','A'],['Second point','B']]}]});
 check(pageOf(kept.raw,'Rubrique courte')===pageOf(kept.raw,'Second point')&&pageOf(kept.raw,'Rubrique courte')===pageOf(kept.raw,'Premier point'),'short section kept on one page');
 const rated=await inspect({...input,missingCount:0,sections:[...input.sections,{title:'Savoir-être',scale:['Très satisfaisant','Satisfaisant','À renforcer','Insuffisant','Non observé'],rows:[['Ponctualité','Satisfaisant',false,true],['Politesse','',false,true]]}]});
 check(rated.raw.includes(hex('Insuffisant'))&&rated.raw.includes(hex('Non observ')),'rating scale header');
 check((rated.raw.match(/ c f\n/g)||[]).length===1,'one dot per answered criterion');
 const signature=await inspect({...input,missingCount:3,sections:[...input.sections,...Array.from({length:6},(_,i)=>({title:'Rubrique '+i,rows:[]})),{title:'Signatures',rows:[['Tuteur','',true],['Enseignant','',true],['Élève','',true]]}]});
 check(signature.raw.split(hex('Non signée')).length-1===3,'unsigned signatures correctly marked');
 // V0.72 : noms hors Windows-1252 (fictifs) rendus par la lettre de base au lieu de « ? » ; emoji retirés.
 const names=await inspect({...input,missingCount:0,sections:[{title:'Identité',rows:[['Date de la visite','2026-12-17'],['Élève','ÉLÈVE FICTIF 03'],['Tuteur','ÉLÈVE Ştefan Łukasz Yılmaz 😀'],['Enseignant référent','Dvořák Œdipe']]}]});
 check(names.raw.includes(hex('ÉLÈVE Stefan Lukasz Yilmaz')),'transliterated letters outside Windows-1252');
 check(names.raw.includes(hex('Dvorák ')+'8c'+hex('dipe')),'Windows-1252 letters kept, others reduced to base letter');
 check(!names.raw.includes(hex('Yilmaz ?')),'emoji removed instead of question mark');
 console.log(count+' PDF structure assertions passed (synthetic input; no visual rendering).');
})().catch(err=>{console.error(err);process.exitCode=1});
