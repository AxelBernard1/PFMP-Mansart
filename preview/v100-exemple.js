/* V1.0-D — classe d’exemple : une classe fictive déjà suivie, pour montrer l’application sans rien saisir. Maquettes validées le 22/12/2026.
   Règles : l’exemple remplace la session, jamais de mélange ; tout effacement de fiches est annoncé ; aucune signature simulée, seulement la mention « Spécimen ». */
const exampleCore=function exampleCore(V){
 const CLASS={level:'bac',class:'2TMA'},FIRMS=['Alpha','Bêta','Gamma','Delta','Epsilon','Zêta','Êta','Thêta','Iota'];
 /* Jours comptés depuis le lundi de la semaine en cours : le stage a commencé la semaine passée, les visites prévues tombent la semaine prochaine. */
 const DONE=[-7,-7,-6,-4,-5,-3],NEXT=[7,8,10],OPEN=3;
 const WORDS=[
  ['Atelier de menuiserie, équipe de quatre personnes. Débit, assemblage et ponçage sous la responsabilité du tuteur.','Il a appris à régler une dégauchisseuse avec son tuteur et a aimé le montage des meubles.','Élève sérieux, qui pose de bonnes questions. Il peut prendre davantage confiance en lui.','« J’ai surtout aimé voir le meuble terminé. »'],
  ['Chantier d’agencement et atelier. Pose de plinthes, de portes et de mobilier avec un compagnon.','Il a découvert la lecture de plan sur chantier et la prise de cotes.','Bonne présence sur le chantier. Le travail est soigné, il faut encore gagner en rapidité.','« Le chantier, c’est plus varié que l’atelier. »'],
  ['Petite entreprise d’agencement. Préparation des panneaux, placage de chants et livraison.','Il a appris à placer les chants et à contrôler l’équerrage.','Élève poli et bien intégré. Il range son poste sans qu’on le lui rappelle.','« J’ai compris pourquoi il faut tout vérifier deux fois. »']];
 const name=i=>'ÉLÈVE FICTIF '+String(i+1).padStart(2,'0');
 function build({today,config,draft,period,mark,school,logo,scales}){
  const monday=V.addDays(today,-((V.parts(today).getDay()+6)%7)),stage={start:V.addDays(monday,-7),end:V.addDays(monday,18)},records={},visits={};
  FIRMS.forEach((firm,i)=>{
   const isDone=i<DONE.length,id='exemple-'+(i+1),v={id,student:name(i),...CLASS,company:'Entreprise fictive '+firm,tutor:'Tuteur fictif '+String(i+1).padStart(2,'0'),date:V.addDays(monday,isDone?DONE[i]:NEXT[i-DONE.length]),done:isDone,record:isDone?id:null};visits[id]=v;
   if(!isDone)return;
   const [conditions,learned,tutorOpinion,studentOpinion]=WORDS[i%3],data={...CLASS,school,logo,student:v.student,company:v.company,tutor:v.tutor,teacher:'Enseignant fictif',job:'Menuiserie et agencement',period:period(stage.start,stage.end),periodStart:stage.start,periodEnd:stage.end,visit:v.date,
    safety:'Respectées',epi:['Chaussures de sécurité','Gants','Lunettes','Protection auditive'],strengths:[['Sérieux','Curiosité','Respect'],['Motivation','Application','Ponctualité'],['Respect','Esprit d’équipe','Dynamisme']][i%3],improve:[['Prendre confiance'],['Gagner en rigueur'],['Prendre des initiatives']][i%3],
    motivation:i%3?'Motivé':'Très motivé',orientation:i%2?'En réflexion':'Confirmé',overall:i%3?'Positive':'Très positive',nextSteps:['Poursuivre dans ce métier'],conditions,learned,tutorOpinion,studentOpinion};
   let n=0;for(const s of config(data))for(const [k] of s.ratings||[]){const x=(i*7+n++*3)%11;data[k]=scales[x<5?0:x<9||k==='rules'?1:x===9?2:4]}
   data.summary=draft(data);
   if(i!==OPEN)for(const k of ['sigTutor','sigTeacher','sigStudent'])data[k]=mark;
   records[id]={id,updated:v.date+'T15:00:00.000Z',data};
  });
  return {records,visits,stage,roster:Array.from({length:12},(_,i)=>({name:name(i),...CLASS})),...CLASS};
 }
 return {build};
};
(function exampleUI(V){
 const R=rosterCore(),q=id=>document.getElementById(id),key=()=>R.classKey('bac','2TMA');let saved=null,initial='';
 const row=(a,b)=>'<div><span>'+a+'</span><span>'+b+'</span></div>',stat=(n,t)=>'<div class="stat"><strong>'+n+'</strong><span>'+t+'</span></div>';
 const box=globalThis.pfmpSheet('exampleDialog','','Classe d’exemple','closeExample','Annuler','<div id="exampleOffer"><p class="example-intro">Une classe déjà suivie, pour montrer l’application sans rien saisir. Élèves, tuteurs et entreprises sont inventés.</p><div class="visit-facts">'+row('Classe','2TMA, 12 élèves')+row('Stage','En cours aujourd’hui')+row('Fiches complètes','5')+row('Signatures','Mention « Spécimen »')+'</div><div class="stats">'+stat(6,'Faites')+stat(3,'Prévues')+stat(3,'À planifier')+'</div><button type="button" class="primary" id="exampleOpen"></button><p class="note">Vous pourrez le quitter à tout moment depuis l’accueil. Rien n’est conservé au rechargement.</p></div><div id="exampleWarn"><div class="visit-facts"><div class="example-warn"><strong id="exampleCount"></strong><span id="exampleText"></span></div><button type="button" class="visit-more" id="exampleRecords">Mes fiches</button></div><button type="button" class="example-replace" id="exampleReplace">Effacer et ouvrir l’exemple</button></div>');
 const work=()=>JSON.stringify([Object.values(db.records).filter(r=>metrics(r.data).started).map(r=>r.data),db.visits,db.stages]);
 const sure=()=>work()===initial||confirm('Les modifications faites dans l’exemple seront effacées. Continuer ?');
 /* Aucune signature imitée : le mot « SPÉCIMEN » écrit en toutes lettres. */
 function specimen(){const c=document.createElement('canvas');c.width=1080;c.height=390;const g=c.getContext('2d');g.translate(540,195);g.rotate(-.12);g.font='700 150px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#5f6368';g.fillText('SPÉCIMEN',0,0);return c.toDataURL('image/png')}
 function restart(records,visits,stages,roster,followed){const r=fresh();db.records={...records,[r.id]:r};db.visits=visits;db.stages=stages;globalThis.pfmpSetClasses(roster,followed);switchRecord(r.id,'overview');displayScreen('home')}
 function open(){
  const x=exampleCore(V).build({today:V.iso(new Date()),config:configFor,draft:a=>draftText(a,'short'),period:periodText,mark:specimen(),school:MANSART_SCHOOL,logo:MANSART_LOGO,scales});
  if(!db.example)saved={roster:db.roster,followed:[...globalThis.pfmpPreferredClasses()],stages:db.stages};
  db.example=true;restart(x.records,x.visits,{[key()]:x.stage},x.roster,[key()]);initial=work();box.close();q('exampleQuit').focus({preventScroll:true});toast('Classe d’exemple ouverte.')}
 function quit(){if(!sure())return;delete db.example;const s=saved;saved=null;restart({},{},s.stages,s.roster,s.followed);q('homeNew').focus({preventScroll:true});toast('Exemple quitté. La session est vide.')}
 function show(){
  const n=Object.values(db.records).filter(r=>metrics(r.data).started).length,v=Object.keys(db.visits).length,warn=!db.example&&n+v>0;
  q('exampleOffer').hidden=warn;q('exampleWarn').hidden=!warn;q('exampleRecords').hidden=!n;setText(q('exampleOpen'),db.example?'Recommencer l’exemple':'Ouvrir l’exemple');
  setText(q('exampleCount'),(n?plural(n,'fiche'):plural(v,'visite'))+' dans cette session');
  setText(q('exampleText'),n?(n>1?'L’exemple les remplacera, avec leurs signatures':'L’exemple la remplacera, avec ses signatures')+(v?' et vos visites prévues':'')+'. Téléchargez d’abord '+(n>1?'leurs PDF si vous voulez les':'son PDF si vous voulez la')+' garder.':'L’exemple '+(v>1?'les':'la')+' remplacera.');
  box.showModal();box.scrollTop=0}
 q('openExample').onclick=()=>{q('homeMoreDialog').close();show()};q('homeExample').onclick=show;q('closeExample').onclick=()=>box.close();
 q('exampleOpen').onclick=()=>{if(!db.example||sure())open()};q('exampleReplace').onclick=open;q('exampleRecords').onclick=()=>{box.close();q('homeRecords').click()};q('exampleQuit').onclick=quit;
 const before=renderHome;renderHome=function(){before();q('exampleBand').hidden=!db.example;q('homeExample').hidden=q('homeChoose').hidden};
 renderHome();
})(visitCore());
