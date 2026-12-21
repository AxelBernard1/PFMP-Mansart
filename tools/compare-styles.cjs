// Compare le style calculé de chaque élément (et de ::before/::after) entre deux versions de preview/.
// Usage : node compare-styles.cjs <dossier-preview-A> <dossier-preview-B>
const {chromium,devices}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');const crypto=require('crypto');
const [dirA,dirB]=process.argv.slice(2);
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'};
function serve(dir){return new Promise(r=>{const s=http.createServer((q,res)=>{let p=new URL(q.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(path.join(dir,p));res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});res.end(d)}catch{res.writeHead(404);res.end()}});s.listen(0,'127.0.0.1',()=>r(s))})}
const coverage=()=>{const hit=[];const strip=t=>t.replace(/::?(before|after|placeholder|marker|selection|backdrop|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g,'').replace(/:(hover|active|focus-visible|focus-within|focus)/g,'');let n=0;const walk=(rules,path)=>{for(let i=0;i<rules.length;i++){const r=rules[i];if(r.cssRules&&!r.selectorText){walk(r.cssRules,path+'/'+i);continue}if(!r.selectorText)continue;let ok=false;for(const part of r.selectorText.split(/,(?![^()]*\))/)){let t=strip(part).trim();if(!t||/^[>+~]/.test(t))t='*';try{if(document.querySelector(t)){ok=true;break}}catch(e){ok=true;break}}if(ok)hit.push(path+'/'+i)}};for(const sh of document.styleSheets){if(!sh.href)continue;walk(sh.cssRules,sh.href.split('/').pop())}return hit};
const snapshot=()=>{const out=[];const props=[...getComputedStyle(document.body)].sort();for(const el of document.querySelectorAll('*')){for(const pseudo of [null,'::before','::after']){const cs=getComputedStyle(el,pseudo);if(pseudo&&(cs.content==='none'||cs.content==='normal'))continue;out.push((el.id||el.tagName)+(pseudo||'')+'|'+props.map(p=>p+':'+cs.getPropertyValue(p)).join(';'))}}return out};
// MODE=cascade : relève, pour chaque nœud affiché, quelles déclarations gagnent la cascade (protocole DevTools).
const useful=new Map(),beaten=new Map();let cdp=null;
const famOf=p=>p.replace(/^(margin|padding|inset|gap|border-radius|overflow|outline|flex|grid-template|grid-area|place-items|place-content|place-self|font|background|list-style|text-decoration|transition|animation|border-(top|right|bottom|left|block|inline)(-(width|style|color))?|border-(width|style|color)|border)(-.*)?$/,'$1');
const covers=(L,E)=>{if(L===E)return true;const side='(top|right|bottom|left|block-start|block-end|inline-start|inline-end)';const m={margin:/^margin-/,padding:/^padding-/,inset:/^(top|right|bottom|left)$/,background:/^background-/,'list-style':/^list-style-/,transition:/^transition-/,animation:/^animation-/,'text-decoration':/^text-decoration-/,'grid-template':/^grid-template-/,'place-items':/^(align|justify)-items$/,'place-content':/^(align|justify)-content$/,'place-self':/^(align|justify)-self$/,font:/^(font-(style|variant|weight|size|family|stretch)|line-height)$/,'border-radius':/^border-(top|bottom)-(left|right)-radius$/,border:new RegExp('^border-('+side+'(-(width|style|color))?|width|style|color)$'),'border-width':new RegExp('^border-'+side+'-width$'),'border-style':new RegExp('^border-'+side+'-style$'),'border-color':new RegExp('^border-'+side+'-color$'),overflow:/^overflow-[xy]$/,flex:/^flex-(grow|shrink|basis)$/,gap:/^(row|column)-gap$/,outline:/^outline-(width|style|color)$/};const sm=L.match(new RegExp('^border-'+side+'$'));if(sm)return new RegExp('^'+L+'-(width|style|color)$').test(E);return !!(m[L]&&m[L].test(E))};
const uncond=sel=>!/:not\(|:has\(|\[|:checked|:disabled|:empty|\.is-|:only-child/.test(sel);
async function analyse(rules){const decl=[];for(const m of rules){const r=m.rule;if(r.origin!=='regular'||!r.styleSheetId||!r.style.range||!globalThis.sheetMap[r.styleSheetId])continue;for(const pr of r.style.cssProperties){if(!pr.range||pr.disabled||pr.parsedOk===false)continue;decl.push({key:(globalThis.sheetMap[r.styleSheetId]||r.styleSheetId).split('/').pop()+'@'+pr.range.startLine+':'+pr.range.startColumn,name:pr.name.toLowerCase(),imp:!!pr.important,sel:r.selectorList.text,media:(r.media||[]).map(x=>x.text).join('|')})}}
 for(let i=0;i<decl.length;i++){const d=decl[i];let by=null;for(let j=i+1;j<decl.length;j++){const e=decl[j];if(covers(e.name,d.name)&&(e.imp||!d.imp)){by=e;break}}if(!by&&d.imp){}
  if(!by)useful.set(d.key,1);else{const prev=beaten.get(d.key);beaten.set(d.key,(prev===undefined?true:prev)&&uncond(by.sel)&&by.media.split('|').filter(Boolean).every(m=>d.media.split('|').includes(m)))}}}
async function cascade(ctx,pg){if(!cdp||cdp.page!==pg){cdp=await ctx.newCDPSession(pg);cdp.page=pg;globalThis.sheetMap=globalThis.sheetMap||{};cdp.on('CSS.styleSheetAdded',e=>{globalThis.sheetMap[e.header.styleSheetId]=e.header.sourceURL});await cdp.send('DOM.enable');await cdp.send('CSS.enable')}
 const {root}=await cdp.send('DOM.getDocument',{depth:-1});
 // Chaque nœud est analysé, y compris masqué : le critère de vérification (styles calculés) porte aussi sur les éléments masqués.
 const visit=async n=>{if(n.nodeType!==1&&n.nodeType!==9){return}let shown=true;if(n.nodeType===1){try{const r=await cdp.send('CSS.getMatchedStylesForNode',{nodeId:n.nodeId});await analyse(r.matchedCSSRules||[]);for(const pe of r.pseudoElements||[])await analyse(pe.matches||[])}catch{}
  shown=n.nodeName!=='HEAD'&&n.nodeName!=='SCRIPT'&&n.nodeName!=='svg'}
  if(shown)for(const ch of n.children||[])await visit(ch)};await visit(root)}
async function run(origin,width,height){
 const b=await chromium.launch(process.env.PFMP_BROWSER_EXECUTABLE?{executablePath:process.env.PFMP_BROWSER_EXECUTABLE}:{});const ctx=await b.newContext({...devices['iPhone 13'],viewport:{width,height},locale:'fr-FR',reducedMotion:'reduce'});const pg=await ctx.newPage();pg.on('dialog',d=>d.accept());
 const states={};const take=async n=>{await pg.waitForTimeout(80);if(process.env.SHOTS)await pg.screenshot({path:process.env.SHOTS+'/'+width+'-'+n+'.png'});if(process.env.MODE==='cascade'){await cascade(ctx,pg);states[n]=[];return}states[n]=await pg.evaluate(process.env.MODE==='coverage'?coverage:process.env.MODE==='wrap'?wraps:snapshot)};
 const theme=async(t,r='normal')=>{await pg.click('#theme');await pg.click(`[data-appearance="${t}"]`);await pg.click(`[data-reading="${r}"]`);await pg.click('#closeAppearance')};
 await pg.goto(origin+'/');await pg.waitForSelector('#homeNew');
 // Freeze the date line so both runs render the same text.
 await pg.evaluate(()=>{const e=document.getElementById('homeDate');if(e)e.textContent='Date figée'});
 for(const [t,r] of [['light','normal'],['dark','normal'],['dark','large'],['light','large']]){await theme(t,r);await take('home-'+t+'-'+r)}
 await theme('light','normal');
 await pg.click('#openHomeMore');await take('reglages');await pg.keyboard.press('Escape');
 await pg.click('#homeRecords');await take('mes-fiches');await pg.keyboard.press('Escape');
 await pg.click('#homeNew');await take('nouvelle-fiche');
 await pg.click('#quickClassConfig');await take('choix-classes');await pg.getByLabel('1C-MAC',{exact:true}).check();await pg.click('#rosterApplyClasses');
 await pg.locator('#quickSearchPanel summary').click();await pg.waitForTimeout(200);/* hauteur figée à l'ouverture : attendre avant de saisir, sinon mesure instable */await pg.fill('#quickSearch','02 eleve');await take('recherche');await pg.locator('#quickSearchResults button').first().click();
 await pg.fill('#quickDate','2026-12-17');await take('nouvelle-fiche-prete');await pg.click('#quickSubmit');await pg.waitForSelector('#visitView:not([hidden])');
 await take('visite');await pg.click('#sections > .section:first-child > summary');await take('rubrique-ouverte');
 await theme('dark','large');await take('visite-sombre-agrandi');await theme('light','normal');
 await pg.click('#modeGuide');await take('guide');await pg.evaluate(()=>setMode('overview'));
 await pg.click('#reviewVisit');await take('verification');await pg.keyboard.press('Escape');
 // États ajoutés en V0.71 : parcours guidé (critère, bilan de rubrique), feuille Signatures, Document de visite, apparence, toast.
 await pg.evaluate(()=>{const l=steps();setMode('guide',Math.max(0,l.findIndex(x=>x.k)))});await take('guide-critere');
 await pg.evaluate(()=>showRubricSummary(1));await take('guide-bilan');await pg.evaluate(()=>setMode('overview'));
 await pg.evaluate(()=>showReview());await pg.evaluate(()=>openSignSheet());await take('feuille-signatures');for(let i=0;i<3;i++){await pg.keyboard.press('Escape');await pg.waitForTimeout(60)}
 await pg.evaluate(()=>showReview());await pg.click('#reviewPDF');await pg.waitForTimeout(400);await take('document-visite');
 if(await pg.locator('#finishPreview summary').isVisible()){await pg.click('#finishPreview summary');await take('document-relecture')}
 for(let i=0;i<3;i++){await pg.keyboard.press('Escape');await pg.waitForTimeout(60)}
 await pg.click('#theme');await take('apparence');await pg.keyboard.press('Escape');
 await pg.click('#modeGuide');await pg.click('#openGuideOptions');await take('options-visite');await pg.keyboard.press('Escape');await pg.evaluate(()=>setMode('overview'));
 await pg.click('#sections > .section:last-child > summary');await pg.locator('[data-sign="sigTutor"]').first().click();await take('signature');await pg.click('#signatureCancel');
 await pg.evaluate(()=>scrollTo(0,0));await pg.click('#concealVisit');await take('confidentialite');await pg.click('#privacyResume');
 await pg.click('#backHome');await pg.evaluate(()=>{const e=document.getElementById('homeDate');if(e)e.textContent='Date figée'});await take('accueil-en-cours');
 for(const [opener,name] of [['moreSettings','preferences'],['openPlanning','planning'],['openGrid','grilles'],['openFullBackup','sauvegarde']]){await pg.click('#openHomeMore');if(!(await pg.locator('#'+opener).isVisible()))await pg.locator('#homeAdvancedTools summary').click();await pg.click('#'+opener);await take(name);for(let i=0;i<3;i++){await pg.keyboard.press('Escape');await pg.waitForTimeout(60)}}
 await pg.click('#homeClasses');await pg.click('#rosterAll');await take('mes-classes');await pg.locator('#rosterDialog .roster-row').first().click();await take('fiche-eleve');for(let i=0;i<3;i++)await pg.keyboard.press('Escape');
 await pg.click('#homeClasses');await pg.click('#openRosterImport');await take('ajout-eleve');for(let i=0;i<3;i++)await pg.keyboard.press('Escape');
 await pg.evaluate(()=>toast('Message fictif'));await take('toast');await pg.evaluate(()=>{clearTimeout(toastTimer);document.getElementById('toast').classList.add('hidden')});
 // États ajoutés en V0.81 : écrans principaux en sombre et visite avec « Autre métier ».
 await theme('dark','normal');for(const [opener,name] of [['openHomeMore','reglages'],['homeRecords','mes-fiches'],['homeNew','nouvelle-fiche'],['homeClasses','mes-classes']]){await pg.click('#'+opener);await take(name+'-sombre');for(let i=0;i<3;i++){await pg.keyboard.press('Escape');await pg.waitForTimeout(60)}}
 await theme('light','normal');
 await b.close();return states;
}
// MODE=wrap (V0.85) : morceaux de texte courts (40 caractères au plus) visibles qui se coupent sur plusieurs lignes.
function wraps(){const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){const t=n.textContent.replace(/\s+/g,' ').trim();if(t.length<2||t.length>40)continue;const e=n.parentElement;if(!e||e.closest('[hidden],template,script,style,option,select,#pdfFrame'))continue;
  const r=e.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(e).visibility==='hidden')continue;
  const rg=document.createRange();rg.selectNodeContents(n);const tops=[...rg.getClientRects()].filter(x=>x.width>1).map(x=>Math.round(x.top)).sort((a,b)=>a-b);
  const lines=tops.filter((y,i)=>i===0||y-tops[i-1]>4).length;
  if(lines>1)out.push((e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className.trim()?'.'+e.className.trim().split(/\s+/)[0]:''))+(e.closest('[id]')&&!e.id?' dans #'+e.closest('[id]').id:'')+' « '+t+' » '+lines+' lignes')}
 return out}
(async()=>{
 if(process.env.MODE==='cascade'){const sa=await serve(dirA);const sizes=process.env.SIZES?process.env.SIZES.split(',').map(x=>x.split('x').map(Number)):[[320,568],[390,844],[768,1024],[1024,768]];for(const [w,h] of sizes){await run('http://127.0.0.1:'+sa.address().port,w,h);console.log('taille',w,'faite')}
  fs.writeFileSync(dirB,JSON.stringify({useful:[...useful.keys()],beaten:[...beaten].filter(([k,v])=>!useful.has(k)).map(([k,v])=>[k,v]),sheets:globalThis.sheetMap}));sa.close();return}
 if(process.env.MODE==='wrap'){const sa=await serve(dirA);const sizes=process.env.SIZES?process.env.SIZES.split(',').map(x=>x.split('x').map(Number)):[[320,568]];for(const [w,h] of sizes){const A=await run('http://127.0.0.1:'+sa.address().port,w,h);for(const k of Object.keys(A))for(const x of A[k])console.log(w+'\t'+k+'\t'+x)}sa.close();return}
 if(process.env.MODE==='coverage'){ // Liste des règles jamais appliquées à un élément dans les états parcourus (indice, pas une preuve de règle morte).
  const sa=await serve(dirA);const hit=new Set();for(const [w,h] of [[320,568],[390,844],[1024,768]]){const A=await run('http://127.0.0.1:'+sa.address().port,w,h);for(const k of Object.keys(A))for(const x of A[k])hit.add(x)}
  fs.writeFileSync(dirB||'/tmp/css-coverage.json',JSON.stringify([...hit]));sa.close();console.log('règles atteintes',hit.size);return}
 const sa=await serve(dirA),sb=await serve(dirB);let diffs=0,total=0;
 // V0.93 : iPhone en paysage, iPad en portrait, ordinateur et fenêtre très basse s'ajoutent (SIZES=… pour choisir).
 const sizes=process.env.SIZES?process.env.SIZES.split(',').map(x=>x.split('x').map(Number)):[[320,568],[390,844],[1024,768],[667,331],[820,1180],[1440,900],[320,256]];
 for(const [w,h] of sizes){
  const A=await run('http://127.0.0.1:'+sa.address().port,w,h),B=await run('http://127.0.0.1:'+sb.address().port,w,h);
  for(const k of Object.keys(A)){total++;const a=A[k],bb=B[k];if(a.length!==bb.length){console.log('DIFF',w,k,'element count',a.length,bb.length);diffs++;continue}
   const bad=a.map((x,i)=>x===bb[i]?null:i).filter(i=>i!==null);
   if(bad.length){diffs++;const i=bad[0];const pa=a[i].split(';'),pb=bb[i].split(';');console.log('DIFF',w,k,bad.length,'elements, first',a[i].split('|')[0],pa.filter((p,j)=>p!==pb[j]).slice(0,4).join(' / '),'=>',pb.filter((p,j)=>p!==pa[j]).slice(0,4).join(' / '))}}
 }
 console.log(diffs?diffs+' état(s) différent(s) sur '+total:'Styles calculés identiques sur '+total+' états ('+sizes.length+' tailles).');
 sa.close();sb.close();process.exitCode=diffs?1:0;
})().catch(e=>{console.error(e);process.exit(2)});
