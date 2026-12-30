/* Browser smoke tests, synthetic data only. WebKit on CI is not physical iOS.
   Engine: PFMP_BROWSER=webkit (CI, default) or chromium; PFMP_BROWSER_EXECUTABLE for a locally installed browser. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const playwright=require('playwright'),{devices}=playwright;
const engine=process.env.PFMP_BROWSER||'webkit',engineName={webkit:'WebKit',chromium:'Chromium',firefox:'Firefox'}[engine]||engine;
const launchOptions=process.env.PFMP_BROWSER_EXECUTABLE?{executablePath:process.env.PFMP_BROWSER_EXECUTABLE}:{};
const root=path.resolve(__dirname,'..','preview');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':decodeURIComponent(pathname)));
  if(!file.startsWith(root+path.sep)||req.method!=='GET'){res.writeHead(403);res.end();return}
  const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end()}
});
const axeSource=process.env.PFMP_AXE?require('node:fs').readFileSync(process.env.PFMP_AXE,'utf8'):null;
const axeFindings=[],axeAudited=[];
const EXPECTED_BASE_RULES=490; // V1.0 mouvement : deux anciennes animations retirées (492 auparavant). V1.0-B : styles de la liste « Récentes » retirés avec elle (493 auparavant). V0.93 : 535 avant réunion des règles de même sélecteur ou de mêmes déclarations (tools/merge-rules.cjs). V0.82 : règles du pied de page « Brouillon · % » et du bouton « Replier » retirées avec ces éléments. V0.81 : déclarations toujours battues retirées (tools/prune-beaten.cjs) et règles identiques regroupées (csso), styles calculés identiques sur 111 états et 3 tailles. V0.76 : règles de l’ancienne carte « Reprendre » retirées (classes disparues). V0.71 : déclarations jamais appliquées retirées (tools/compare-styles.cjs MODE=cascade), styles calculés identiques sur 96 états et 3 tailles.
const assertVisible=async locator=>{await locator.waitFor({state:'visible'});assert.ok(await locator.isVisible())};
async function run(browser,origin,width,height){
 const context=await browser.newContext({...devices['iPhone 13'],locale:'fr-FR',timezoneId:'Europe/Paris',viewport:{width,height},screen:{width,height},acceptDownloads:true,reducedMotion:'reduce'});
 try{
  const external=[],errors=[];
  await context.route('**/*',route=>{
   const url=route.request().url();
   if(url.startsWith(origin+'/')||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
   external.push(url);return route.abort();
  });
  const page=await context.newPage();page.setDefaultTimeout(12000);
  page.on('pageerror',error=>errors.push(String(error)));
  const q=id=>page.locator('#'+id),click=id=>q(id).click();
  const evidenceDir=process.env.PFMP_EVIDENCE_DIR?path.join(process.env.PFMP_EVIDENCE_DIR,width+'x'+height):null;
  if(evidenceDir)await fs.mkdir(evidenceDir,{recursive:true});
  async function capture(name){if(evidenceDir)await page.screenshot({path:path.join(evidenceDir,name+'.png'),animations:'disabled'});await audit(name)}
  async function audit(name){
   if(!axeSource)return;
   axeAudited.push(name);
   if(!(await page.evaluate(()=>typeof window.axe==='object')))await page.evaluate(axeSource);
   // Chaque état est audité en clair, en sombre et en sombre avec lecture agrandie, puis l'apparence d'origine est rétablie.
   const original=await page.evaluate(()=>[document.body.classList.contains('dark'),document.body.classList.contains('reading-large')]);
   for(const [variant,dark,large] of [['clair',false,false],['sombre',true,false],['sombre-agrandi',true,true]]){
    const result=await page.evaluate(([dark,large])=>{document.body.classList.toggle('dark',dark);document.body.classList.toggle('reading-large',large);return window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},rules:{'page-has-heading-one':{enabled:true},'heading-order':{enabled:true},'landmark-one-main':{enabled:true}},resultTypes:['violations']})},[dark,large]);
    for(const v of result.violations)for(const node of v.nodes)axeFindings.push({size:width+'x'+height,screen:name+':'+variant,rule:v.id,impact:v.impact,help:v.help,target:node.target.join(' '),summary:node.failureSummary});
   }
   await page.evaluate(([dark,large])=>{document.body.classList.toggle('dark',dark);document.body.classList.toggle('reading-large',large)},original);
   // V0.73 : cibles tactiles d'au moins 44 × 44 px CSS (exigence du projet, plus stricte que WCAG 2.2 AA).
   const small=await page.evaluate(()=>{const root=document.querySelector('dialog[open]')||document.body;const out=[];for(const e of root.querySelectorAll('button,a[href],input:not([type=hidden]):not([type=radio]):not([type=checkbox]),select,summary,label:has(>input[type=radio]),label:has(>input[type=checkbox])')){const r=e.getBoundingClientRect();if(!r.width||!r.height||e.closest('[hidden]')||getComputedStyle(e).visibility==='hidden'||e.closest('#privacyMask'))continue;if(r.height<43.5||r.width<43.5)out.push((e.id?'#'+e.id:e.className||e.tagName)+' '+Math.round(r.width)+'×'+Math.round(r.height))}return out});
   for(const t of small)axeFindings.push({size:width+'x'+height,screen:name,rule:'cible-44px',impact:'serious',help:'Cible tactile inférieure à 44 px',target:t,summary:''});
   // V0.80 : dates en français dans chaque état audité (texte visible et champs de date), navigateur de test en anglais.
   const dates=await page.evaluate(()=>{const root=document.querySelector('dialog[open]')||document.body;const t=root.innerText;const en=(t.match(/\b(January|February|March|April|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b|\bmm\/dd\/yyyy\b|\b\d{1,2}\/(1[3-9]|2\d|3[01])\/\d{4}\b/g)||[]);const pills=[...root.querySelectorAll('input[type=date]')].filter(e=>e.offsetParent&&!e.classList.contains('has-date-fr')).map(e=>e.id||e.dataset.field||'date');return [...en,...pills]});
   for(const t of dates)axeFindings.push({size:width+'x'+height,screen:name,rule:'date-francaise',impact:'serious',help:'Date non française',target:t,summary:''});
  }
  async function noHorizontalOverflow(stage){
   const sizes=await page.evaluate(()=>({view:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
   assert.ok(sizes.content<=sizes.view+2,stage+' horizontal overflow '+JSON.stringify(sizes));
  }
  async function checkHomeTitle(stage){
   // V0.76 (maquette « Haut de l’accueil — A ») : logo et lycée dans la barre, grand titre puis date.
   const layout=await page.evaluate(()=>{const g=q=>{const e=document.querySelector(q),r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width}};
    return {logo:g('#homeLogo'),school:g('.home-brand .home-title-school'),title:g('.home-title-name'),date:g('#homeDate'),src:!!document.getElementById('homeLogo').getAttribute('src'),dateText:document.getElementById('homeDate').textContent,titleText:document.querySelector('.home-title-name').textContent,viewport:document.documentElement.clientWidth}});
   assert.ok(layout.src&&layout.logo.width>=28,stage+' school logo shown');
   assert.equal(layout.titleText,'Visites PFMP',stage+' large title');
   assert.match(layout.dateText,/^[A-ZÉ][a-zé]+ \d{1,2} [a-zéû]+$/,stage+' date line');
   assert.ok(layout.logo.right<=layout.school.left-6&&layout.logo.bottom<=layout.title.top&&layout.title.bottom<=layout.date.top+1,stage+' title rows do not overlap');
   assert.ok(Math.abs(layout.title.left-layout.date.left)<=1,stage+' title alignment');
   assert.ok(layout.school.right<=layout.viewport+1&&layout.title.right<=layout.viewport+1,stage+' title within viewport');
  }
  async function checkHomeButton(stage){
   // V0.78 : bouton « Nouvelle fiche » sobre : icône et libellé sur une ligne, pleine largeur, 50 px.
   const b=await page.evaluate(()=>{const e=document.getElementById('homeNew'),r=e.getBoundingClientRect(),t=e.querySelector('strong').getBoundingClientRect(),c=getComputedStyle(e);return {h:r.height,w:r.width,line:t.height,text:e.querySelector('strong').textContent,small:getComputedStyle(e.querySelector('small')).display,chev:getComputedStyle(e.querySelector('.home-create-chevron')).display,parent:e.parentElement.getBoundingClientRect().width}});
   assert.equal(b.text,'Nouvelle fiche',stage+' button label');assert.ok(b.h>=50&&b.line<=26,stage+' button single line '+JSON.stringify(b));assert.equal(b.small,'none');assert.equal(b.chev,'none');assert.ok(b.w>=b.parent-1,stage+' button full width');
  }
  async function checkHomeSpace(stage){
   // V0.86 : l'accueil occupe la hauteur de l'écran sans toucher au haut (maquette validée) : écarts réguliers entre blocs, pied de page ancré en bas.
   const m=await page.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),btn=r('#homeNew'),sum=r('.home-session-summary'),act=r('.home-activity'),lib=r('.home-library-section'),foot=r('.home-privacy-actions'),date=r('#homeDate');return {btnFont:parseFloat(getComputedStyle(document.querySelector('#homeNew strong')).fontSize),btnH:btn.height,gaps:[sum.top-btn.bottom,act.top-sum.bottom,lib.top-act.bottom],topGap:btn.top-date.bottom,footerFree:innerHeight-foot.bottom,scrolls:document.documentElement.scrollHeight>innerHeight+1,vh:innerHeight}});
   assert.ok(m.gaps.every(g=>g>=22),stage+' écarts entre blocs au moins 22 px '+JSON.stringify(m));
   assert.ok(Math.abs(m.gaps[1]-m.gaps[2])<=1.5,stage+' écarts réguliers '+JSON.stringify(m));
   assert.ok(Math.abs(m.gaps[0]-m.topGap)<=1.5&&m.btnH>=50,stage+' écart égal entre la date et « Nouvelle fiche » puis entre « Nouvelle fiche » et « Cette session » '+JSON.stringify(m));
   assert.ok(m.btnFont>=20,stage+' libellé du bouton « Nouvelle fiche » agrandi (20 px) '+JSON.stringify(m));
   assert.ok(Math.abs(m.topGap-24)<=1,stage+' haut inchangé : bouton à 24 px sous la date '+JSON.stringify(m));
   if(!m.scrolls){assert.ok(m.footerFree<=44,stage+' pied de page ancré en bas '+JSON.stringify(m));if(m.vh>=800)assert.ok(m.gaps.slice(1).every(g=>g>=40),stage+' écarts agrandis sur grand écran '+JSON.stringify(m))}
  }
  async function checkPanelWidth(id){
   const layout=await q(id).evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
   assert.ok(layout.scroll<=layout.width+2,id+' horizontal overflow '+JSON.stringify(layout));
  }
  async function checkDialogHeader(id){
   await assertVisible(q(id));
   const layout=await q(id).locator('.dialoghead').evaluate(el=>{
    const title=el.querySelector('h2'),button=el.querySelector('button:not([hidden])'),r=title.getBoundingClientRect(),b=button.getBoundingClientRect(),p=el.getBoundingClientRect();
    const icon=button.querySelector('svg');
    return {display:getComputedStyle(el).display,titleRight:r.right,titleLeft:r.left,buttonLeft:b.left,buttonRight:b.right,buttonWidth:b.width,buttonHeight:b.height,parentLeft:p.left,parentRight:p.right,icon:!!icon,hiddenIcon:icon?.getAttribute('aria-hidden'),name:button.getAttribute('aria-label')};
   });
   assert.equal(layout.display,'grid',id+' consistent header');
   assert.ok((layout.titleRight<=layout.buttonLeft+1||layout.buttonRight<=layout.titleLeft+1)&&layout.titleLeft>=layout.parentLeft-1&&layout.buttonRight<=layout.parentRight+1,id+' title and action do not overlap');
   assert.ok(layout.buttonWidth>=44&&layout.buttonHeight>=44,id+' close touch target');
   assert.ok(layout.icon&&layout.hiddenIcon==='true'&&layout.name,id+' accessible close icon');
   await checkPanelWidth(id);
  }
  async function checkQuickGroups(){
   const layout=await q('quickForm').evaluate(form=>{
    const groups=[...form.querySelectorAll('.quick-group')];
    const rects=groups.map(g=>{const r=g.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}});
    return {rects,labels:groups.map(g=>g.querySelector('h3').textContent),student:groups[0].contains(document.getElementById('quickStudentPicker')),date:groups[1].contains(document.getElementById('quickDate'))};
   });
   assert.deepEqual(layout.labels,['Élève','Visite']);
   assert.ok(layout.student&&layout.date,'fields grouped without changing native controls');
   const [identity,visit]=layout.rects;
   assert.ok(identity.bottom<=visit.top+1&&Math.abs(identity.left-visit.left)<=1,'quick groups stacked and aligned');
   await checkPanelWidth('quickStart');await checkDialogHeader('quickStart');
   await checkQuickActionFlow();
  }
  async function checkQuickActionFlow(){
   const geometry=await q('quickForm').evaluate(form=>{
    const bar=form.querySelector('.quick-action-bar'),last=form.querySelector('.quick-visit-group');
    return {position:getComputedStyle(bar).position,barTop:bar.getBoundingClientRect().top,lastBottom:last.getBoundingClientRect().bottom};
   });
   assert.equal(geometry.position,'static','action bar never overlays input fields');
   assert.ok(geometry.barTop>=geometry.lastBottom-1,'action follows all fields');
  }
  async function checkReviewPhase(title,primary){
   await assertVisible(q('reviewDialog'));await checkText('reviewPhaseTitle',title instanceof RegExp?title:new RegExp('^'+title+'$'));
   assert.deepEqual(await q('reviewPrimary').locator('button:visible').evaluateAll(nodes=>nodes.map(b=>b.id)),[primary],'one primary action');
   assert.ok(await q('reviewSecondary').locator('button:visible').count()<=1,'at most one discreet secondary action');
   assert.equal(await q('reviewDialog').locator('button.primary:visible').count(),1,'one prominent action');
   await checkPanelWidth('reviewDialog');await checkDialogHeader('reviewDialog');
   const actionOrder=await q('reviewDialog').evaluate(el=>{const list=el.querySelector('#reviewList'),sigsList=el.querySelector('#reviewSigList'),action=el.querySelector('#reviewPrimary');return !!(list.compareDocumentPosition(sigsList)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(sigsList.compareDocumentPosition(action)&Node.DOCUMENT_POSITION_FOLLOWING)});
   assert.ok(actionOrder,'content, then signatures, then the action bar');
   assert.equal(await q('reviewList').locator('.reviewrow').count(),7,'seven content rubrics');assert.equal(await q('reviewSigList').locator('.reviewrow').count(),3,'three signatories');
  }
  async function reviewSecondaryAction(id){
   await click(id);
  }
  async function interruptAndResume(sensitiveId){
   await assertVisible(q(sensitiveId));
   // Simulated lifecycle event; real app switching is covered by physical acceptance tests.
   await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
   await assertVisible(q('privacyDialog'));
   assert.ok(await page.locator('html').evaluate(e=>e.classList.contains('privacy-paused')),'mask active');
   assert.equal(await q(sensitiveId).evaluate(e=>e.open),false,'sensitive window closed');
   assert.equal(await q('visitView').evaluate(e=>getComputedStyle(e).visibility),'hidden','underlying form masked');
   await click('privacyResume');await q('privacyDialog').waitFor({state:'hidden'});
   assert.ok(!(await page.locator('html').evaluate(e=>e.classList.contains('privacy-paused'))),'mask removed on explicit resume');
  }
  async function checkText(id,re){try{await page.waitForFunction(({id,source})=>new RegExp(source).test(document.getElementById(id).textContent),{id,source:re.source})}catch(err){throw Error('État inattendu '+id+' : '+JSON.stringify(await q(id).textContent())+' ; attendu '+re.source+' ; erreurs JS '+JSON.stringify(errors),{cause:err})}}
  async function confirmAction(action,accept){let observed=null;const handler=async dialog=>{observed={type:dialog.type(),message:dialog.message()};if(accept)await dialog.accept();else await dialog.dismiss()};page.once('dialog',handler);try{await action()}finally{page.off('dialog',handler)}assert.equal(observed?.type,'confirm','confirmation présentée');assert.match(observed.message,/effacera les signatures/,'avertissement explicite')}
  await page.goto(origin+'/',{waitUntil:'load'});
  // Clavier : ouverture au clavier, focus dans la boîte, Échap ferme et rend le focus au bouton d'origine.
  for(const [opener,dialog] of [['theme','appearanceDialog'],['openHomeMore','homeMoreDialog'],['homeRecords','records'],['homeNew','quickStart']]){
   await q(opener).focus();await page.keyboard.press('Enter');await assertVisible(q(dialog));
   assert.ok(await page.evaluate(id=>!!document.activeElement?.closest('#'+id),dialog),dialog+' : focus placé dans la boîte');
   await page.keyboard.press('Escape');await q(dialog).waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>document.activeElement?.id),opener,dialog+' : focus rendu à '+opener);
  }
  await assertVisible(q('homeNew'));await noHorizontalOverflow('home');await checkHomeTitle('home');await checkHomeButton('home');await checkHomeSpace('home');
  assert.equal(await q('homeView').locator('.privacy-notice').count(),0,'no home banner');
  assert.match(await q('homeView').locator('.home-demo-note').textContent(),/données fictives, effacées au rechargement/);
  assert.ok(await q('homeView').locator('.home-demo-note').isVisible(),'plain session note retained');
  const startup=await page.evaluate(()=>{
   const sheets=[...document.styleSheets].map(s=>({url:new URL(s.href).pathname,rules:s.cssRules.length}));
   const nav=performance.getEntriesByType('navigation')[0];
   const assets=performance.getEntriesByType('resource').filter(e=>/\.(js|css)$/.test(new URL(e.name).pathname));
   return {sheets,assets:assets.length,domReady:Math.round(nav.domContentLoadedEventEnd),load:Math.round(nav.loadEventEnd),rawResources:assets.reduce((sum,e)=>sum+e.decodedBodySize,0)};
  });
  assert.equal(startup.sheets.length,2,'two loaded stylesheets');
  assert.match(startup.sheets[0].url,/v060-base\.css$/);assert.match(startup.sheets[1].url,/v061-design\.css$/);
  // V0.64-V0.65 : feuilles allégées (sélecteurs morts, dont la carte de suivi retirée en V0.65, et déclarations toujours écrasées) ;
  // équivalence prouvée par tools/compare-styles.cjs (styles calculés identiques sur 75 états).
  // La feuille de design évolue à chaque retouche : on vérifie que le navigateur en accepte toutes les règles (aucune rejetée pour erreur de syntaxe).
  const designText=await fs.readFile(path.join(root,'v061-design.css'),'utf8');const designParse=await page.evaluate(text=>{const st=document.createElement('style');st.textContent=text;document.head.append(st);const n=st.sheet.cssRules.length;st.remove();return {served:document.styleSheets[1].cssRules.length,parsed:n,blocks:(text.match(/\{/g)||[]).length}},designText);
  assert.ok(designParse.served===designParse.parsed&&designParse.served>300,'feuille de design entièrement chargée '+JSON.stringify(designParse));
  assert.equal(startup.sheets[0].rules,EXPECTED_BASE_RULES,'base allégée : nombre de règles vérifié (styles calculés identiques, lot V0.61)');
  await capture('01-accueil');
  assert.ok(startup.sheets.every(s=>s.rules>0),'styles parsed');
  console.log('MEASURE '+engineName+' '+width+'×'+height+' local cold load '+JSON.stringify(startup));
  // V1.0-B : les compteurs suivent les visites (À planifier, Prévues, Faites) et non plus les fiches de la session.
  await checkText('homeToPlanNumber',/^0$/);await checkText('homePlannedNumber',/^0$/);await checkText('homeDoneNumber',/^0$/);await checkText('homeEmptyTitle',/^Aucune classe suivie$/);
  for(const id of ['homeNew','homeToPlan','homePlanned','homeDoneVisits','homeChoose']){
   const rect=await q(id).boundingBox();assert.ok(rect&&rect.height>=44&&rect.width>=44,id+' touch target');
  }
  await click('theme');await checkDialogHeader('appearanceDialog');await audit('a1-apparence');await page.locator('[data-appearance="dark"]').click();await page.locator('[data-reading="large"]').click();await checkDialogHeader('appearanceDialog');await click('closeAppearance');
  assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('dark')&&e.classList.contains('reading-large')));
  await noHorizontalOverflow('home dark and large text');await checkHomeTitle('home dark and large text');await checkHomeButton('home dark and large text');
  const largeStats=await page.locator('.home-session-stat').evaluateAll(nodes=>nodes.map(el=>{const b=el.getBoundingClientRect(),label=el.querySelector('span'),range=document.createRange();range.selectNodeContents(label);return {x:b.x,y:b.y,h:b.height,lines:range.getClientRects().length,scroll:label.scrollWidth,client:label.clientWidth}}));
  assert.ok(largeStats.every((r,i)=>r.lines===1&&r.scroll<=r.client+1&&(!i||r.y>=largeStats[i-1].y+largeStats[i-1].h-1)),'large-text session counters are stacked without split labels');
  await capture('02-accueil-sombre-lecture-agrandie');
  await click('theme');await page.locator('[data-appearance="light"]').click();await page.locator('[data-reading="normal"]').click();await click('closeAppearance');
  await page.setViewportSize({width:1024,height:768});await checkHomeTitle('wide screen');await noHorizontalOverflow('wide screen');
  await page.setViewportSize({width,height});await checkHomeTitle('restored mobile');
  await click('homeRecords');await assertVisible(q('records'));await checkText('recordResultCount',/^0 fiche$/);await checkDialogHeader('records');await audit('a2-mes-fiches');
  await assertVisible(q('recordCreate'));await click('recordCreate');await assertVisible(q('quickStart'));assert.ok(await q('quickForm').getByText('Données fictives uniquement. N’utilisez aucun dossier réel.',{exact:true}).isVisible());await click('quickClose');
  await click('homeNew');await assertVisible(q('quickStart'));assert.ok(await q('quickSubmit').isDisabled());
  await checkQuickGroups();await capture('03-nouvelle-fiche');
  // V0.83 : pas d’anneau bleu après un toucher (liste, date, retour du focus à la fermeture) ; l’anneau reste pour la navigation au clavier (Tab).
  const ring=id=>page.evaluate(id=>{const e=document.getElementById(id),s=getComputedStyle(e);return document.activeElement===e&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0},id);
  await q('quickLevel').tap();assert.equal(await ring('quickLevel'),false,'aucun anneau bleu après un toucher sur Formation');
  await q('quickPeriodStart').tap();assert.equal(await ring('quickPeriodStart'),false,'aucun anneau bleu après un toucher sur une date');
  {const seen=[];let shown=false;for(let i=0;i<12&&!shown;i++){await page.keyboard.press('Tab');const st=await page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return {id:e.id||e.tagName,kbd:document.documentElement.classList.contains('kbd-nav'),fv:e.matches(':focus-visible'),ring:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0}});seen.push(st.id+(st.fv?'+':'')+(st.ring?'*':''));assert.ok(st.kbd,'classe kbd-nav posée par Tab');assert.ok(!st.fv||st.ring,'anneau visible au clavier sur '+st.id);shown=st.fv&&st.ring}
   assert.ok(shown,'anneau de focus conservé au clavier (Tab) : '+seen.join(' '))}
  await q('quickLevel').tap();assert.equal(await ring('quickLevel'),false,'anneau retiré dès le toucher suivant');
  await q('quickClose').tap();await page.waitForTimeout(150);assert.equal(await ring('homeNew'),false,'aucun anneau sur « Nouvelle fiche » quand la feuille se ferme après un toucher');
  await click('homeNew');await assertVisible(q('quickStart'));
  // V0.85 : libellés sur une seule ligne (320 px compris) et textes trop longs terminés par « … » plutôt que coupés.
  const lineCount=sel=>page.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length).map(e=>{const r=document.createRange();r.selectNodeContents(e);const t=[...r.getClientRects()].filter(x=>x.width>1&&x.height>1).map(x=>Math.round(x.top)).sort((a,b)=>a-b);return {t:e.textContent.trim(),n:t.filter((y,i)=>i===0||y-t[i-1]>4).length}}),sel);
  const quickLabels=await lineCount('#quickForm .quick-group>.field:not([hidden])>span');assert.ok(quickLabels.length>=5&&quickLabels.every(l=>l.n===1),'Nouvelle fiche : libellés sur une ligne '+JSON.stringify(quickLabels));
  assert.ok(await page.evaluate(()=>['quickLevel','quickClass','quickStudentPicker'].every(id=>getComputedStyle(document.getElementById(id)).textOverflow==='ellipsis')),'Nouvelle fiche : choix trop longs terminés par « … »');
  await checkText('quickReadyStatus',/Choisissez une formation|Renseignez la classe|Choisissez un élève/);
  // V0.77 : dates en français quel que soit le réglage du navigateur (le moteur de test est en anglais).
  for(const id of ['quickDate','quickPeriodStart']){const info=await q(id).evaluate(e=>({cls:e.classList.contains('has-date-fr'),bg:decodeURIComponent(e.style.backgroundImage||''),color:getComputedStyle(e).color}));assert.ok(info.cls,id+' French date layer');assert.match(info.bg,id==='quickDate'?/>\d{1,2} (janv\.|févr\.|mars|avr\.|mai|juin|juil\.|août|sept\.|oct\.|nov\.|déc\.) \d{4}</:/>(jj\/mm\/aaaa|\d{1,2} \S+ \d{4})</,id+' French date text');assert.match(info.color,/rgba\(0, 0, 0, 0\)|transparent/,id+' native text hidden')}
  assert.ok(await page.getByRole('dialog',{name:'Nouvelle fiche',exact:true}).isVisible());
  assert.equal(await q('quickSubmit').getAttribute('aria-describedby'),'quickReadyStatus quickError');
  await click('quickClassConfig');await assertVisible(q('rosterClassChooser'));await audit('a3-mes-classes');
  assert.deepEqual((await lineCount('#rosterClearClasses')).map(l=>l.n),[1],'Mes classes : « Tout décocher » sur une ligne');
  await page.getByLabel('1C-MAC',{exact:true}).check();
  await click('rosterApplyClasses');await assertVisible(q('quickStart'));
  assert.equal(await q('quickMine').getAttribute('aria-pressed'),'true');
  await checkText('quickReadyStatus',/Choisissez un élève/);
  await q('quickSearchPanel').locator('summary').click();
  await q('quickSearch').fill('02 eleve');
  const results=q('quickSearchResults').locator('button');
  await assertVisible(results.first());assert.equal(await results.count(),1);
  await results.first().click();
  assert.match(await q('quickStudentPicker').inputValue(),/FICTIF 02/);
  await q('quickDate').fill('2026-12-17');
  // V0.62 : dates du stage par calendrier ; une fin antérieure au début bloque la création.
  await q('quickPeriodStart').fill('2026-12-07');await q('quickPeriodEnd').fill('2026-12-01');
  await checkText('quickReadyStatus',/La fin du stage doit suivre son début/);assert.ok(await q('quickSubmit').isDisabled(),'invalid period blocks creation');
  await q('quickPeriodEnd').fill('2026-12-18');
  await checkText('quickReadyStatus',/^Prête à créer$/);
  assert.ok(await q('quickSubmit').isEnabled());await checkQuickActionFlow();
  await q('quickDate').scrollIntoViewIfNeeded();
  const quickPills=await page.evaluate(()=>['quickPeriodStart','quickPeriodEnd','quickDate'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),row=e.closest('.field').getBoundingClientRect();const v=getComputedStyle(e,'::-webkit-date-and-time-value');return {w:r.width,h:r.height,align:getComputedStyle(e).textAlign,last:getComputedStyle(e).textAlignLast,value:v.textAlign,mid:Math.abs((r.top+r.bottom)/2-(row.top+row.bottom)/2),right:row.right-r.right}}));
  assert.ok(quickPills.every(p=>p.w<=140&&p.h>=34&&p.align==='center'&&/^(center|auto|start)$/.test(p.last)&&p.last!=='right'&&/^(center|-webkit-center|)$/.test(p.value)&&p.mid<=1&&p.right>=0),'Nouvelle fiche: compact centred date pills '+JSON.stringify(quickPills));
  const reachable=await q('quickDate').evaluate(el=>{const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return at===el||el.contains(at)});
  assert.ok(reachable,'date field remains reachable without action overlay');
  await q('quickSubmit').scrollIntoViewIfNeeded();await capture('03b-fiche-prete-a-creer');
  await click('quickSubmit');
  await assertVisible(q('visitView'));assert.equal(await q('modeOverview').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#sections > .section[open]').count(),0);
  await checkText('studentTitle',/FICTIF 02/);await noHorizontalOverflow('visit');
  assert.deepEqual(await page.evaluate(()=>[d.periodStart,d.periodEnd,d.period]),['2026-12-07','2026-12-18','Du 07/12/2026 au 18/12/2026'],'internship dates stored with the fiche');
  const footerActions=await q('visitActions').locator('button:visible').evaluateAll(nodes=>nodes.map(b=>b.id));
  assert.deepEqual(footerActions,['myRecords','reviewVisit'],'only relevant visit actions visible');
  assert.ok(!(await q('settingsBtn').isVisible()),'settings kept out of visit header');
  assert.ok(await q('concealVisit').isVisible(),'privacy control remains visible');
  for(const id of footerActions){const rect=await q(id).boundingBox();assert.ok(rect&&rect.height>=44&&rect.width>=44,id+' touch target')}
  // V0.61b : anneau d'avancement à gauche, identité et statut alignés à sa droite (pas de bandeau).
  const introLayout=await q('visitView').locator('.intro').evaluate(el=>{const ring=el.querySelector('#visitRing').getBoundingClientRect(),title=el.querySelector(':scope>div').getBoundingClientRect(),status=el.querySelector('.status').getBoundingClientRect();return {display:getComputedStyle(el).display,ringRight:ring.right,ringWidth:ring.width,titleBottom:title.bottom,statusTop:status.top,titleLeft:title.left,statusLeft:status.left,pct:getComputedStyle(el.querySelector('#visitRing')).getPropertyValue('--p').trim()}});
  assert.equal(introLayout.display,'grid');assert.ok(introLayout.ringWidth>=80&&introLayout.ringRight<=introLayout.titleLeft-8,'progress ring beside identity');
  assert.ok(introLayout.titleBottom<=introLayout.statusTop+1&&Math.abs(introLayout.titleLeft-introLayout.statusLeft)<=1,'visit identity and status vertically aligned');
  assert.equal(introLayout.pct+' %',await q('progressText').textContent(),'ring shows real progress');
  const band=await page.locator('header .headidentity').boundingBox();
  assert.ok(band.width<=1&&band.height<=1&&!(await page.locator('header .progressrow').isVisible()),'no header band in overview (title kept for screen readers)');
  const identity=page.locator('#sections > .section[data-index="0"]');
  // V0.65 : plus de carte « À compléter / Prochaine rubrique » ; l'anneau et la liste suffisent.
  assert.equal(await page.locator('#visitDashboard').count(),0,'no dashboard card');await assertVisible(q('visitRing'));await capture('04-vue-ensemble');
  await identity.locator('summary').click();assert.ok(await identity.evaluate(e=>e.open),'rubric opens without switching mode');
  // V0.67 : aucun champ de date ne déborde de sa case ni de la fiche (défaut constaté sur Safari iOS).
  const dateBoxes=await page.evaluate(()=>[...document.querySelectorAll('#sections input[type=date]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect(),box=(e.closest('.period-dates label')||e.closest('.field')).getBoundingClientRect(),sec=e.closest('.section').getBoundingClientRect();return {f:e.dataset.field,right:r.right,boxRight:box.right,secRight:sec.right,left:r.left,boxLeft:box.left,align:getComputedStyle(e).textAlign}}));
  assert.ok(dateBoxes.length>=3,'date fields shown in Identification');
  for(const d of dateBoxes)assert.ok(d.right<=d.boxRight+1&&d.right<=d.secRight+1&&d.left>=d.boxLeft-1&&/^(left|start|center)$/.test(d.align),'date field '+d.f+' fits its box '+JSON.stringify(d));
  await identity.locator('[data-field="company"]').fill('Entreprise fictive Alpha');
  const statusMutations=await page.evaluate(()=>{
   const elements=['status','storageMessage'].map(id=>document.getElementById(id));
   const observer=new MutationObserver(()=>{});
   for(const el of elements)observer.observe(el,{childList:true,characterData:true,subtree:true});
   showStorageState();showStorageState();
   const n=observer.takeRecords().length;observer.disconnect();return n;
  });
  assert.equal(statusMutations,0,'unchanged status not reannounced');
  await click('modeGuide');await assertVisible(q('guideTitle'));await audit('a4-guide');await click('openSectionJump');await assertVisible(q('sectionJumpDialog'));await audit('a9-rubriques');await click('closeSectionJump');await q('sectionJumpDialog').waitFor({state:'hidden'});assert.ok(!(await q('visitRing').isVisible()),'progress ring hidden in guide');
  assert.equal(await q('backHome').getAttribute('aria-label'),'Revenir à la fiche','back returns to the record in guide');await click('backHome');assert.equal(await q('modeOverview').getAttribute('aria-pressed'),'true');assert.equal(await q('backHome').getAttribute('aria-label'),'Accueil');await assertVisible(q('visitRing'));
  assert.equal(await identity.locator('[data-field="company"]').inputValue(),'Entreprise fictive Alpha');
  // V0.68c : en vue d'ensemble, l'identification dépliée reprend le design du parcours guidé (maquette de référence).
  assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#sections .section[data-index="0"] .identity-heading')].map(e=>e.textContent)),['Élève','Stage','Visite'],'overview identification groups');
  {const idLabels=await lineCount('#sections .section[data-index="0"] .field>span:first-child,#sections .section[data-index="0"] .period-dates>label>span');assert.ok(idLabels.length>=6&&idLabels.every(l=>l.n===1),'Identification : libellés sur une ligne '+JSON.stringify(idLabels));
   assert.ok(idLabels.some(l=>l.t==='Début du stage')&&idLabels.some(l=>l.t==='Fin du stage'),'Identification : « du stage » conservé pour les lecteurs d’écran');}
  assert.equal(await page.evaluate(()=>document.querySelector('#visitJobPicker option').textContent),'Choisir','short job placeholder');
  const ratingInfo=await page.evaluate(()=>{const i=cfg.findIndex(s=>s.ratings?.length);return {i,k:cfg[i].ratings[0][0],pos:steps().findIndex(s=>s.i===i)}});
  await page.locator('#sections > .section[data-index="'+ratingInfo.i+'"] > summary').click();
  const rating=page.locator('.criterion').filter({has:page.locator('input[data-choice="'+ratingInfo.k+'"]')});
  const choices=rating.locator('.rating label');assert.equal(await choices.count(),5);
  async function checkRatingLayout(single){
   const rows=await choices.evaluateAll(labels=>labels.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),mark=getComputedStyle(e,'::after');return {x:r.x,y:r.y,w:r.width,h:r.height,scroll:e.scrollWidth,client:e.clientWidth,font:s.fontSize,mark:mark.width,selected:e.querySelector('input').checked,border:mark.borderTopWidth}}));
   assert.ok(rows.every(r=>r.h>=44&&r.w>=44&&r.scroll<=r.client+2&&parseFloat(r.mark)>=16),'readable rating targets and selection indicators');
   if(single)assert.ok(rows.slice(1).every((r,i)=>r.y>=rows[i].y+rows[i].h-1&&Math.abs(r.x-rows[0].x)<=1),'single column');
   else {assert.ok(Math.abs(rows[0].y-rows[1].y)<=1&&rows[1].x>rows[0].x,'two columns');assert.ok(rows[4].w>rows[0].w&&rows[4].y>=rows[3].y+rows[3].h-1,'neutral response full width');}
   return rows;
  }
  await checkRatingLayout(true);
  const before=await page.evaluate(()=>activeProgress().n);
  await choices.nth(4).click();assert.ok(await choices.nth(4).locator('input').isChecked());
  assert.equal(await page.evaluate(k=>d[k],ratingInfo.k),'Non observé');
  assert.equal(await page.evaluate(()=>activeProgress().n),before+1,'non observed is a valid response');
  await choices.nth(1).click();assert.ok(await choices.nth(1).locator('input').isChecked());
  await page.evaluate(()=>generate());await assertVisible(q('draftDialog'));await audit('a10-proposition');await page.keyboard.press('Escape');await q('draftDialog').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>activeProgress().n),before+1,'replacing a choice does not double-count');
  assert.equal((await checkRatingLayout(true)).filter(r=>r.selected).length,1,'single explicit selected answer');assert.equal(await page.evaluate(k=>[...document.querySelectorAll('input[data-choice="'+k+'"]')].filter(i=>i.checked&&getComputedStyle(i.closest('label'),'::after').borderLeftWidth!=='0px').length,ratingInfo.k),1,'check mark on the selected answer only');
  await page.evaluate(pos=>setMode('guide',pos),ratingInfo.pos);
  await checkText('guideAnswerStatus',/^Renseigné$/);
  assert.equal(await q('guideAnswerStatus').getAttribute('data-complete'),'true');
  const initialPosition=await q('guideDetail').textContent();
  const initialCompleted=await page.evaluate(()=>activeProgress().n);
  await click('guideNext');await checkText('guideAnswerStatus',/^À renseigner$/);
  assert.equal(await q('guideAnswerStatus').getAttribute('data-complete'),'false');
  assert.notEqual(await q('guideDetail').textContent(),initialPosition,'position advances independently');
  assert.equal(await page.evaluate(()=>activeProgress().n),initialCompleted,'moving does not complete a criterion');
  const skippedPosition=await q('guideDetail').textContent();
  await checkText('guideNext',/^Passer$/);await click('guideNext');
  assert.notEqual(await q('guideDetail').textContent(),skippedPosition,'unanswered criterion can be skipped');
  assert.equal(await page.evaluate(()=>activeProgress().n),initialCompleted,'skip does not change completion');
  await click('guidePrev');await checkText('guideAnswerStatus',/^À renseigner$/);
  assert.equal(await q('guideDetail').textContent(),skippedPosition,'return to unanswered criterion');
  await page.evaluate(pos=>setMode('guide',pos),ratingInfo.pos);
  await checkText('guideAnswerStatus',/^Renseigné$/);
  assert.equal(await q('guideDetail').textContent(),initialPosition,'return to answered criterion');
  await checkRatingLayout(true);await capture('05-evaluation');
  await choices.nth(4).click();assert.ok(await choices.nth(4).locator('input').isChecked());
  await click('openGuideOptions');await click('guideAppearance');await page.locator('[data-reading="large"]').click();await click('closeAppearance');
  const large=await checkRatingLayout(true);assert.ok(large.every(r=>parseFloat(r.font)>=18),'large reading mode maintained when selected');
  await click('openGuideOptions');await click('guideAppearance');await page.locator('[data-reading="normal"]').click();await click('closeAppearance');
  // V0.68 : enchaînement automatique après une première réponse, bilan de fin de rubrique, correction sans saut.
  const flow=await page.evaluate(i=>{const s=steps(),last=s.reduce((a,x,j)=>x.i===i&&x.k?j:a,-1);return {last,k:s[last].k,n:cfg[i].ratings.length}},ratingInfo.i);
  assert.equal(await page.evaluate(k=>d[k]||'',flow.k),'','last criterion of the rubric still empty');
  await page.evaluate(pos=>setMode('guide',pos),flow.last);
  await page.locator('.guide-criterion .rating label').first().click();
  await page.waitForFunction(()=>document.body.classList.contains('rubric-summary'),null,{timeout:5000});
  await assertVisible(q('guideSummary'));await checkText('guideNext',/^Continuer : Savoir-faire$/);assert.ok(!(await q('guidePrev').isVisible()),'summary shows a single action');
  assert.equal(await page.locator('#guideSummary .summary-row').count(),flow.n,'one summary row per criterion');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'guideSummaryTitle','focus on the summary title');
  await capture('05b-bilan-rubrique');
  await page.locator('#guideSummary .summary-row').last().click();assert.ok(!(await page.evaluate(()=>document.body.classList.contains('rubric-summary'))),'a summary row leaves the summary');
  assert.equal(await page.evaluate(()=>guidePos),flow.last,'a summary row opens its criterion');
  await click('guideNext');await page.waitForFunction(()=>document.body.classList.contains('rubric-summary'));
  await click('guideNext');assert.equal(await page.evaluate(()=>guidePos),flow.last+1,'continue opens the next rubric');
  assert.ok(!(await page.evaluate(()=>document.body.classList.contains('rubric-summary'))),'summary closed after continue');
  // V0.90 : titres entiers et lignes homogènes dans Options de la visite et Aller à une rubrique.
  for(const large of [false,true]){const had=await page.evaluate(v=>{const h=document.body.classList.contains('reading-large');document.body.classList.toggle('reading-large',v);return h},large);
   for(const [open,id] of [['openGuideOptions','guideOptions'],['openSectionJump','sectionJumpDialog']]){await click(open);
    const v=await page.evaluate(id=>{const dl=document.getElementById(id),h=dl.querySelector('h2');return{cut:h.scrollWidth-h.clientWidth,sizes:[...new Set([...dl.querySelectorAll('button strong')].filter(e=>e.offsetParent).map(e=>getComputedStyle(e).fontSize))]}},id);
    assert.ok(v.cut<=0&&v.sizes.length===1,id+' title and rows '+(large?'large ':'')+JSON.stringify(v));await page.keyboard.press('Escape');await page.waitForTimeout(60)}
   await page.evaluate(v=>document.body.classList.toggle('reading-large',v),had)}
  await page.evaluate(pos=>setMode('guide',pos),flow.last);await page.locator('.guide-criterion .rating label').nth(1).click();await page.waitForTimeout(700);
  assert.equal(await page.evaluate(()=>guidePos),flow.last,'changing an existing answer does not move on');
  assert.equal(await page.evaluate(()=>document.querySelectorAll('#guideSegments span').length),8,'one segment per rubric');
  await page.evaluate(()=>setMode('guide',0));
  const pills=await page.evaluate(()=>[...document.querySelectorAll('#sections .guide-current input[type=date]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect(),row=(e.closest('.period-dates>label')||e.closest('.field')).getBoundingClientRect();const v=getComputedStyle(e,'::-webkit-date-and-time-value');return {w:r.width,h:r.height,align:getComputedStyle(e).textAlign,last:getComputedStyle(e).textAlignLast,value:v.textAlign,mid:Math.abs((r.top+r.bottom)/2-(row.top+row.bottom)/2),right:row.right-r.right}}));
  assert.equal(pills.length,3,'three date pills in guided identification');
  assert.ok(pills.every(p=>p.w<=140&&p.h>=34&&p.align==='center'&&p.last==='center'&&/^(center|-webkit-center|)$/.test(p.value)&&p.mid<=1&&p.right>=0),'compact centred date pills '+JSON.stringify(pills));
  await click('openGuideOptions');await checkDialogHeader('guideOptions');await audit('a6-options-visite');await click('guideOverview');await assertVisible(q('visitRing'));
  assert.equal(await page.evaluate(k=>d[k],ratingInfo.k),'Non observé','choice retained when changing modes');
  console.log('PASS '+width+'×'+height+' : réponses, indicateurs, progression et lecture agrandie');
  await click('reviewVisit');await assertVisible(q('reviewDialog'));
  await checkReviewPhase(/^\d+ éléments? à compléter$/,'reviewMissing');assert.match(await q('reviewMissing').textContent(),/^Compléter : /);await capture('06-relecture');
  // V0.69 : feuille Signatures depuis la vérification.
  await q('reviewSigList').locator('.reviewrow').first().click();await assertVisible(q('signSheet'));await checkDialogHeader('signSheet');await audit('a11-signatures');
  for(const role of ['Tuteur / employeur','Enseignant référent','Élève'])assert.ok(await q('signSheet').getByRole('button',{name:'Signer : '+role,exact:true}).isVisible(),'sheet signer '+role);
  await checkText('signSheetCount',/^Signataires · 0 sur 3$/);
  await click('closeSignSheet');await click('closeReview');await page.evaluate(()=>gotoSection(7));await assertVisible(page.locator('[data-sign="sigTutor"]'));
  assert.equal(await page.locator('#sections .sig-pad:visible').count(),0,'unsigned signature previews hidden');
  assert.equal(await page.locator('#sections [data-clear]:visible').count(),0,'no clear action for unsigned cards');
  assert.ok(await page.getByRole('button',{name:'Signer : Tuteur / employeur',exact:true}).isVisible());
  assert.ok(await page.getByRole('button',{name:'Signer : Enseignant référent',exact:true}).isVisible());
  assert.ok(await page.getByRole('button',{name:'Signer : Élève',exact:true}).isVisible());
  await page.locator('[data-sign="sigTutor"]').click();await assertVisible(q('signatureDialog'));
  assert.ok(await q('signatureSave').isDisabled());
  const canvas=q('signatureCanvas');await canvas.scrollIntoViewIfNeeded();
  const box=await canvas.boundingBox();assert.ok(box&&box.width>100&&box.height>50,'signature canvas');
  await page.mouse.move(box.x+box.width*.2,box.y+box.height*.4);await page.mouse.down();
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.65,{steps:6});await page.mouse.up();
  assert.ok(await q('signatureSave').isEnabled());
  const completedStroke=await canvas.evaluate(e=>e.toDataURL());
  // Rotation between strokes must not change the stored canvas pixels.
  await page.setViewportSize({width:height,height:width});
  await assertVisible(q('signatureDialog'));await checkPanelWidth('signatureDialog');
  assert.equal(await canvas.evaluate(e=>e.toDataURL()),completedStroke,'completed stroke survives landscape');
  assert.ok(await q('signatureSave').isEnabled(),'can validate after rotation');
  await canvas.scrollIntoViewIfNeeded();
  const landscape=await canvas.boundingBox();assert.ok(landscape&&landscape.width>100&&landscape.height>30,'landscape canvas reachable');
  await page.mouse.move(landscape.x+landscape.width*.25,landscape.y+landscape.height*.3);await page.mouse.down();
  await page.mouse.move(landscape.x+landscape.width*.55,landscape.y+landscape.height*.5,{steps:4});
  assert.ok(await q('signatureSave').isDisabled(),'cannot commit active stroke');
  // Simulate orientation change while the pointer is still down.
  await page.setViewportSize({width,height});
  await checkText('signatureStatus',/Tracé interrompu/);await page.mouse.up();
  await assertVisible(q('signatureDialog'));
  assert.equal(await canvas.evaluate(e=>e.toDataURL()),completedStroke,'rotation discards only unfinished stroke');
  assert.ok(await q('signatureSave').isEnabled(),'previous stroke remains valid');
  assert.ok(await page.locator('html').evaluate(e=>e.classList.contains('signature-locked')),'scroll lock retained');
  await capture('06b-signature-fictive');
  await click('signatureSave');
  console.log('PASS '+width+'×'+height+' : rotation simulée et préservation du tracé terminé');
  await checkText('state-sigTutor',/^Signée$/);
  assert.equal(await page.locator('#sigTutor').evaluate(e=>e.parentElement.hidden),false,'validated signature preview shown');
  assert.equal(await page.locator('[data-clear="sigTutor"]').evaluate(e=>e.hidden),false,'clear action available for signed card');
  assert.ok(await page.getByRole('button',{name:'Remplacer la signature : Tuteur / employeur',exact:true}).isVisible());
  await click('reviewVisit');await q('reviewSigList').locator('.reviewrow').first().click();await assertVisible(q('signSheet'));
  await checkText('signSheetCount',/^Signataires · 1 sur 3$/);assert.equal(await q('signSheet').locator('.sign-row.is-signed img.sign-preview').count(),1,'signed preview in sheet');assert.match(await q('signSheet').locator('.sign-row.is-signed .sign-sub').textContent(),/^Signé le /,'signature time shown');
  await click('closeSignSheet');await click('closeReview');
  // Interrupt a replacement: the committed signature must survive.
  const signatureBefore=await page.evaluate(()=>d.sigTutor);
  await page.locator('[data-sign="sigTutor"]').click();await assertVisible(q('signatureDialog'));
  const replacement=await canvas.boundingBox();assert.ok(replacement,'replacement canvas');
  await page.mouse.move(replacement.x+replacement.width*.2,replacement.y+replacement.height*.4);await page.mouse.down();
  await page.mouse.move(replacement.x+replacement.width*.7,replacement.y+replacement.height*.6,{steps:5});await page.mouse.up();
  assert.ok(await q('signatureSave').isEnabled());
  await interruptAndResume('signatureDialog');
  assert.equal(await page.evaluate(()=>d.sigTutor),signatureBefore,'previous validated signature preserved');
  // V0.72 : « Reprendre » rouvre la signature interrompue, vierge (le tracé non validé est abandonné).
  await assertVisible(q('signatureDialog'));
  assert.ok(await q('signatureSave').isDisabled(),'interrupted replacement stroke discarded');
  await click('signatureCancel');
  await checkText('state-sigTutor',/^Signée$/);
  assert.equal(await page.locator('#sigTutor').evaluate(e=>e.parentElement.hidden),false,'validated signature preview shown');
  assert.equal(await page.locator('[data-clear="sigTutor"]').evaluate(e=>e.hidden),false,'clear action available for signed card');
  if(!await identity.getAttribute('open')&&!(await identity.evaluate(e=>e.open)))await identity.locator('summary').click();
  const company=identity.locator('[data-field="company"]');
  await confirmAction(()=>company.fill('Entreprise fictive Refus'),false);
  assert.equal(await company.inputValue(),'Entreprise fictive Alpha','refusal preserves field');
  await checkText('state-sigTutor',/^Signée$/);
  assert.equal(await page.locator('#sigTutor').evaluate(e=>e.parentElement.hidden),false,'validated signature preview shown');
  assert.equal(await page.locator('[data-clear="sigTutor"]').evaluate(e=>e.hidden),false,'clear action available for signed card');
  await confirmAction(()=>company.fill('Entreprise fictive Beta'),true);
  assert.equal(await company.inputValue(),'Entreprise fictive Beta','accepted change retained');
  await checkText('state-sigTutor',/^Non signée$/);
  assert.equal(await page.locator('#sigTutor').evaluate(e=>e.parentElement.hidden),true,'invalidated preview hidden');
  assert.equal(await page.locator('[data-clear="sigTutor"]').evaluate(e=>e.hidden),true,'invalidated clear action hidden');
  console.log('PASS '+width+'×'+height+' : signature, refus et acceptation de la modification');
  await click('reviewVisit');await assertVisible(q('reviewDialog'));await reviewSecondaryAction('reviewPDF');await checkDialogHeader('finishDialog');await assertVisible(q('finishDownload'));
  await checkText('finishState',/^Document provisoire · \d+ signatures? · \d+ pages?$/);
  const pdfLinks=await q('finishLinks').locator('a').evaluateAll(nodes=>nodes.map(e=>e.id));
  assert.deepEqual(pdfLinks,['finishDownload','finishOpen'],'download is first action');
  await checkPanelWidth('finishDialog');
  // V0.68d : relecture en sous-page avec retour, puis retour au Document de visite après le masquage de confidentialité.
  await page.locator('#finishPreview > summary').click();await assertVisible(q('finishBack'));await checkText('finishTitle',/^Contenu de la fiche$/);assert.ok(!(await q('finishDownload').isVisible()),'review sub-page shows only the content');
  await click('finishBack');await checkText('finishTitle',/^Document de visite$/);await assertVisible(q('finishDownload'));assert.ok(!(await q('finishBack').isVisible()));
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await assertVisible(q('privacyDialog'));assert.ok(!(await page.evaluate(()=>document.getElementById('finishDialog').open)),'document closed while hidden');
  await click('privacyResume');await assertVisible(q('finishDownload'));await checkText('finishTitle',/^Document de visite$/);
  const downloaded=page.waitForEvent('download');await click('finishDownload');const download=await downloaded;
  assert.match(download.suggestedFilename(),/^visite-stage-demo-.*\.pdf$/);
  const file=await download.path();const bytes=await fs.readFile(file);
  assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');
  assert.ok(bytes.includes(Buffer.from('DÉMONSTRATION','latin1').toString('hex')),'demo warning');
  if(evidenceDir)await download.saveAs(path.join(evidenceDir,'07-fiche-provisoire-fictive.pdf'));
  const previousPdf=await q('finishDownload').getAttribute('href');
  await interruptAndResume('finishDialog');
  await assertVisible(q('finishDownload'));assert.notEqual(await q('finishDownload').getAttribute('href'),previousPdf,'document reopened with a freshly prepared PDF');await click('finishClose');
  assert.equal(await q('finishDownload').getAttribute('href'),null,'PDF download link removed');
  assert.equal(await q('finishOpen').getAttribute('href'),null,'PDF opening link removed');
  assert.equal(await q('finishPreviewContent').locator('h3').count(),0,'PDF preview cleared');
  await click('reviewVisit');await reviewSecondaryAction('reviewPDF');await assertVisible(q('finishDownload'));await click('finishClose');
  await click('concealVisit');await assertVisible(q('privacyDialog'));await audit('a7-confidentialite');
  assert.ok(await page.locator('html').evaluate(e=>e.classList.contains('privacy-paused')));
  await click('privacyResume');await q('privacyDialog').waitFor({state:'hidden'});
  await click('backHome');
  await click('openHomeMore');await checkDialogHeader('homeMoreDialog');await audit('a5-reglages');
  assert.ok(await q('moreSettings').isVisible(),'preferences visible');
  // V0.70 : les outils restent hors de l'accueil (un niveau plus bas), groupés dans Réglages selon la maquette validée.
  for(const id of ['openGrid','openFullBackup'])assert.ok(!(await q(id).evaluate(e=>!!e.closest('#homeView'))),id+' absent from home screen');
  for(const id of ['moreAppearance','openGrid','moreImport','openFullBackup'])assert.ok(await q(id).isVisible(),id+' accessible in Réglages');
  await click('openFullBackup');await assertVisible(q('fullBackupDialog'));await audit('a8-sauvegarde');
  await q('exportPassword').fill('Fictif-test-1234');await q('exportPasswordConfirm').fill('Fictif-test-1234');
  await interruptAndResume('fullBackupDialog');
  assert.equal(await q('exportPassword').inputValue(),'','password cleared');
  assert.equal(await q('exportPasswordConfirm').inputValue(),'','confirmation cleared');
  await click('openHomeMore');await click('openFullBackup');
  assert.equal(await q('exportPassword').inputValue(),'','no password reused');
  const password='Fictif-test-1234';
  await q('exportPassword').fill(password);await q('exportPasswordConfirm').fill('Different-test-1234');
  await click('fullExport');await checkText('fullBackupStatus',/ne correspondent pas/);
  assert.equal(await q('exportPassword').inputValue(),'','password cleared after rejection');
  await q('exportPassword').fill(password);await q('exportPasswordConfirm').fill(password);
  const backupEvent=page.waitForEvent('download');await click('fullExport');const backup=await backupEvent;
  assert.match(backup.suggestedFilename(),/^pfmp-demo-protege-.*\.json$/);
  const envelope=JSON.parse(await fs.readFile(await backup.path(),'utf8'));
  assert.equal(envelope.cipher,'AES-256-GCM');assert.equal(envelope.iterations,600000);
  assert.ok(!JSON.stringify(envelope).includes('Entreprise fictive Beta'),'no plaintext in backup');
  const roundTrip=await page.evaluate(async({envelope,password})=>{
   const decoded=await backupCrypto().decrypt(envelope,password);
   return {format:decoded.format,company:decoded.state.records[decoded.state.active].data.company};
  },{envelope,password});
  assert.deepEqual(roundTrip,{format:'mansart-2',company:'Entreprise fictive Beta'});
  assert.equal(await q('exportPasswordConfirm').inputValue(),'','password confirmation cleared after export');
  await click('closeFullBackup');
  // V0.70b : une feuille ouverte depuis Réglages y ramène.
  await assertVisible(q('homeMoreDialog'));await click('closeHomeMore');
  console.log('PASS '+width+'×'+height+' : interruptions et export chiffré vérifié');
  // Une fiche commencée sans visite fixée est une visite prévue ; elle ne passe jamais seule dans « Faites ».
  await checkText('homePlannedNumber',/^1$/);await checkText('homeDoneNumber',/^0$/);await checkText('homeSessionCount',/^1$/);
  await click('homeRecords');await assertVisible(q('records'));await page.locator('[data-record-scope="all"]').click();await page.locator('[data-record-status="complete"]').click();await checkText('recordResultCount',/^0 fiche$/);
  assert.equal(await page.locator('[data-record-status="complete"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-record-status="pending"]').click();await checkText('recordResultCount',/^1 fiche$/);
  assert.equal(await page.locator('[data-record-status="pending"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-record-scope="all"]').getAttribute('aria-pressed'),'true');
  await click('closeRecords');await click('homeRecords');await assertVisible(q('records'));
  await q('recordSearch').fill('beta fictif 02');await checkText('recordResultCount',/^1 fiche$/);
  const libraryRefresh=await page.evaluate(()=>{
   const select=document.getElementById('classFilter'),stats=document.getElementById('stats'),list=document.getElementById('recordList');
   const option=select.options[0],counter=stats.firstElementChild,observers=[select,stats,list].map(el=>{const o=new MutationObserver(()=>{});o.observe(el,{childList:true,subtree:true,characterData:true});return o});
   listRecords();
   const changes=observers.map(o=>{const n=o.takeRecords().length;o.disconnect();return n});
   return {changes,optionRetained:select.options[0]===option,counterRetained:stats.firstElementChild===counter};
  });
  assert.deepEqual(libraryRefresh.changes,[0,0,1],'stable filters and counters, one list replacement');
  assert.ok(libraryRefresh.optionRetained&&libraryRefresh.counterRetained,'unchanged nodes retained');
  await q('recordSearch').fill('aucun-resultat-fictif');await checkText('recordResultCount',/^0 fiche$/);
  await checkText('recordStatTotal',/^0$/);
  await q('recordSearch').fill('beta fictif 02');await checkText('recordResultCount',/^1 fiche$/);
  await checkText('recordStatTotal',/^1$/);await checkText('recordStatPending',/^1$/);
  console.log('PASS '+width+'×'+height+' : actualisation ciblée de la bibliothèque');
  await q('recordList').locator('[data-open]').click();await assertVisible(q('visitView'));
  await checkText('studentTitle',/FICTIF 02/);
  const probe='<span id="pfmp-probe">Fictif</span> & "test"';
  if(await q('modeOverview').getAttribute('aria-pressed')!=='true')await click('backHome');
  if(!(await identity.evaluate(e=>e.open)))await identity.locator('summary').click();
  assert.equal(await company.getAttribute('maxlength'),'160','text limit');
  assert.equal(await identity.locator('[data-field="student"]').getAttribute('maxlength'),'160','student limit');
  await company.fill(probe);
  const summarySection=page.locator('#sections > .section[data-index="6"]');
  if(!(await summarySection.evaluate(e=>e.open)))await summarySection.locator('summary').click();
  const summary=summarySection.locator('[data-field="summary"]');
  assert.equal(await summary.getAttribute('maxlength'),'50000','textarea limit');
  await summary.fill(probe);
  await click('backHome');await click('homeRecords');await assertVisible(q('records'));
  assert.ok((await q('recordList').textContent()).includes(probe),'literal text in record library');
  assert.equal(await page.locator('#pfmp-probe').count(),0,'no HTML element created');
  await q('recordList').locator('[data-open]').click();await assertVisible(q('visitView'));
  if(await q('modeOverview').getAttribute('aria-pressed')!=='true')await click('backHome');
  if(!(await identity.evaluate(e=>e.open)))await identity.locator('summary').click();
  assert.equal(await company.inputValue(),probe,'attribute round trip');
  if(!(await summarySection.evaluate(e=>e.open)))await summarySection.locator('summary').click();
  assert.equal(await summary.inputValue(),probe,'textarea round trip');
  assert.equal(await page.locator('#pfmp-probe').count(),0,'no HTML element after re-render');
  await click('reviewVisit');await assertVisible(q('reviewDialog'));
  await reviewSecondaryAction('reviewPDF');await assertVisible(q('finishDownload'));
  assert.ok((await q('finishPreviewContent').textContent()).includes(probe),'PDF preview renders plain text');
  assert.equal(await page.locator('#pfmp-probe').count(),0,'no HTML element in preview');
  await click('finishClose');
  const schema=await page.evaluate(()=>{
   const V=validateBackupCore(),valid={format:'mansart-2',state:structuredClone(db)};
   const record=x=>x.state.records[x.state.active].data;
   const checks=[['unknown field',x=>record(x).unknownField='fictif'],['invalid rating',x=>record(x).punct='Inconnu'],['invalid level',x=>record(x).level='unknown'],['invalid signature',x=>record(x).sigTutor='data:text/plain;base64,AAAA'],['oversized text',x=>record(x).summary='x'.repeat(50001)],['missing active',x=>x.state.active='absent'],['invalid theme',x=>x.state.theme='unknown'],['invalid group',x=>record(x).epi=['Inconnu']],['invalid identifier',x=>{x.state.records.constructor=x.state.records[x.state.active]}],['invalid date metadata',x=>x.state.records[x.state.active].updated='invalid']];
   V.state(valid);
   const failures=[];
   for(const [name,mutate] of checks){const x=structuredClone(valid);mutate(x);try{V.state(x);failures.push(name)}catch{}}
   const boundary=structuredClone(valid);record(boundary).summary='x'.repeat(50000);V.state(boundary);
   return {count:checks.length,failures};
  });
  assert.equal(schema.count,10);assert.deepEqual(schema.failures,[],'invalid backup states rejected');
  console.log('PASS '+width+'×'+height+' : texte littéral, limites de saisie et 10 états invalides rejetés');
  await click('backHome');await click('homeNew');await assertVisible(q('quickStart'));
  await q('quickStudentPicker').selectOption({label:'ÉLÈVE FICTIF 02'});
  await q('quickDate').fill('2026-12-17');await assertVisible(q('quickHistory'));
  await checkText('quickHistoryCount',/existe déjà/);
  const historyMutations=await page.evaluate(()=>{
   const el=document.getElementById('quickHistoryCount');
   const observer=new MutationObserver(()=>{});observer.observe(el,{childList:true,characterData:true,subtree:true});
   document.getElementById('quickDate').dispatchEvent(new Event('input',{bubbles:true}));
   const n=observer.takeRecords().length;observer.disconnect();return n;
  });
  assert.equal(historyMutations,0,'unchanged history not reannounced');
  await page.evaluate(()=>document.getElementById('quickError').textContent='Erreur de test périmée');
  await q('quickDate').fill('2026-12-18');
  assert.equal(await q('quickError').textContent(),'','old error cleared on correction');
  await q('quickDate').fill('2026-12-17');await checkText('quickHistoryCount',/existe déjà/);
  await click('quickPrevious');await assertVisible(q('visitView'));
  // Complete synthetic content via the same rendering path; no real signature created.
  await page.evaluate(()=>{for(const section of cfg.slice(0,-1)){for(const [k,,type,required] of section.fields||[])if(required&&!done(k))d[k]=type==='date'?'2026-12-17':'Texte fictif';for(const [k] of section.ratings||[])d[k]='Non observé';for(const [k,,opts,multi,required] of section.groups||[])if(required)d[k]=multi?[opts[0]]:opts[0]}d.company='Entreprise fictive Alpha';d.summary='Exemple fictif : l’élève respecte les consignes et progresse dans les tâches confiées.';for(const [k] of sigs)delete d[k];render();persist();setMode('overview')});
  await click('reviewVisit');await checkReviewPhase('Contenu complet','reviewSign');
  assert.ok(!(await q('reviewMissing').isVisible()),'completed content requires no correction');
  await click('closeReview');
  // Exercise the ready-state calculation with previously generated synthetic signature image.
  await page.evaluate(image=>{for(const [k] of sigs)d[k]=image;render();persist()},signatureBefore);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('visitView')).getPropertyValue('--p').trim()),'100','ring at 100 %');
  await click('reviewVisit');await checkReviewPhase('Fiche prête à finaliser','reviewPDF');
  await click('reviewPDF');await assertVisible(q('finishDownload'));assert.ok(!(await q('finishContext').textContent()).includes('pfmp-probe'),'clean final sample');await capture('08-document-final');
  if(evidenceDir){const event=page.waitForEvent('download');await click('finishDownload');const final=await event;const data=await fs.readFile(await final.path());assert.equal(data.subarray(0,8).toString(),'%PDF-1.4');assert.ok(data.includes(Buffer.from('DÉMONSTRATION','latin1').toString('hex')));await final.saveAs(path.join(evidenceDir,'09-fiche-complete-fictive.pdf'))}
  await click('finishClose');
  await click('backHome');await checkText('homeDoneNumber',/^0$/);await checkText('homeCompleteCount',/^1$/);
  // Fiche complète : la visite reste « Prévue » jusqu’à l’action de l’enseignant.
  await click('homePlanned');await assertVisible(q('visitsDialog'));await checkDialogHeader('visitsDialog');await audit('a17-visites-prevues');
  await page.locator('#visitsList .visit-row',{hasText:'Fiche complète'}).first().click();await assertVisible(q('visitSheet'));await checkDialogHeader('visitSheet');await audit('a18-visite-prevue');await click('seeDone');
  await page.locator('[data-visit-tab="done"]').click();await checkText('visitsList',/Fiche complète.*PDF disponible/s);await audit('a19-visites-faites');await click('closeVisits');await checkText('homeDoneNumber',/^1$/);
  console.log('PASS '+width+'×'+height+' : nouvel accueil, filtres directs, étapes de finalisation et thèmes');
  // Écrans secondaires hors parcours principal : ouverture réelle, audit, fermeture par Échap.
  const closeAll=async()=>{for(let i=0;i<4&&(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length));i++){await page.keyboard.press('Escape');await page.waitForTimeout(50)}assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog[open]').length),0,'dialogs closed with Escape')};
  for(const [opener,dialog,name] of [['moreSettings','settings','a11-preferences'],['openGrid','gridDialog','a13-grilles']]){
   await click('openHomeMore');
   await click(opener);await assertVisible(q(dialog));await audit(name);await closeAll();
  }
  await click('homeAllToPlan');await audit('a20-a-planifier');await click('openBilan');await assertVisible(q('bilanDialog'));await checkDialogHeader('bilanDialog');await audit('a12-bilan');await click('bilanMake');await assertVisible(q('bilanDownload'));await audit('a22-bilan-pret');await click('closeBilan');await page.locator('#visitsList .visit-fix').first().click();await assertVisible(q('visitFix'));await checkDialogHeader('visitFix');await page.locator('#fixStage summary').click();await audit('a21-fixer-visite');await closeAll();
  await click('homeClasses');await assertVisible(q('rosterDialog'));await click('rosterAll');await audit('a14-mes-classes');
  await page.locator('#rosterDialog .roster-row').first().click();await assertVisible(q('rosterStudent'));await audit('a15-fiche-eleve');await closeAll();
  await click('homeClasses');await click('openRosterImport');await assertVisible(q('rosterImport'));await audit('a16-ajout-eleve');await closeAll();
  console.log('PASS '+width+'×'+height+' : écrans secondaires ouverts et refermés au clavier');
  // Fiches commencées en mémoire : le navigateur doit avertir avant de les effacer (alerte non affichée par Safari iOS).
  let leaveWarning=null;page.once('dialog',async dialog=>{leaveWarning=dialog.type();await dialog.accept()});
  await page.reload({waitUntil:'load'});await assertVisible(q('homeNew'));
  assert.equal(leaveWarning,'beforeunload','avertissement avant d’effacer les fiches de la session');
  await click('homeRecords');await assertVisible(q('records'));await checkText('recordResultCount',/^0 fiche$/);
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0],'no persistent browser storage');
  assert.deepEqual(external,[],'no external page requests');
  assert.deepEqual(errors,[],'no uncaught browser errors');
  console.log('PASS '+engineName+' '+width+'×'+height+': creation, search, guide, signature, PDF, privacy, history, reload');
 }finally{await context.close()}
}
// V0.87 : iPad en paysage et ordinateur (accueil sur deux colonnes, bilan de rubrique à côté du sommaire, date en français dans la relecture).
async function wide(browser,origin,width,height){
 const context=await browser.newContext({locale:'fr-FR',timezoneId:'Europe/Paris',viewport:{width,height},reducedMotion:'reduce'});
 try{const page=await context.newPage(),errors=[],failures=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const check=(ok,label,detail)=>{if(!ok)failures.push(label+' '+JSON.stringify(detail))};
  await page.goto(origin+'/');await page.waitForSelector('#homeNew');
  const home=await page.evaluate(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return{l:Math.round(b.left),r:Math.round(b.right),w:Math.round(b.width)}};return{button:r('#homeNew'),session:r('.home-session-summary'),activity:r('.home-activity'),library:r('.home-library-section')}});
  check(Math.abs(home.session.w-home.button.w)<=2&&Math.abs(home.activity.w-home.button.w)<=2,'accueil : blocs de la colonne gauche à la largeur du bouton',home);
  check(home.library.l>=home.button.r&&home.library.w>=300,'accueil : Organisation en colonne à droite',home);
  await page.click('#homeNew');{const h=await page.locator('#quickSearchPanel>summary').evaluate(e=>e.getBoundingClientRect().height);check(h>=43.5,'« Rechercher un élève » : cible de 44 px',h)}await page.click('#quickClassConfig');await page.getByLabel('1C-MAC',{exact:true}).check();await page.click('#rosterApplyClasses');
  await page.locator('#quickSearchPanel summary').click();await page.fill('#quickSearch','02 eleve');await page.locator('#quickSearchResults button').first().click();
  await page.fill('#quickDate','2026-12-17');await page.click('#quickSubmit');await page.waitForSelector('#visitView:not([hidden])');
  await page.evaluate(()=>{setMode('guide');showRubricSummary(1)});
  const summary=await page.evaluate(()=>{const b=document.getElementById('guideSummary').getBoundingClientRect(),n=document.getElementById('workspaceNav'),nb=n.getBoundingClientRect();return{left:Math.round(b.left),width:Math.round(b.width),top:Math.round(b.top),navShown:!!n.offsetParent,navRight:Math.round(nb.right),navTop:Math.round(nb.top)}});
  check(summary.width>=500&&(!summary.navShown||(summary.left>=summary.navRight&&Math.abs(summary.top-summary.navTop)<=60)),'bilan de rubrique : colonne principale, à côté du sommaire',summary);
  await page.evaluate(()=>{setMode('overview');showReview()});await page.click('#reviewPDF');await page.waitForSelector('#finishPreview:not([hidden])',{state:'attached'});
  const text=await page.evaluate(()=>document.getElementById('finishPreviewContent').textContent);
  check(!/\d{4}-\d{2}-\d{2}/.test(text)&&/17 déc\. 2026/.test(text),'relecture : date de visite en français',(text.match(/Date de la visite.{0,14}/)||[''])[0]);
  // V0.90 : revue complète.
  for(let i=0;i<3;i++){await page.keyboard.press('Escape');await page.waitForTimeout(60)}
  const bar=await page.evaluate(()=>{const b=e=>{const r=document.querySelector(e).getBoundingClientRect();return[Math.round(r.left),Math.round(r.right)]};return{bar:b('#visitActions'),content:b('#visitView')}});
  check(Math.abs(bar.bar[0]-bar.content[0])<=2&&Math.abs(bar.bar[1]-bar.content[1])<=2,'barre du bas alignée sur le contenu',bar);
  const skipped=await page.evaluate(()=>{setMode('guide');showRubricSummary(1);const cur=[...document.getElementById('guideSegments').children].findIndex(e=>e.classList.contains('is-current'));return{text:document.getElementById('guideIndex').textContent,cur}});
  check(!/terminé/.test(skipped.text)&&/0\/8/.test(skipped.text)&&skipped.cur===1,'rubrique passée sans réponse : pas annoncée « terminé »',skipped);
  const finished=await page.evaluate(()=>{for(const [k] of cfg[1].ratings)d[k]='Satisfaisant';showRubricSummary(1);return document.getElementById('guideIndex').textContent});check(/· terminé$/.test(finished),'rubrique remplie : « terminé »',finished);
  await page.evaluate(()=>{setMode('guide',steps().findIndex(x=>x.k))});
  for(const [open,id] of [['openGuideOptions','guideOptions'],['openSectionJump','sectionJumpDialog']]){await page.click('#'+open);
   const head=await page.evaluate(id=>{const d=document.getElementById(id),r=d.getBoundingClientRect(),h=d.querySelector('h2').getBoundingClientRect(),b=d.querySelector('.dialoghead button').getBoundingClientRect(),row=[...d.querySelectorAll('button')].filter(x=>x.offsetParent&&!x.closest('.dialoghead'));return{centre:Math.abs(h.left+h.width/2-r.left-r.width/2),left:b.right<h.left+h.width/2,rows:row.length,small:row.filter(x=>x.getBoundingClientRect().height<44).length}},id);
   check(head.centre<=16&&head.left&&head.rows>4&&head.small===0,id+' : titre centré, « Fermer » à gauche, lignes de 44 px',head);await page.keyboard.press('Escape');await page.waitForTimeout(60)}
  await page.click('#openGuideOptions');const before=await page.locator('#autoNext').textContent();await page.click('#autoNext');check(await page.locator('#autoNext').getAttribute('aria-pressed')==='false'&&await page.locator('#autoNext').textContent()!==before,'enchaînement automatique : état mis à jour',before);if(!await page.locator('#guideOptions').isVisible())await page.click('#openGuideOptions');await page.click('#autoNext');await page.keyboard.press('Escape');await page.waitForTimeout(60);
  await page.evaluate(()=>displayScreen('home'));await page.click('#homePlanned');
  const plan=await page.evaluate(()=>{const row=document.querySelector('#visitsList .visit-row'),r=row.getBoundingClientRect(),t=row.querySelector('strong').getBoundingClientRect();return{pad:Math.round(t.left-r.left),h:Math.round(r.height)}});
  check(plan.pad>=12&&plan.h>=44,'Mes visites : texte des lignes décalé du bord de la carte',plan);
  assert.deepEqual(errors,[],'no uncaught browser errors');assert.deepEqual(failures,[],'grands écrans');
  console.log('PASS '+engineName+' '+width+'×'+height+': accueil deux colonnes, bilan de rubrique, date de la relecture');
 }finally{await context.close()}
}
// V0.88 : iPhone en paysage (zone de signature entière sans défilement, listes lisibles) et iPad en portrait (feuille de signature détachée des bords).
async function rotated(browser,origin,width,height,phone){
 const context=await browser.newContext({...devices['iPhone 13'],locale:'fr-FR',timezoneId:'Europe/Paris',viewport:{width,height},screen:{width,height},reducedMotion:'reduce'});
 try{const page=await context.newPage(),errors=[],failures=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const check=(ok,label,detail)=>{if(!ok)failures.push(label+' '+JSON.stringify(detail))};
  const box=id=>page.evaluate(id=>{const e=document.getElementById(id),b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,hit=document.elementFromPoint(x,y);return{l:Math.round(b.left),t:Math.round(b.top),r:Math.round(b.right),b:Math.round(b.bottom),w:Math.round(b.width),h:Math.round(b.height),seen:b.width>0&&b.top>=0&&b.left>=0&&b.bottom<=innerHeight+.5&&b.right<=innerWidth+.5&&!!hit&&(hit===e||e.contains(hit))}},id);
  await page.goto(origin+'/');await page.waitForSelector('#homeNew');await page.click('#homeNew');{const h=await page.locator('#quickSearchPanel>summary').evaluate(e=>e.getBoundingClientRect().height);check(h>=43.5,'« Rechercher un élève » : cible de 44 px',h)}await page.click('#quickClassConfig');await page.getByLabel('1C-MAC',{exact:true}).check();await page.click('#rosterApplyClasses');
  await page.locator('#quickSearchPanel summary').click();await page.fill('#quickSearch','02 eleve');await page.locator('#quickSearchResults button').first().click();
  await page.fill('#quickDate','2026-12-17');await page.click('#quickSubmit');await page.waitForSelector('#visitView:not([hidden])');
  // V0.91 : la visite se lit et se renseigne en paysage sans défiler d'abord.
  if(phone){const fold=()=>page.evaluate(()=>{scrollTo(0,0);const f=document.querySelector('footer').getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect(),shown=e=>{const r=e.getBoundingClientRect();return !!e.offsetParent&&r.height>0},inside=e=>{const r=e.getBoundingClientRect();return r.top>=h.bottom-1&&r.bottom<=f.top+1},small=e=>e.getBoundingClientRect().height<43.5;
    const rubrics=[...document.querySelectorAll('#sections details.section>summary')].filter(shown),answers=[...document.querySelectorAll('#sections .guide-criterion .rating label')].filter(shown),title=document.getElementById('guideTitle').getBoundingClientRect();
    const targets=[...document.querySelectorAll('header button,footer button,#visitView button,#sections summary,#sections .rating label')].filter(shown).filter(small).map(e=>(e.id||e.textContent.trim().slice(0,24))+' '+Math.round(e.getBoundingClientRect().height));
    return{rubrics:rubrics.filter(inside).length,answers:answers.filter(inside).length,total:answers.length,title:title.top>=h.bottom-1&&title.bottom<=f.top,small:targets,wide:Math.round(document.getElementById('sections').getBoundingClientRect().width),overflow:document.documentElement.scrollWidth-innerWidth}});
   for(const large of [false,true]){const mode=large?'lecture agrandie, ':'';await page.evaluate(v=>document.body.classList.toggle('reading-large',v),large);
    await page.evaluate(()=>setMode('overview'));await page.waitForTimeout(80);const view=await fold();check(view.rubrics>=(large?1:2),mode+'vue d’ensemble : premières rubriques visibles sans défiler',view);check(view.wide>=width-90,mode+'vue d’ensemble : rubriques sur toute la largeur',view);check(!view.small.length&&view.overflow<=0,mode+'vue d’ensemble : cibles de 44 px, sans débordement',view);if(process.env.PFMP_EVIDENCE_DIR)await page.screenshot({path:path.join(process.env.PFMP_EVIDENCE_DIR,'paysage-'+width+'x'+height+(large?'-agrandi':'')+'-vue.png')});
    await page.evaluate(()=>setMode('guide',steps().findIndex(x=>x.k)));await page.waitForTimeout(80);const guide=await fold();check(guide.total===5&&guide.title&&guide.answers>=(large?2:3),mode+'parcours guidé : question et réponses visibles sans défiler',guide);check(!guide.small.length&&guide.overflow<=0,mode+'parcours guidé : cibles de 44 px, sans débordement',guide);if(process.env.PFMP_EVIDENCE_DIR)await page.screenshot({path:path.join(process.env.PFMP_EVIDENCE_DIR,'paysage-'+width+'x'+height+(large?'-agrandi':'')+'-guide.png')})}
   await page.evaluate(()=>document.body.classList.remove('reading-large'));const heights=await page.evaluate(()=>{const l=[...document.querySelectorAll('#sections .guide-criterion .rating label')],input=l[1].querySelector('input'),was=input.checked;input.checked=true;const h=l.map(e=>Math.round(e.getBoundingClientRect().height));input.checked=was;return h});check(Math.max(...heights)-Math.min(...heights)<=1,'parcours guidé : la réponse choisie garde la hauteur des autres',heights);
   await page.evaluate(()=>setMode('overview'))}
  for(const large of [false,true]){const mode=large?'lecture agrandie, ':'';await page.evaluate(v=>document.body.classList.toggle('reading-large',v),large);
   await page.evaluate(()=>openSignature('sigTeacher' in d||sigs.some(([k])=>k==='sigTeacher')?'sigTeacher':sigs[1][0]));
   const canvas=await box('signatureCanvas');check(Math.abs(canvas.w-2*canvas.h)<=3,mode+'cadre de signature au format 2:1',canvas);
   if(phone){for(const id of ['signatureCancel','signatureSave','signatureCanvas','signatureUndo','signatureErase','signatureStatus']){const b=await box(id);check(b.seen,mode+id+' visible sans défiler',b)}
    check(canvas.h>=height*.68,mode+'cadre de signature : au moins 68 % de la hauteur',canvas)}
   else check(canvas.l>=32&&(await box('signatureDialog')).l>=16,mode+'feuille de signature détachée des bords',await box('signatureDialog'));
   await page.mouse.move(canvas.l+30,canvas.t+30);await page.mouse.down();await page.mouse.move(canvas.l+120,canvas.t+70,{steps:4});await page.mouse.up();
   check(await page.locator('#signatureUndo').isEnabled(),mode+'tracé enregistré','');
   await page.click('#signatureCancel');for(const id of ['signatureKeep','signatureDiscardYes']){const b=await box(id);check(b.seen&&b.h>=44,mode+id+' visible',b)}
   await page.click('#signatureKeep');check(await page.locator('#signatureUndo').isEnabled(),mode+'tracé conservé après « Continuer à signer »','');
   await page.click('#signatureCancel');await page.click('#signatureDiscardYes');
   if(phone&&!large){await page.evaluate(()=>showReview());
    const list=s=>page.evaluate(s=>Math.round(document.querySelector(s).clientHeight),s);
    const review=await list('#reviewDialog .sheet-scroll');check(review>=height*.5,'Vérifier la fiche : liste visible sur la moitié de l’écran',review);check((await box('reviewMissing')).seen,'Vérifier la fiche : action principale visible','');
    await page.evaluate(()=>openSignSheet());const sheet=await list('#signSheet .sheet-scroll');check(sheet>=height*.5,'Signatures : liste visible sur la moitié de l’écran',sheet);check((await box('signSheetPDF')).seen,'Signatures : action visible','');
    for(let i=0;i<3;i++){await page.keyboard.press('Escape');await page.waitForTimeout(60)}
    await page.evaluate(()=>showReview());await page.click('#reviewPDF');await page.waitForSelector('#finishLinks:not([hidden])');const dl=await box('finishDownload');check(dl.seen,'Document de visite : téléchargement visible sans défiler',dl);
    for(let i=0;i<3;i++){await page.keyboard.press('Escape');await page.waitForTimeout(60)}}
  }
  assert.deepEqual(errors,[],'no uncaught browser errors');assert.deepEqual(failures,[],'paysage et iPad');
  console.log('PASS '+engineName+' '+width+'×'+height+': signature, vérification et document '+(phone?'en paysage':'sur iPad'));
 }finally{await context.close()}
}
// V0.95 : défauts relevés par la revue complète (messages rapprochés, dates de la comparaison, alignements, accords, sélecteur sombre).
async function review95(browser,origin,width,height){
 const context=await browser.newContext({...devices['iPhone 13'],locale:'fr-FR',timezoneId:'Europe/Paris',viewport:{width,height},screen:{width,height},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],failures=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const check=(ok,label,detail)=>{if(!ok)failures.push(label+' '+JSON.stringify(detail))};const near=(a,b,t=2)=>Math.abs(a-b)<=t;
 const text=id=>page.locator('#'+id).textContent(),pause=t=>page.waitForTimeout(t);
 const escape=async()=>{for(let i=0;i<3;i++){await page.keyboard.press('Escape');await pause(60)}};
 try{
  await page.goto(origin,{waitUntil:'networkidle'});
  const home=await page.evaluate(()=>{const t=document.querySelector('.home-title-row h2').getBoundingClientRect(),l=document.querySelector('.home-brand').getBoundingClientRect(),b={right:Math.max(...['homeNew','homeClasses'].map(x=>document.getElementById(x).getBoundingClientRect().right))},i=document.querySelector('#theme svg').getBoundingClientRect();return {title:t.left,brand:l.left,button:b.right,icon:i.right}});
  check(near(home.brand,home.title),'Accueil : logo aligné sur le titre',home);check(home.button-home.icon>=0&&home.button-home.icon<=12,'Accueil : icônes alignées sur le contenu',home);
  await page.click('#concealHome');await pause(80);const mask=await page.evaluate(()=>{const r=document.getElementById('privacyDialog').getBoundingClientRect();return {left:r.left,right:innerWidth-r.right}});
  check(near(mask.left,mask.right,1),'Écran masqué : panneau centré ou sur toute la largeur',mask);await page.click('#privacyResume');
  await page.click('#homeRecords');check(await text('recordResultCount')==='0 fiche','accord « 0 fiche »',await text('recordResultCount'));await escape();
  await page.click('#homeNew');await page.click('#quickClassConfig');check(await text('rosterDraftCount')==='0 classe sélectionnée','accord « 0 classe »',await text('rosterDraftCount'));await page.getByLabel('1C-MAC',{exact:true}).check();await page.click('#rosterApplyClasses');await escape();
  await page.click('#homeClasses');await page.click('#rosterAll');
  const row=await page.evaluate(()=>{const b=document.getElementById('rosterChooseClasses').getBoundingClientRect(),g=document.querySelector('.roster-selection').getBoundingClientRect();return {row:b.width,group:g.width}});check(near(row.row,row.group),'Mes classes : ligne sur toute la largeur',row);
  const visits=await page.locator('#rosterDialog .roster-row small').first().textContent();check(visits==='0 visite','accord « 0 visite »',visits);
  // Deux messages dans la même fenêtre : le dernier reste ; fermer la fenêtre ne le fait pas disparaître.
  await page.evaluate(()=>{toast('premier');toast('dernier')});await pause(200);check(await text('toast')==='dernier','messages rapprochés : le dernier est affiché',await text('toast'));
  await page.keyboard.press('Escape');await pause(200);const seen=await page.evaluate(()=>{const e=document.getElementById('toast');return {text:e.textContent,shown:e.getBoundingClientRect().height>0}});check(seen.shown&&seen.text==='dernier','message conservé quand la fenêtre se ferme',seen);
  await page.click('#homeClasses');await page.evaluate(()=>toast('avant le masque'));await pause(120);await page.evaluate(()=>{document.getElementById('rosterDialog').close();document.getElementById('concealHome').click()});await pause(200);
  const hidden=await page.evaluate(()=>{const e=document.getElementById('toast');return !document.getElementById('privacyDialog').contains(e)||e.classList.contains('hidden')});check(hidden,'aucun message posé sur l’écran masqué',hidden);await page.click('#privacyResume');await escape();
  // Comparaison de deux visites complètes fictives : dates au format français.
  const compared=await page.evaluate(()=>{const make=(id,visit,score)=>{const r={id,updated:visit+'T10:00:00.000Z',data:{level:'cap',class:'1C-MAC',student:'ÉLÈVE FICTIF 02'}};for(const s of configFor(r.data)){for(const f of s.fields||[])r.data[f[0]]='Valeur fictive';for(const x of s.ratings||[])r.data[x[0]]=score;for(const g of s.groups||[])r.data[g[0]]=g[3]?[g[2][0]]:g[2][0]}for(const [k] of sigs)r.data[k]='data:image/png;base64,fictif';r.data.visit=visit;r.data.class='1C-MAC';r.data.student='ÉLÈVE FICTIF 02';db.records[id]=r};make('fictif-a','2026-12-10','Satisfaisant');make('fictif-b','2026-12-17','Très satisfaisant');document.getElementById('homeClasses').click();document.getElementById('rosterAll').click();return Object.keys(db.records).length});
  await page.fill('#rosterSearch','02');await pause(300);const target=page.locator('#rosterDialog .roster-row').filter({hasText:'2 visites'}).first();await target.click();const cmp=await text('rosterCompare');
  check(/^Entre 10\/12\/2026 et 17\/12\/2026 : /.test(cmp)&&!/\d{4}-\d{2}|\(s\)/.test(cmp),'comparaison : dates françaises et accords',{cmp,compared});await escape();
  // Sélecteur en sombre : l’onglet choisi est plus clair que le fond du sélecteur, partout.
  await page.evaluate(()=>{delete db.records['fictif-a'];delete db.records['fictif-b']});await page.click('#theme');await page.click('[data-appearance="dark"]');await page.click('#closeAppearance');
  const lum=(sel,track)=>page.evaluate(([a,b])=>{const l=e=>{const m=getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number);return m[0]+m[1]+m[2]};return [l(document.querySelector(a)),l(document.querySelector(b))]},[sel,track]);
  await page.click('#homeNew');const quick=await lum('#quickForm .quick-scope [aria-pressed=true]','#quickForm .quick-scope');check(quick[0]>quick[1],'Nouvelle fiche en sombre : choix actif plus clair',quick);
  await page.locator('#quickSearchPanel summary').click();await page.fill('#quickSearch','02 eleve');await page.locator('#quickSearchResults button').first().click();await page.click('#quickSubmit');await page.waitForSelector('#visitView:not([hidden])');
  const tabs=await lum('#visitView>.viewtabs [aria-pressed=true]','#visitView>.viewtabs');check(tabs[0]>tabs[1],'Visite en sombre : vue active plus claire',tabs);
  assert.deepEqual(errors,[],'no uncaught browser errors');assert.deepEqual(failures,[],'revue V0.95');console.log('PASS '+engineName+' '+width+'×'+height+': défauts de la revue V0.95');
 }finally{await context.close()}
}
// V0.97 : en-têtes de fenêtre au défilement, Document de visite, « Aller à une rubrique », visite en paysage.
async function review97(browser,origin,width,height){
 const context=await browser.newContext({...devices['iPhone 13'],locale:'fr-FR',timezoneId:'Europe/Paris',viewport:{width,height},screen:{width,height},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],failures=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const check=(ok,label,detail)=>{if(!ok)failures.push(label+' '+JSON.stringify(detail))};
 try{
  await page.goto(origin,{waitUntil:'networkidle'});
  const heads=await page.evaluate(()=>[...document.querySelectorAll('dialog:not(#signatureDialog):not(#privacyDialog)')].map(d=>{d.showModal();const f=document.createElement('div');f.style.cssText='flex:none;height:3000px;order:99';d.append(f);d.scrollTop=600;const h=d.querySelector('.dialoghead'),D=d.getBoundingClientRect(),H=h.getBoundingClientRect(),c=getComputedStyle(h).backgroundColor.match(/[\d.]+/g).map(Number);const r={id:d.id,scrolled:d.scrollTop>0,opaque:c.length<4||c[3]===1,top:Math.round(H.top-D.top)};f.remove();d.close();return r}));
  check(heads.length>=15,'fenêtres contrôlées',heads.length);const bad=heads.filter(h=>h.scrolled&&(!h.opaque||h.top<0||h.top>2));check(!bad.length,'en-tête opaque et entier quand la fenêtre défile',bad);
  await page.click('#homeNew');await page.locator('#quickSearchPanel summary').click();await page.fill('#quickSearch','02 eleve');await page.locator('#quickSearchResults button').first().click();await page.click('#quickSubmit');await page.waitForSelector('#visitView:not([hidden])');
  const ring=await page.evaluate(()=>{const e=document.getElementById('visitRing'),s=getComputedStyle(e,'::after'),g=document.createElement('canvas').getContext('2d');g.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;return {text:g.measureText('100 %').width,hole:e.getBoundingClientRect().width-22}});if(height<500)check(ring.text<=ring.hole,'paysage : « 100 % » tient dans l’anneau',ring);
  await page.click('#modeGuide');if(height<500){const gap=await page.evaluate(()=>document.querySelector('.identity-heading').getBoundingClientRect().top-document.getElementById('guideTitle').getBoundingClientRect().bottom);check(gap<=28,'paysage : pas de vide sous le titre du guide',gap)}
  await page.click('#openSectionJump');const jump=await page.evaluate(()=>[...document.querySelectorAll('.section-jump-row')].map(r=>({size:getComputedStyle(r.querySelector('.num')).fontSize,left:Math.round(r.querySelector('strong').getBoundingClientRect().left),count:r.querySelector('[aria-hidden=true]:not(.num)').textContent})));
  check(jump.every(j=>j.size==='0px'&&j.left===jump[0].left&&/^\d+\/\d+$/.test(j.count)),'Aller à une rubrique : mêmes pastilles et compteurs que la vue d’ensemble',jump);await page.click('#closeSectionJump');
  await page.evaluate(()=>{setMode('overview');showReview()});await page.locator('#reviewPDF').evaluate(e=>e.click());await page.waitForSelector('#finishLinks:not([hidden])');
  const rows=await page.evaluate(()=>{const b=id=>document.getElementById(id).getBoundingClientRect();return {gap:b('finishPreview').top-b('finishOpen').bottom,above:b('finishDownload').top-b('finishState').bottom}});check(Math.abs(rows.gap)<=1,'Document : « Ouvrir » et « Relire » forment un seul groupe',rows);check(rows.above>=14,'Document : bouton détaché du texte',rows);
  check(!(await page.locator('#finishPreviewContent').textContent()).includes('Nom, fonction, cachet'),'Relire : remarque facultative vide absente, comme dans le PDF','');
  assert.deepEqual(errors,[],'no uncaught browser errors');assert.deepEqual(failures,[],'revue V0.97');console.log('PASS '+engineName+' '+width+'×'+height+': écrans revus en V0.97');
 }finally{await context.close()}
}
// V0.98 : le PDF ne perd aucun mot et n’écrit rien hors de la page, sur des fiches fictives extrêmes (police réelle du moteur).
async function review98(browser,origin){
 const context=await browser.newContext({locale:'fr-FR',timezoneId:'Europe/Paris'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(origin,{waitUntil:'networkidle'});
  const out=await page.evaluate(async()=>{
   let seed=98,wid=0;const R=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff,I=n=>Math.floor(R()*n),pick=a=>a[I(a.length)],g=document.createElement('canvas').getContext('2d');
   const word=()=>'m'+(wid++).toString(36)+pick(['','é','ç','œuvre','ification','’s','-bis','x'.repeat(I(30))]),text=n=>Array.from({length:n},()=>word()+(R()<.06?'\n':' ')).join('').trim(),line=n=>text(n).replace(/\n/g,' ');
   const dec=h=>new TextDecoder('windows-1252').decode(Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16))),faults=[];let pages=0;
   for(let t=0;t<80;t++){wid=0;d={level:pick(['3e','cap','bac','cs','tp','dec']),logo:MANSART_LOGO,school:'Lycée François Mansart',class:pick(['1C-MAC',line(4)]).slice(0,80),visit:'2026-12-17',customGrid:R()<.4?Array.from({length:1+I(12)},()=>line(1+I(12))):undefined};cfg=configFor(d);const dense=pick([.2,.6,1]),big=pick([2,20,150]);
    for(const s of cfg){for(const f of s.fields||[])if(!['class','school','visit'].includes(f[0])&&R()<dense)d[f[0]]=f[2]==='textarea'?text(1+I(big*2)):line(1+I(Math.min(big,20)));for(const r of s.ratings||[])if(R()<dense)d[r[0]]=pick(scales);for(const x of s.groups||[])if(R()<dense)d[x[0]]=x[3]?x[2].filter(()=>R()<.7):pick(x[2])}
    const long=t%20===19;if(long){d.company='mot '.repeat(750);d.tutor='W'.repeat(3000)}
    const raw=await (await makePDF()).text(),streams=[...raw.matchAll(/stream\n([\s\S]*?)endstream/g)].map(x=>x[1]).filter(x=>x.includes(' Tf '));pages+=streams.length;let all='';
    for(const s of streams){const items=[];for(const x of s.matchAll(/BT \/(F\d) ([\d.]+) Tf .*? 1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm <([0-9a-f]*)> Tj/g)){const tx=dec(x[5]),size=+x[2];g.font=(x[1]==='F2'?'bold ':'')+size+'px Arial';const it={tx,x:+x[3],y:841.89-x[4],w:g.measureText(tx).width,size};all+=tx;if(it.x<39||it.x+it.w>558||it.y<20||it.y>820||(it.y>790&&it.y<812))faults.push('hors page '+t+' '+tx.slice(0,40)+' '+Math.round(it.x+it.w)+','+Math.round(it.y));for(const o of items)if(o.tx.trim()&&tx.trim()&&Math.abs(o.y-it.y)<Math.min(o.size,size)*.72&&o.x<it.x+it.w-1&&it.x<o.x+o.w-1)faults.push('superposé '+t+' '+tx.slice(0,40));items.push(it)}}
    const flat=all.replace(/\s/g,'');for(const s of reportSections())for(const [l,v,sig] of s.rows)if(!sig&&v&&l!=='Date de la visite'&&!(long&&/Entreprise|Tuteur/.test(l)))for(const w of String(v).split(/\s+/))if(w&&w!=='·'&&!scales.some(z=>z.includes(w))&&!flat.includes(w))faults.push('perdu '+t+' '+l+' '+w.slice(0,40));if(long&&!all.includes('…'))faults.push('abrégé sans signe '+t)}
   return {pages,faults:faults.slice(0,12),count:faults.length}});
  assert.ok(out.pages>150,'enough synthetic pages');assert.deepEqual(errors,[]);assert.equal(out.count,0,'PDF intègre '+JSON.stringify(out.faults));console.log('PASS '+engineName+': 80 fiches fictives extrêmes, '+out.pages+' pages PDF sans perte, débordement ni superposition');
 }finally{await context.close()}
}
// V1.0-B : suivi des visites, du choix des classes à la visite faite. Horloge fixée au lundi 11/01/2027, navigateur en anglais.
// V1.0 : module PDF chargé après l'affichage. Réseau coupé ensuite : le PDF se prépare toujours. Module jamais reçu : message clair, saisie intacte, nouvel essai possible.
async function reviewLazyPDF(browser,origin){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const prepare=async p=>{await p.evaluate(()=>showReview());await p.click('#reviewPDF')},ready=p=>p.waitForSelector('#finishLinks:not([hidden])',{timeout:8000});
 const enter=p=>p.evaluate(()=>{d.student='ÉLÈVE FICTIF 03';displayScreen('visit');setMode('overview')});
 try{
  let page=await context.newPage();await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('head script[src$="-pdf.js"], body script[src$="-pdf.js"]').evaluateAll(l=>l.filter(s=>!s.async).length),0,'module PDF absent des scripts qui bloquent l’affichage');
  await page.waitForFunction(()=>typeof buildVisitPDF==='function',null,{timeout:8000});await enter(page);
  await context.setOffline(true);await prepare(page);await ready(page);await context.setOffline(false);await page.close();
  page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*-pdf.js',r=>r.abort());await page.goto(origin+'/',{waitUntil:'load'});await enter(page);await prepare(page);
  await page.waitForFunction(()=>/Impossible de préparer le PDF/.test(document.getElementById('finishState').textContent),null,{timeout:8000});
  assert.match(await page.locator('#finishState').textContent(),/connexion/,'cause indiquée');assert.equal(await page.evaluate(()=>d.student),'ÉLÈVE FICTIF 03','saisie intacte');assert.deepEqual(errors,[],'aucune erreur non traitée');
  await page.unroute('**/*-pdf.js');await page.click('#finishClose');await prepare(page);await ready(page);
  assert.equal(await page.evaluate(()=>document.querySelectorAll('script[src$="-pdf.js"]').length),1,'module chargé une seule fois');
  console.log('PASS '+engineName+': module PDF après affichage, réseau coupé, nouvel essai');
 }finally{await context.close()}
}
// V1.0 : mouvement. Rien ne déborde, rien ne reste après l'animation, rien ne bouge en « Réduire les animations » ; signature et masque jamais animés.
async function reviewMotion(browser,origin,width,height,reduced){
 const context=await browser.newContext({locale:'fr-FR',viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference'}),errors=[],id=width+'×'+height+(reduced?' (réduit)':'');
 try{
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/');await page.waitForSelector('#homeNew');
  // Même tâche que le geste : les animations sont figées à leur premier instant, le plus éloigné du repos.
  const act=async(name,code,expected)=>{
   const r=await page.evaluate(async code=>{(0,eval)(code);await new Promise(ok=>setTimeout(ok));const a=document.getAnimations().filter(x=>x.playState!=='finished');for(const x of a){x.pause();x.currentTime=0}const r={n:a.length,wide:document.documentElement.scrollWidth-innerWidth,on:a.map(x=>(x.effect.target.id||x.effect.target.className)+(x.effect.pseudoElement||''))};for(const x of a)x.finish();return r},code);
   if(reduced)assert.equal(r.n,0,id+' '+name+' : aucune animation '+r.on);else if(expected)assert.ok(r.on.some(x=>x.includes(expected)),id+' '+name+' : animation attendue, '+r.on);
   assert.ok(r.wide<=0,id+' '+name+' : aucun débordement ('+r.wide+' px)');return r};
  await act('fenêtre','document.querySelector("#homeNew").click()','quickStart');await page.keyboard.press('Escape');
  await page.evaluate(()=>{d.student='ÉLÈVE FICTIF 02';render();persist(false)});
  await act('fiche','setMode("overview")','visitView');await act('rubrique','document.querySelector(\'.section[data-index="1"] summary\').click()','content');
  await act('parcours','setMode("guide",1)');await act('suivant','guideNext.click()','guide-criterion');await act('précédent','guidePrev.click()','guide-criterion');
  await act('réponse','db.autoNext=false;document.querySelector(".guide-criterion .rating input").click()','::after');
  assert.equal(await page.evaluate(()=>{const from=guidePos;for(let i=0;i<5;i++)guideNext.click();const n=guidePos-from;for(let i=0;i<5;i++)guidePrev.click();return n+'/'+(guidePos-from)}),'5/0',id+' : appuis rapides tous pris en compte');
  await act('bilan','for(const [k] of cfg[1].ratings)d[k]="Satisfaisant";updateProgress();guidePos=steps().findIndex(s=>s.i===2)-1;applyGuide(true);guideNext.click()','summary-mark');
  await act('anneau','setMode("overview")','visitRing');assert.equal(await page.evaluate(()=>getComputedStyle(visitRing).getPropertyValue('--p').trim()===String(activeProgress().pct)),true,id+' : anneau exact au repos');
  for(const [name,code,box] of [['signature','openSignature("sigTutor")','signatureDialog'],['masque','signatureCancel.click();concealVisit.click()','privacyDialog']]){const r=await act(name,code);assert.ok(!r.on.some(x=>x.includes(box)),id+' '+name+' : jamais animé')}
  await page.click('#privacyResume');
  await act('accueil','displayScreen("home")','homeView');await act('mes fiches','document.querySelector("#homeRecords,#homeLibrary").click()','records');
  if(!reduced)assert.notEqual(await page.evaluate(async()=>{const b=[...document.querySelectorAll('#records .record-filterbar button')];b[1].click();await new Promise(ok=>setTimeout(ok));const c=b[1].style.getPropertyValue('--seg');await new Promise(ok=>setTimeout(ok,300));return c}),'rgba(0, 0, 0, 0)',id+' : pastille visible pendant son trajet');
  await act('sélecteur','[...document.querySelectorAll("#records .record-filterbar button")].at(-1).click()','seg-move::before');
  await page.waitForTimeout(350);assert.deepEqual(await page.evaluate(()=>[document.querySelectorAll('.seg-move,.seg-group').length,document.getAnimations().length,getComputedStyle(records).transform]),[0,0,'none'],id+' : rien ne reste');
  // Un appui tout au bord du bouton principal, qui se contracte, doit rester un appui.
  await page.keyboard.press('Escape');const b=await page.locator('#homeNew').boundingBox();await page.mouse.move(b.x+1,b.y+b.height/2);await page.mouse.down();await page.waitForTimeout(150);await page.mouse.up();assert.ok(await page.locator('#quickStart').isVisible(),id+' : appui au bord pris en compte');
  assert.deepEqual(errors,[]);console.log('PASS '+engineName+' '+id+': mouvement V1.0');
 }finally{await context.close()}
}
// V1.0-E : défauts trouvés à la revue complète.
async function review101(browser,origin,width,height){
 const context=await browser.newContext({locale:'fr-FR',viewport:{width,height}}),errors=[],id=width+'×'+height;
 const begin=async()=>{const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/');await page.waitForSelector('#homeNew');return page};
 try{
  // Ce qui est saisi dans « Fixer une visite » arrive dans la fiche, quel que soit le chemin.
  for(const way of ['nouvelle fiche','fiche élève']){
   const page=await begin();await page.evaluate(()=>{pfmpSetClasses(db.roster,[rosterCore().classKey('cap','1C-MEN')]);renderHome()});
   await page.locator('.visit-fix').first().click();const name=await page.textContent('#fixStudent');await page.fill('#fixCompany','Entreprise fictive Alpha');await page.fill('#fixTutor','Tuteur fictif');await page.click('#fixStage>summary');await page.fill('#fixStart','2026-12-21');await page.fill('#fixEnd','2027-01-29');await page.locator('#fixDays button').last().click();await page.click('#fixSubmit');const day=await page.evaluate(()=>Object.values(db.visits)[0].date);
   if(way==='nouvelle fiche'){
    await page.click('#homeNew');await page.click('#quickSearchPanel summary');await page.fill('#quickSearch',name);await page.locator('#quickSearchResults button',{hasText:'1C-MEN'}).first().click();
    assert.deepEqual(await page.evaluate(()=>[quickPeriodStart.value,quickPeriodEnd.value,quickDate.value,Object.values(db.visits)[0].date].join()),'2026-12-21,2027-01-29,'+day+','+day,id+' : dates de stage de la classe et date prévue proposées');await page.click('#quickSubmit');
   }else{await page.click('#homeClasses');await page.locator('#rosterDialog .roster-row',{hasText:name}).first().click();assert.equal(await page.inputValue('#prepPeriod'),'Du 21/12/2026 au 29/01/2027');assert.equal(await page.inputValue('#prepDate'),day);await page.fill('#prepDate','2027-01-05');await page.locator('#prepareVisit .primary').click()}
   await page.waitForSelector('#visitView:not([hidden])');assert.deepEqual(await page.evaluate(()=>[d.company,d.tutor,d.periodStart,d.periodEnd,d.period]),['Entreprise fictive Alpha','Tuteur fictif','2026-12-21','2027-01-29','Du 21/12/2026 au 29/01/2027'],id+' '+way+' : rien de perdu');await page.close();
  }
  // Des dates saisies à la main ne sont jamais remplacées par celles d'une autre classe.
  let page=await begin();await page.evaluate(()=>{pfmpSetClasses(db.roster,[]);db.stages[rosterCore().classKey('cap','1C-MEN')]={start:'2026-12-21',end:'2027-01-29'}});await page.click('#homeNew');await page.fill('#quickPeriodStart','2026-11-02');await page.selectOption('#quickLevel','cap');await page.selectOption('#quickClass','1C-MEN');assert.deepEqual(await page.evaluate(()=>[quickPeriodStart.value,quickPeriodEnd.value]),['2026-11-02',''],id+' : saisie conservée');
  // Clavier refermé ou écran tourné : la fenêtre ouverte ne remonte pas une seconde fois.
  await page.waitForTimeout(600);await page.evaluate(()=>document.documentElement.classList.add('keyboard-visible'));await page.waitForTimeout(50);assert.equal(await page.evaluate(()=>{document.documentElement.classList.remove('keyboard-visible');return document.getAnimations().length}),0,id+' : clavier refermé, aucune animation');
  await page.setViewportSize({width:height,height:width});assert.deepEqual(await page.evaluate(()=>document.getAnimations().filter(a=>/^sheet/.test(a.animationName)).length),0,id+' : rotation, aucune animation');await page.setViewportSize({width,height});await page.close();
  // Classe d'exemple : utilisable réseau coupé après l'affichage ; message clair si le module n'a pas pu être chargé, puis nouvel essai.
  page=await begin();await page.waitForSelector('#exampleDialog',{state:'attached'});await context.setOffline(true);await page.click('#homeExample');await page.click('#exampleOpen');assert.equal(await page.textContent('#homeDoneNumber'),'6');await context.setOffline(false);
  // Noms et titres entiers.
  await page.click('#homeRecords');assert.ok(await page.locator('#records .record-copy strong').evaluateAll(l=>l.length===6&&l.every(e=>e.scrollWidth<=e.clientWidth)),id+' : noms entiers dans « Mes fiches »');await page.keyboard.press('Escape');
  await page.evaluate(()=>{switchRecord('exemple-1','overview');showReview();reviewPDF.click()});await page.waitForSelector('#finishLinks:not([hidden])');const title=()=>page.locator('#finishTitle').evaluate(h=>{const a=h.getBoundingClientRect();const r=[...document.querySelectorAll('#finishDialog .dialoghead>button')].map(x=>x.getBoundingClientRect()).filter(x=>x.width);const t=document.createRange();t.selectNodeContents(h);const c=t.getBoundingClientRect();return h.scrollWidth<=h.clientWidth&&r.every(x=>x.right<=c.left||x.left>=c.right)});
  assert.ok(await title(),id+' : titre « Document de visite » entier');await page.click('#finishPreview>summary');assert.ok(await title(),id+' : titre « Contenu de la fiche » entier, sans toucher « Retour »');await page.close();
  page=await context.newPage();await page.route('**/*-exemple.js',r=>r.abort());await page.goto(origin+'/');await page.waitForSelector('#homeNew');await page.click('#homeExample');await page.waitForFunction(()=>/Impossible d’ouvrir l’exemple.*connexion/.test(toastBox.textContent),null,{timeout:8000});await page.unroute('**/*-exemple.js');await page.click('#homeExample');await page.waitForSelector('#exampleDialog[open]',{timeout:8000});
  assert.deepEqual(errors,[]);console.log('PASS '+engineName+' '+id+': revue V1.0');
 }finally{await context.close()}
}
// V1.0-D : classe d'exemple. Ouverture sans saisie, repères « fictif » et « Spécimen », aucun mélange, aucun effacement sans avertissement.
async function reviewExample(browser,origin,width,height){
 const context=await browser.newContext({viewport:{width,height}}),errors=[];
 try{
  const page=await context.newPage(),asked=[];let answer=true;page.on('pageerror',e=>errors.push(e.message));page.on('dialog',x=>{asked.push(x.message());return answer?x.accept():x.dismiss()});
  const fits=async s=>assert.ok(await page.locator(s).evaluate(e=>e.scrollWidth<=e.clientWidth+1),s+' : aucun débordement'),counts=async()=>(await page.locator('.home-session-grid strong').allInnerTexts()).join('/');
  const state=()=>page.evaluate(()=>({records:Object.values(db.records).filter(r=>metrics(r.data).started).length,visits:Object.keys(db.visits).length,roster:db.roster.length,followed:[...pfmpPreferredClasses()].length,stages:Object.keys(db.stages).length,example:!!db.example}));
  await page.goto(origin+'/',{waitUntil:'load'});await page.waitForSelector('#exampleDialog',{state:'attached'});const empty=await state();assert.ok(await page.locator('#exampleBand').isHidden());
  await page.click('#homeExample');assert.ok(await page.locator('#exampleOffer').isVisible()&&await page.locator('#exampleWarn').isHidden(),'session vide : aucune alerte');await fits('#exampleDialog');assert.ok(await page.locator('#exampleDialog h2').evaluate(h=>h.scrollWidth<=h.clientWidth),'titre entier');
  await page.click('#closeExample');assert.deepEqual(await state(),empty,'« Annuler » ne change rien');
  await page.click('#homeExample');await page.click('#exampleOpen');assert.equal(await counts(),'3/3/6');assert.equal(await page.locator('#homeStudents').innerText(),'12 élèves en stage');assert.match(await page.locator('#exampleBand').innerText(),/Classe d’exemple · tout est fictif/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'accueil sans débordement');
  assert.equal(await page.evaluate(()=>{try{validateBackupCore().state({format:'mansart-2',state:db});return 'ok'}catch(e){return e.message}}),'ok','données de l’exemple acceptées par le contrôle des sauvegardes');
  const facts=await page.evaluate(()=>{const r=Object.values(db.records).filter(r=>metrics(r.data).started);return {complete:r.filter(r=>metrics(r.data).complete).length,names:Object.values(db.visits).every(v=>/^ÉLÈVE FICTIF \d\d$/.test(v.student)&&/fictive/.test(v.company)&&/fictif/.test(v.tutor)),marks:new Set(r.flatMap(r=>['sigTutor','sigTeacher','sigStudent'].map(k=>r.data[k]).filter(Boolean))).size}});assert.deepEqual(facts,{complete:5,names:true,marks:1},'5 fiches complètes, noms fictifs, une seule image « Spécimen »');
  const ink=await page.evaluate(async()=>{const im=new Image();im.src=Object.values(db.records).find(r=>r.data.sigTutor).data.sigTutor;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const p=g.getImageData(0,0,c.width,c.height).data;let l=c.width,r=0,n=0;for(let i=3;i<p.length;i+=4)if(p[i]>128){n++;const x=(i-3)/4%c.width;l=Math.min(l,x);r=Math.max(r,x)}return {n,wide:(r-l)/c.width,inside:l>5&&r<c.width-5}});assert.ok(ink.n>5000&&ink.wide>.5&&ink.inside,'mention « Spécimen » large et entière '+JSON.stringify(ink));
  const pdf=await page.evaluate(async()=>{switchRecord('exemple-1','overview');return (await makePDF()).text()});assert.ok(!pdf.includes(Buffer.from('provisoire').toString('hex'))&&pdf.includes(Buffer.from('DÉMONSTRATION','latin1').toString('hex')),'PDF complet, avertissement conservé');
  await page.evaluate(()=>displayScreen('home'));answer=false;await page.evaluate(()=>{db.records['exemple-2'].data.company='Modifiée'});await page.click('#exampleQuit');assert.equal(asked.length,1,'exemple modifié : question posée');assert.ok((await state()).example,'refus : l’exemple reste ouvert');
  answer=true;await page.click('#exampleQuit');assert.deepEqual(await state(),empty,'exemple quitté : session, classes et élèves rétablis');assert.ok(await page.locator('#exampleBand').isHidden()&&await page.locator('#homeExample').isVisible());
  await page.click('#homeExample');await page.click('#exampleOpen');await page.click('#exampleQuit');assert.equal(asked.length,2,'exemple intact : quitté sans question');
  // Session commencée : jamais d'effacement sans avertissement, et les classes de l'enseignant reviennent.
  await page.evaluate(()=>{pfmpSetClasses(db.roster,[rosterCore().classKey('cap','1C-MEN')]);for(const n of ['01','02']){const r=fresh();Object.assign(r.data,{student:'ÉLÈVE FICTIF '+n,company:'Entreprise fictive'});db.records[r.id]=r}renderHome()});const work=await state();
  await page.click('#openHomeMore');await page.click('#openExample');assert.ok(await page.locator('#exampleWarn').isVisible()&&await page.locator('#exampleOffer').isHidden(),'fiches présentes : avertissement');assert.equal(await page.locator('#exampleCount').innerText(),'2 fiches dans cette session');assert.match(await page.locator('#exampleText').innerText(),/les remplacera.*Téléchargez d’abord leurs PDF/);await fits('#exampleDialog');
  await page.click('#exampleRecords');assert.ok(await page.locator('#records').isVisible());await page.evaluate(()=>document.getElementById('records').close());assert.deepEqual(await state(),work,'fiches intactes');
  await page.click('#openHomeMore');await page.click('#openExample');await page.click('#exampleReplace');assert.equal((await state()).records,6,'aucun mélange');await page.click('#exampleQuit');const after=await state();assert.equal(after.records,0);assert.equal(after.followed,1,'classes suivies rétablies');assert.equal(after.roster,work.roster);
  assert.deepEqual(errors,[],'aucune erreur');console.log('PASS '+engineName+' '+width+'×'+height+': classe d’exemple V1.0-D');
 }finally{await context.close()}
}
async function review100(browser,origin,width,height){
 const context=await browser.newContext({locale:'en-US',timezoneId:'Europe/Paris',viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));let answer=true;page.on('dialog',d=>answer?d.accept():d.dismiss());
 try{
  await page.clock.setFixedTime(new Date('2027-01-11T09:00:00+01:00'));await page.goto(origin+'/');await page.waitForSelector('#homeNew');
  const text=s=>page.locator(s).innerText(),counts=async()=>(await Promise.all(['#homeToPlanNumber','#homePlannedNumber','#homeDoneNumber'].map(text))).join('/'),fits=async s=>assert.ok(await page.evaluate(s=>{const e=s?document.querySelector(s):document.documentElement;return e.scrollWidth<=e.clientWidth+1},s),(s||'accueil')+' sans débordement '+width);
  const fix=async(i,day,company)=>{await page.locator('#homePlanList .visit-fix').nth(i).click();await page.fill('#fixCompany',company);await page.click('[data-day="'+day+'"]');await page.click('#fixSubmit')};
  assert.equal(await counts(),'0/0/0');await page.click('#homeChoose');for(const c of ['2TMA','1C-MEN'])await page.getByLabel(c,{exact:true}).check();await page.click('#rosterApplyClasses');
  assert.equal(await counts(),'10/0/0','tous les élèves des classes suivies sont à planifier');assert.equal(await text('#homeStudents'),'10 élèves suivis');assert.equal(await text('#homeClassesValue'),'1C-MEN, 2TMA');await fits();
  // Fixer : dates du stage par classe, cohérence, date hors stage, date choisie en français.
  await page.locator('#homePlanList .visit-fix').first().click();assert.ok(await page.locator('#fixSubmit').isDisabled(),'aucune date : bouton inactif');await page.fill('#fixCompany','Entreprise fictive Alpha');await page.fill('#fixTutor','Tuteur fictif');
  await page.click('#fixStage summary');await page.fill('#fixStart','2027-01-04');await page.fill('#fixEnd','2027-01-02');assert.match(await text('#fixNote'),/fin du stage doit suivre/);await page.click('[data-day="2027-01-12"]');assert.ok(await page.locator('#fixSubmit').isDisabled(),'dates de stage incohérentes : bouton inactif');
  await page.fill('#fixEnd','2027-01-29');assert.equal(await text('#fixMeta'),'1C-MEN · Stage du 04/01/2027 au 29/01/2027');await page.click('[data-day="2027-01-30"]');assert.match(await text('#fixNote'),/en dehors du stage/);
  await page.click('#fixNext');assert.equal(await text('#fixMonth'),'Février 2027');await page.click('#fixPrev');await page.locator('[data-day="2027-01-13"]').focus();await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');assert.equal(await text('#fixChosen'),'Mardi 12/01/2027','choix au clavier');await fits('#visitFix');await page.click('#fixSubmit');
  assert.equal(await counts(),'9/1/0');assert.match((await text('#homeNextList')).replace(/\s+/g,' '),/mar\. 12 .*ÉLÈVE FICTIF 01 .*1C-MEN · Entreprise fictive Alpha/);
  await page.locator('#homePlanList .visit-fix').first().click();await page.click('[data-day="2027-01-12"]');assert.equal(await text('#fixNote'),'Déjà prévu ce jour : ÉLÈVE FICTIF 01.');await page.click('#closeVisitFix');assert.equal(await counts(),'9/1/0','« Annuler » ne fixe rien');
  await fix(0,'2027-01-08','Entreprise fictive Delta');assert.match(await text('#homeNextList .visit-next:first-child'),/Date passée, à confirmer/);assert.equal(await counts(),'8/2/0','une date passée ne passe pas seule dans « Faites »');
  // Commencer la fiche : informations reprises ; « Nouvelle fiche » rejoint la visite prévue du même élève.
  await page.locator('#homeNextList .visit-next',{hasText:'FICTIF 01'}).click();assert.equal(await text('#seeDate'),'Mardi 12/01/2027');await fits('#visitSheet');await page.click('#seeOpen');await page.waitForSelector('#visitView:not([hidden])');
  assert.deepEqual(await page.evaluate(()=>[d.student,d.class,d.company,d.tutor,d.visit,d.period]),['ÉLÈVE FICTIF 01','1C-MEN','Entreprise fictive Alpha','Tuteur fictif','2027-01-12','Du 04/01/2027 au 29/01/2027']);await page.click('#backHome');assert.equal(await counts(),'8/2/0');
  await page.evaluate(()=>{const r=fresh();Object.assign(r.data,{level:'cap',class:'1C-MEN',student:'ÉLÈVE FICTIF 02',visit:'2027-01-11'});db.records[r.id]=r;pfmpLinkVisit(r);persist(false)});assert.equal(await counts(),'8/2/0','pas de visite en double');
  // Marquer comme faite, revenir en arrière, puis annuler une visite (refus, puis accord).
  await page.locator('#homeNextList .visit-next',{hasText:'FICTIF 02'}).click();assert.ok(!(await page.locator('#seeCancel').isVisible())&&!(await page.locator('#seeMove').isVisible()),'fiche commencée : date modifiable dans la fiche, visite non annulable');await page.click('#seeDone');assert.equal(await counts(),'8/1/1');
  await page.click('#homeDoneVisits');assert.match(await text('#visitsList'),/Fiche à terminer[\s\S]*Faite le 11\/01\/2027[\s\S]*Fiche remplie à \d+ %/);await fits('#visitsDialog');if(width<=600)assert.ok(await page.evaluate(()=>{const r=document.getElementById('visitsDialog').getBoundingClientRect();return r.top<=0&&r.bottom>=innerHeight-1&&r.width>=innerWidth-1}),'« Mes visites » en plein écran (maquette)');
  await page.locator('#visitsList .visit-row').first().click();assert.equal(await text('#visitSheetTitle'),'Visite faite');await page.click('#seeDone');assert.match(await text('#visitsList'),/Aucune visite faite/);await page.click('#closeVisits');assert.equal(await counts(),'8/2/0');
  await fix(0,'2027-01-20','Entreprise fictive Gamma');assert.equal(await counts(),'7/3/0');const last=page.locator('#homeNextList .visit-next',{hasText:'FICTIF 03'});answer=false;await last.click();await page.click('#seeCancel');assert.ok(await page.locator('#visitSheet').isVisible(),'annulation refusée : rien ne change');answer=true;await page.click('#seeMove');await page.click('[data-day="2027-01-21"]');await page.click('#fixSubmit');assert.match(await text('#homeNextList'),/21/);await last.click();await page.click('#seeCancel');assert.equal(await counts(),'8/2/0');
  await page.click('#homeAllToPlan');await page.selectOption('#visitsClass','2TMA');assert.match(await text('.visit-tabs'),/À planifier 5/);await page.click('#closeVisits');
  // V1.0-C : bilan de classe, ouvert sur la classe choisie ; comptes, PDF sans évaluation, remis à zéro au changement de classe.
  await page.click('#homePlanned');await page.selectOption('#visitsClass','1C-MEN');await page.click('#openBilan');assert.equal(await page.locator('#bilanClass option:checked').innerText(),'1C-MEN');assert.equal(await text('#bilanStage'),'04/01/2027 au 29/01/2027');assert.equal((await page.locator('#bilanStats strong').allInnerTexts()).join('/'),'0/2/3');await fits('#bilanDialog');assert.ok(await page.locator('#bilanDialog h2').evaluate(h=>h.scrollWidth<=h.clientWidth),'titre du bilan entier');
  await page.click('#bilanMake');await page.waitForSelector('#bilanLinks:not([hidden])');assert.equal(await text('#bilanState'),'PDF prêt · 1 page');assert.equal(await page.getAttribute('#bilanDownload','download'),'demo-bilan-visites-1C-MEN-2027-01-11.pdf');
  await page.selectOption('#bilanClass',{label:'2TMA'});assert.ok(await page.locator('#bilanMake').isVisible()&&!(await page.locator('#bilanLinks').isVisible()),'autre classe : PDF à préparer de nouveau');assert.equal((await page.locator('#bilanStats strong').allInnerTexts()).join('/'),'0/0/5');await page.click('#closeBilan');await page.click('#closeVisits');
  // La sauvegarde chiffrée emporte le suivi ; un état falsifié est refusé.
  const saved=await page.evaluate(()=>{const V=validateBackupCore(),ok=V.state({format:'mansart-2',state:structuredClone(db)}),bad=[s=>{Object.values(s.visits)[0].date='12/01/2027'},s=>{Object.values(s.visits)[0].done='oui'},s=>{s.stages={x:{start:'',end:''}}},s=>{s.followed=[3]}].filter(f=>{const s=structuredClone(db);f(s);try{V.state({format:'mansart-2',state:s});return true}catch{return false}}).length;const old=structuredClone(db);delete old.visits;delete old.stages;delete old.followed;const o=V.state({format:'mansart-2',state:old});return [Object.keys(ok.visits).length,Object.keys(ok.stages).length,ok.followed.length,bad,Object.keys(o.visits).length]});
  assert.deepEqual(saved,[2,1,2,0,0],'suivi sauvegardé, contrôlé, anciennes sauvegardes acceptées');
  assert.deepEqual(errors,[]);console.log('PASS '+engineName+' '+width+'×'+height+': suivi des visites V1.0-B');
 }finally{await context.close()}
}
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const browser=await playwright[engine].launch({headless:true,...launchOptions});
 try{const origin='http://127.0.0.1:'+server.address().port;const failures=[];for(const [w,h] of [[320,568],[390,844],[430,932]]){try{await run(browser,origin,w,h)}catch(err){failures.push(w+'×'+h);console.error('FAIL '+w+'×'+h,err)}}for(const [w,h] of [[320,568],[390,844],[844,390],[1024,768]]){try{await review100(browser,origin,w,h)}catch(err){failures.push(w+'×'+h+' (suivi)');console.error('FAIL suivi '+w+'×'+h,err)}}for(const [w,h] of [[1024,768],[1440,900]]){try{await wide(browser,origin,w,h)}catch(err){failures.push(w+'×'+h);console.error('FAIL '+w+'×'+h,err)}}for(const [w,h,phone] of [[932,370,true],[844,390,true],[750,342,true],[667,331,true],[820,1180,false]]){try{await rotated(browser,origin,w,h,phone)}catch(err){failures.push(w+'×'+h);console.error('FAIL '+w+'×'+h,err)}}for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1440,900]]){try{await review95(browser,origin,w,h)}catch(err){failures.push(w+'×'+h);console.error('FAIL '+w+'×'+h,err.message)}}for(const [w,h] of [[320,568],[390,844],[844,390],[667,331],[1024,768]]){try{await review97(browser,origin,w,h)}catch(err){failures.push(w+'×'+h);console.error('FAIL '+w+'×'+h,err.message)}}for(const [w,h] of [[320,568],[390,844],[844,390],[1024,768]]){try{await reviewExample(browser,origin,w,h)}catch(err){failures.push(w+'×'+h+' (exemple)');console.error('FAIL exemple '+w+'×'+h,err)}}for(const [w,h] of [[320,568],[390,844]]){try{await review101(browser,origin,w,h)}catch(err){failures.push(w+'×'+h+' (revue 1.0)');console.error('FAIL revue 1.0 '+w+'×'+h,err)}}for(const [w,h,r] of [[320,568],[390,844],[844,390],[1024,768],[390,844,true]]){try{await reviewMotion(browser,origin,w,h,!!r)}catch(err){failures.push(w+'×'+h+' (mouvement)');console.error('FAIL mouvement '+w+'×'+h,err)}}try{await reviewLazyPDF(browser,origin)}catch(err){failures.push('module PDF');console.error('FAIL module PDF',err.message)}try{await review98(browser,origin)}catch(err){failures.push('PDF');console.error('FAIL PDF',err.message)}assert.deepEqual(failures,[],'all screen sizes must pass');
  if(axeSource){
   if(process.env.PFMP_AXE_REPORT)await fs.writeFile(process.env.PFMP_AXE_REPORT,JSON.stringify(axeFindings,null,1));
   const byRule={};for(const f of axeFindings)(byRule[f.rule+' ('+f.impact+')']??=new Set()).add(f.screen+'@'+f.size);
   for(const [rule,where] of Object.entries(byRule))console.log('AXE '+rule+' : '+[...where].join(', '));
   console.log('AXE '+axeFindings.length+' violation node(s) WCAG 2.x A/AA, '+new Set(axeAudited).size+' states x 3 appearances x 3 sizes (automated audit, not an RGAA audit).');
   assert.deepEqual(axeFindings.map(f=>f.screen+'@'+f.size+' '+f.rule+' '+f.target),[],'no automated accessibility violation');
  }}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
