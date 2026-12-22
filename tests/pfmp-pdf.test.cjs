/* PDF regression tests with synthetic input and deterministic canvas measurements.
   This checks the PDF binary structure and emitted text, not visual rendering. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=fs.readFileSync(path.join(root,html.match(/<script src="\.\/(v\d+-app\.js)"><\/script>/)[1]),'utf8').match(/\.src='\.\/(v\d+-pdf\.js)'/)?.[1]; // V1.0 : chargé par l’application après l’affichage;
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
async function inspect(data,title='Fiche de visite de stage',day='17/12/2026',name='ÉLÈVE FICTIF 03'){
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
 check(raw.includes(hex(title)),'document title');
 check(raw.includes(hex(day)),'French date');
 check(raw.includes(hex(name)),'accented text');
 check(raw.split(warning).length-1>=2*n,'demo notice in header and footer');
 for(let i=1;i<=n;i++)check(raw.includes(hex(i+' / '+n)),'page number '+i);check(raw.includes('0.41 0.71 0.22 rg 40 '),'V0.96 : faisceau du logo sur la page');
 return {raw,n};
}
(async()=>{
 const short=await inspect({...input,missingCount:0});
 check(short.n===1,'short file fits one page');
 check(short.raw.includes(hex('Fiche complète')),'complete status');
 const long=await inspect({...input,missingCount:3,sections:[...input.sections,{title:'Appréciation',rows:[['Observations',Array(180).fill('Exemple fictif d’évaluation.').join(' ')],['Mot long','X'.repeat(800)]]}]});
 check(long.n>=2,'long content paginated');
 check(long.raw.includes(hex('Document provisoire ')+'97'+hex(' 3 éléments manquants')),'provisional status, plural');
 const one=await inspect({...input,missingCount:1});check(one.raw.includes(hex(' 1 élément manquant'))&&!one.raw.includes(hex('manquants')),'provisional status, singular');
 const wide=await inspect({...input,snapshot:{...input.snapshot,student:'ÉLÈVE FICTIF '+'TRÈS LONG '.repeat(12)},missingCount:0,sections:[...input.sections,{title:'Appréciation',rows:[['Observations',Array(180).fill('Exemple fictif.').join(' ')],['Suite',Array(180).fill('Exemple fictif.').join(' ')]]}]});check(wide.n>1&&wide.raw.includes('85'+hex(' · 1C-MAC')),'long name shortened with an ellipsis, class kept, on continuation pages');
 check(long.raw.includes(hex('1C-MAC')),'class on continuation');
 check(long.raw.includes(hex('Observations (suite)')),'V0.74 : intitulé rappelé quand un texte continue sur la page suivante');
 // V0.74 : une rubrique courte qui ne tient pas en bas de page part entière sur la page suivante.
 const pageOf=(raw,t)=>raw.split('endstream').findIndex(part=>part.includes(hex(t)));
 const filler=Array.from({length:30},(_,i)=>['Critère fictif '+i,'Valeur']);
 const kept=await inspect({...input,missingCount:0,sections:[...input.sections,{title:'Remplissage',rows:filler},{title:'Rubrique courte',rows:[['Premier point','A'],['Second point','B']]}]});
 check(pageOf(kept.raw,'Rubrique courte')===pageOf(kept.raw,'Second point')&&pageOf(kept.raw,'Rubrique courte')===pageOf(kept.raw,'Premier point'),'short section kept on one page');
 const rated=await inspect({...input,missingCount:0,sections:[...input.sections,{title:'Savoir-être',scale:['Très satisfaisant','Satisfaisant','À renforcer','Insuffisant','Non observé'],rows:[['Ponctualité','Satisfaisant',false,true],['Politesse','',false,true]]}]});
 check(rated.raw.includes(hex('Insuffisant'))&&rated.raw.includes(hex('observé')),'rating scale header');
 check((rated.raw.match(/ 8\.60 8\.6 re f\n/g)||[]).length===1,'one filled box per answered criterion');
 check((rated.raw.match(/ 8\.00 8\.00 re S\n/g)||[]).length===9,'empty boxes for every other level');
 check((rated.raw.match(/\[0 4\] 0 d/g)||[]).length===2&&!/ 0?\.5 re f\n| 1 re f\n/.test(rated.raw),'V0.96 : points de conduite, aucun filet entre les lignes ni les rubriques');
 const signature=await inspect({...input,missingCount:3,sections:[...input.sections,...Array.from({length:6},(_,i)=>({title:'Rubrique '+i,rows:[]})),{title:'Signatures',rows:[['Tuteur','',true],['Enseignant','',true],['Élève','',true]]}]});
 check(signature.raw.split(hex('Non signée')).length-1===3,'unsigned signatures correctly marked');
 check(signature.raw.split(hex('ÉLÈVE FICTIF 03')).length-1>=2,'V0.96 : nom du signataire dans son cadre');
 // V0.72 : noms hors Windows-1252 (fictifs) rendus par la lettre de base au lieu de « ? » ; emoji retirés.
 const names=await inspect({...input,missingCount:0,sections:[{title:'Identité',rows:[['Date de la visite','2026-12-17'],['Élève','ÉLÈVE FICTIF 03'],['Tuteur','ÉLÈVE Ştefan Łukasz Yılmaz 😀'],['Enseignant référent','Dvořák Œdipe']]}]});
 check(names.raw.includes(hex('ÉLÈVE Stefan Lukasz Yilmaz')),'transliterated letters outside Windows-1252');
 check(names.raw.includes(hex('Dvorák ')+'8c'+hex('dipe')),'Windows-1252 letters kept, others reduced to base letter');
 check(!names.raw.includes(hex('Yilmaz ?')),'emoji removed instead of question mark');
 // V1.0-C : bilan de classe, avec les mêmes éléments de dessin que la fiche.
 const pupils=(n,extra)=>Array.from({length:n},(_,i)=>({name:'ÉLÈVE FICTIF '+String(i+1).padStart(2,'0'),company:'Entreprise fictive',...extra}));
 const bilan=(a,b,c)=>({snapshot:{student:'Classe 2TMA',visit:'2027-01-15',school:'Lycée fictif'},sections:[],missingCount:0,report:{grid:[[[['Classe','2TMA · Bac professionnel'],1.5],[['Période de stage','Du 04/01/2027 au 29/01/2027'],1.5]],[[['Visites faites',a+' élèves'],1],[['Visites prévues',b+' élèves'],1],[['À planifier',c+' élèves'],1]]],groups:[{title:'Visites faites',note:a+' élèves',heads:['Date de/visite','Fiche/complète'],rows:pupils(a,{date:'2027-01-12',on:true})},{title:'Visites prévues',note:b+' élèves',heads:['Date/prévue','Fiche/commencée'],rows:pupils(b,{date:'2027-01-20',on:false})},{title:'À planifier',note:c+' élèves',heads:[],rows:pupils(c,{date:null})}]}});
 const small=await inspect(bilan(6,3,3),'Bilan des visites de stage','15/01/2027','Classe');check(small.n===1,'bilan de 12 élèves : une page');check(small.raw.split(hex('12/01/2027')).length-1===6&&small.raw.split(hex('20/01/2027')).length-1===3&&small.raw.split(hex('Aucune date')).length-1===3,'dates françaises, une ligne par élève');
 check((small.raw.match(/ 8\.60 8\.6 re f\n/g)||[]).length===6&&(small.raw.match(/ 8\.00 8\.00 re S\n/g)||[]).length===3,'cases pleines et vides');check(!small.raw.includes(hex('Signature'))&&!small.raw.includes(hex('Fiche de visite'))&&!small.raw.includes(hex('provisoire')),'ni signature, ni titre de fiche, ni état provisoire');
 const big=await inspect(bilan(40,30,30),'Bilan des visites de stage','15/01/2027','Classe');check(big.n>=3&&big.raw.split(hex('ÉLÈVE FICTIF ')).length-1===100&&big.raw.split(hex('Aucune date')).length-1===30&&big.raw.split(hex('(suite)')).length-1>=2,'100 élèves : toutes les lignes, rubriques reprises en page suivante');
 const none=await inspect(bilan(0,0,2),'Bilan des visites de stage','15/01/2027','Classe');check(none.raw.split(hex('Aucun élève')).length-1===2,'groupes vides annoncés');
 console.log(count+' PDF structure assertions passed (synthetic input; no visual rendering).');
})().catch(err=>{console.error(err);process.exitCode=1});
