/* V0.6 — Gestion des classes, stockage local. */
const rosterCore = function rosterCore(){
 const norm=s=>String(s??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/\s+/g,' ');
 const identity=(name,cls)=>JSON.stringify([norm(cls),norm(name)]);
 const levels=['3e','cap','bac','cs','tp','dec'];
 function parse(raw){
  raw=String(raw).replace(/^\uFEFF/,''); if(!raw.trim())throw Error('Le fichier est vide.');
  let first=raw.split(/\r?\n/)[0],sep=first.includes(';')?';':first.includes('\t')?'\t':',';
  let rows=[],row=[],cell='',quoted=false,closed=false;
  const push=()=>{row.push(cell);cell='';closed=false};
  const end=()=>{push();if(row.some(v=>v.trim()))rows.push(row);row=[]};
  for(let i=0;i<raw.length;i++){
   let c=raw[i];if(quoted){if(c==='"'){if(raw[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
   if(c===sep){push();continue} if(c==='\r'||c==='\n'){if(c==='\r'&&raw[i+1]==='\n')i++;end();continue}
   if(closed){if(c===' ')continue;throw Error('Caractère inattendu après un champ entre guillemets.')}
   if(c==='"'){if(cell.length)throw Error('Guillemet inattendu dans un champ.');quoted=true}else cell+=c;
  }
  if(quoted)throw Error('Guillemets non fermés.');end();
  if(rows.length<2)throw Error('Ajoutez au moins une ligne d’élève après les en-têtes.');
  if(rows.length>1001)throw Error('Maximum 1 000 élèves par import.');
  return rows;
 }
 function sanitize(item){
  const name=String(item.name??'').trim().replace(/\s+/g,' '),cls=String(item.class??'').trim().replace(/\s+/g,' '),level=String(item.level??'').trim();
  if(!name||!cls||name.length>160||cls.length>80||!levels.includes(level))throw Error('Nom, classe ou profil invalide.');
  const known=classGroup(cls);if(known&&known!==level)throw Error('La classe '+cls+' ne correspond pas au profil '+level+'.');return {name,class:known?cls.toUpperCase():cls,level};
 }
 function readCSV(raw,defaultClass,defaultLevel){
  let rows=parse(raw),h=rows.shift().map(norm),ni=h.indexOf('nom'),pi=h.indexOf('prenom'),fi=h.indexOf('eleve'),ci=h.indexOf('classe'),li=h.indexOf('profil');
  if(fi<0&&ni<0)throw Error('En-tête attendu : élève ou nom;prénom. Classe et profil sont facultatifs si renseignés dans le formulaire.');
  if(new Set(h).size!==h.length)throw Error('Les en-têtes doivent être uniques.');
  return rows.map((r,i)=>{
   if(r.length!==h.length)throw Error('Ligne '+(i+2)+' : nombre de colonnes incorrect.');
   try{return sanitize({name:fi>=0?r[fi]:[r[ni],pi>=0?r[pi]:''].filter(Boolean).join(' '),class:(ci>=0?r[ci]:'')||defaultClass,level:norm((li>=0?r[li]:'')||classGroup((ci>=0?r[ci]:'')||defaultClass)||defaultLevel)})}
   catch(e){throw Error('Ligne '+(i+2)+' : '+e.message)}
  })
 }
 function mergeRoster(old,items){
  let map=new Map(old.map(x=>[identity(x.name,x.class),x])),added=0,duplicates=0,conflicts=0;
  for(let x of items){let k=identity(x.name,x.class),p=map.get(k);if(p){duplicates++;if(p.level!==x.level)conflicts++;continue}map.set(k,x);added++}
  return {items:[...map.values()],added,duplicates,conflicts}
 }
 function csvCell(v){let s=String(v??'');if(/^[\s]*[=+\-@]|\t|\r|\n/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
 function csv(rows){return '\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n')+'\r\n'}
 function compare(a,b,ratingKeys){
  const scores=new Map([['Insuffisant',0],['À renforcer',1],['Satisfaisant',2],['Très satisfaisant',3]]);
  let out={up:0,same:0,down:0};for(let k of ratingKeys){if(!scores.has(a[k])||!scores.has(b[k]))continue;let delta=scores.get(b[k])-scores.get(a[k]);out[delta>0?'up':delta<0?'down':'same']++}return out
 }
 function importSummary(old,items){const m=mergeRoster(old,items),unique=mergeRoster([],items).items,keys=new Set(old.map(x=>identity(x.name,x.class))),counts=new Map();for(const x of unique){const k=norm(x.class),r=counts.get(k)||{class:x.class,total:0,added:0};r.total++;if(!keys.has(identity(x.name,x.class)))r.added++;counts.set(k,r)}return {...m,counts:[...counts.values()].sort((a,b)=>a.class.localeCompare(b.class,'fr'))}}
 // Les exemples ne proviennent d'aucune liste nominative réelle.
 function demoList(classes,count=5){return Object.entries(classes).flatMap(([level,group])=>group.flatMap(cls=>Array.from({length:count},(_,i)=>sanitize({name:'ÉLÈVE FICTIF '+String(i+1).padStart(2,'0'),class:cls,level}))))}
 function classKey(level,cls){return JSON.stringify([level,norm(cls)])}
 function catalog(classes,items){const map=new Map();for(const [level,names] of Object.entries(classes))for(const cls of names)map.set(classKey(level,cls),{level,class:cls,key:classKey(level,cls)});for(const x of items){const key=classKey(x.level,x.class);if(!map.has(key))map.set(key,{level:x.level,class:x.class,key})}return [...map.values()]}
 function selectRows(items,selected,scope,query){const tokens=norm(query).split(' ').filter(Boolean);return items.filter(x=>tokens.length?tokens.every(t=>norm(x.name).includes(t)):scope==='all'||selected.has(classKey(x.level,x.class)))}
 return {norm,identity,parse,sanitize,readCSV,mergeRoster,importSummary,csv,compare,demoList,classKey,catalog,selectRows}
};
(function rosterUI(C){
 let list=[];
 try{list=(Array.isArray(db.roster)?db.roster:[]).map(C.sanitize)}catch(e){toast('La liste de classe enregistrée ne peut pas être lue. Elle n’a pas été modifiée.')}
 if(DEMO_MODE&&!Array.isArray(db.roster)){list=C.demoList(MANSART_CLASSES);db.roster=list}
 let pending=[],selection=null,importToken=0;
 let selected=new Set(Array.isArray(db.followed)?db.followed:[]),draft=new Set(),scope='mine',chooserReturn=null;window.pfmpClassCount=()=>selected.size;window.pfmpClassNames=()=>C.catalog(MANSART_CLASSES,list).filter(x=>selected.has(x.key)).map(x=>x.class);
 globalThis.pfmpPreferredClasses=()=>new Set(selected);
 const q=id=>document.getElementById(id);
 const keyOf=x=>C.identity(x.name,x.class);
 const visits=x=>Object.values(db.records).filter(r=>r.data&&C.identity(r.data.student,r.data.class)===keyOf(x)&&metrics(r.data).started);
 const sorted=x=>visits(x).sort((a,b)=>String(b.data.visit||'').localeCompare(String(a.data.visit||''))||String(b.updated).localeCompare(String(a.updated)));
 const status=r=>metrics(r.data).complete?'Complète':'À terminer';
 function save(items){db.roster=items;list=items;persist(false);paint();return storageOK}
 /* Classe d’exemple : remplace la liste et les classes suivies, puis les rétablit. */
 globalThis.pfmpSetClasses=(items,followed)=>{selected=new Set(followed);db.followed=[...selected];scope='mine';save(items)};
 function current(){return C.selectRows(list,selected,scope,q('rosterSearch').value)}
 function updateHomeCount(){q('rosterCount').textContent=selected.size?selected.size+' classe'+(selected.size===1?'':'s')+' sélectionnée'+(selected.size===1?'':'s'):'Choisir mes classes'}
 function paint(){
  const query=C.norm(q('rosterSearch').value),rows=current().sort((a,b)=>a.class.localeCompare(b.class,'fr',{numeric:true})||a.name.localeCompare(b.name,'fr'));
  q('rosterSelectionCount').textContent=selected.size?selected.size+' classe'+(selected.size===1?'':'s'):'Aucune';
  
  q('rosterMine').setAttribute('aria-pressed',String(scope==='mine'));q('rosterAll').setAttribute('aria-pressed',String(scope==='all'));
  q('rosterScope').hidden=!!query;
  q('rosterResultsTitle').textContent=query?'Résultats de recherche · toutes les classes':scope==='all'?'Toutes les classes':'Mes élèves';
  q('rosterClearSearch').hidden=!q('rosterSearch').value;
  q('rosterStats').hidden=!rows.length;
  const visited=rows.filter(x=>visits(x).length>0).length,complete=rows.filter(x=>visits(x).some(r=>metrics(r.data).complete)).length;
  q('rosterStats').innerHTML=[[rows.length,'Élèves'],[visited,'Avec fiche'],[complete,'Avec fiche complète']].map(([n,t])=>`<div class="stat"><strong>${n}</strong><span>${t}</span></div>`).join('');
  const results=q('rosterList');results.replaceChildren();let last=null;
  for(const x of rows){const key=C.classKey(x.level,x.class);if(key!==last){last=key;const heading=document.createElement('h3');heading.className='roster-class-heading';heading.textContent=x.class+' · '+profiles[x.level].label;results.append(heading)}const b=document.createElement('button');b.type='button';b.className='recentrow roster-row';b.dataset.rosterKey=keyOf(x);const n=visits(x).length;const copy=document.createElement('span'),name=document.createElement('strong'),meta=document.createElement('small'),arrow=document.createElement('span');name.textContent=x.name;meta.textContent=n+' visite'+(n<2?'':'s');arrow.textContent='›';arrow.setAttribute('aria-hidden','true');copy.append(name,meta);b.append(copy,arrow);results.append(b)}
  if(!rows.length){const empty=document.createElement('p');empty.className='note roster-empty';empty.textContent=query?'Aucun élève trouvé. Essayez un autre nom ou prénom.':scope==='mine'&&!selected.size?'Choisissez les classes que vous suivez. Vous pourrez aussi rechercher un élève dans toutes les classes.':'Aucun élève dans cette sélection.';results.append(empty)}
  updateHomeCount();
 }
 function show(){if(q('records').open)q('records').close();paint();q('rosterDialog').showModal()}
 function preview(items){pending=items;const m=C.importSummary(list,pending);q('rosterImportStatus').textContent=plural(m.added,'nouvelle inscription','nouvelles inscriptions')+' · '+plural(m.duplicates,'doublon ignoré','doublons ignorés')+(m.conflicts?' · '+plural(m.conflicts,'profil différent','profils différents')+' : profil existant conservé':'')+'\n'+m.counts.map(r=>r.class+' : '+r.total+' dans le fichier, '+r.added+' à ajouter').join('\n');q('rosterCommit').disabled=!m.added}
 function resetImport(){importToken++;pending=[];q('rosterFile').value='';q('rosterImportStatus').textContent='';q('rosterCommit').disabled=true}
 function showStudent(x){
  selection=x;q('rosterStudentName').textContent=x.name;q('rosterStudentMeta').textContent=x.class+' · '+profiles[x.level].label;
  const rec=sorted(x);q('rosterHistory').innerHTML=rec.length?rec.map(r=>`<button class="recentrow roster-row" data-history-id="${esc(r.id)}"><span><strong>${esc(r.data.period||'Période non renseignée')}</strong><small>${esc(/^\d{4}-\d{2}-\d{2}$/.test(r.data.visit||'')?r.data.visit.split('-').reverse().join('/'):(r.data.visit||'Date non renseignée'))} · ${esc(r.data.company||'Entreprise non renseignée')} · ${esc(status(r))}</small></span><span aria-hidden="true">›</span></button>`).join(''):'<p class="note">Aucune visite enregistrée pour cet élève.</p>';
  const dated=rec.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.data.visit||'')&&profileOf(r.data)===x.level&&metrics(r.data).complete);
  const recent=dated[0],previous=recent&&dated.find(r=>r.data.visit<recent.data.visit);
  if(previous){const prior=new Map(configFor(previous.data).flatMap(s=>s.ratings||[])),keys=configFor(recent.data).flatMap(s=>s.ratings||[]).filter(([k,label])=>prior.get(k)===label).map(([k])=>k),v=C.compare(previous.data,recent.data,keys),n=v.up+v.same+v.down;q('rosterCompare').textContent=n?`Entre ${recordLogic.frenchDate(previous.data.visit)} et ${recordLogic.frenchDate(recent.data.visit)} : ${plural(v.up,'critère')} en progression, ${plural(v.same,'stable')}, ${v.down} en recul, sur ${plural(n,'critère comparable','critères comparables')}. Les réponses « Non observé » sont exclues.`:'Aucun critère comparable dans les deux fiches.'}
  else q('rosterCompare').textContent='La comparaison requiert deux fiches complètes, datées de jours différents, du même profil.';
  q('prepCompany').value='';q('prepJob').value='';{const s=globalThis.pfmpStage?.(x)||{};q('prepPeriod').value=periodText(s.start,s.end)}q('prepDate').value=globalThis.pfmpPlanned?.({student:x.name,class:x.class,level:x.level})?.date||'';q('rosterDialog').close();q('rosterStudent').showModal();
 }
 q('homeClasses').onclick=show;q('recordsClasses').onclick=show;
 q('closeRoster').onclick=()=>q('rosterDialog').close();
 const chooser=q('rosterClassChooser');
 function draftCount(){q('rosterDraftCount').textContent=draft.size+' classe'+(draft.size<2?'':'s')+' sélectionnée'+(draft.size<2?'':'s');q('rosterClearClasses').disabled=!draft.size}
 function paintChooser(){const parent=q('rosterClassOptions'),catalog=C.catalog(MANSART_CLASSES,list);parent.replaceChildren();for(const level of Object.keys(MANSART_CLASSES)){const group=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=profiles[level].label;group.append(legend);for(const item of catalog.filter(x=>x.level===level)){const label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span');input.type='checkbox';input.value=item.key;input.checked=draft.has(item.key);name.textContent=item.class;input.addEventListener('change',()=>{if(input.checked)draft.add(item.key);else draft.delete(item.key);draftCount()});label.append(input,name);group.append(label)}parent.append(group)}draftCount()}
 function returnRoster(applied=false){if(chooser.open)chooser.close();const callback=chooserReturn;chooserReturn=null;if(callback){callback(applied===true);return}show();q('rosterChooseClasses').focus({preventScroll:true})}
 function openChooser(callback=null){chooserReturn=callback;draft=new Set(selected);paintChooser();if(q('rosterDialog').open)q('rosterDialog').close();chooser.showModal();chooser.scrollTop=0}
 globalThis.pfmpConfigureClasses=callback=>openChooser(callback);
 q('rosterChooseClasses').onclick=()=>openChooser();
 q('rosterCancelClasses').onclick=()=>returnRoster(false);chooser.addEventListener('cancel',e=>{e.preventDefault();returnRoster(false)});
 q('rosterClearClasses').onclick=()=>{draft.clear();paintChooser()};
 q('rosterApplyClasses').onclick=()=>{selected=new Set(draft);db.followed=[...selected];persist(false);scope='mine';q('rosterSearch').value='';returnRoster(true)};
 q('rosterMine').onclick=()=>{scope='mine';paint()};q('rosterAll').onclick=()=>{scope='all';paint()};
 q('rosterSearch').oninput=paint;q('rosterClearSearch').onclick=()=>{q('rosterSearch').value='';paint();q('rosterSearch').focus()};
 q('openRosterImport').onclick=()=>{resetImport();const own=C.catalog(MANSART_CLASSES,list).filter(x=>selected.has(x.key));q('rosterDefaultClass').value=(own.length===1?own[0].class:db.settings.class)||'';q('rosterDefaultLevel').value=(own.length===1?own[0].level:classGroup(q('rosterDefaultClass').value))||profileOf(db.settings);q('rosterDialog').close();syncClassPicker('rosterDefaultLevel','rosterDefaultClass','rosterDefaultClassPicker');q('rosterImport').showModal()};
 q('closeRosterImport').onclick=()=>{q('rosterImport').close();show()};
 q('rosterTemplate').onclick=()=>download(new Blob([C.csv([['nom','prénom','classe','profil'],['EXEMPLE','Élève','3PM','3e']])],{type:'text/csv;charset=utf-8'}),'modele-classe.csv');
 q('rosterFile').onchange=e=>{e.target.value=''};
 q('rosterDefaultClass').oninput=q('rosterDefaultLevel').onchange=resetImport;
 q('demoRoster').onclick=()=>{const cls=q('rosterDefaultClass').value,level=q('rosterDefaultLevel').value;if(!cls){q('rosterImportStatus').textContent='Choisissez une classe avant de charger les exemples.';return}try{preview(Array.from({length:5},(_,i)=>C.sanitize({name:'ÉLÈVE FICTIF '+String(i+1).padStart(2,'0'),class:cls,level})))}catch(e){q('rosterImportStatus').textContent=e.message}};q('rosterCommit').onclick=()=>{if(!pending.length)return;const m=C.mergeRoster(list,pending);if(list.length+m.added>5000){q('rosterImportStatus').textContent='Maximum 5 000 élèves.';return}const ok=save(m.items);resetImport();q('rosterImport').close();show();toast(ok?plural(m.added,'élève ajouté','élèves ajoutés')+'.':'Liste modifiée en mémoire : exportez-la immédiatement.')};
 q('rosterManual').onsubmit=e=>{e.preventDefault();try{const x=C.sanitize({name:q('manualName').value,class:q('rosterDefaultClass').value,level:q('rosterDefaultLevel').value}),m=C.mergeRoster(list,[x]);if(!m.added)throw Error('Élève déjà présent dans cette classe.');if(list.length>=5000)throw Error('Maximum 5 000 élèves.');const ok=save(m.items);q('manualName').value='';q('rosterImport').close();show();toast(ok?'Élève ajouté.':'Élève ajouté en mémoire seulement. Exportez la liste.')}catch(err){q('rosterImportStatus').textContent=err.message}};
 q('rosterList').onclick=e=>{let b=e.target.closest('[data-roster-key]');if(!b)return;const x=list.find(x=>keyOf(x)===b.dataset.rosterKey);if(x)showStudent(x)};
 q('closeRosterStudent').onclick=()=>{q('rosterStudent').close();show()};
 q('rosterHistory').onclick=e=>{let b=e.target.closest('[data-history-id]');if(b){q('rosterStudent').close();switchRecord(b.dataset.historyId)}};
 q('rosterRemove').onclick=()=>{if(selection&&confirm('Retirer cet élève de la liste ? Ses fiches de visite seront conservées.')){const ok=save(list.filter(x=>keyOf(x)!==keyOf(selection)));q('rosterStudent').close();show();toast(ok?'Élève retiré de la liste.':'Modification en mémoire seulement.')}};
 q('prepareVisit').onsubmit=e=>{e.preventDefault();if(!selection)return;const period=q('prepPeriod').value.trim(),date=q('prepDate').value,company=q('prepCompany').value.trim(),job=q('prepJob').value.trim();
  if(visits(selection).some(r=>C.norm(r.data.period)===C.norm(period)&&r.data.visit===date)&&!confirm('Une fiche existe déjà pour cette période et cette date. Créer une nouvelle visite distincte ?'))return;
  const r=fresh();Object.assign(r.data,{student:selection.name,class:selection.class,level:selection.level,period,visit:date,company,job});delete r.data.customGrid;adoptDefaultGrid(r.data);db.records[r.id]=r;q('rosterStudent').close();globalThis.pfmpLinkVisit?.(r);switchRecord(r.id,'overview');toast(storageOK?'Visite préparée.':'Visite créée en mémoire seulement. Exportez une sauvegarde.')};
 q('rosterExport').onclick=()=>{if(DEMO_MODE){toast('Export nominatif désactivé dans la démonstration.');return}download(new Blob([C.csv([['élève','classe','profil'],...list.map(x=>[x.name,x.class,x.level])])],{type:'text/csv;charset=utf-8'}),'listes-classes.csv')};
 q('rosterSummary').onclick=()=>{if(DEMO_MODE){toast('Export nominatif désactivé dans la démonstration.');return}const rows=current();download(new Blob([C.csv([['Élève','Classe','Profil','Nombre de visites','Fiches complètes','Dernière date de visite','Dernière période'],...rows.map(x=>{let r=sorted(x);return [x.name,x.class,x.level,r.length,r.filter(z=>metrics(z.data).complete).length,r[0]?.data.visit||'',r[0]?.data.period||'']})])],{type:'text/csv;charset=utf-8'}),'bilan-classe.csv')};
 // Refresh home count when reopening the home page.
 const original=renderHome;renderHome=function(){original();updateHomeCount()};paint();
})(rosterCore());
