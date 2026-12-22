// Regroupe les sélecteurs répétitifs d'une même règle avec :is(), sans changer ni les éléments visés ni la priorité.
//   « A x, A y » → « A :is(x,y) » seulement si x et y ont exactement la même spécificité ;
//   « #b:not(#a):not(#c) » → « #b:not(#a#a) » : exclusions sans effet (l'élément porte déjà un autre identifiant), même spécificité.
// Règles d'équivalence : la partie regroupée est un seul composé (pas d'espace, de > ni de +), jamais un pseudo-élément.
// Chaque réécriture est contrôlée en développant le résultat : on doit retrouver exactement les sélecteurs de départ.
// Usage : NODE_PATH=<css-tree> node tools/factor-selectors.cjs <fichier.css> [...]   (réécrit les fichiers)
const csstree=require('css-tree');const fs=require('fs');
const gen=n=>csstree.generate(n);
const add=(a,b)=>a.map((x,i)=>x+b[i]);const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
// Spécificité (Selectors 4) ; null si une construction n'est pas connue avec certitude.
function specSimple(n){switch(n.type){
 case 'IdSelector':return [1,0,0];case 'ClassSelector':case 'AttributeSelector':return [0,1,0];
 case 'TypeSelector':return n.name==='*'?[0,0,0]:[0,0,1];case 'PseudoElementSelector':return null;
 case 'PseudoClassSelector':{if(['before','after','first-line','first-letter'].includes(n.name))return null;
  if(!n.children)return [0,1,0];if(n.name==='where')return [0,0,0];
  if(['is','not','has'].includes(n.name)){let best=[0,0,0];const list=n.children.first;if(!list||list.type!=='SelectorList')return null;for(const s of list.children){const v=specSel(s);if(!v)return null;if(cmp(v,best)>0)best=v}return best}
  if(['nth-child','nth-last-child','nth-of-type','nth-last-of-type'].includes(n.name)&&!/ of /.test(gen(n)))return [0,1,0];return null}
 default:return null}}
function specSel(sel){let t=[0,0,0];for(const n of sel.children){if(n.type==='Combinator')continue;const v=specSimple(n);if(!v)return null;t=add(t,v)}return t}
const parse=s=>csstree.parse(s,{context:'selector'});
// Sélecteur → suite d'éléments : composés (listes de sélecteurs simples) et combinateurs.
function split(sel){const out=[[]];for(const n of sel.children){if(n.type==='Combinator'){out.push(gen(n),[])}else out[out.length-1].push({t:gen(n),s:specSimple(n),type:n.type,pe:n.type==='PseudoElementSelector'||(n.type==='PseudoClassSelector'&&['before','after'].includes(n.name)),ids:n.type==='IdSelector'?[n.name]:n.type==='PseudoClassSelector'&&n.name==='is'&&n.children&&[...n.children.first.children].every(x=>x.children.last.type==='IdSelector'&&x.children.size===1)?[...n.children.first.children].map(x=>x.children.last.name):null,not:n.type==='PseudoClassSelector'&&n.name==='not'&&n.children.first.type==='SelectorList'&&n.children.first.children.size===1&&n.children.first.children.first.children.size===1&&n.children.first.children.first.children.first.type==='IdSelector'?n.children.first.children.first.children.first.name:null})}return out}
const str=p=>p.map(x=>typeof x==='string'?x:x.map(y=>y.t).join('')).join('');
// Exclusions sans effet : le composé porte un identifiant connu, différent de tous ceux exclus.
function shortenNots(parts){for(let i=0;i<parts.length;i+=2){const c=parts[i],own=c.find(x=>x.ids);if(!own)continue;const nots=c.filter(x=>x.not&&!own.ids.includes(x.not));if(!nots.length)continue;const id='a',one={t:':not('+('#'+id).repeat(nots.length)+')',s:[nots.length,0,0],type:'PseudoClassSelector',pe:false,ids:null,not:null};if(one.t.length>=nots.map(x=>x.t).join('').length)continue;const at=c.indexOf(nots[0]);parts[i]=c.filter(x=>!nots.includes(x));parts[i].splice(at,0,one)}return parts}
const total=l=>l.every(x=>x.s)?l.reduce((a,x)=>add(a,x.s),[0,0,0]):null;
// Essaie de fondre deux sélecteurs ne différant que dans un composé.
function same(a,b){if(a.length!==b.length)return null;let d=-1;for(let i=0;i<a.length;i++){const x=typeof a[i]==='string'?a[i]:str([a[i]]),y=typeof b[i]==='string'?b[i]:str([b[i]]);if(x!==y){if(typeof a[i]==='string'||d>=0)return null;d=i}}return d<0?null:d}
function groupKey(p,i){return p.map((x,j)=>j===i?'§':typeof x==='string'?x:str([x])).join('')}
function factor(items){ // items : suites d'éléments
 for(;;){let best=null;const groups=new Map();
  items.forEach((p,n)=>{for(let i=0;i<p.length;i+=2){const k=groupKey(p,i)+'|'+i;(groups.get(k)||groups.set(k,[]).get(k)).push([n,i])}});
  for(const g of groups.values()){if(g.length<2)continue;const comps=g.map(([n,i])=>items[n][i]);
   // Tête et queue communes du composé, le reste passe dans :is().
   const buckets=new Map();g.forEach(([n,i],q)=>{const c=comps[q],pe=c.findIndex(x=>x.pe),body=pe<0?c:c.slice(0,pe),tail=pe<0?'':str([c.slice(pe)]);const s=total(body);if(!s)return;const k=tail+'|'+s;(buckets.get(k)||buckets.set(k,[]).get(k)).push({n,i,body,tail:pe<0?[]:c.slice(pe)})});
   for(const b of buckets.values()){if(b.length<2)continue;let h=0;const m=Math.min(...b.map(x=>x.body.length));while(h<m&&b.every(x=>x.body[h].t===b[0].body[h].t))h++;let e=0;while(e<m-h&&b.every(x=>x.body[x.body.length-1-e].t===b[0].body[b[0].body.length-1-e].t))e++;
    const mids=b.map(x=>x.body.slice(h,x.body.length-e));if(mids.some(x=>!x.length))continue;
    const S=total(mids[0]);if(!mids.every(x=>String(total(x))===String(S)))continue;
    const texts=mids.map(x=>str([x]));const flat=[];mids.forEach((x,q)=>{const mm=x.length===1&&/^:is\((.*)\)$/s.exec(x[0].t);if(mm&&x[0].opts)flat.push(...x[0].opts);else flat.push(texts[q])});
    const uniq=[...new Set(flat)],one={t:':is('+uniq.join(',')+')',s:S,type:'PseudoClassSelector',pe:false,ids:uniq.every(t=>/^#[\w-]+$/.test(t))?uniq.map(t=>t.slice(1)):null,not:null,opts:uniq};
    const merged=items[b[0].n].slice();merged[b[0].i]=[...b[0].body.slice(0,h),one,...b[0].body.slice(b[0].body.length-e),...b[0].tail];
    // Un type (dialog, input…) doit rester en tête du composé : :is() après lui est permis, l'inverse non.
    const cc=merged[b[0].i];if(cc.slice(1).some(x=>x.type==='TypeSelector'))continue;
    const gain=b.reduce((a,x)=>a+str(items[x.n]).length+1,0)-str(merged).length-1;if(gain>0&&(!best||gain>best.gain))best={gain,merged,drop:new Set(b.map(x=>x.n)),at:b[0].n}}}
  if(!best)return items;items=items.flatMap((p,n)=>n===best.at?[best.merged]:best.drop.has(n)?[]:[p])}}
// Développe les :is() créés par l'outil pour contrôler l'équivalence.
function expand(p){let out=[[]];for(const x of p){if(typeof x==='string'){out=out.map(o=>[...o,x]);continue}let v=[''];for(const y of x)v=v.flatMap(a=>(y.opts||[y.t]).map(o=>a+o));out=out.flatMap(o=>v.map(z=>[...o,z]))}return out.map(o=>o.join(''))}
let before=0,after=0,rules=0;
for(const f of process.argv.slice(2)){const src=fs.readFileSync(f,'utf8'),ast=csstree.parse(src,{positions:true,parseValue:false,parseCustomProperty:false});const edits=[];
 csstree.walk(ast,{visit:'Rule',enter(r){if(this.atrule&&/keyframes/.test(this.atrule.name))return;if(r.prelude.type!=='SelectorList')return;
  const {start,end}=r.prelude.loc,old=src.slice(start.offset,end.offset);const sels=[...r.prelude.children].map(s=>shortenNots(split(s)));
  const want=[...new Set(sels.map(str))].sort(),wantSpec=new Map(sels.map(p=>[str(p),String(specOf(p))]));
  const res=factor([...new Map(sels.map(p=>[str(p),p])).values()]);const got=[...new Set(res.flatMap(expand))].sort();
  if(JSON.stringify(got)!==JSON.stringify(want))throw Error('équivalence perdue : '+old);
  for(const p of res)for(const x of expand(p))if(String(specOf(p))!==wantSpec.get(x))throw Error('priorité modifiée : '+x);
  const text=res.map(str).join(',');parse(res.map(str)[0]);if(text.length<old.length){edits.push([start.offset,end.offset,text]);rules++}}});
 let out=src;for(const [a,b,t] of edits.sort((x,y)=>y[0]-x[0]))out=out.slice(0,a)+t+out.slice(b);before+=Buffer.byteLength(src);after+=Buffer.byteLength(out);fs.writeFileSync(f,out);console.log(f+' : '+Buffer.byteLength(src)+' → '+Buffer.byteLength(out)+' octets')}
function specOf(p){const l=p.filter(x=>typeof x!=='string').flat();return total(l.filter(x=>!x.pe))}
console.log(rules+' règles raccourcies, '+(before-after)+' octets gagnés, équivalence contrôlée règle par règle.');
