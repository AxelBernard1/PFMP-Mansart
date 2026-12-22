/* V0.7 — Organisation pédagogique */
function syncClassPicker(levelId,valueId,pickerId,clearMismatch=false){
 const level=document.getElementById(levelId).value,input=document.getElementById(valueId),picker=document.getElementById(pickerId);
 if(clearMismatch&&classGroup(input.value)&&classGroup(input.value)!==level)input.value='';
 picker.innerHTML=classOptions(level,input.value);
 input.hidden=true;
 picker.onchange=()=>{
  if(picker.value==='__custom__'){input.hidden=false;input.focus();return}
  input.hidden=true;input.value=picker.value;
  input.dispatchEvent(new Event('input',{bubbles:true}));
 };
}
function validateBackupCore(){
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const textValue=(x,n)=>typeof x==='string'&&x.length<=n;
 const safeKey=k=>typeof k==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k);
 const img=(x,mime,n)=>textValue(x,n)&&new RegExp('^data:image/'+mime+';base64,[A-Za-z0-9+/]+={0,2}$').test(x)&&x.split(',')[1].length%4===0;
 const knownFields=new Set(baseCfg.flatMap(s=>(s.fields||[]).map(([k])=>k)).concat('signatureNote'));
 const groups=new Map(baseCfg.flatMap(s=>s.groups||[]).map(g=>[g[0],g]));
 const ratingKeys=new Set(Object.keys(profiles).flatMap(level=>configFor({level}).flatMap(s=>(s.ratings||[]).map(r=>r[0]))));
 function data(x){
  if(!object(x))throw Error('Fiche invalide.');
  let y={};const custom=gridLabels(x.customGrid);
  for(let [k,v] of Object.entries(x)){
   if(k==='level'){if(!Object.hasOwn(profiles,v))throw Error('Profil inconnu.')}
   else if(k==='customGrid'){y[k]=custom;continue}
   else if(k==='logo'){if(v!==''&&!img(v,'jpeg',500000))throw Error('Logo invalide.')}
   else if(sigs.some(([id])=>id===k)){if(v!==''&&!img(v,'png',2000000))throw Error('Signature invalide.')}
   else if(groups.has(k)){const g=groups.get(k);if(g[3]?!Array.isArray(v)||v.length>g[2].length||v.some(x=>!g[2].includes(x)):v!==''&&!g[2].includes(v))throw Error('Choix invalide : '+k)}
   else if(ratingKeys.has(k)||/^customRating(?:[0-9]|1[01])$/.test(k)){if(k.startsWith('customRating')&&Number(k.slice(12))>=custom.length)throw Error('Critère personnalisé absent.');if(v!==''&&!scales.includes(v))throw Error('Évaluation invalide.')}
   else if(k==='periodStart'||k==='periodEnd'){if(v!==''&&!(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)))throw Error('Date de stage invalide.')}
   else if(knownFields.has(k)){if(!textValue(v,50000))throw Error('Champ invalide : '+k)}
   else throw Error('Champ de fiche inconnu : '+k);
   y[k]=v;
  }
  return y;
 }
 function record(r,id){
  if(!object(r)||!safeKey(id)||!textValue(r.updated,100)||Number.isNaN(Date.parse(r.updated)))throw Error('Identifiant ou date de fiche invalide.');
  const out={id,updated:r.updated,data:data(r.data)};const m=r.lastStep;if(m&&Number.isInteger(m.section)&&m.section>=0&&m.section<8&&typeof m.criterion==='string'&&m.criterion.length<=100)out.lastStep={section:m.section,criterion:m.criterion};return out
 }
 function state(p){
  if(!object(p)||p.format!=='mansart-2'||!object(p.state))throw Error('Format de sauvegarde complète inconnu.');
  const d=p.state;
  if(!object(d.records)||Object.keys(d.records).length>1000)throw Error('Liste de fiches invalide.');
  const records=Object.fromEntries(Object.entries(d.records).map(([id,r])=>[id,record(r,id)]));
  if(!safeKey(d.active)||!Object.hasOwn(records,d.active))throw Error('Fiche active absente.');
  if(!object(d.settings)||!['light','dark','system'].includes(d.theme))throw Error('Préférences invalides.');
  let settings={};for(let k of ['school','teacher','class']){if(d.settings[k]!==undefined){if(!textValue(d.settings[k],160))throw Error('Préférence invalide.');settings[k]=d.settings[k]}}
  if(d.settings.logo!==undefined){if(d.settings.logo!==''&&!img(d.settings.logo,'jpeg',500000))throw Error('Logo des réglages invalide.');settings.logo=d.settings.logo}
  if(d.settings.level!==undefined){if(!Object.hasOwn(profiles,d.settings.level))throw Error('Profil des réglages invalide.');settings.level=d.settings.level}
  if(!Array.isArray(d.roster??[])||(d.roster??[]).length>5000)throw Error('Liste de classe invalide.');
  let roster=(d.roster??[]).map(rosterCore().sanitize);
  if(rosterCore().mergeRoster([],roster).items.length!==roster.length)throw Error('Doublons dans la liste de classe.');
  if(!object(d.grids??{})||Object.keys(d.grids??{}).length>500)throw Error('Grilles invalides.');
  let grids={};for(let [k,v] of Object.entries(d.grids??{})){if(k.startsWith('profil:')?!Object.hasOwn(profiles,k.slice(7)):!k.trim()||k.length>80||['__proto__','constructor','prototype'].includes(k))throw Error('Nom de grille invalide.');grids[k]=gridLabels(v)}
  /* V1.0-B : visites fixées, dates de stage par classe et classes suivies ; absentes des anciennes sauvegardes. */
  const day=x=>x===''||typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),classKey=k=>textValue(k,200)&&/^\["(3e|cap|bac|cs|tp|dec)",".+"\]$/.test(k);
  if(!object(d.visits??{})||Object.keys(d.visits??{}).length>1000||!object(d.stages??{})||Object.keys(d.stages??{}).length>500||!Array.isArray(d.followed??[])||(d.followed??[]).length>500)throw Error('Suivi des visites invalide.');
  const visits=Object.fromEntries(Object.entries(d.visits??{}).map(([id,v])=>{if(!object(v)||!safeKey(id)||!Object.hasOwn(profiles,v.level)||!textValue(v.student,160)||!v.student.trim()||!textValue(v.class,80)||!textValue(v.company,160)||!textValue(v.tutor,160)||!day(v.date)||typeof v.done!=='boolean'||v.record!==null&&!safeKey(v.record))throw Error('Visite prévue invalide.');return [id,{id,student:v.student,class:v.class,level:v.level,company:v.company,tutor:v.tutor,date:v.date,done:v.done,record:v.record!==null&&Object.hasOwn(records,v.record)?v.record:null}]}));
  const stages=Object.fromEntries(Object.entries(d.stages??{}).map(([k,s])=>{if(!classKey(k)||!object(s)||!day(s.start)||!day(s.end))throw Error('Dates de stage invalides.');return [k,{start:s.start,end:s.end}]})),followed=(d.followed??[]).map(k=>{if(!classKey(k))throw Error('Classe suivie invalide.');return k});
  return {records,active:d.active,settings,theme:d.theme,autoNext:d.autoNext!==false,roster,grids,visits,stages,followed};
 }
 return {data,record,state};
}
function backupCrypto(){
 const iterations=600000;
 const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
 function requireCrypto(){if(!globalThis.crypto?.subtle)throw Error('Chiffrement indisponible : ouvrez le site HTTPS dans Safari ou Chrome.')}
 function encode64(a){let out='';for(let i=0;i<a.length;i+=32768)out+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(out)}
 function decode64(s,limit){if(typeof s!=='string'||s.length>limit||s.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('Sauvegarde chiffrée invalide.');return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
 async function derive(password,salt,usage){const bytes=enc.encode(password);try{const material=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);return await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},material,{name:'AES-GCM',length:256},false,[usage])}finally{bytes.fill(0)}}
 async function encrypt(payload,password){
  requireCrypto();if(typeof password!=='string'||password.length<12||password.length>256)throw Error('Choisissez un mot de passe de 12 à 256 caractères.');
  const plain=enc.encode(JSON.stringify(payload));let bytes;try{if(plain.length>16*1024*1024)throw Error('Sauvegarde trop volumineuse.');var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const k=await derive(password,salt,'encrypt');bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128},k,plain))}finally{plain.fill(0)}
  return {format:'mansart-encrypted-1',kdf:'PBKDF2-SHA256',iterations,cipher:'AES-256-GCM',salt:encode64(salt),iv:encode64(iv),ciphertext:encode64(bytes)}
 }
 async function decrypt(envelope,password){
  requireCrypto();if(typeof password!=='string'||!password||password.length>256)throw Error('Mot de passe invalide.');
  if(envelope.format!=='mansart-encrypted-1'||envelope.iterations!==iterations||envelope.kdf!=='PBKDF2-SHA256'||envelope.cipher!=='AES-256-GCM')throw Error('Format chiffré non reconnu.');
  const salt=decode64(envelope.salt,24),iv=decode64(envelope.iv,16),bytes=decode64(envelope.ciphertext,30*1024*1024);
  if(salt.length!==16||iv.length!==12||bytes.length<16)throw Error('Sauvegarde chiffrée invalide.');
  try{const k=await derive(password,salt,'decrypt');const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,tagLength:128},k,bytes));try{return JSON.parse(dec.decode(plain))}finally{plain.fill(0)}}catch(e){throw Error('Mot de passe incorrect ou fichier altéré.')}
 }
 return {encrypt,decrypt}
}
(function organisationUI(){
 const q=id=>document.getElementById(id);
 const opts=(items,first)=>'<option value="">'+esc(first)+'</option>'+items.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
 const levelOptions=Object.entries(profiles).map(([v,p])=>[v,p.label]).sort((a,b)=>['3e','cap','bac','cs','tp','dec'].indexOf(a[0])-['3e','cap','bac','cs','tp','dec'].indexOf(b[0]));
 const oldSettings=q('settingsBtn').onclick;q('settingsBtn').onclick=()=>{oldSettings();syncClassPicker('defaultLevel','defaultClass','defaultClassPicker')};
 q('defaultLevel').onchange=()=>syncClassPicker('defaultLevel','defaultClass','defaultClassPicker',true);
 const oldRoster=q('rosterDefaultLevel').onchange;q('rosterDefaultLevel').onchange=()=>{oldRoster?.();syncClassPicker('rosterDefaultLevel','rosterDefaultClass','rosterDefaultClassPicker',true)};
 function schoolYear(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';let y=Number(date.slice(0,4)),m=Number(date.slice(5,7));return String(m>=9?y:y-1)}
 const yearNow=()=>{let t=new Date();return String(t.getFullYear()-(t.getMonth()<8?1:0))};
 const yearLabel=y=>y+'–'+(Number(y)+1);
 let planEntries=[];
 function updatePlan(){
  let records=Object.values(db.records).filter(r=>metrics(r.data).started),year=q('planYear').value,lev=q('planLevel').value,cl=q('planClass').value,period=q('planPeriod').value;
  let dated=records.filter(r=>!year||(year==='__undated__'?!schoolYear(r.data.visit):schoolYear(r.data.visit)===year));
  let byLevel=dated.filter(r=>!lev||profileOf(r.data)===lev),classes=[...new Set([...(lev?MANSART_CLASSES[lev]:Object.values(MANSART_CLASSES).flat()),...byLevel.map(r=>r.data.class).filter(Boolean)])].sort((a,b)=>a.localeCompare(b,'fr'));
  q('planClass').innerHTML=opts(classes.map(c=>[c,c]),'Toutes les classes');if(classes.includes(cl))q('planClass').value=cl;else cl='';
  let byClass=byLevel.filter(r=>!cl||r.data.class===cl),periods=[...new Set(byClass.map(r=>r.data.period).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  q('planPeriod').innerHTML=opts(periods.map(p=>[p,p]),'Toutes les périodes');if(periods.includes(period))q('planPeriod').value=period;else period='';
  planEntries=byClass.filter(r=>!period||r.data.period===period).sort((a,b)=>(a.data.visit||'9999').localeCompare(b.data.visit||'9999')||String(a.data.student||'').localeCompare(String(b.data.student||''),'fr'));
  const complete=planEntries.filter(r=>metrics(r.data).complete).length;
  q('planStats').innerHTML=[[planEntries.length,'Fiches'],[complete,'Complètes'],[planEntries.length-complete,'À terminer']].map(([n,t])=>'<div class="stat"><strong>'+n+'</strong><span>'+t+'</span></div>').join('');
  let prev=null;q('planList').innerHTML=planEntries.length?planEntries.map(r=>{let date=r.data.visit||'Sans date',heading=date!==prev?'<h3 class="roster-section">'+esc(date==='Sans date'?date:date.split('-').reverse().join('/'))+'</h3>':'';prev=date;return heading+'<button class="recentrow roster-row" data-plan-id="'+esc(r.id)+'"><span><strong>'+esc(r.data.student||'Fiche sans nom')+'</strong><small>'+esc([r.data.class,r.data.company,r.data.period,metrics(r.data).complete?'Complète':'À terminer'].filter(Boolean).join(' · '))+'</small></span><span aria-hidden="true">›</span></button>'}).join(''):'<p class="note">Aucune fiche pour cette sélection.</p>';
 }
 q('openPlanning').onclick=()=>{let yrs=[...new Set([yearNow(),...Object.values(db.records).map(r=>schoolYear(r.data.visit)).filter(Boolean)])].sort().reverse();q('planYear').innerHTML=opts([...yrs.map(y=>[y,yearLabel(y)]),['__undated__','Sans date']],'Toutes les années');q('planYear').value=yearNow();q('planLevel').innerHTML=opts(levelOptions,'Toutes les formations');q('planClass').value='';q('planPeriod').value='';updatePlan();q('planningDialog').showModal()};
 q('closePlanning').onclick=()=>q('planningDialog').close();
 for(let id of ['planYear','planLevel','planClass','planPeriod'])q(id).onchange=()=>{if(id==='planLevel'){q('planClass').value='';q('planPeriod').value=''}if(id==='planClass')q('planPeriod').value='';updatePlan()};
 q('planList').onclick=e=>{let b=e.target.closest('[data-plan-id]');if(b){q('planningDialog').close();switchRecord(b.dataset.planId)}};
 q('planExport').onclick=()=>DEMO_MODE?toast('Export nominatif désactivé dans la démonstration.'):download(new Blob([rosterCore().csv([['Élève','Classe','Formation','Entreprise','Période','Date de visite','État de la fiche'],...planEntries.map(r=>[r.data.student,r.data.class,profiles[profileOf(r.data)].label,r.data.company,r.data.period,r.data.visit,metrics(r.data).complete?'Complète':'À terminer'])])],{type:'text/csv;charset=utf-8'}),'bilan-annuel-mansart.csv');
 function gridKey(){let k=q('gridClass').value||'profil:'+q('gridLevel').value;if(['__proto__','constructor','prototype'].includes(k))throw Error('Nom de classe non autorisé.');return k}
 function showGridText(){let k=gridKey();q('gridText').value=(db.grids[k]??[]).join('\n');q('gridStatus').textContent=k.startsWith('profil:')?'Grille par défaut de la formation.':Object.hasOwn(db.grids,k)?'Grille spécifique à cette classe.':'Aucune grille spécifique : la formation est utilisée.'}
 function setGridClass(selected=''){let level=q('gridLevel').value;let classes=[...new Set([...(MANSART_CLASSES[level]||[]),...Object.values(db.records).filter(r=>profileOf(r.data)===level).map(r=>r.data.class).filter(Boolean)])];q('gridClass').innerHTML=opts(classes.map(c=>[c,c]),'Toute la formation');if(classes.includes(selected))q('gridClass').value=selected;showGridText()}
 const labels=()=>gridLabels(q('gridText').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean));
 q('openGrid').onclick=()=>{q('gridLevel').innerHTML=levelOptions.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');q('gridLevel').value=profileOf(d);setGridClass(d.class);q('gridDialog').showModal()};
 q('closeGrid').onclick=()=>q('gridDialog').close();q('gridLevel').onchange=()=>setGridClass();q('gridClass').onchange=showGridText;
 q('gridSave').onclick=()=>{try{let l=labels(),k=gridKey();if(!l.length&&q('gridClass').value)delete db.grids[k];else db.grids[k]=l;persist(false);q('gridStatus').textContent=storageOK?'Grille enregistrée pour les prochaines fiches. Les anciennes restent inchangées.':'Grille en mémoire uniquement : exportez une sauvegarde.'}catch(e){q('gridStatus').textContent=e.message}};
 q('gridApply').onclick=()=>{try{let l=labels();if(profileOf(d)!==q('gridLevel').value||(q('gridClass').value&&q('gridClass').value!==d.class))throw Error('La fiche active ne correspond pas à cette formation ou classe.');if(JSON.stringify(l)===JSON.stringify(d.customGrid||[])){q('gridStatus').textContent='La fiche contient déjà cette grille.';return}if(!confirm('Appliquer ces critères à la fiche active ? Les réponses personnalisées et les signatures seront effacées. Les autres critères restent inchangés.'))return;invalidateSignatures();for(let i=0;i<12;i++)delete d['customRating'+i];if(l.length)d.customGrid=l;else delete d.customGrid;render();persist();q('gridDialog').close();setMode('overview');toast('Grille appliquée. Vérifiez le bilan.')}catch(e){q('gridStatus').textContent=e.message}};
 const V=validateBackupCore(),crypt=backupCrypto();let exportGeneration=0;
 function resetBackup(){exportGeneration++;q('fullBackupStatus').textContent='';q('fullExport').disabled=false;for(const id of ['exportPassword','exportPasswordConfirm'])q(id).value=''}
 q('openFullBackup').onclick=()=>{resetBackup();q('fullBackupDialog').showModal()};
 q('closeFullBackup').onclick=()=>{resetBackup();q('fullBackupDialog').close()};
 q('fullBackupDialog').addEventListener('cancel',resetBackup);
 q('fullExport').onclick=async()=>{const dialog=q('fullBackupDialog'),b=q('fullExport');if(!dialog.open||b.disabled)return;const token=++exportGeneration;b.disabled=true;let password=q('exportPassword').value,confirmation=q('exportPasswordConfirm').value;q('exportPassword').value=q('exportPasswordConfirm').value='';try{if(password!==confirmation)throw Error('Les mots de passe ne correspondent pas.');const payload={format:'mansart-2',state:V.state({format:'mansart-2',state:db})};q('fullBackupStatus').textContent='Chiffrement en cours…';const output=await crypt.encrypt(payload,password);if(token!==exportGeneration||!dialog.open)return;download(new Blob([JSON.stringify(output)],{type:'application/json'}),'pfmp-demo-protege-'+new Date().toISOString().slice(0,10)+'.json');q('fullBackupStatus').textContent='Sauvegarde chiffrée préparée. Conservez le mot de passe séparément.'}catch(e){if(token===exportGeneration&&dialog.open)q('fullBackupStatus').textContent='Export impossible : '+e.message}finally{password=confirmation='';if(token===exportGeneration)b.disabled=false}};
 q('importFile').onchange=e=>{e.target.value=''};
})();
