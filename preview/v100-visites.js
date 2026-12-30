/* V1.0-B — suivi des visites : élèves à planifier, visites prévues, visites faites. Maquettes validées le 22/12/2026.
   Règles : une visite passe dans « Faites » uniquement sur action de l’enseignant ; « faite » et « fiche complète » sont deux états distincts.
   Données en mémoire dans db.visits (visites fixées) et db.stages (dates de stage par classe). Aucune donnée réelle. */
const visitCore=function visitCore(){
 const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
 const cap=s=>s.charAt(0).toUpperCase()+s.slice(1),isDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;return iso(parts(s))===s};
 function parts(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)}
 function iso(t){return [String(t.getFullYear()).padStart(4,'0'),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-')}
 const french=s=>isDate(s)?s.split('-').reverse().join('/'):'date non renseignée',weekday=s=>JOURS[parts(s).getDay()];
 const long=s=>isDate(s)?cap(weekday(s))+' '+french(s):'Date non renseignée';
 /* Nom lu : contient le chiffre affiché, pour la commande vocale. */
 const spoken=s=>cap(weekday(s))+' '+parts(s).getDate()+' '+MOIS[parts(s).getMonth()]+' '+parts(s).getFullYear();
 const monthTitle=(y,m)=>cap(MOIS[m])+' '+y;
 function addDays(s,n){const t=parts(s);t.setDate(t.getDate()+n);return iso(t)}
 function endOfWeek(s){return addDays(s,(7-parts(s).getDay())%7)}
 /* Semaines commençant le lundi ; null pour les cases vides. */
 function monthDays(y,m){const lead=(new Date(y,m,1,12).getDay()+6)%7,n=new Date(y,m+1,0,12).getDate();return [...Array(lead).fill(null),...Array.from({length:n},(_,i)=>iso(new Date(y,m,i+1,12)))]}
 function periodState(date,stage){return !isDate(date)||!stage?'':(stage.start&&date<stage.start)||(stage.end&&date>stage.end)?'out':'in'}
 /* Réunit les visites fixées et les fiches commencées. Une fiche liée fait foi pour la date, l’entreprise et le tuteur. */
 function list({visits={},records={},metrics,same}){
  const live=id=>typeof id==='string'&&Object.hasOwn(records,id)?records[id]:null,used=new Set(),out=[];
  const entries=Object.values(visits);for(const v of entries)if(live(v.record))used.add(v.record);
  const started=Object.values(records).filter(r=>String(r.data.student||'').trim()&&metrics(r.data).started);
  const make=(v,r)=>{const x={id:v?.id||null,done:!!v?.done,record:r?.id||null,student:v?.student,class:v?.class,level:v?.level,company:v?.company||'',tutor:v?.tutor||'',date:v?.date||''};
   if(r){for(const k of ['student','class','level','company','tutor'])x[k]=r.data[k]||'';x.date=r.data.visit||'';const m=metrics(r.data);x.complete=m.complete;x.pct=m.pct;x.unsigned=['sigTutor','sigTeacher','sigStudent'].filter(k=>!r.data[k]).length;x.contentDone=m.total-m.n===x.unsigned}return x};
  for(const v of entries){let r=live(v.record);if(!r){r=started.find(r=>!used.has(r.id)&&r.data.visit===v.date&&same(r.data,v))||null;if(r)used.add(r.id)}out.push(make(v,r))}
  for(const r of started)if(!used.has(r.id))out.push(make(null,r));
  return out;
 }
 /* Une visite faite avant le début du stage en cours appartient à une période précédente : elle ne compte plus. */
 function current(items,stageOf){return items.filter(v=>!(v.done&&v.date&&stageOf(v)?.start&&v.date<stageOf(v).start))}
 function board({roster,followed,items,stageOf,classKey,same,today}){
  const now=current(items,stageOf),by=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.student.localeCompare(b.student,'fr',{numeric:true});
  const students=roster.filter(x=>followed.has(classKey(x.level,x.class))).sort((a,b)=>a.class.localeCompare(b.class,'fr',{numeric:true})||a.name.localeCompare(b.name,'fr',{numeric:true}));
  const plan=students.filter(x=>!now.some(v=>same(v,{student:x.name,class:x.class,level:x.level})));
  const next=now.filter(v=>!v.done).map(v=>({...v,late:!!v.date&&v.date<today})).sort(by),done=now.filter(v=>v.done).sort((a,b)=>by(b,a));
  return {plan,next,done,total:plan.length+new Set([...next,...done].map(v=>JSON.stringify([v.class,v.student.toLocaleLowerCase('fr')]))).size};
 }
 /* Bilan : une ligne par visite, comptes par élève ; aucune donnée d’évaluation n’est transmise au PDF. */
 function report({plan,next,done}){const who=a=>new Set(a.map(v=>(v.student||v.name).toLocaleLowerCase('fr'))),count={done:who(done).size,next:who(next).size,plan:plan.length},by=(a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true});
  return {count,total:who([...plan,...next,...done]).size,done:done.map(v=>({name:v.student,company:v.company,date:v.date||'',on:!!v.complete})).sort(by),next:next.map(v=>({name:v.student,company:v.company,date:v.date||'',on:!!v.record})).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||by(a,b)),plan:plan.map(x=>({name:x.name,company:x.company||'',date:null})).sort(by)}}
 return {isDate,parts,iso,french,weekday,long,spoken,monthTitle,MOIS,addDays,endOfWeek,monthDays,periodState,list,board,report};
};
(function visitUI(V){
 const R=rosterCore(),same=journeyCore().sameIdentity,q=id=>document.getElementById(id),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 db.visits=db.visits&&typeof db.visits==='object'?db.visits:{};db.stages=db.stages&&typeof db.stages==='object'?db.stages:{};
 const today=()=>V.iso(new Date()),followed=()=>globalThis.pfmpPreferredClasses?.()||new Set(),stageOf=x=>db.stages[R.classKey(x.level,x.class)];
 const items=()=>V.list({visits:db.visits,records:db.records,metrics,same});
 const board=()=>V.board({roster:db.roster||[],followed:followed(),items:items(),stageOf,classKey:R.classKey,same,today:today()});
 const chevron='<svg class="ico visit-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
 const head=(id,title,close,label)=>'<div class="dialoghead"><h2 id="'+id+'Title">'+title+'</h2><button type="button" id="'+close+'" aria-label="'+label+'"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>';
 function dialog(id,cls,title,close,label,body){const d=el('dialog','ios-sheet '+cls);d.id=id;d.setAttribute('aria-labelledby',id+'Title');d.innerHTML=head(id,title,close,label)+body;document.body.insertBefore(d,q('privacyDialog'));return d}
 globalThis.pfmpSheet=dialog;
 const listBox=dialog('visitsDialog','ios-form','Mes visites','closeVisits','Accueil','<div class="visit-tabs" role="group" aria-label="État des visites"><button type="button" data-visit-tab="plan"></button><button type="button" data-visit-tab="next"></button><button type="button" data-visit-tab="done"></button></div><div class="roster-form"><label class="field"><span>Classe</span><select id="visitsClass"></select></label><button type="button" class="visit-more" id="openBilan">Bilan de classe en PDF</button></div><div id="visitsList"></div><p class="note" id="visitsHelp"></p>');
 const fixBox=dialog('visitFix','ios-form','Fixer une visite','closeVisitFix','Annuler','<form id="visitFixForm"><div class="roster-form"><div class="visit-who"><strong id="fixStudent"></strong><small id="fixMeta"></small></div><label class="field"><span>Entreprise</span><input id="fixCompany" maxlength="160" autocomplete="off" placeholder="À renseigner"></label><label class="field"><span>Tuteur</span><input id="fixTutor" maxlength="160" autocomplete="off" placeholder="Facultatif"></label><details id="fixStage"><summary><span>Stage de la classe</span><span id="fixStageValue"></span></summary><label class="field"><span>Début</span><input type="date" id="fixStart"></label><label class="field"><span>Fin</span><input type="date" id="fixEnd"></label></details></div><h3 class="visit-group" id="fixDateTitle">Date de visite</h3><div class="visit-cal" role="group" aria-labelledby="fixDateTitle"><div class="visit-month"><button type="button" id="fixPrev" aria-label="Mois précédent"></button><strong id="fixMonth" aria-live="polite"></strong><button type="button" id="fixNext" aria-label="Mois suivant"></button></div><div class="visit-week" aria-hidden="true">'+['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="visit-days" id="fixDays"></div></div><p class="note" id="fixNote" role="status"></p><div class="visit-actions"><p id="fixChosen"></p><button type="submit" class="primary" id="fixSubmit">Fixer la visite</button><button type="button" class="visit-link" id="fixNow">Commencer la fiche maintenant</button></div></form>');
 const seeBox=dialog('visitSheet','','Visite prévue','closeVisitSheet','Fermer','<p class="visit-lead"><span id="seeStudent"></span><strong id="seeDate"></strong></p><div class="visit-facts" id="seeFacts"></div><button type="button" class="primary" id="seeOpen"></button><p class="note" id="seeHint">L’élève, l’entreprise et les dates sont préremplis.</p><div class="visit-menu"><button type="button" id="seeDone"></button><button type="button" id="seeMove">Modifier la date</button><button type="button" id="seeCancel" class="is-danger">Annuler la visite</button></div>');
 const bilanBox=dialog('bilanDialog','ios-form','Bilan de classe','closeBilan','Fermer','<div class="roster-form"><label class="field"><span>Classe</span><select id="bilanClass"></select></label><div class="visit-fact"><span>Stage</span><span id="bilanStage"></span></div><div class="visit-fact"><span>Élèves</span><span id="bilanTotal"></span></div></div><div class="stats" id="bilanStats"></div><button type="button" class="primary" id="bilanMake">Préparer le PDF</button><div id="bilanLinks" hidden><a class="visit-get" id="bilanDownload">Télécharger le PDF</a><a class="visit-link" id="bilanOpen" target="_blank" rel="noopener">Ouvrir le PDF</a></div><p class="note" id="bilanState" role="status"></p><p class="note">Le bilan indique où en sont les visites. Il ne contient ni évaluation, ni appréciation, ni signature.</p>');
 const shut=()=>{for(const d of [bilanBox,seeBox,fixBox,listBox])if(d.open)d.close()};
 function commit(message){persist(false);if(listBox.open)paintList();toast(message)}
 /* Accueil */
 function rowText(title,sub,state,tone){const c=el('span','home-recent-copy');c.append(el('strong','',title),' ',el('small','',sub.replaceAll(' ·','\u00a0·')));if(state)c.append(' ',el('small','visit-state '+(tone||''),state));return c}
 function planRow(x){const row=el('div','visit-row'),b=el('button','visit-fix','Fixer'),last=lastFor(x);b.type='button';b.setAttribute('aria-label','Fixer la visite de '+x.name+', '+x.class);b.onclick=()=>openFix(x);row.append(rowText(x.name,x.class+' · '+(last.company||'Entreprise à renseigner')),b);return row}
 function lastFor(x){const id={student:x.name,class:x.class,level:x.level};return items().filter(v=>same(v,id)).sort((a,b)=>b.date.localeCompare(a.date))[0]||{}}
 function recordState(v){return v.complete?'Fiche complète':'Fiche commencée · '+v.pct+' %'}
 function paintHome(){
  const b=board(),t=today(),count=followed().size,classes=[...followed()].map(k=>db.stages[k]),staged=count&&classes.every(s=>V.periodState(t,s)==='in');
  setText(q('homeStudents'),b.total?plural(b.total,'élève')+(staged?' en stage':b.total>1?' suivis':' suivi'):'');
  setCount(q('homeToPlanNumber'),b.plan.length);setCount(q('homePlannedNumber'),b.next.length);setCount(q('homeDoneNumber'),b.done.length);
  const next=q('homeNextList');next.replaceChildren(...b.next.slice(0,3).map(v=>{const row=el('button','home-recent-row visit-next');row.type='button';const day=el('span','visit-day');
   if(v.date){const d=V.parts(v.date);day.append(el('small','',v.date.slice(0,7)===t.slice(0,7)?V.weekday(v.date).slice(0,3)+'.':d.toLocaleDateString('fr-FR',{month:'short'})),' ',el('strong','',String(d.getDate())));const full=el('span','visually-hidden',' '+V.MOIS[d.getMonth()]+', ');day.append(full)}else day.append(el('strong','','–'));
   row.append(day,rowText(v.student,[v.class,v.company].filter(Boolean).join(' · '),v.late?'Date passée, à confirmer':v.record?recordState(v):'',v.late?'is-late':v.complete?'is-done':''));row.insertAdjacentHTML('beforeend',chevron);row.onclick=()=>openSheet(v);return row}));
  q('homeNextBlock').hidden=!b.next.length;q('homeAllNext').hidden=b.next.length<=3;
  q('homePlanList').replaceChildren(...b.plan.slice(0,2).map(planRow));q('homePlanBlock').hidden=!b.plan.length;
  const empty=!b.next.length&&!b.plan.length;q('homeEmpty').hidden=!empty;q('homeChoose').hidden=q('homeExample').hidden=count>0;
  if(empty){setText(q('homeEmptyTitle'),count?b.done.length?'Toutes les visites sont faites':'Aucun élève dans vos classes':'Aucune classe suivie');setText(q('homeEmptyText'),count?b.done.length?'Retrouvez les fiches dans « Mes fiches ».':'Ajoutez des élèves dans « Mes classes ».':'Choisissez vos classes pour voir les élèves à visiter.')}
 }
 const original=renderHome;renderHome=function(){original();paintHome()};
 q('homeToPlan').onclick=q('homeAllToPlan').onclick=()=>openList('plan');q('homePlanned').onclick=q('homeAllNext').onclick=()=>openList('next');q('homeDoneVisits').onclick=()=>openList('done');
 q('homeChoose').onclick=()=>globalThis.pfmpConfigureClasses(()=>{renderHome();q('homeNew').focus({preventScroll:true})});
 /* Mes visites */
 let tab='plan';
 const helps={plan:'Élèves de vos classes sans date de visite.',next:'Une visite prévue passe dans « Faites » quand vous l’indiquez, jamais toute seule.',done:'Une visite peut être faite alors que sa fiche reste à terminer.'};
 function visitRow(v){const row=el('button','visit-row');row.type='button';const done=tab==='done',where=[v.class,v.company].filter(Boolean).join(' · ');
  const state=done?!v.record?['Fiche à commencer','is-late']:v.complete?['PDF disponible','is-done']:v.contentDone?['Signatures manquantes','is-late']:['Fiche remplie à '+v.pct+' %','is-late']:v.record?[recordState(v),v.complete?'is-done':'']:['',''];
  row.append(rowText(v.student,(done?'Faite le '+V.french(v.date):V.long(v.date))+(where?' · '+where:''),...state));row.insertAdjacentHTML('beforeend',chevron);row.onclick=()=>openSheet(v);return row}
 function paintList(){
  const b=board(),pick=q('visitsClass'),keep=pick.value,all={plan:b.plan,next:b.next,done:b.done},names=[...new Set([...b.plan,...b.next,...b.done].map(x=>x.class).filter(Boolean))].sort((a,z)=>a.localeCompare(z,'fr',{numeric:true}));
  pick.innerHTML='<option value="">Toutes mes classes</option>'+names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');pick.value=names.includes(keep)?keep:'';
  const mine=x=>!pick.value||x.class===pick.value,label={plan:'À planifier',next:'Prévues',done:'Faites'};
  for(const x of listBox.querySelectorAll('[data-visit-tab]')){const k=x.dataset.visitTab;setText(x,label[k]+' '+all[k].filter(mine).length);x.setAttribute('aria-pressed',String(k===tab))}
  const rows=all[tab].filter(mine),groups=new Map(),t=today(),week=V.endOfWeek(t);
  for(const x of rows){const g=tab==='plan'?x.class:tab==='done'?(x.complete?'Fiche complète':'Fiche à terminer'):!x.date?'Sans date':x.late?'Date passée, à confirmer':x.date<=week?'Cette semaine':x.date<=V.addDays(week,7)?'Semaine prochaine':'Plus tard';if(!groups.has(g))groups.set(g,[]);groups.get(g).push(x)}
  const order=tab==='done'?['Fiche à terminer','Fiche complète'].filter(g=>groups.has(g)):[...groups.keys()],out=[];
  for(const g of order){out.push(el('h3','visit-group',g));const box=el('div','visit-list');box.append(...groups.get(g).map(tab==='plan'?planRow:visitRow));out.push(box)}
  if(!rows.length)out.push(el('p','visit-none',tab==='plan'?followed().size?'Aucun élève à planifier.':'Choisissez vos classes dans « Mes classes ».':tab==='next'?'Aucune visite prévue.':'Aucune visite faite.'));
  q('visitsList').replaceChildren(...out);setText(q('visitsHelp'),helps[tab]);q('openBilan').hidden=!bilanClasses().length;
 }
 function openList(next){tab=next;q('visitsClass').value='';paintList();if(!listBox.open)listBox.showModal();listBox.scrollTop=0}
 for(const x of listBox.querySelectorAll('[data-visit-tab]'))x.onclick=()=>{tab=x.dataset.visitTab;paintList()};
 q('visitsClass').onchange=paintList;q('closeVisits').onclick=()=>listBox.close();
 /* V1.0-C — bilan de classe : état des visites d’une classe, en PDF. */
 let bilan=null,bilanURL=null,bilanRun=0;
 function bilanClasses(){const b=board(),m=new Map();for(const k of followed()){const x=(db.roster||[]).find(x=>R.classKey(x.level,x.class)===k);if(x)m.set(k,x)}for(const v of [...b.next,...b.done])m.set(R.classKey(v.level,v.class),v);return [...m].filter(([,x])=>x.class).sort(([,a],[,z])=>a.class.localeCompare(z.class,'fr',{numeric:true}))}
 function bilanReset(){bilanRun++;if(bilanURL)setTimeout(URL.revokeObjectURL.bind(URL,bilanURL),30000);bilanURL=null;q('bilanLinks').hidden=true;q('bilanMake').hidden=false;q('bilanMake').disabled=!bilan;setText(q('bilanMake'),'Préparer le PDF');setText(q('bilanState'),'')}
 function paintBilan(){const k=q('bilanClass').value,b=board(),mine=x=>R.classKey(x.level,x.class)===k,x=new Map(bilanClasses()).get(k);bilan=x?{...V.report({plan:b.plan.filter(mine).map(x=>({...x,company:lastFor(x).company})),next:b.next.filter(mine),done:b.done.filter(mine)}),class:x.class,level:x.level,stage:stageText(stageOf(x))}:null;
  setText(q('bilanStage'),bilan?.stage||'À renseigner');setText(q('bilanTotal'),bilan?.total||0);q('bilanStats').innerHTML=[['done','Faites'],['next','Prévues'],['plan','À planifier']].map(([k,t])=>'<div class="stat"><strong>'+(bilan?.count[k]||0)+'</strong><span>'+t+'</span></div>').join('');bilanReset()}
 q('openBilan').onclick=()=>{const own=bilanClasses(),name=q('visitsClass').value;q('bilanClass').innerHTML=own.map(([k,x])=>'<option value="'+esc(k)+'">'+esc(x.class)+'</option>').join('');const hit=own.find(([,x])=>x.class===name);if(hit)q('bilanClass').value=hit[0];paintBilan();bilanBox.showModal();bilanBox.scrollTop=0};
 q('bilanClass').onchange=paintBilan;q('closeBilan').onclick=()=>bilanBox.close();bilanBox.addEventListener('close',()=>{bilan=null;bilanReset()});
 q('bilanMake').onclick=async()=>{if(!bilan)return;const run=++bilanRun,b=bilan,day=today(),n=k=>plural(b.count[k],'élève');q('bilanMake').disabled=true;setText(q('bilanMake'),'Préparation du PDF…');
  try{await pdfReady();const blob=await buildVisitPDF({snapshot:{student:'Classe '+b.class,visit:day,school:db.settings.school,logo:db.settings.logo},sections:[],missingCount:0,report:{grid:[[[['Classe',b.class+' · '+profiles[b.level].label],1.5],[['Période de stage',b.stage?'Du '+b.stage:''],1.5]],[[['Visites faites',n('done')+' sur '+b.total],1],[['Visites prévues',n('next')],1],[['À planifier',n('plan')],1]]],groups:[{title:'Visites faites',note:n('done'),heads:['Date de/visite','Fiche/complète'],rows:b.done},{title:'Visites prévues',note:n('next'),heads:['Date/prévue','Fiche/commencée'],rows:b.next},{title:'À planifier',note:n('plan'),heads:[],rows:b.plan}]}},{imageLoad,document});
   if(run!==bilanRun)return;const pages=((await blob.text()).match(/\/Type \/Page\b/g)||[]).length;if(run!==bilanRun)return;bilanURL=URL.createObjectURL(blob);q('bilanDownload').href=q('bilanOpen').href=bilanURL;q('bilanDownload').download='demo-bilan-visites-'+b.class.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,40)+'-'+day+'.pdf';q('bilanMake').hidden=true;q('bilanLinks').hidden=false;setText(q('bilanState'),'PDF prêt · '+plural(pages,'page'));q('bilanDownload').focus({preventScroll:true})}
  catch(e){if(run===bilanRun){bilanReset();setText(q('bilanState'),'Impossible de préparer le PDF : '+e.message)}}};
 /* Fixer une visite */
 let fix=null;
 const stageText=s=>s?.start&&s?.end?V.french(s.start)+' au '+V.french(s.end):'';
 function openFix(x,visit=null){
  const last=visit||lastFor(x),t=today(),s=stageOf(x),first=visit?.date||(s?.start>t?s.start:t),d=V.parts(first);fix={x,visit,date:visit?.date||'',y:d.getFullYear(),m:d.getMonth()};
  setText(q('visitFixTitle'),visit?'Modifier la visite':'Fixer une visite');setText(q('fixSubmit'),visit?'Enregistrer la date':'Fixer la visite');setText(q('fixStudent'),x.name);q('fixCompany').value=last.company||'';q('fixTutor').value=last.tutor||'';
  q('fixStart').value=s?.start||'';q('fixEnd').value=s?.end||'';q('fixStage').open=false;q('fixNow').hidden=!!visit;paintFix();fixBox.showModal();fixBox.scrollTop=0;
 }
 function stageDraft(){return {start:q('fixStart').value,end:q('fixEnd').value}}
 const stageBad=s=>!!(s.start&&s.end&&s.end<s.start);
 function paintFix(focus){
  const {x,date,y,m}=fix,s=stageDraft(),bad=stageBad(s),t=today(),booked=new Map();for(const v of board().next)if(v.date&&v.id!==fix.visit?.id)booked.set(v.date,[...(booked.get(v.date)||[]),v.student]);
  q('fixEnd').min=s.start;setText(q('fixMeta'),x.class+(stageText(s)&&!bad?' · Stage du '+stageText(s):' · Dates du stage à renseigner'));setText(q('fixStageValue'),bad?'Dates à corriger':stageText(s)?'Modifier':'À renseigner');
  setText(q('fixMonth'),V.monthTitle(y,m));const days=V.monthDays(y,m),stop=days.includes(date)?date:days.includes(t)?t:days.find(Boolean);
  q('fixDays').replaceChildren(...days.map(k=>{if(!k)return el('span');const b=el('button','',String(Number(k.slice(8))));b.type='button';b.dataset.day=k;b.tabIndex=k===stop?0:-1;b.setAttribute('aria-pressed',String(k===date));const wd=V.parts(k).getDay();if(wd===0||wd===6||V.periodState(k,bad?null:s)==='out')b.classList.add('is-off');if(k===t)b.classList.add('is-today');if(booked.has(k))b.classList.add('is-booked');b.setAttribute('aria-label',V.spoken(k)+(k===t?', aujourd’hui':'')+(booked.has(k)?', visite déjà prévue':''));return b}));
  setText(q('fixNote'),bad?'La fin du stage doit suivre son début.':booked.has(date)?'Déjà prévu ce jour : '+booked.get(date).join(', ')+'.':V.periodState(date,s)==='out'?'Cette date est en dehors du stage.':'Un point : une visite est déjà prévue ce jour.');
  q('fixNote').classList.toggle('is-late',bad||V.periodState(date,s)==='out');setText(q('fixChosen'),date?V.long(date):'Choisissez une date');q('fixSubmit').disabled=!date||bad;q('fixNow').disabled=bad;
  if(focus)q('fixDays').querySelector('[data-day="'+focus+'"]')?.focus({preventScroll:true});
 }
 function month(step){const d=new Date(fix.y,fix.m+step,1,12);fix.y=d.getFullYear();fix.m=d.getMonth();paintFix()}
 q('fixPrev').onclick=()=>month(-1);q('fixNext').onclick=()=>month(1);
 q('fixDays').onclick=e=>{const b=e.target.closest('[data-day]');if(b){fix.date=b.dataset.day;paintFix(fix.date)}};
 q('fixDays').onkeydown=e=>{const b=e.target.closest('[data-day]'),n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!b||!n)return;e.preventDefault();const k=V.addDays(b.dataset.day,n),d=V.parts(k);fix.y=d.getFullYear();fix.m=d.getMonth();paintFix(k);for(const c of q('fixDays').querySelectorAll('[data-day]'))c.tabIndex=c.dataset.day===k?0:-1};
 for(const id of ['fixStart','fixEnd'])q(id).onchange=()=>paintFix();
 q('closeVisitFix').onclick=()=>fixBox.close();
 function saveFix(date){const {x,visit}=fix,key=R.classKey(x.level,x.class),s=stageDraft();if(s.start||s.end)db.stages[key]=s;else delete db.stages[key];
  const id=visit?.id||fresh().id,old=db.visits[id]||{};return db.visits[id]={id,student:x.name,class:x.class,level:x.level,company:q('fixCompany').value.trim(),tutor:q('fixTutor').value.trim(),date,done:!!old.done,record:old.record||null}}
 q('visitFixForm').onsubmit=e=>{e.preventDefault();if(!fix.date||q('fixSubmit').disabled)return;const v=saveFix(fix.date);if(seeBox.open)seeBox.close();fixBox.close();commit('Visite fixée : '+V.long(v.date).toLowerCase()+'.')};
 q('fixNow').onclick=()=>{if(!q('fixNow').disabled)startRecord(saveFix(fix.date||today()))};
 /* Visite prévue ou faite */
 let seen=null;
 function openSheet(v){seen=v;const s=stageOf(v);setText(q('visitSheetTitle'),v.done?'Visite faite':'Visite prévue');setText(q('seeStudent'),[v.student,v.class].filter(Boolean).join(' · '));setText(q('seeDate'),V.long(v.date));
  q('seeFacts').replaceChildren(...[['Entreprise',v.company],['Tuteur',v.tutor],['Stage',stageText(s)]].map(([k,t])=>{const r=el('div');r.append(el('span','',k),' ',el('span','',t||'À renseigner'));return r}));
  setText(q('seeOpen'),!v.record?'Commencer la fiche':v.complete?'Consulter la fiche':'Reprendre la fiche');q('seeHint').hidden=!!v.record;setText(q('seeDone'),v.done?'Remettre dans « Prévues »':'Marquer la visite comme faite');q('seeMove').hidden=!!v.record;q('seeCancel').hidden=!!v.record||v.done;
  seeBox.showModal();seeBox.scrollTop=0}
 q('closeVisitSheet').onclick=()=>seeBox.close();
 function entry(v){if(v.id&&db.visits[v.id]){if(v.record)db.visits[v.id].record=v.record;return db.visits[v.id]}const id=fresh().id;return db.visits[id]={id,student:v.student,class:v.class,level:v.level,company:v.company,tutor:v.tutor,date:v.date,done:false,record:v.record}}
 q('seeDone').onclick=()=>{const x=entry(seen);if(seen.record)Object.assign(x,{company:seen.company,tutor:seen.tutor,date:seen.date});x.done=!seen.done;seeBox.close();commit(x.done?'Visite marquée comme faite.':'Visite remise dans « Prévues ».')};
 q('seeMove').onclick=()=>{const v=seen;seeBox.close();openFix({name:v.student,class:v.class,level:v.level},v)};
 q('seeCancel').onclick=()=>{if(!confirm('Annuler cette visite ? L’élève reviendra dans « À planifier ».'))return;delete db.visits[seen.id];seeBox.close();commit('Visite annulée.')};
 q('seeOpen').onclick=()=>{const v=seen;if(v.record){shut();switchRecord(v.record)}else startRecord(entry(v))};
 function startRecord(v){const s=db.stages[R.classKey(v.level,v.class)]||{},r=fresh();delete r.data.customGrid;Object.assign(r.data,{level:v.level,class:v.class,student:v.student,visit:v.date});for(const [k,t] of [['company',v.company],['tutor',v.tutor],['periodStart',s.start],['periodEnd',s.end],['period',periodText(s.start,s.end)]])if(t)r.data[k]=t;adoptDefaultGrid(r.data);
  if(!metrics(d).started)r.id=db.active;db.records[r.id]=r;v.record=r.id;shut();switchRecord(r.id,'overview')}
 /* Une fiche créée par « Nouvelle fiche » pour un élève déjà attendu rejoint sa visite prévue et reprend ce qui y est déjà saisi. */
 const planned=globalThis.pfmpPlanned=x=>Object.values(db.visits).find(v=>!v.done&&!Object.hasOwn(db.records,v.record||'')&&same(v,x));
 globalThis.pfmpLinkVisit=r=>{const x=r.data,s=stageOf(x),v=planned(x);if(v){v.record=r.id;for(const k of ['company','tutor'])x[k]||=v[k]}if(s&&x.period===periodText(s.start,s.end)){x.periodStart=s.start;x.periodEnd=s.end}};globalThis.pfmpStage=x=>stageOf(x)||{};
 renderHome();
})(visitCore());
