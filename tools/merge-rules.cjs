// Réunit des règles CSS éloignées qui ont le même sélecteur, ou les mêmes déclarations, sans changer la cascade.
// Déplacer une déclaration ne change rien si, entre l'ancienne et la nouvelle place, aucune règle de même
// spécificité (toutes conditions @media confondues) ne déclare une propriété de la même famille : à spécificité
// différente, l'ordre ne compte pas. Le contrôle ne dépend donc pas des écrans parcourus.
// Prudence : familles larges (toutes les « border-* » ensemble), sélecteurs à spécificité inconnue jamais déplacés,
// pseudo-éléments ou pseudo-classes propres à un moteur ou récents (:has) jamais mêlés à d'autres sélecteurs (un seul inconnu annulerait toute la règle). Commentaires retirés.
// Usage : NODE_PATH=<css-tree> node tools/merge-rules.cjs <fichier.css> [...]   (réécrit chaque fichier séparément)
const csstree=require('css-tree');const fs=require('fs');const gen=n=>csstree.generate(n);
const add=(a,b)=>a.map((x,i)=>x+b[i]);const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
function spec(sel){let t=[0,0,0];for(const n of sel.children){let v;switch(n.type){case 'Combinator':continue;case 'IdSelector':v=[1,0,0];break;case 'ClassSelector':case 'AttributeSelector':v=[0,1,0];break;case 'TypeSelector':v=n.name==='*'?[0,0,0]:[0,0,1];break;case 'PseudoElementSelector':v=[0,0,1];break;
 case 'PseudoClassSelector':if(['before','after','first-line','first-letter'].includes(n.name))v=[0,0,1];else if(!n.children)v=[0,1,0];else if(n.name==='where')v=[0,0,0];else if(['is','not','has'].includes(n.name)){v=[0,0,0];for(const s of n.children.first.children){const x=spec(s);if(!x)return null;if(cmp(x,v)>0)v=x}}else if(/^nth-/.test(n.name)&&!/ of /.test(gen(n)))v=[0,1,0];else return null;break;default:return null}t=add(t,v)}return t}
const map={'line-height':'font','letter-spacing':'letter-spacing',top:'inset',right:'inset',bottom:'inset',left:'inset',row:'gap',column:'gap',align:'place',justify:'place','inline-size':'width','block-size':'height',float:'float',appearance:'appearance','text-wrap':'white-space'};
const family=p=>{p=p.toLowerCase();if(p.startsWith('--'))return p;p=p.replace(/^-(webkit|moz|ms|o)-/,'');if(map[p])return map[p];if(/^(grid-)?(row|column)-gap$|^grid-gap$/.test(p))return 'gap';const h=p.split('-')[0];if(h==='grid'||h==='place'||h==='align'||h==='justify')return h==='grid'?'grid':'place';if(h==='min'||h==='max')return p.replace(/inline-size/,'width').replace(/block-size/,'height');if(['row','column','columns'].includes(h))return 'column';return map[h]||h};
const canon=f=>f==='all'?null:f;
for(const file of process.argv.slice(2)){const src=fs.readFileSync(file,'utf8'),ast=csstree.parse(src,{parseValue:false,parseCustomProperty:false});
 // Aplatis : liste ordonnée de règles avec leur contexte ; les autres blocs (keyframes, @supports, font-face…) restent des barrières opaques.
 const list=[];let ctx='';const visit=(nodes,c)=>{for(const n of nodes){if(n.type==='Comment')continue;if(n.type==='Rule'&&n.prelude.type==='SelectorList'){const sels=[...n.prelude.children],decl=[...n.block.children].filter(d=>d.type!=='Comment');if(decl.some(d=>d.type!=='Declaration'))throw Error('bloc inattendu : '+gen(n).slice(0,120));list.push({c,sels:sels.map(gen),specs:sels.map(s=>{const v=spec(s);return v&&String(v)}),decl:decl.map(d=>({p:d.property,i:!!d.important,t:gen(d)}))})}
  else if(n.type==='Atrule'&&n.name==='media')visit([...n.block.children],c+'@media '+gen(n.prelude)+'{');
  else list.push({c,raw:gen(n),fixed:!(n.type==='Atrule'&&/keyframes$/.test(n.name))})}};
 visit([...ast.children],'');
 const engine=s=>/::?-(webkit|moz|ms)-|::(selection|placeholder|backdrop|marker)|:has\(|:focus-visible/.test(s);
 // Peut-on faire passer les déclarations de la règle r au-dessus/dessous des règles du segment ]a,b[ ?
 const free=(r,a,b)=>{if(r.specs.some(s=>!s))return false;const S=new Set(r.specs),F=new Set(r.decl.map(d=>family(d.p)+(d.i?'!':'')));if([...F].some(f=>f.startsWith('all')))return false;for(let k=a+1;k<b;k++){const o=list[k];if(!o)continue;if(o.raw){if(o.fixed)return false;continue}if(!o.specs.some(s=>!s||S.has(s)))continue;if(o.decl.some(d=>F.has(family(d.p)+(d.i?'!':''))||d.p==='all'))return false}return true};
 let moved=0;
 for(let pass=0;pass<4;pass++){let n0=moved;
  for(let j=1;j<list.length;j++){const r=list[j];if(!r||r.raw)continue;const sj=r.sels.join(','),dj=r.decl.map(d=>d.t).join(';');
   for(let i=j-1;i>=0;i--){const q=list[i];if(!q||q.raw||q.c!==r.c)continue;const sameSel=q.sels.length===r.sels.length&&[...q.sels].sort().join()===[...r.sels].sort().join(),sameDecl=!sameSel&&q.decl.map(d=>d.t).join(';')===dj&&![...q.sels,...r.sels].some(engine);
    if(!sameSel&&!sameDecl)continue;
    if(free(r,i,j)){if(sameSel)q.decl.push(...r.decl);else{q.sels.push(...r.sels);q.specs.push(...r.specs)}list[j]=null;moved++;break}
    if(free(q,i,j)){if(sameSel)r.decl.unshift(...q.decl);else{r.sels.unshift(...q.sels);r.specs.unshift(...q.specs)}list[i]=null;moved++;continue}}}
  if(moved===n0)break}
 // Dans une règle réunie, une déclaration répétée à l'identique, ou redéclarée plus loin avec une valeur simple, est superflue.
 const simple=t=>!/dvh|svh|lvh|env\(|color-mix|min\(|max\(|clamp\(|-webkit-|fit-content|max-content|min-content/.test(t);
 for(const r of list){if(!r||r.raw)continue;r.decl=r.decl.filter((d,k)=>!r.decl.some((e,m)=>m>k&&e.p===d.p&&e.i===d.i&&(e.t===d.t||simple(e.t))&&!r.decl.slice(k+1,m).some(x=>x.p!==d.p&&family(x.p)===family(d.p))));r.sels=[...new Set(r.sels)]}
 let out='',open='';for(const r of list){if(!r)continue;if(r.c!==open){out+='}'.repeat((open.match(/\{/g)||[]).length)+r.c;open=r.c}out+=r.raw||r.sels.join(',')+'{'+r.decl.map(d=>d.t).join(';')+'}'}out+='}'.repeat((open.match(/\{/g)||[]).length)+'\n';
 csstree.parse(out,{onParseError:e=>{throw e}});fs.writeFileSync(file,out);console.log(file+' : '+Buffer.byteLength(src)+' → '+Buffer.byteLength(out)+' octets, '+moved+' règles réunies')}
