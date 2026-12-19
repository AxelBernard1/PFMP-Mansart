/* V0.62 — dates du stage : calcul de la période, cohérence des dates, câblage du formulaire et de la fiche.
   Exécute la fonction réelle de l'application ; aucune exécution navigateur. Données fictives uniquement. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>m[1]);
const read=re=>fs.readFileSync(path.join(root,active.find(f=>re.test(f))),'utf8');
const app=read(/-app\.js$/),journey=read(/-journey\.js$/);
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++};
const start=app.indexOf('function periodText(');ok(start>=0,'calcul de période présent');
const ctx={};vm.createContext(ctx);vm.runInContext(app.slice(start,app.indexOf('\n',start)),ctx);
const t=ctx.periodText;
ok(t('2027-01-04','2027-01-29')==='Du 04/01/2027 au 29/01/2027','période lisible au format français');
ok(t('2027-01-04','2027-01-04')==='Du 04/01/2027 au 04/01/2027','stage d’un jour accepté');
ok(t('2027-01-29','2027-01-04')==='','fin antérieure au début : période vide (rubrique incomplète)');
ok(t('2027-01-04','')===''&&t('','2027-01-29')==='','une seule date : période vide');
ok(t('04/01/2027','29/01/2027')==='','format inattendu refusé');
ok(/<input id="quickPeriodStart" type="date">/.test(html)&&/<input id="quickPeriodEnd" type="date">/.test(html),'Nouvelle fiche : deux champs date (calendrier natif)');
ok(/<span>Début du stage<\/span>/.test(html)&&/<span>Fin du stage<\/span>/.test(html),'intitulés explicites');
ok(/pe<ps\)message='La fin du stage doit suivre son début\.'/.test(journey),'création bloquée si la fin précède le début');
ok(/identity\.periodStart=ps/.test(journey)&&/identity\.period=pt/.test(journey),'dates transmises à la fiche');
ok(/q\('quickPeriodStart'\)\.value=ps;q\('quickPeriodEnd'\)\.value=pe/.test(journey),'dates conservées après « Modifier mes classes »');
ok(/data-field="periodStart" type="date"/.test(app)&&/data-field="periodEnd" type="date"/.test(app),'fiche : dates modifiables par calendrier, via le circuit commun (protection des signatures)');
ok(/if\(k==='periodStart'\|\|k==='periodEnd'\)syncPeriod\(\)/.test(app),'période recalculée à chaque modification');
ok(/\['period','Période de stage','text',1\]/.test(app),'période toujours attendue : décompte et PDF inchangés');
ok(/out=!!\(x&&a&&b&&b>=a&&\(x<a\|\|x>b\)\)/.test(app)&&/Date de visite en dehors de la période de stage\./.test(app),'V0.72 : visite hors période signalée sans bloquer');
const org=read(/-organisation\.js$/);
ok(/k==='periodStart'\|\|k==='periodEnd'\)\{if\(v!==''&&!\(typeof v==='string'&&\/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$\/\.test\(v\)\)\)throw Error\('Date de stage invalide\.'\)/.test(org),'sauvegarde chiffrée : dates du stage acceptées, format strict');
// V0.68 : dates affichées au format français (jj/mm/aaaa) dans l'historique d'un élève de Mes classes.
const classes=read(/-classes\.js$/);
ok(!/esc\(r\.data\.visit\|\|'Date non renseignée'\)/.test(classes)&&/r\.data\.visit\.split\('-'\)\.reverse\(\)\.join\('\/'\)/.test(classes),'historique Mes classes : date de visite en jj/mm/aaaa');
console.log(n+' internship period assertions passed (real function; no browser run).');
