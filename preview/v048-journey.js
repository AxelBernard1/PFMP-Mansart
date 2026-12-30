/* V0.9 — démarrage rapide et options du parcours */
const journeyCore=function journeyCore(){
 function validate(level,choice,other,student){
  if(!Object.hasOwn(profiles,level))throw Error('Choisissez une formation.');
  const cls=String(choice==='__custom__'?other:choice||'').trim();
  if(!cls||cls.length>80||cls==='__custom__')throw Error('Renseignez la classe.');
  const known=classGroup(cls);if(known&&known!==level)throw Error('Cette classe appartient à une autre formation.');
  if(choice!=='__custom__'&&!(MANSART_CLASSES[level]||[]).includes(cls)&&!known)throw Error('Choisissez une classe ou « Autre classe ».');
  const name=String(student||'').trim().replace(/\s+/g,' ');if(!name||name.length>160)throw Error('Renseignez le nom et le prénom de l’élève.');
  return {level,class:known?cls.toUpperCase():cls,student:name};
 }
 function candidates(roster,level,cls){
  let n=rosterCore().norm;return (Array.isArray(roster)?roster:[]).filter(x=>x&&x.level===level&&n(x.class)===n(cls)&&typeof x.name==='string').map(x=>x.name).sort((a,b)=>a.localeCompare(b,'fr'));
 }
 function preferredCatalog(roster,selected){const R=rosterCore();return R.catalog(MANSART_CLASSES,Array.isArray(roster)?roster:[]).filter(x=>selected.has(x.key)).sort((a,b)=>a.class.localeCompare(b.class,'fr',{numeric:true})||a.level.localeCompare(b.level))}
 function initialPreferred(own,last){const R=rosterCore();const key=last?R.classKey(last.level,last.class):'';return own.find(x=>x.key===key)?.key||(own.length===1?own[0].key:'')}
 function searchStudents(roster,selected,scope,query){const R=rosterCore(),tokens=R.norm(query).split(' ').filter(Boolean);if(!tokens.length)return [];return (Array.isArray(roster)?roster:[]).filter(x=>tokens.every(t=>R.norm(x.name).includes(t))&&(scope==='all'||selected.has(R.classKey(x.level,x.class)))).sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true})||a.class.localeCompare(b.class,'fr',{numeric:true}))}
 function sameIdentity(a,b){const R=rosterCore();return !!a&&!!b&&!!R.norm(a.student)&&!!R.norm(b.student)&&!!R.norm(a.class)&&!!R.norm(b.class)&&a.level===b.level&&R.norm(a.class)===R.norm(b.class)&&R.norm(a.student)===R.norm(b.student)}
 function duplicateVisit(records,identity){if(!identity?.visit)return null;return Object.values(records).filter(r=>r.data&&sameIdentity(r.data,identity)&&r.data.visit===identity.visit).sort((a,b)=>String(b.updated).localeCompare(String(a.updated)))[0]||null}
 function restoredScope(applied,priorScope){return applied?'mine':priorScope}
 return {validate,candidates,preferredCatalog,initialPreferred,searchStudents,sameIdentity,duplicateVisit,restoredScope};
};
(function journeyUI(C){
 const q=id=>document.getElementById(id);
 const modal=q('quickStart'),form=q('quickForm'),level=q('quickLevel'),cls=q('quickClass'),other=q('quickOther'),student=q('quickStudent'),students=q('quickStudents'),submit=q('quickSubmit'),hint=q('quickHint'),error=q('quickError');
 // Native select is reliable on touch screens; manual entry remains possible.
 const picker=q('quickStudentPicker'),manualWrap=q('quickStudentManual');
 const ownPicker=q('quickOwnClass'),ownWrap=q('quickOwnWrap'),levelWrap=q('quickLevelWrap'),classWrap=q('quickClassWrap');let scope='all',stageKey='',stageAuto='',whoKey='',dateAuto='';
 const preferred=()=>C.preferredCatalog(db.roster,globalThis.pfmpPreferredClasses?.()||new Set());
 const selectedClass=()=>cls.value==='__custom__'?other.value.trim():cls.value;
 const search=q('quickSearch'),searchPanel=q('quickSearchPanel'),searchResults=q('quickSearchResults');
 const selections=()=>globalThis.pfmpPreferredClasses?.()||new Set();
 function clearSearch(){search.value='';searchResults.replaceChildren();q('quickSearchStatus').textContent='';searchPanel.open=false}
 function check(){
  setText(error,'');
  /* Dates de stage de la classe et date déjà fixée pour l’élève, proposées tant que l’enseignant n’en a pas saisi d’autres. */
  const sk=level.value+selectedClass(),a=q('quickPeriodStart'),b=q('quickPeriodEnd');if(sk!==stageKey){stageKey=sk;if(a.value+b.value===stageAuto){const s=globalThis.pfmpStage?.({level:level.value,class:selectedClass()})||{};a.value=s.start||'';b.value=s.end||'';stageAuto=a.value+b.value}}
  const date=q('quickDate'),status=q('quickReadyStatus'),who=sk+student.value;if(who!==whoKey){whoKey=who;if(date.value===dateAuto)date.value=dateAuto=globalThis.pfmpPlanned?.({level:level.value,class:selectedClass(),student:student.value})?.date||localDate();sizeDatePills();frenchDates()}
 let message='';
  if(scope==='mine'&&!ownPicker.value)message='Choisissez une de vos classes.';
  else if(!level.value)message='Choisissez une formation.';
  else if(!selectedClass())message='Renseignez la classe.';
  else if(picker.disabled||!picker.value)message='Choisissez un élève.';
  else if(picker.value==='__manual__'&&!student.value.trim())message='Renseignez un nom et un prénom fictifs.';
  else{try{C.validate(level.value,cls.value,other.value,student.value)}catch(e){message=e.message}}
  if(!message&&(!date.value||!date.validity.valid))message='Renseignez une date de visite valide.';
  const ps=q('quickPeriodStart').value,pe=q('quickPeriodEnd').value;q('quickPeriodEnd').min=ps;if(!message&&ps&&pe&&pe<ps)message='La fin du stage doit suivre son début.';
  submit.disabled=!!message;
  const next=message||'Prête à créer';status.classList.toggle('is-ready',!message);
  if(status.textContent!==next)status.textContent=next;
  refreshHistory()
 }
 function updateStudents(reset=true){
  if(reset)student.value='';
  const names=C.candidates(db.roster,level.value,selectedClass());
  const ready=!!level.value&&!!selectedClass();
  students.replaceChildren();
  picker.disabled=!ready;picker.required=ready;
  picker.innerHTML=ready?'<option value="">Choisir un élève…</option>'+names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'<option value="__manual__">Saisir un autre élève fictif</option>':'<option value="">Choisir d’abord une classe</option>';
  if(ready&&names.includes(student.value))picker.value=student.value;
  else if(ready&&student.value)picker.value='__manual__';
  const manual=ready&&picker.value==='__manual__';manualWrap.hidden=!manual;student.disabled=!manual;student.required=manual;
  hint.textContent=!ready?'':names.length?names.length+' élève'+(names.length===1?'':'s')+' dans la liste de démonstration.':'Aucune liste pour cette classe. Choisissez la saisie manuelle pour tester.';
  error.textContent='';check();
 }
 function updateClasses(preferred=''){
  cls.disabled=!level.value;cls.innerHTML=level.value?classOptions(level.value,preferred):'<option value="">Choisir d’abord une formation</option>';
  /* V0.76 : la classe s’affiche seule (maquette) ; le nombre d’élèves reste indiqué sous la liste. */
  if(preferred&&level.value&&!(MANSART_CLASSES[level.value]||[]).includes(preferred)){cls.value='__custom__';other.value=preferred}else{cls.value=preferred||'';other.value=''}
  q('quickOtherWrap').hidden=cls.value!=='__custom__';other.required=cls.value==='__custom__';other.disabled=!other.required;
  updateStudents();
 }
 function useOwn(key){const item=preferred().find(x=>x.key===key);level.value=item?.level||'';updateClasses(item?.class||'');level.disabled=true;cls.disabled=true;other.disabled=true;other.required=false;q('quickOtherWrap').hidden=true}
 function showScope(next,keep=null){const own=preferred();scope=next==='mine'&&own.length?'mine':'all';q('quickMine').hidden=!own.length;q('quickMine').setAttribute('aria-pressed',String(scope==='mine'));q('quickAll').setAttribute('aria-pressed',String(scope==='all'));q('quickClassConfig').textContent='Mes classes';q('quickClassConfig').setAttribute('aria-label',own.length?'Modifier mes classes':'Configurer mes classes');ownWrap.hidden=scope!=='mine';levelWrap.hidden=classWrap.hidden=scope==='mine';ownPicker.disabled=scope!=='mine';ownPicker.required=scope==='mine';
 if(scope==='mine'){ownPicker.innerHTML='<option value="">Choisir une de mes classes…</option>'+own.map(x=>'<option value="'+esc(x.key)+'">'+esc(x.class)+' · '+esc(profiles[x.level].label)+'</option>').join('');ownPicker.value=C.initialPreferred(own,keep);useOwn(ownPicker.value)}
 else{level.disabled=false;const known=classGroup(keep?.class),l=known||keep?.level;level.value=Object.hasOwn(profiles,l)?l:'';updateClasses(level.value&&(!known||known===level.value)?keep?.class||'':'')}
 }
 ownPicker.onchange=()=>useOwn(ownPicker.value);
 function currentIdentity(){return {level:level.value,class:selectedClass()}}
 function preserveScope(next){const keep=currentIdentity(),name=student.value;showScope(next,keep);if(keep.level===level.value&&keep.class===selectedClass()&&name){student.value=name;updateStudents(false)}paintSearch()}
 q('quickMine').onclick=()=>{if(scope!=='mine')preserveScope('mine')};
 q('quickAll').onclick=()=>{if(scope!=='all')preserveScope('all')};
 function paintSearch(){searchResults.replaceChildren();const query=search.value.trim();if(!query){q('quickSearchStatus').textContent='';return}const rows=C.searchStudents(db.roster,selections(),scope,query);{const st=q('quickSearchStatus');st.replaceChildren();const first=document.createElement('span');first.textContent=rows.length?rows.length+' résultat'+(rows.length===1?'':'s'):(scope==='mine'?'Aucun résultat dans mes classes. Essayez Toutes les classes.':'Aucun élève trouvé.');st.append(first);if(rows.length>20){const more=document.createElement('span');more.textContent='20 affichés';st.append(' ',more)}}
 for(const item of rows.slice(0,20)){const button=document.createElement('button'),name=document.createElement('strong'),meta=document.createElement('small');button.type='button';button.className='quick-search-result';name.textContent=item.name;meta.textContent=item.class+' · '+profiles[item.level].label;button.append(name,meta);button.onclick=()=>{if(scope==='mine'){const key=rosterCore().classKey(item.level,item.class);ownPicker.value=key;useOwn(key)}else{level.value=item.level;updateClasses(item.class)}student.value=item.name;updateStudents(false);clearSearch();picker.focus({preventScroll:true})};searchResults.append(button)}}
 search.oninput=paintSearch;
 search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();paintSearch()}});
 q('quickSearchClear').onclick=()=>{search.value='';paintSearch();search.focus()};
 searchPanel.addEventListener('toggle',()=>{const dlg=q('quickStart');if(searchPanel.open)dlg.style.height=dlg.offsetHeight+'px';else dlg.style.height='';dlg.classList.toggle('quick-searching',searchPanel.open);if(searchPanel.open){paintSearch();requestAnimationFrame(()=>search.focus({preventScroll:true}))}});
 q('quickSearchCancel').onclick=()=>{clearSearch();searchPanel.querySelector('summary').focus({preventScroll:true})};

 q('quickClassConfig').onclick=()=>{const keep=currentIdentity(),date=q('quickDate').value,ps=q('quickPeriodStart').value,pe=q('quickPeriodEnd').value,name=student.value,priorScope=scope,manual=picker.value==='__manual__',position=modal.scrollTop;modal.close();globalThis.pfmpConfigureClasses(applied=>{showScope(C.restoredScope(applied,priorScope),keep);q('quickDate').value=date;q('quickPeriodStart').value=ps;q('quickPeriodEnd').value=pe;if(keep.level===level.value&&keep.class===selectedClass()&&(name||manual)){student.value=name;updateStudents(false);if(manual){picker.value='__manual__';manualWrap.hidden=false;student.disabled=false;student.required=true}}paintSearch();check();modal.showModal();modal.scrollTop=position;q('quickClassConfig').focus({preventScroll:true})})};
 level.onchange=()=>updateClasses();
 cls.onchange=()=>{other.value='';q('quickOtherWrap').hidden=cls.value!=='__custom__';other.required=cls.value==='__custom__';other.disabled=!other.required;updateStudents();if(other.required)other.focus()};
 other.oninput=()=>updateStudents();
 picker.onchange=()=>{const manual=picker.value==='__manual__';student.value=manual?'':picker.value;manualWrap.hidden=!manual;student.disabled=!manual;student.required=manual;if(manual)student.focus();check()};
 student.oninput=()=>{error.textContent='';check()};
 q('quickClose').onclick=()=>modal.close();q('quickDate').oninput=check;q('quickDate').onchange=check;for(const id of ['quickPeriodStart','quickPeriodEnd'])q(id).oninput=q(id).onchange=check;
 function localDate(){const now=new Date();return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')}
 let previousId=null,lastClass=null;function refreshHistory(){const identity={...currentIdentity(),student:student.value,visit:q('quickDate').value},matches=identity.student.trim()&&identity.class?Object.values(db.records).filter(r=>C.sameIdentity(r.data,identity)&&metrics(r.data).started).sort((a,b)=>String(b.data.visit||'').localeCompare(String(a.data.visit||''))||String(b.updated).localeCompare(String(a.updated))):[];const duplicate=C.duplicateVisit(db.records,identity);previousId=duplicate?.id||matches[0]?.id||null;q('quickHistory').hidden=!matches.length;setText(q('quickHistoryCount'),duplicate?'Une fiche existe déjà pour cet élève à cette date.':matches.length+' visite'+(matches.length>1?'s':'')+' précédente'+(matches.length>1?'s':'')+' dans cette session');setText(q('quickPrevious'),duplicate?'Ouvrir la fiche existante':'Consulter la dernière visite')}q('quickPrevious').onclick=()=>{if(previousId){modal.close();switchRecord(previousId,'overview')}};
 function open(){
  if(modal.open)return;
  form.reset();stageKey=stageAuto=whoKey='';clearSearch();q('quickDate').value=dateAuto=localDate();error.textContent='';const p=lastClass||db.settings||{};
  showScope('mine',{level:classGroup(p.class)||p.level,class:p.class});modal.showModal();modal.scrollTop=0;
 }
 form.onsubmit=e=>{
  e.preventDefault();if(!modal.open||submit.disabled)return;try{
   if(picker.disabled||!picker.value)throw Error('Choisissez un élève.');const identity=C.validate(level.value,cls.value,other.value,student.value);if(!q('quickDate').value||!q('quickDate').validity.valid)throw Error('Renseignez une date de visite valide.');identity.visit=q('quickDate').value;const ps=q('quickPeriodStart').value,pe=q('quickPeriodEnd').value;if(ps&&pe&&pe<ps)throw Error('La fin du stage doit suivre son début.');if(ps)identity.periodStart=ps;if(pe)identity.periodEnd=pe;const pt=periodText(ps,pe);if(pt)identity.period=pt;
   if(C.duplicateVisit(db.records,identity)&&!confirm('Une fiche existe déjà pour cet élève à cette date. Créer une autre fiche distincte ?'))return;
   if(!storageOK&&!confirm('Le stockage local est indisponible. Créer une fiche en mémoire ? Exportez vos données avant de fermer l’application.'))return;
   const r=fresh();delete r.data.customGrid;Object.assign(r.data,identity);adoptDefaultGrid(r.data);
   // Replace only a never-started placeholder. No existing evaluated visit is changed.
   if(!metrics(d).started){r.id=db.active;db.records[r.id]=r}else db.records[r.id]=r;
   lastClass={level:identity.level,class:identity.class};globalThis.pfmpLinkVisit?.(r);modal.close();switchRecord(r.id,'overview');
  }catch(err){error.textContent=err.message}
 };
 globalThis.openQuickStart=open;
 const guide=q('guideOptions');
 q('openGuideOptions').onclick=()=>guide.showModal();q('closeGuideOptions').onclick=()=>guide.close();
 for(const id of ['guideOverview','jumpMissing','autoNext','guideReview']){const el=q(id),old=el.onclick;el.onclick=()=>{guide.close();old()}}
})(journeyCore());
