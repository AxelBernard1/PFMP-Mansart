// V0.92 : accessibilité hors du portrait iPhone (paysage, iPad, ordinateur, zoom du navigateur), tous les écrans, données fictives.
// Contrôles automatiques : ils ne remplacent ni un audit RGAA ni un essai VoiceOver sur appareil physique.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const playwright=require('playwright');
const engine=process.env.PFMP_BROWSER||'webkit';
const launchOptions=process.env.PFMP_BROWSER_EXECUTABLE?{executablePath:process.env.PFMP_BROWSER_EXECUTABLE}:{};
const axeSource=process.env.PFMP_AXE?fs.readFileSync(process.env.PFMP_AXE,'utf8'):null;
const root=path.join(__dirname,'..','preview');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'};
const server=http.createServer((q,res)=>{let p=new URL(q.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';const f=path.join(root,path.normalize(p));if(!f.startsWith(root+path.sep)){res.writeHead(404);return res.end()}try{const d=fs.readFileSync(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(d)}catch{res.writeHead(404);res.end()}});
// Taille CSS, tactile ou non. 640 et 320 px : ordinateur de 1280 px zoomé à 200 % et 400 % (WCAG 1.4.4 et 1.4.10).
const formats=[['iPhone paysage',667,331,true],['grand iPhone paysage',932,370,true],['iPad portrait',820,1180,true],['iPad paysage',1180,820,true],['ordinateur',1440,900,false],['zoom 200 %',640,450,false],['zoom 400 %',320,256,false]];
const only=process.env.PFMP_A11Y_ONLY;
// Trois apparences : mise en page mesurée en clair (normal et agrandi), axe en clair et en sombre agrandi (les contrastes ne changent pas avec la taille de l'écran).
const variants=[['clair',false,false],['clair agrandi',false,true],['sombre agrandi',true,true]];
const findings=[];let states=0;
// Contrôles de mise en page et de noms, dans la fenêtre du dessus si elle existe.
function inspect(touch){
 const out=[],top=[...document.querySelectorAll('dialog[open]')].pop(),scope=top||document.body;
 const id=e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ')[0]:''))+' « '+(e.textContent||'').replace(/\s+/g,' ').trim().slice(0,40)+' »';
 const shown=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&!e.closest('[hidden],#privacyMask')};
 if(document.documentElement.scrollWidth>innerWidth+1)out.push(['débordement','page '+document.documentElement.scrollWidth+' > '+innerWidth]);
 if(top){const r=top.getBoundingClientRect();if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)out.push(['fenêtre hors écran',id(top).slice(0,30)+[r.left,r.top,r.right,r.bottom].map(Math.round)]);if(top.scrollWidth>top.clientWidth+1)out.push(['débordement',top.id+' '+top.scrollWidth+' > '+top.clientWidth])}
 for(const e of scope.querySelectorAll('button,a[href],input:not([type=hidden]):not([type=radio]):not([type=checkbox]),select,summary,label:has(>input[type=radio]),label:has(>input[type=checkbox])')){if(!shown(e)||(!top&&e.closest('dialog')))continue;const r=e.getBoundingClientRect();if(r.height<43.5||r.width<43.5)out.push(['cible-44px',id(e)+' '+Math.round(r.width)+'×'+Math.round(r.height)])}
 // Texte coupé sans « … » : contenu perdu à l'écran.
 for(const e of scope.querySelectorAll('button,h1,h2,h3,h4,p,strong,small,label,span,summary,legend')){if(!shown(e)||!e.textContent.trim()||(!top&&e.closest('dialog')))continue;const s=getComputedStyle(e);if(/hidden|clip/.test(s.overflowX+s.overflowY)&&s.textOverflow!=='ellipsis'&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3)&&e.clientWidth>2)out.push(['texte coupé',id(e)+' '+e.scrollWidth+'×'+e.scrollHeight+' dans '+e.clientWidth+'×'+e.clientHeight])}
 // Place laissée au contenu entre les barres fixes.
 if(!top&&!document.body.classList.contains('home-mode')){const h=document.querySelector('header'),f=document.querySelector('footer'),fixed=e=>/sticky|fixed/.test(getComputedStyle(e).position)&&e.offsetHeight,used=(fixed(h)||0)+(fixed(f)||0);if(innerHeight-used<innerHeight*.5)out.push(['barres trop hautes','contenu '+(innerHeight-used)+' px sur '+innerHeight])}
 // Feuille à liste défilante : la liste garde de la place, ou la feuille entière défile.
 const list=top&&top.querySelector('.sheet-scroll');if(list&&shown(top)&&list.scrollHeight>list.clientHeight+2&&list.clientHeight<innerHeight*.35&&top.scrollHeight<=top.clientHeight+2)out.push(['liste trop courte',top.id+' '+list.clientHeight+' px sur '+innerHeight]);
 return out}
// Parcours à la touche Tab : l'élément atteint doit être visible, pas caché sous une barre (WCAG 2.4.11).
async function tabbing(pg,add,screen,count){
 // WebKit ne tient pas toujours compte de scroll-padding au passage du focus : la marge est neutralisée pour vérifier la même chose avec tous les moteurs.
 await pg.evaluate(()=>{document.documentElement.style.scrollPadding='0px'});
 for(let i=0;i<count;i++){await pg.keyboard.press('Tab');await pg.waitForTimeout(60);const look=()=>pg.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const t=e.matches('input[type=radio],input[type=checkbox]')&&e.closest('label')||e,r=t.getBoundingClientRect(),name=(e.id?'#'+e.id:e.tagName.toLowerCase())+' « '+(t.textContent||'').replace(/\s+/g,' ').trim().slice(0,30)+' »';if(getComputedStyle(e).clipPath==='inset(50%)'&&t===e)return name+' : invisible';
  for(const [fx,fy] of [[.5,.5],[.1,.2],[.9,.2],[.1,.8],[.9,.8]]){const x=r.left+r.width*fx,y=r.top+r.height*fy,h=document.elementFromPoint(x,y);if(h&&(h===t||t.contains(h)||h.contains(t)&&h!==document.body&&h!==document.documentElement&&!h.matches('main,section,dialog')))return null}const b=q=>{const x=document.querySelector(q).getBoundingClientRect();return Math.round(x.top)+'→'+Math.round(x.bottom)};return name+' : caché ('+Math.round(r.top)+'→'+Math.round(r.bottom)+', entête '+b('header')+', pied '+b('footer')+', défilement '+Math.round(scrollY)+', élément '+(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.id||'?')+', clavier '+document.documentElement.classList.contains('kbd-nav')+')'});let bad=await look();
  // Le défilement d'appoint suit le focus d'une image ; sur une machine lente il peut dépasser 60 ms : l'état stable fait foi.
  if(bad){await pg.waitForTimeout(400);bad=await look()}if(bad)add(screen+' (clavier)','focus caché',bad)}
 await pg.evaluate(()=>{document.documentElement.style.scrollPadding=''})}
// Ce qu'un lecteur d'écran doit trouver (préparation de l'essai VoiceOver, à faire sur iPhone physique).
async function spoken(pg,add,screen){
 const tree=await pg.locator('body').ariaSnapshot(),need=(ok,what)=>{if(!ok)add(screen,'lecture vocale',what)};
 if(screen==='visite'){need(/Fiche remplie à \d+ %/.test(tree),'pourcentage de la fiche annoncé');need(/heading "Savoir-être professionnels" \[level=3\]/.test(tree),'rubriques accessibles par titres');need(/0 sur 8, à compléter/.test(tree)&&!/\b0\/8\b/.test(tree),'état de la rubrique lu en toutes lettres')}
 if(screen==='guide-bilan')need(!/Critère \d+\/\d+ · Étape/.test(tree),'pas de position périmée dans le bilan');
 if(screen==='accueil-en-cours')need(/button "[^"]*17 décembre, ÉLÈVE FICTIF 02 1C-MAC[^"]*(à confirmer|Fiche commencée)[^"]*"/.test(tree)&&/button "Fixer la visite de ÉLÈVE FICTIF 01, 1C-MAC"/.test(tree),'date, élève, classe et état lus dans Prochaines visites');
 if(screen==='mes-fiches')need(/button "ÉLÈVE FICTIF 02, 1C-MAC[^"]*17\/12\/2026[^"]*reprendre"/.test(tree),'classe et date lues dans Mes fiches')}
async function walk(browser,origin,[label,width,height,touch]){
 const context=await browser.newContext({...(touch?playwright.devices['iPhone 13']:{}),locale:'fr-FR',timezoneId:'Europe/Paris',viewport:{width,height},screen:{width,height},reducedMotion:'reduce'});
 const pg=await context.newPage();pg.setDefaultTimeout(12000);const errors=[];pg.on('pageerror',e=>errors.push(e.message));pg.on('dialog',d=>d.accept());
 const add=(screen,rule,target)=>findings.push({format:label,screen,rule,target});
 const take=async name=>{states++;await pg.waitForTimeout(60);
  if(process.env.PFMP_A11Y_TREE&&width===667)fs.appendFileSync(process.env.PFMP_A11Y_TREE,'\n##### '+name+'\n'+await pg.locator('body').ariaSnapshot());
  if(axeSource&&!(await pg.evaluate(()=>typeof window.axe==='object')))await pg.evaluate(axeSource);
  const was=await pg.evaluate(()=>['dark','reading-large'].map(c=>document.body.classList.contains(c)));
  for(const [variant,dark,large] of variants){
   await pg.evaluate(([d,l])=>{document.body.classList.toggle('dark',d);document.body.classList.toggle('reading-large',l)},[dark,large]);
   if(process.env.PFMP_A11Y_SHOTS&&(variant==='clair'||variant==='sombre agrandi'))await pg.screenshot({path:path.join(process.env.PFMP_A11Y_SHOTS,width+'-'+name+(dark?'-agrandi':'')+'.png')});
   if(axeSource&&variant!=='clair agrandi'){const r=await pg.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},rules:{'page-has-heading-one':{enabled:true},'heading-order':{enabled:true},'landmark-one-main':{enabled:true},'label-content-name-mismatch':{enabled:true}},resultTypes:['violations']}));for(const v of r.violations)for(const n of v.nodes)add(name+' ('+variant+')',v.id,n.target.join(' '))}
   if(!dark)for(const [rule,target] of await pg.evaluate(inspect,touch))add(name+' ('+variant+')',rule,target)}
  // Espacement du texte imposé par l'utilisateur (WCAG 1.4.12), lecture normale.
  await pg.evaluate(()=>{document.body.classList.remove('dark','reading-large');const s=new CSSStyleSheet();s.replaceSync('*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}');document.adoptedStyleSheets=[s]});
  for(const [rule,target] of await pg.evaluate(inspect,touch))if(rule!=='barres trop hautes')add(name+' (espacement)',rule,target);
  await pg.evaluate(([d,l])=>{document.adoptedStyleSheets=[];document.body.classList.toggle('dark',d);document.body.classList.toggle('reading-large',l)},was)};
 const close=async()=>{for(let i=0;i<4&&await pg.locator('dialog[open]').count();i++){await pg.keyboard.press('Escape');await pg.waitForTimeout(70)}};
 try{
  await pg.goto(origin+'/');await pg.waitForSelector('#homeNew');await take('accueil');
  await pg.click('#homeNew');await take('nouvelle-fiche');await pg.click('#quickClassConfig');await take('choix-classes');
  await pg.getByLabel('1C-MAC',{exact:true}).check();await pg.click('#rosterApplyClasses');await pg.locator('#quickSearchPanel summary').click();await pg.fill('#quickSearch','02 eleve');await take('recherche');
  await pg.locator('#quickSearchResults button').first().click();await pg.fill('#quickDate','2026-12-17');await take('nouvelle-fiche-prete');await pg.click('#quickSubmit');await pg.waitForSelector('#visitView:not([hidden])');
  await take('visite');await spoken(pg,add,'visite');await pg.click('#sections > .section:nth-child(1) > summary');await take('identification');await pg.click('#sections > .section:nth-child(1) > summary');await pg.click('#sections > .section:nth-child(2) > summary');await take('criteres');
  await pg.evaluate(()=>{scrollTo(0,0);document.activeElement.blur()});await tabbing(pg,add,'visite',22);
  await pg.evaluate(()=>setMode('guide',0));await take('guide-identification');await pg.evaluate(()=>setMode('guide',steps().findIndex(x=>x.k)));await take('guide-critere');
  await pg.click('#openGuideOptions');await take('options-visite');await close();await pg.click('#openSectionJump');await take('choix-rubrique');await close();
  await pg.evaluate(()=>showRubricSummary(1));await take('guide-bilan');await spoken(pg,add,'guide-bilan');await pg.evaluate(()=>setMode('guide',steps().length-1));await take('guide-signatures');await pg.evaluate(()=>setMode('overview'));
  await pg.evaluate(()=>{for(const [k] of cfg[1].ratings)changeData(k,'Satisfaisant');generate()});await take('proposition');
  // Un message affiché pendant qu'une fenêtre est ouverte doit être visible et exposé (la fenêtre rend le reste de la page inerte).
  await pg.fill('#draftPreview','');await pg.click('#useDraft');await pg.waitForTimeout(200);
  const message=await pg.evaluate(()=>{const t=document.getElementById('toast'),r=t.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return{text:t.textContent,inTop:!!t.closest('dialog[open]'),inside:r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,seen:!!h&&(h===t||t.contains(h)||getComputedStyle(t).pointerEvents==='none')}});
  if(!message.text||!message.inTop||!message.inside||!message.seen)add('proposition','message caché derrière la fenêtre',JSON.stringify(message));
  if(process.env.PFMP_A11Y_SHOTS)await pg.screenshot({path:path.join(process.env.PFMP_A11Y_SHOTS,width+'-message.png')});await close();
  await pg.evaluate(()=>showReview());await take('verification');await pg.evaluate(()=>openSignSheet());await take('signatures');await close();
  await pg.evaluate(()=>openSignature('sigTutor'));await take('signature');await pg.click('#signatureCancel');
  await pg.evaluate(()=>showReview());await pg.click('#reviewPDF');await pg.waitForSelector('#finishLinks:not([hidden])');await take('document');
  if(await pg.locator('#finishPreview summary').isVisible()){await pg.click('#finishPreview summary');await take('relecture');await tabbing(pg,add,'relecture',3)}await close();
  await pg.evaluate(()=>scrollTo(0,0));await pg.click('#concealVisit');await take('confidentialite');await pg.click('#privacyResume');
  await pg.evaluate(()=>displayScreen('home'));await take('accueil-en-cours');await spoken(pg,add,'accueil-en-cours');await pg.click('#theme');await take('apparence');await close();
  await pg.click('#homePlanned');await take('visites-prevues');await pg.locator('#visitsList .visit-row').first().click();await take('visite-prevue');await close();await pg.click('#homePlanned');await pg.click('#openBilan');await take('bilan');await pg.click('#bilanMake');await pg.waitForSelector('#bilanLinks:not([hidden])');await take('bilan-pret');await close();
  await pg.click('#homeAllToPlan');await take('a-planifier');await pg.locator('#visitsList .visit-fix').first().click();await pg.click('#fixStage summary');await take('fixer-visite');await tabbing(pg,add,'fixer-visite',10);await close();
  await pg.click('#homeRecords');await take('mes-fiches');await spoken(pg,add,'mes-fiches');await close();await pg.click('#openHomeMore');await take('reglages');await close();
  for(const [opener,name] of [['moreSettings','preferences'],['openGrid','grilles'],['openFullBackup','sauvegarde']]){await pg.click('#openHomeMore');if(!(await pg.locator('#'+opener).isVisible()))await pg.locator('#homeAdvancedTools summary').click();await pg.click('#'+opener);await take(name);await close()}
  await pg.click('#homeClasses');await pg.click('#rosterAll');await take('mes-classes');await pg.locator('#rosterDialog .roster-row').first().click();await take('fiche-eleve');await close();
  await pg.click('#homeClasses');await pg.click('#openRosterImport');await take('ajout-eleve');await close();
  await pg.evaluate(()=>{for(const x of document.querySelectorAll('dialog[open]'))x.close()});await pg.click('#openHomeMore');await pg.click('#openExample');await take('exemple-avertissement');await pg.click('#exampleReplace');await take('exemple-ouvert');await pg.click('#openHomeMore');await pg.click('#openExample');await take('exemple-offre');await close();
  assert.deepEqual(errors,[],'no uncaught browser errors');
 }finally{await context.close()}
}
(async()=>{
 await new Promise((ok,ko)=>{server.once('error',ko);server.listen(0,'127.0.0.1',ok)});const origin='http://127.0.0.1:'+server.address().port;
 const browser=await playwright[engine].launch({headless:true,...launchOptions}),failed=[];
 try{for(const f of formats){if(only&&!only.split(',').includes(String(f[1])))continue;try{await walk(browser,origin,f);console.log('Parcouru : '+f[0]+' '+f[1]+'×'+f[2])}catch(e){failed.push(f[0]);console.error('FAIL '+f[0],e)}}
  const grouped=new Map();for(const f of findings){const k=f.rule+' | '+f.target.replace(/\d+×\d+.*$/,'').trim(),g=grouped.get(k)||{n:0,where:new Set(),ex:f.target};g.n++;g.where.add(f.format+' : '+f.screen);grouped.set(k,g)}
  for(const [k,g] of grouped)console.log('ECART '+k+' | ex. '+g.ex+' | '+g.n+' fois | '+[...g.where].slice(0,5).join(' ; '));
  assert.deepEqual(failed,[],'every format must be walked');assert.equal(findings.length,0,findings.length+' accessibility findings');
  console.log(states+' accessibility states passed on '+engine+(axeSource?' (axe, light and dark enlarged)':' (without axe)')+' (automated; no RGAA audit, no physical VoiceOver test).');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>server.close());
