/* Générateur documentaire autonome : aucun accès au dossier actif. */
async function buildVisitPDF({snapshot,sections,missingCount,profile},{imageLoad,document}){
 const W=595.28,H=841.89,M=43,R=W-M, pages=[], images=[];let page,y,logo=null,sectionTitle='';
 if(snapshot.logo){let im=await imageLoad(snapshot.logo);if(im){let bytes=Uint8Array.from(atob(snapshot.logo.split(',')[1]),x=>x.charCodeAt(0));logo={id:images.length,w:im.naturalWidth,h:im.naturalHeight};images.push({bytes,w:logo.w,h:logo.h})}}
 const colors={nav:'0.11 0.11 0.12',ink:'0.11 0.11 0.12',muted:'0.38 0.38 0.41',accent:'0.00 0.30 0.60',soft:'0.94 0.96 0.99',line:'0.87 0.88 0.89'};
 // PDF WinAnsi font encoding, with safe fallback for characters outside Windows-1252.
 const extra={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159};
 function pdfstr(t){let z='';for(const ch of String(t).normalize('NFC')){let n=extra[ch]??ch.codePointAt(0);if(n>255||n<32)n=63;z+=n.toString(16).padStart(2,'0')}return '<'+z+'>'}
 const measure=document.createElement('canvas').getContext('2d');function width(t,size,bold){measure.font=(bold?'bold ':'')+size+'px Arial';return measure.measureText(t).width*1.025;}
 function wrap(t,max,size,bold=false){let lines=[];for(let para of String(t??'').split('\n')){let l='';for(let word of para.split(/\s+/)){while(width(word,size,bold)>max){let a=word;while(a.length>1&&width(a,size,bold)>max)a=a.slice(0,-1);if(l){lines.push(l);l=''}lines.push(a);word=word.slice(a.length)}let next=l?l+' '+word:word;if(l&&width(next,size,bold)>max){lines.push(l);l=word}else l=next}lines.push(l)}return lines}
 function text(t,x,top,size=10,bold=false,col=colors.ink){page.cmd.push(`BT /${bold?'F2':'F1'} ${size} Tf ${col} rg 1 0 0 1 ${x.toFixed(2)} ${(H-top).toFixed(2)} Tm ${pdfstr(t)} Tj ET\n`)}
 function rect(x,top,w,h,col){page.cmd.push(`${col} rg ${x} ${(H-top-h).toFixed(2)} ${w.toFixed(2)} ${h} re f\n`)}
 const missing=missingCount;
 function newPage(){
  page={cmd:[],imgs:[]};pages.push(page);
  const first=pages.length===1,max=logo&&first?W-2*M-78:W-2*M;
  const status=missing?'Document provisoire — '+missing+' élément(s) manquant(s)':'Fiche de test complète';
  rect(0,0,W,first?126:83,'0.97 0.97 0.98');
  if(first){
   text('PFMP MANSART',M,30,20,true,colors.ink);
   text('Fiche de visite en entreprise',M,49,12,true,colors.accent);
   wrap(snapshot.school||'Lycée François Mansart',max,10).slice(0,2).forEach((l,i)=>text(l,M,65+i*11,10,false,colors.muted));
   wrap(profile.label+' — '+profile.subtitle,max,9).slice(0,2).forEach((l,i)=>text(l,M,89+i*10,9,false,colors.muted));
   text('DÉMONSTRATION — SANS VALEUR OFFICIELLE',M,113,9,true,'0.58 0.12 0.12');
   if(logo){const ratio=Math.min(62/logo.w,62/logo.h),iw=logo.w*ratio,ih=logo.h*ratio;page.imgs.push(logo.id);rect(R-64,18,64,64,'1 1 1');page.cmd.push(`q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${(R-64+(64-iw)/2).toFixed(2)} ${(H-18-(64+ih)/2).toFixed(2)} cm /I${logo.id} Do Q\n`)}
   text(status,M,140,9,false,colors.muted);rect(M,149,W-2*M,.8,colors.accent);y=163;
  }else{
   text('PFMP MANSART  /  FICHE DE VISITE',M,24,12,true,colors.ink);
   const identity=[snapshot.student||'Élève non renseigné',snapshot.class].filter(Boolean).join(' · ');
   wrap(identity,W-2*M,10,true).slice(0,2).forEach((l,i)=>text(l,M,40+i*12,10,true,colors.ink));
   text('DÉMONSTRATION — SANS VALEUR OFFICIELLE',M,70,8,true,'0.58 0.12 0.12');
   text(status,M,96,9,false,colors.muted);rect(M,105,W-2*M,.8,colors.accent);y=119;
  }
 }
 function ensure(h){if(y+h>H-57)newPage()}
 function heading(t){const lines=wrap(t,W-2*M-20,11,true),height=14*lines.length+10;ensure(height+28);rect(M,y,W-2*M,height,colors.soft);rect(M,y,3,height,colors.accent);lines.forEach((line,i)=>text(line,M+10,y+15+i*14,11,true,colors.accent));y+=height+9}
 function continuation(){newPage();if(sectionTitle){const lines=wrap(sectionTitle+' — suite',W-2*M,9,true);lines.forEach((line,i)=>text(line,M,y+i*12,9,true,colors.accent));y+=lines.length*12+5}}
 function paragraph(label,value){const lines=wrap(value,W-2*M-6,11);const labels=wrap(label,W-2*M-6,10,true);if(y+labels.length*14+32>H-57)continuation();for(const l of labels){text(l,M+3,y+11,10,true,colors.accent);y+=14}y+=3;for(const l of lines){if(y+16>H-57)continuation();text(l,M+3,y+12,11,false,colors.ink);y+=16}rect(M,y+2,W-2*M,.5,colors.line);y+=9}
 function row(label,value){if(value&&(String(value).length>180||String(value).includes('\n'))){paragraph(label,String(value));return}let val=value||'Non renseigné',ll=wrap(label,178,9,true),vl=wrap(val,W-2*M-190,10),n=Math.max(ll.length,vl.length);if(y+Math.min(n*14+7,38)>H-57)continuation();let i=0;while(i<n){if(y+16>H-57){continuation();}let k=Math.min(n-i,Math.max(1,Math.floor((H-57-y)/14)));for(let j=0;j<k;j++){if(ll[i+j])text(ll[i+j],M+3,y+10+j*14,9,true);if(vl[i+j]!==undefined)text(vl[i+j],M+190,y+10+j*14,10,false,value?colors.ink:colors.muted)}y+=k*14;i+=k;}rect(M,y+1,W-2*M,0.5,colors.line);y+=4}
 newPage();for(let [i,s] of sections.entries()){sectionTitle=String(i+1).padStart(2,'0')+'  '+s.title;
 if(i===7){ensure(150);heading('08  Signatures');for(let [label,val,isSig] of s.rows){if(!isSig)row(label,val)}if(y+116>H-57)continuation();const cw=(W-2*M-16)/3;for(let [j,[label,val]] of s.rows.filter(r=>r[2]).entries()){let x=M+j*(cw+8);rect(x,y,cw,106,colors.soft);rect(x+1,y+1,cw-2,104,'1 1 1');wrap(label,cw-12,9,true).slice(0,2).forEach((line,index)=>text(line,x+6,y+12+index*11,9,true));if(val){const im=await imageLoad(val);if(im){const c=document.createElement('canvas');c.width=720;c.height=260;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);let bytes=Uint8Array.from(atob(c.toDataURL('image/jpeg',.92).split(',')[1]),x=>x.charCodeAt(0));let id=images.length;images.push({bytes,w:c.width,h:c.height});page.imgs.push(id);const iw=cw-12,ih=iw*260/720;page.cmd.push(`q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${x+6} ${(H-y-33-ih).toFixed(2)} cm /I${id} Do Q\n`)}else text('Signature illisible',x+5,y+36,9)}else text('Non signée',x+5,y+36,9,false,colors.muted)}y+=116;continue;}
 heading(String(i+1).padStart(2,'0')+'  '+s.title);for(let [label,val] of s.rows){if(label==='Date de la visite'&&/^\d{4}-\d{2}-\d{2}$/.test(val))val=val.split('-').reverse().join('/');row(label,val)}y+=6}

 for(let [i,p] of pages.entries()){page=p;rect(M,H-42,W-2*M,0.5,colors.line);text('DÉMONSTRATION — NE PAS UTILISER POUR UN DOSSIER RÉEL',M,H-27,8,true,'0.58 0.12 0.12');const pagination=`Page ${i+1} / ${pages.length}`;text(pagination,R-width(pagination,8,false),H-27,8,false,colors.muted)}
 const enc=new TextEncoder(),chunks=[],offsets=[0];let pos=0;function add(x){let b=typeof x==='string'?enc.encode(x):x;chunks.push(b);pos+=b.length}function obj(n,parts){offsets[n]=pos;add(n+' 0 obj\n');for(let x of parts)add(x);add('\nendobj\n')}
 add('%PDF-1.4\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,[`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>(5+2*i)+' 0 R').join(' ')}] >>`]);obj(3,['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>']);obj(4,['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']);let base=5+2*pages.length;
 for(let [i,p] of pages.entries()){let id=5+i*2,stream=p.cmd.join('');obj(id,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${p.imgs.map(j=>'/I'+j+' '+(base+j)+' 0 R').join(' ')} >> >> /Contents ${id+1} 0 R >>`]);obj(id+1,[`<< /Length ${enc.encode(stream).length} >>\nstream\n`,stream,'endstream'])}
 for(let [i,im] of images.entries())obj(base+i,[`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`,im.bytes,'\nendstream']);let xref=pos;add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'})
}
