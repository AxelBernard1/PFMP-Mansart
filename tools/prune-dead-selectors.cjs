// Retire les sélecteurs CSS qui ne peuvent jamais correspondre : une de leurs classes ou un de leurs
// identifiants (hors :not/:is/:where/:has) n'apparaît nulle part dans le HTML ni dans les scripts actifs.
// Les préfixes de classes construites dynamiquement par le JavaScript sont protégés.
// Usage : NODE_PATH=<css-tree> node tools/prune-dead-selectors.cjs [--dry] preview/a.css preview/b.css
// Vérifier ensuite l'absence de changement visible avec tools/compare-styles.cjs.
const csstree=require('css-tree');const fs=require('fs');const path=require('path');
const args=process.argv.slice(2),dry=args[0]==='--dry',files=args.filter(a=>a!=='--dry');
const preview=path.dirname(files[0]);
const html=fs.readFileSync(path.join(preview,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(preview,m[1]),'utf8'));
const corpus=html+'\n'+scripts.join('\n');
const dynamicPrefixes=['home-recent-state','record-state'];
const seen=new Map();
const alive=t=>{if(seen.has(t))return seen.get(t);const esc=t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const ok=new RegExp('(^|[^A-Za-z0-9_-])'+esc+'($|[^A-Za-z0-9_-])').test(corpus)||dynamicPrefixes.some(p=>t.startsWith(p));seen.set(t,ok);return ok};
function tokens(sel){const out=[];(function walk(node,inFn){if(!node)return;if(node.type==='PseudoClassSelector'||node.type==='PseudoElementSelector'){return}if(!inFn&&(node.type==='ClassSelector'||node.type==='IdSelector'))out.push(node.name);if(node.children)node.children.forEach(c=>walk(c,inFn))})(sel,false);return out}
let removedSel=0,removedRules=0;const dead=new Set();
for(const f of files){
 const before=fs.statSync(f).size;
 const ast=csstree.parse(fs.readFileSync(f,'utf8'),{parseValue:false,parseCustomProperty:false});
 csstree.walk(ast,{visit:'Rule',enter(node,item,list){
  if(!node.prelude||node.prelude.type!=='SelectorList'||this.atrule&&/keyframes$/i.test(this.atrule.name))return;
  node.prelude.children.forEach((sel,selItem,selList)=>{const bad=tokens(sel).filter(t=>!alive(t));if(bad.length){bad.forEach(b=>dead.add(b));selList.remove(selItem);removedSel++}});
  if(node.prelude.children.isEmpty){list.remove(item);removedRules++}
 }});
 // Drop at-rules left empty.
 csstree.walk(ast,{visit:'Atrule',leave(node,item,list){if(node.block&&node.block.children.isEmpty&&list)list.remove(item)}});
 const out=csstree.generate(ast);
 if(!dry)fs.writeFileSync(f,out);
 console.log(f,before,'->',Buffer.byteLength(out));
}
console.log('selectors removed',removedSel,'rules removed',removedRules);
console.log('dead tokens',[...dead].sort().join(' '));
