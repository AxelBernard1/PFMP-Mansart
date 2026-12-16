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
 return {validate,candidates,preferredCatalog,initialPreferred};
};
(function journeyUI(C){
 const q=id=>document.getElementById(id);
 const modal=q('quickStart'),form=q('quickForm'),level=q('quickLevel'),cls=q('quickClass'),other=q('quickOther'),student=q('quickStudent'),students=q('quickStudents'),submit=q('quickSubmit'),hint=q('quickHint'),error=q('quickError');
 // Native select is reliable on touch screens; manual entry remains possible.
 const picker=q('quickStudentPicker'),manualWrap=q('quickStudentManual');
 const ownPicker=q('quickOwnClass'),ownWrap=q('quickOwnWrap'),levelWrap=q('quickLevelWrap'),classWrap=q('quickClassWrap');let scope='all';
 const preferred=()=>C.preferredCatalog(db.roster,globalThis.pfmpPreferredClasses?.()||new Set());
 const selectedClass=()=>cls.value==='__custom__'?other.value.trim():cls.value;
 function check(){try{if(picker.disabled||!picker.value)throw Error('Choisissez un élève.');C.validate(level.value,cls.value,other.value,student.value);submit.disabled=!q('quickDate').value||!q('quickDate').validity.valid}catch{submit.disabled=true}refreshHistory()}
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
  for(const option of cls.options){if(!option.value||option.value==='__custom__')continue;const n=C.candidates(db.roster,level.value,option.value).length;if(n)option.textContent+=' · '+n+' élève'+(n===1?'':'s')}
  if(preferred&&level.value&&!(MANSART_CLASSES[level.value]||[]).includes(preferred)){cls.value='__custom__';other.value=preferred}else{cls.value=preferred||'';other.value=''}
  q('quickOtherWrap').hidden=cls.value!=='__custom__';other.required=cls.value==='__custom__';other.disabled=!other.required;
  updateStudents();
 }
 function useOwn(key){const item=preferred().find(x=>x.key===key);level.value=item?.level||'';updateClasses(item?.class||'');level.disabled=true;cls.disabled=true;other.disabled=true;other.required=false;q('quickOtherWrap').hidden=true}
 function showScope(next,keep=null){const own=preferred();scope=next==='mine'&&own.length?'mine':'all';q('quickMine').hidden=!own.length;q('quickMine').setAttribute('aria-pressed',String(scope==='mine'));q('quickAll').setAttribute('aria-pressed',String(scope==='all'));q('quickClassConfig').textContent=own.length?'Modifier mes classes':'Configurer mes classes';ownWrap.hidden=scope!=='mine';levelWrap.hidden=classWrap.hidden=scope==='mine';ownPicker.disabled=scope!=='mine';ownPicker.required=scope==='mine';
 if(scope==='mine'){ownPicker.innerHTML='<option value="">Choisir une de mes classes…</option>'+own.map(x=>'<option value="'+esc(x.key)+'">'+esc(x.class)+' · '+esc(profiles[x.level].label)+'</option>').join('');ownPicker.value=C.initialPreferred(own,keep);useOwn(ownPicker.value)}
 else{level.disabled=false;const known=classGroup(keep?.class),l=known||keep?.level;level.value=Object.hasOwn(profiles,l)?l:'';updateClasses(level.value&&(!known||known===level.value)?keep?.class||'':'')}
 }
 ownPicker.onchange=()=>useOwn(ownPicker.value);
 function currentIdentity(){return {level:level.value,class:selectedClass()}}
 q('quickMine').onclick=()=>{if(scope!=='mine')showScope('mine',currentIdentity())};
 q('quickAll').onclick=()=>{if(scope!=='all')showScope('all',currentIdentity())};
 q('quickClassConfig').onclick=()=>{const keep=currentIdentity(),date=q('quickDate').value,name=student.value;modal.close();globalThis.pfmpConfigureClasses(()=>{showScope('mine',keep);q('quickDate').value=date;if(keep.level===level.value&&keep.class===selectedClass()&&name){student.value=name;updateStudents(false);if(picker.value==='__manual__')student.disabled=false}check();modal.showModal();q('quickClassConfig').focus({preventScroll:true})})};
 level.onchange=()=>updateClasses();
 cls.onchange=()=>{other.value='';q('quickOtherWrap').hidden=cls.value!=='__custom__';other.required=cls.value==='__custom__';other.disabled=!other.required;updateStudents();if(other.required)other.focus()};
 other.oninput=()=>updateStudents();
 picker.onchange=()=>{const manual=picker.value==='__manual__';student.value=manual?'':picker.value;manualWrap.hidden=!manual;student.disabled=!manual;student.required=manual;if(manual)student.focus();check()};
 student.oninput=()=>{error.textContent='';check()};
 q('quickClose').onclick=()=>modal.close();q('quickDate').oninput=check;
 function localDate(){const now=new Date();return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')}
 let previousId=null,lastClass=null;function refreshHistory(){const name=student.value.trim().replace(/\s+/g,' '),cl=selectedClass(),matches=name&&cl?Object.values(db.records).filter(r=>r.data.level===level.value&&r.data.class===cl&&String(r.data.student||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr')&&metrics(r.data).started).sort((a,b)=>String(b.updated).localeCompare(String(a.updated))):[];previousId=matches[0]?.id||null;q('quickHistory').hidden=!matches.length;q('quickHistoryCount').textContent=matches.length+' visite'+(matches.length>1?'s':'')+' précédente'+(matches.length>1?'s':'')+' dans cette session'}q('quickPrevious').onclick=()=>{if(previousId){modal.close();switchRecord(previousId)}};
 function open(){
  form.reset();q('quickDate').value=localDate();error.textContent='';const p=lastClass||db.settings||{};
  showScope('mine',{level:classGroup(p.class)||p.level,class:p.class});modal.showModal();
 }
 form.onsubmit=e=>{
  e.preventDefault();try{
   if(picker.disabled||!picker.value)throw Error('Choisissez un élève.');const identity=C.validate(level.value,cls.value,other.value,student.value);if(!q('quickDate').value||!q('quickDate').validity.valid)throw Error('Renseignez une date de visite valide.');identity.visit=q('quickDate').value;
   if(!storageOK&&!confirm('Le stockage local est indisponible. Créer une fiche en mémoire ? Exportez vos données avant de fermer l’application.'))return;
   const r=fresh();delete r.data.customGrid;Object.assign(r.data,identity);adoptDefaultGrid(r.data);
   // Replace only a never-started placeholder. No existing evaluated visit is changed.
   if(!metrics(d).started){r.id=db.active;db.records[r.id]=r}else db.records[r.id]=r;
   lastClass={level:identity.level,class:identity.class};modal.close();switchRecord(r.id,'overview');
  }catch(err){error.textContent=err.message}
 };
 globalThis.openQuickStart=open;
 const guide=q('guideOptions');
 q('openGuideOptions').onclick=()=>guide.showModal();q('closeGuideOptions').onclick=()=>guide.close();
 for(const id of ['guideOverview','jumpMissing','autoNext','guideReview']){const el=q(id),old=el.onclick;el.onclick=()=>{guide.close();old()}}
})(journeyCore());
