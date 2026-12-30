/* Générateur documentaire autonome : aucun accès au dossier actif. */
async function buildVisitPDF({snapshot,sections,missingCount,profile,report},{imageLoad,document}){
 // V0.96 : identité tirée du logo du lycée — traits noirs, faisceau vert oblique, cartouche de plan ; titres de rubrique en marge, séparés par du blanc et non par des filets.
 const W=595.28,H=841.89,M=40,R=W-M,X=152,CW=R-X,BOTTOM=H-54,pages=[],images=[];let page,y,logo=null,sectionTitle='',mark=null;
 if(snapshot.logo){let im=await imageLoad(snapshot.logo);if(im){let bytes=Uint8Array.from(atob(snapshot.logo.split(',')[1]),x=>x.charCodeAt(0));logo={id:images.length,w:im.naturalWidth,h:im.naturalHeight};images.push({bytes,w:logo.w,h:logo.h})}}
 const colors={ink:'0.09 0.09 0.09',muted:'0.36 0.36 0.36',green:'0.41 0.71 0.22',box:'0.60 0.60 0.60',notice:'0.62 0.20 0.08'};
 // PDF WinAnsi font encoding, with safe fallback for characters outside Windows-1252.
 const extra={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
 // Hors Windows-1252 : lettre de base sans accent (Ş → S, ł → l), symboles et emoji retirés, « ? » en dernier recours.
 const near={'Ł':'L','ł':'l','Đ':'D','đ':'d','Ħ':'H','ħ':'h','ı':'i','ĸ':'k','Ŋ':'N','ŋ':'n','ſ':'s','Ŧ':'T','ŧ':'t','ʼ':'’','‐':'-','‑':'-','‒':'–','−':'-','′':"'",'″':'"','\u2009':' ','\u202f':' '};
 const fits=c=>c in extra||(c.codePointAt(0)>=32&&c.codePointAt(0)<=255);
 function latin(t){let z='';for(const ch of String(t).normalize('NFC')){if(ch==='\n'||fits(ch)){z+=ch;continue}if(near[ch]){z+=near[ch];continue}const base=ch.normalize('NFD').replace(/\p{M}/gu,'');if(base&&[...base].every(fits)){z+=base;continue}if(/[\p{Extended_Pictographic}\p{M}\u200d\ufe0f\p{Cf}]/u.test(ch))continue;z+='?'}return z.replace(/ {2,}/g,' ').replace(/^ +/gm,'')}
 function pdfstr(t){let z='';for(const ch of latin(t)){let n=extra[ch]??ch.codePointAt(0);if(n>255||n<32)n=63;z+=n.toString(16).padStart(2,'0')}return '<'+z+'>'}
 const measure=document.createElement('canvas').getContext('2d');function advance(t,size,bold){measure.font=(bold?'bold ':'')+size+'px Arial';return measure.measureText(latin(t)).width}function width(t,size,bold){return advance(t,size,bold)*1.025}
 function wrap(t,max,size,bold=false){let lines=[];for(let para of String(t??'').split('\n')){let l='';for(let word of para.split(/\s+/)){while(width(word,size,bold)>max){let a=word;while(a.length>1&&width(a,size,bold)>max)a=a.slice(0,-1);if(l){lines.push(l);l=''}lines.push(a);word=word.slice(a.length)}let next=l?l+' '+word:word;if(l&&width(next,size,bold)>max){lines.push(l);l=word}else l=next}lines.push(l)}return lines}
 const shorten=(t,max,size,bold)=>{while(t&&width(t+'…',size,bold)>max)t=t.slice(0,-1);return t.trimEnd()+'…'},clip=(t,max,size,bold)=>{t=String(t);return t.length<=300&&width(t,size,bold)<=max?t:shorten(t.slice(0,300),max,size,bold)};
 function text(t,x,top,size=10,bold=false,col=colors.ink){page.cmd.push(`BT /${bold?'F2':'F1'} ${size} Tf ${col} rg 1 0 0 1 ${x.toFixed(2)} ${(H-top).toFixed(2)} Tm ${pdfstr(t)} Tj ET\n`)}
 function rect(x,top,w,h,col){page.cmd.push(`${col} rg ${x} ${(H-top-h).toFixed(2)} ${w.toFixed(2)} ${h} re f\n`)}
 const missing=missingCount,isoDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):v||'';
 const visitRaw=snapshot.visit||sections[0]?.rows.find(r=>r[0]==='Date de la visite')?.[1]||'',visitDate=/^\d{4}-\d{2}-\d{2}$/.test(visitRaw)?isoDate(visitRaw):'',school=snapshot.school||'Lycée François Mansart';
 const title=report?'Bilan des visites de stage':'Fiche de visite de stage',when=report?'Situation au':'Date de visite',status=report?'':missing?'Document provisoire — '+missing+(missing>1?' éléments manquants':' élément manquant'):'Fiche complète';
 function stroke(x,top,w,h,col,lw=.5){page.cmd.push(`${col} RG ${lw} w ${x.toFixed(2)} ${(H-top-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S\n`)}
 function right(t,x,top,size,bold,col){text(t,x-advance(t,size,bold),top,size,bold,col)}
 function lines(list,x,top,lead,size,bold,col){list.forEach((l,i)=>text(l,x,top+i*lead,size,bold,col))}
 // Faisceau du logo : il s’élargit de la marge gauche jusqu’au bord droit de la page.
 function beam(top,rise,thick){const f=v=>(H-v).toFixed(2);page.cmd.push(`${colors.green} rg ${M} ${f(top)} m ${W} ${f(top-rise-thick)} l ${W} ${f(top-rise)} l f\n`)}
 function notice(top){text('DÉMONSTRATION — données fictives, sans valeur officielle',M,top,7.5,true,colors.notice);right(status,R,top,7.5,true,missing?colors.notice:colors.ink)}
 function newPage(){
  page={cmd:[],imgs:[]};pages.push(page);
  if(pages.length===1){
   let tx=M;if(logo){const ratio=Math.min(58/logo.w,58/logo.h),iw=logo.w*ratio,ih=logo.h*ratio;page.imgs.push(logo.id);page.cmd.push(`q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${M} ${(H-30-ih).toFixed(2)} cm /I${logo.id} Do Q\n`);tx=X-42}
   text(school,tx,42,9,false,colors.muted);text(title,tx,65,21,true,colors.ink);text('Période de formation en milieu professionnel (PFMP)',tx,80,9,false,colors.muted);
   right(when,R,42,8,false,colors.muted);right(visitDate||'Non renseignée',R,62,visitDate?14:10,!!visitDate,visitDate?colors.ink:colors.muted);
   beam(106,6,5);notice(122);y=132;
  }else{
   const tail=snapshot.class?' · '+clip(snapshot.class,150,11,true):'';
   text(clip(snapshot.student||'Élève non renseigné',W-2*M-110-width(tail,11,true),11,true)+tail,M,40,11,true,colors.ink);
   text(school+' · '+title,M,53,8,false,colors.muted);if(visitDate)right((report?'Situation au ':'Visite du ')+visitDate,R,40,9,false,colors.ink);
   beam(70,3,3);notice(84);y=100;
  }
 }
 const margin=(t,size=10.5)=>wrap(t,X-M-14,size,true);
 function open(t,note){const l=margin(t);lines(l,M,y+15,12.5,10.5,true,colors.ink);if(note)text(note,M,y+15+l.length*12.5,8,false,colors.muted);mark={page,bottom:y+12+l.length*12.5+(note?10:0)};y+=4}
 function close(){if(mark&&mark.page===page)y=Math.max(y,mark.bottom);y+=20}
 function continuation(){newPage();if(sectionTitle)open(sectionTitle,'(suite)')}
 function paragraph(label,value,size=10){const lead=size+4.5,body=wrap(value,CW-4,size),head=wrap(label,CW-4,8.5);if(y+head.length*11+2*lead+6>BOTTOM)continuation();lines(head,X,y+11,11,8.5,false,colors.muted);y+=head.length*11+4;for(const l of body){if(y+lead>BOTTOM){continuation();text((head.length>1?head[0]+'…':head[0])+' (suite)',X,y+11,8.5,false,colors.muted);y+=15}text(l,X,y+size,size,false,colors.ink);y+=lead}y+=5}
 // Les réponses courtes sont en regard de leur intitulé, les textes libres sur toute la colonne.
 const LW=154,isLong=v=>String(v).includes('\n')||wrap(v,CW-LW-8,10).length>2;
 function row(label,value,strong){if(value&&isLong(value)){paragraph(label,String(value));return}const ll=wrap(label,LW-10,8.5),size=strong?13:10,vl=wrap(value||'Non renseigné',CW-LW-8,size,!!strong&&!!value),h=Math.max(ll.length*11,vl.length*(size+3))+6;if(y+h>BOTTOM)continuation();lines(ll,X,y+12,11,8.5,false,colors.muted);lines(vl,X+LW,y+(strong&&value?13.5:12),size+3,value?size:9,!!strong&&!!value,value?colors.ink:colors.muted);y+=h}
 function rowHeight(label,value,strong){if(value&&isLong(value))return wrap(label,CW-4,8.5).length*11+wrap(value,CW-4,10).length*14.5+9;const size=strong?13:10;return Math.max(wrap(label,LW-10,8.5).length*11,wrap(value||'Non renseigné',CW-LW-8,size,!!strong&&!!value).length*(size+3))+6}
 function identityRows(rows){const short={'Nom et prénom de l’élève':'Élève','Entreprise / structure':'Entreprise','Tuteur / maître de stage':'Tuteur'};return rows.filter(([l])=>l!=='Établissement'&&l!=='Date de la visite').map(([l,v])=>{const label=short[l]||l;if(label==='Classe'&&v&&profile?.label)v=v+' · '+profile.label;return [label,isoDate(v)]})}
 // Cartouche : l’élève d’abord, puis le stage et les personnes, comme sur un plan.
 function cartouche(rows){
  const rest=identityRows(rows),take=label=>{const i=rest.findIndex(r=>r[0]===label);return i<0?null:rest.splice(i,1)[0]},third=(W-2*M)/3;
  const grid=[[['Élève',2],['Classe',1]],[['Entreprise',2],['Période de stage',1]],[['Métier découvert',1],['Enseignant référent',1],['Tuteur',1]]].map(r=>r.map(([l,n])=>[take(l),n]).filter(c=>c[0]));
  while(rest.length)grid.push(rest.splice(0,3).map(c=>[c,1]));
  if(report)grid.splice(0,grid.length,...report.grid);
  // Une saisie démesurée est abrégée par « … » plutôt que d’être écrite hors de la page.
  const cell=(t,max,size,bold)=>{t=String(t);const l=wrap(t.slice(0,600),max,size,bold);if(t.length<=600&&l.length<=10)return l;return [...l.slice(0,9),shorten(l[9]||'',max,size,bold)]};
  const top=y;grid.filter(r=>r.length).forEach((cells,ri)=>{
   const lead=ri===0,made=cells.map(([[label,val],n])=>{const size=lead&&(label==='Élève'||report&&label==='Classe')?16:lead&&!report?12:report?11:10,bold=!!val&&(lead||!!report||label==='Entreprise');return {label,val,n,size,bold,l:cell(val||'Non renseigné',third*n-18,size,bold)}}),h=Math.max(...made.map(c=>c.l.length*(c.size+2.5)))+(lead?25:21);
   if(ri)rect(M,y,W-2*M,.6,colors.ink);let x=M;for(const [ci,c] of made.entries()){if(ci)rect(x,y,.6,h,colors.ink);text(c.label,x+9,y+12,8,false,colors.muted);lines(c.l,x+9,y+(lead?31:25),c.size+2.5,c.size,c.bold,c.val?colors.ink:colors.muted);x+=third*c.n}y+=h});
  stroke(M,top,W-2*M,y-top,colors.ink,1.4);y+=14;
 }
 // Cases de formulaire ; « Non observé » est à l’écart car ce n’est pas un niveau.
 const GAP=10,COL=42,apart=scale=>scale[scale.length-1]==='Non observé';
 function columns(scale){const total=COL*scale.length+(apart(scale)?GAP:0),start=R-total;return {start,x:i=>start+i*COL+(apart(scale)&&i===scale.length-1?GAP:0)+COL/2}}
 function scaleHead(scale){const c=columns(scale),head=scale.map(h=>h.split(' '));const n=Math.max(...head.map(h=>h.length));head.forEach((h,i)=>h.forEach((l,j)=>text(l,c.x(i)-advance(l,7,false)/2,y+9+(n-h.length+j)*8,7,false,colors.ink)));y+=n*8+6}
 // Points de conduite, calés à droite pour rester alignés d’une ligne à l’autre.
 function leader(label,top,to){dots(X+advance(label,9,false)+6,top,to)}
 function dots(from,top,to){if(to>from)page.cmd.push(`q ${colors.box} RG .9 w 1 J [0 4] 0 d ${to.toFixed(2)} ${(H-top).toFixed(2)} m ${from.toFixed(2)} ${(H-top).toFixed(2)} l S Q\n`)}
 const ratingHeight=(label,scale)=>Math.max(16,wrap(label,columns(scale).start-X-6,9).length*11+5);
 function ratingTable(rows,scale){const c=columns(scale);scaleHead(scale);for(const [label,val] of rows){const l=wrap(label,c.start-X-6,9),h=ratingHeight(label,scale);if(y+h>BOTTOM){continuation();scaleHead(scale)}leader(l[l.length-1],y+11+(l.length-1)*11,c.x(0)-12);lines(l,X,y+11.2,11,9,false,colors.ink);const at=scale.indexOf(val);scale.forEach((v,i)=>{const bx=c.x(i)-4,by=y+h/2-4;if(i===at)rect(bx-.3,by-.3,8.6,8.6,v==='Non observé'?colors.muted:colors.ink);else stroke(bx,by,8,8,colors.box,.5)});y+=h}}
 const strongRow=label=>label==='Appréciation globale';
 function split(s){const rated=s.scale?s.rows.filter(r=>r[3]):[];return {rated,plain:s.rows.filter(r=>!(r[3]&&s.scale)&&!r[2]).map(([l,v])=>[l,l==='Date de la visite'?isoDate(v):v])}}
 function sectionHeight(s){const {rated,plain}=split(s);return 13+(rated.length?22+rated.reduce((t,r)=>t+ratingHeight(r[0],s.scale),0):0)+plain.reduce((t,r)=>t+rowHeight(r[0],r[1],strongRow(r[0]))+(r[1]&&isLong(r[1])?5:0),0)}
 // Une rubrique courte reste entière sur une page ; une longue démarre avec au moins ses premières lignes.
 function start(s,extra=0){const need=Math.max(sectionHeight(s)+extra,margin(s.title).length*12.5+16);if(y+(need<=190?need:110)>BOTTOM)newPage();sectionTitle=s.title;open(s.title)}
 // V1.0-C : bilan de classe — une ligne par élève, sans évaluation, appréciation ni signature.
 const DC=69;function middle(t,x,top,size,col){text(t,x-advance(t,size,false)/2,top,size,false,col)}
 function reportHead(heads){heads.forEach((h,i)=>h.split('/').forEach((l,j)=>middle(l,R-DC*(heads.length-i-.5),y+9+j*8.5,7.5,colors.ink)));y+=heads.length?25:4}
 function reportGroup(g){const head=()=>reportHead(g.rows.length?g.heads:[]);if(y+25+19*Math.min(3,g.rows.length||1)>BOTTOM)newPage();sectionTitle=g.title;open(g.title,g.note);head();
  if(!g.rows.length){text('Aucun élève',X,y+13,9,false,colors.muted);y+=19}
  for(const r of g.rows){if(y+19>BOTTOM){continuation();head()}const end=R-2*DC-6,name=clip(r.name,170,10,false),nx=X+advance(name,10,false)+7,firm=clip(r.company||'Entreprise non renseignée',Math.max(40,end-nx-26),9,false);
   text(name,X,y+13,10,false,colors.ink);text(firm,nx,y+13,9,false,colors.muted);dots(nx+advance(firm,9,false)+6,y+12.5,end);
   if(r.date===null)middle('Aucune date',R-DC,y+13,9.5,colors.muted);else{middle(isoDate(r.date)||'Sans date',R-1.5*DC,y+13,10,colors.ink);const bx=R-.5*DC-4,by=y+5.5;if(r.on)rect(bx-.3,by-.3,8.6,8.6,colors.ink);else stroke(bx,by,8,8,colors.box,.5)}y+=19}
  close()}
 newPage();if(report){cartouche([]);report.groups.forEach(reportGroup)}
 for(const [i,s] of sections.entries()){const {rated,plain}=split(s);
  if(i===0){cartouche(s.rows);continue}
  const sign=s.rows.filter(r=>r[2]),boxH=92;start(s,sign.length?boxH+6:0);
  if(rated.length)ratingTable(rated,s.scale);plain.forEach(([label,val],n)=>{if(n&&val&&isLong(val))y+=5;row(label,val,strongRow(label))});
  if(sign.length){y+=4;if(y+boxH>BOTTOM)continuation();const cw=(CW-16)/3,names=[['Tuteur','Tuteur'],['Enseignant','Enseignant référent'],['Élève','Élève']],who=identityRows(sections[0].rows);
   for(const [j,[label,val]] of sign.entries()){const x=X+j*(cw+8);stroke(x,y,cw,boxH,colors.box,.5);const field=names.find(n=>label.startsWith(n[0]))?.[1],name=who.find(r=>r[0]===field)?.[1];text(clip(label,cw-12,8.5,true),x+7,y+14,8.5,true,colors.ink);if(name)text(clip(name,cw-12,8),x+7,y+25,8,false,colors.muted);
    if(val){const im=await imageLoad(val);if(im){const c=document.createElement('canvas');c.width=720;c.height=260;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const bytes=Uint8Array.from(atob(c.toDataURL('image/jpeg',.92).split(',')[1]),v=>v.charCodeAt(0)),id=images.length;images.push({bytes,w:c.width,h:c.height});page.imgs.push(id);const iw=cw-10,ih=iw*260/720;page.cmd.push(`q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${(x+5).toFixed(2)} ${(H-y-boxH+8).toFixed(2)} cm /I${id} Do Q\n`)}else text('Signature illisible',x+7,y+60,9,false,colors.notice)}else text('Non signée',x+7,y+60,9,false,colors.muted)}y+=boxH}
  close()}

 for(const [i,p] of pages.entries()){page=p;text('PFMP Mansart · DÉMONSTRATION · document non chiffré',M,H-28,7.5,false,colors.muted);right(`${i+1} / ${pages.length}`,R,H-28,9,true,colors.ink)}
 const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;function add(x){let b=typeof x==='string'?enc.encode(x):x;chunks.push(b);pos+=b.length}function obj(n,parts){offsets[n]=pos;add(n+' 0 obj\n');for(let x of parts)add(x);add('\nendobj\n')}
 add('%PDF-1.4\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,[`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>(5+2*i)+' 0 R').join(' ')}] >>`]);obj(3,['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);obj(4,['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']);let base=5+2*pages.length;
 for(let [i,p] of pages.entries()){let id=5+i*2,stream=p.cmd.join('');obj(id,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${p.imgs.map(j=>'/I'+j+' '+(base+j)+' 0 R').join(' ')} >> >> /Contents ${id+1} 0 R >>`]);obj(id+1,[`<< /Length ${enc.encode(stream).length} >>\nstream\n`,stream,'endstream'])}
 for(let [i,im] of images.entries())obj(base+i,[`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`,im.bytes,'\nendstream']);let xref=pos;add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'})
}
