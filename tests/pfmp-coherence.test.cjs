/* Lot 0.60.3-claude.4 — cohérence du projet : nom de l'établissement, recette documentée, CI complète.
   Contrôles de sources uniquement ; aucune exécution navigateur. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(repo,f),'utf8');
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++};
const SCHOOL='Lycée François Mansart';
const html=read('preview/index.html');
const active=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>m[1]);
// V1.0 : le PDF et la classe d’exemple sont chargés par l’application après l’affichage.
for(const f of [...active])active.push(...[...read('preview/'+f).matchAll(/(?:pdf|example):'\.\/([^']+\.js)'/g)].map(m=>m[1]));
const sources=Object.fromEntries(active.map(f=>[f,read('preview/'+f)]));
const all=html+Object.values(sources).join('\n');
// 1. Un seul nom d'établissement dans l'application active.
const referential=sources[active.find(f=>/-mansart\.js$/.test(f))];
ok(referential.includes(`const MANSART_SCHOOL = '${SCHOOL}';`),'nom par défaut des réglages : '+SCHOOL);
ok(html.includes(`<span class="home-title-school">${SCHOOL}</span>`),'titre de l’accueil : '+SCHOOL);
ok(sources[active.find(f=>/-pdf\.js$/.test(f))].includes(`'${SCHOOL}'`),'repli du PDF : '+SCHOOL);
ok(!/Lycée professionnel Mansart|LP Mansart/.test(all),'aucune autre variante dans les fichiers actifs');
ok(read('index.html').includes(SCHOOL),'racine du site : '+SCHOOL);
// 2. La recette documentée exclut les tests navigateur et le test historique 0.36.
const claude=read('CLAUDE.md');
ok(/case "\$f" in tests\/pfmp-browser\*\.test\.cjs\|tests\/pfmp-v036\.test\.cjs\) continue;; esac/.test(claude),'CLAUDE.md : commande de recette à jour');
ok(read('docs/CLAUDE-LOTS.md').includes('tests/pfmp-browser*.test.cjs|tests/pfmp-v036.test.cjs'),'journal : même commande');
// 3. Chaque test du dépôt (hors historique) est lancé par la CI, dans le bon job.
const wf=read('.github/workflows/pfmp-quality.yml');
const [quality,browser]=wf.split(/\n  browser:\n/);
for(const f of fs.readdirSync(path.join(repo,'tests')).filter(f=>/^pfmp-.*\.test\.cjs$/.test(f)&&f!=='pfmp-v036.test.cjs')){
 const isBrowser=/^pfmp-browser/.test(f);
 ok((isBrowser?browser:quality).includes('node tests/'+f),'CI : '+f+' lancé dans le job '+(isBrowser?'navigateur':'qualité'));
}
// 4. Actions épinglées par empreinte, sans version visant Node.js 20.
const uses=[...wf.matchAll(/uses: ([^\s@]+)@([0-9a-f]{40})/g)];
ok(uses.length===(wf.match(/uses:/g)||[]).length,'toutes les actions sont épinglées par empreinte');
ok(!wf.includes('11bd71901bbe5b1630ceea73d27597364c9af683'),'actions/checkout v4.2.2 (Node.js 20) retiré');
ok(/actions\/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6\.1\.0/.test(wf),'actions/checkout v6.1.0');
// 5. Les documents de recette ne présentent plus de version candidate obsolète.
ok(!/Version candidate 0\.60\.2/.test(read('docs/RECETTE-IPHONE.md')),'RECETTE-IPHONE : version à jour');
ok(!/da98409b408b743fba7b65da637a037ef69e3959 reste à confirmer/.test(read('docs/V060-CONSOLIDATION.md')),'V060-CONSOLIDATION : CI 0.60.3 consignée');
{// V0.89 : les documents suivent la version affichée et la feuille de style réellement chargée.
 const shown=read('preview/index.html').match(/Version (\d+\.\d+)/)[1];
 ok(read('docs/RECETTE-IPHONE.md').includes('Version candidate '+shown),'RECETTE-IPHONE : version candidate '+shown);
 ok(read('docs/RECETTE-DIRECTION.md').includes('V'+shown),'RECETTE-DIRECTION : preuves à jour (V'+shown+')');
 const ds=read('docs/DESIGN-SYSTEM.md');ok(ds.includes('v061-design.css')&&!ds.includes('v039-design.css'),'DESIGN-SYSTEM : feuilles actives');
}
// 6. Lot 0.60.3-claude.5 : en mode sombre, l'icône des réglages ne doit pas ressembler au soleil du thème.
const sunRays='M12 2v3m0 14v3M2 12h3m14 0h3';
for(const id of ['settingsBtn','openHomeMore']){
 const b=html.match(new RegExp('<button id="'+id+'"[^>]*>(<svg[\\s\\S]*?</svg>)'));
 ok(b&&!b[1].includes(sunRays)&&/M4 7h9m4 0h3M4 17h3m4 0h9/.test(b[1]),id+' : icône « curseurs de réglage », distincte du soleil');
}
// 7. Lot 0.60.3-claude.6 : structure des titres de l'accueil et audit d'accessibilité bloquant en CI.
ok(/<div class="home-title-row"><h2 role="heading" aria-level="1" class="home-title-name">Visites PFMP<\/h2><p class="home-kicker" id="homeDate">/.test(html)&&/<div class="home-brand"><img id="homeLogo" alt="">/.test(html),'accueil : titre de niveau 1 (V0.76 : logo et lycée dans la barre)');
ok(['homeSessionTitle','homeActivityTitle','homeLibraryTitle'].every(id=>new RegExp('<h3 id="'+id+'" class="home-section-title" aria-level="2">').test(html)),'accueil : rubriques de niveau 2');
ok(/axe-core@4\.14\.1/.test(browser)&&/export PFMP_AXE="\$RUNNER_TEMP\/pfmp-browser\/node_modules\/axe-core\/axe\.min\.js"/.test(browser),'CI : audit axe activé (dépendance de test uniquement)');
ok(/assert\.deepEqual\(axeFindings/.test(read('tests/pfmp-browser.test.cjs')),'audit bloquant en cas de violation');
// 8. Lot 0.60.3-claude.7 : type="button" n'est conservé qu'à l'intérieur des formulaires, où son absence soumettrait le formulaire.
for(const form of html.match(/<form\b[\s\S]*?<\/form>/g)||[]){
 const buttons=form.match(/<button\b[^>]*>/g)||[];
 ok(buttons.every(b=>/ type="(button|submit)"/.test(b)),'formulaire '+(form.match(/id="([^"]+)"/)||[])[1]+' : chaque bouton a un type explicite');
}
ok(!/ form="/.test(html),'aucun bouton rattaché à distance à un formulaire');
// 9. V0.61 : refonte visuelle iOS.
const design=read('preview/'+[...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)">/g)].map(m=>m[1]).find(f=>/-design\.css$/.test(f)));
ok(/href="\.\/v061-design\.css"/.test(html),'feuille de design V0.61 active');
ok(!/@import|url\s*\(/i.test(design),'feuille de design locale, sans ressource externe');
ok(/\.record-mark\{/.test(design)&&/\.visit-ring::before\{/.test(design)&&/forced-colors: ?active\) ?\{\.record-mark/.test(design),'anneaux d’avancement (fiches récentes et Mes fiches, V0.76), avec repli en contraste forcé');
ok(!html.includes('homeRecentList')&&active.includes('v100-visites.js'),'accueil : « Récentes » remplacée par le suivi des visites (V1.0-B)');
ok(/toLocaleDateString\('fr-FR',\{weekday:'long',day:'numeric',month:'long'\}\)/.test(sources[active.find(f=>/-interface\.js$/.test(f))]),'date du jour en français');
ok(/<button id="signatureUndo" disabled>Annuler le trait<\/button>/.test(html),'libellé de signature court (une ligne à 320 px)');
{// V0.84 : la recette navigateur choisit son moteur (PFMP_BROWSER) et l’annonce sans le confondre avec WebKit.
 const fsn=require('node:fs'),pathn=require('node:path'),t=f=>fsn.readFileSync(pathn.join(__dirname,f),'utf8');
 for(const f of ['pfmp-browser.test.cjs','pfmp-browser-root.test.cjs','pfmp-browser-a11y.test.cjs']){const src=t(f);
  ok(/process\.env\.PFMP_BROWSER\|\|'webkit'/.test(src),f+' : moteur choisi par PFMP_BROWSER, WebKit par défaut');
  ok(/process\.env\.PFMP_BROWSER_EXECUTABLE/.test(src),f+' : navigateur local possible (PFMP_BROWSER_EXECUTABLE)');
  ok(!/'(PASS|MEASURE) WebKit /.test(src),f+' : journal sans moteur écrit en dur');}
}
console.log(n+' project coherence checks passed (sources, workflow and docs; no browser run).');
