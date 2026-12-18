// Retire les déclarations CSS toujours écrasées : même contexte (@media/@supports), même sélecteur,
// même propriété redéclarée plus loin (dans le même fichier ou dans un fichier chargé après).
// Prudence : on ne retire rien si la déclaration plus tardive est moins prioritaire (!important)
// ou si sa valeur dépend d'une fonctionnalité récente (repli volontaire pour d'anciens navigateurs).
// Usage : node dedupe-css.cjs <fichier1.css> [fichier2.css ...]  (ordre de chargement ; réécrit les fichiers)
const csstree=require('css-tree') // outil de développement : npm install css-tree dans un dossier temporaire, puis NODE_PATH;
const fs=require('fs');
const args=process.argv.slice(2),readonly=args.map(a=>a.startsWith('=')),files=args.map(a=>a.replace(/^=/,''));
const risky=/dvh|svh|lvh|dvw|svw|lvw|color-mix|light-dark|:has|@container|cqw|cqh|env\(/i;
const asts=files.map(f=>csstree.parse(fs.readFileSync(f,'utf8'),{parseValue:false,parseCustomProperty:false}));
// Collect every declaration in load order with its context key.
const decls=[];
function walk(list,ctx,fi){
 list.forEach(node=>{
  if(node.type==='Atrule'&&node.block){walk(node.block.children,ctx+'@'+node.name+' '+(node.prelude?csstree.generate(node.prelude):'')+'{',fi);return}
  if(node.type==='Rule'){
   const sel=csstree.generate(node.prelude);
   node.block.children.forEach((d,item)=>{if(d.type!=='Declaration')return;decls.push({fi,ctx,sel,prop:d.property.toLowerCase(),imp:!!d.important,val:csstree.generate(d.value),rule:node,item,list:node.block.children})});
  }
 });
}
asts.forEach((ast,fi)=>walk(ast.children,'',fi));
// Walk backwards: remember the strongest later declaration per (ctx, sel, prop).
const later=new Map();let removed=0;
for(let i=decls.length-1;i>=0;i--){
 const d=decls[i],key=d.ctx+'|'+d.sel+'|'+d.prop;
 const l=later.get(key);
 if(l&&!readonly[d.fi]&&!(d.imp&&!l.imp)&&!risky.test(l.val)&&!d.prop.startsWith('--')){d.list.remove(d.item);removed++;continue}
 if(!l||(d.imp&&!l.imp))later.set(key,{imp:d.imp||(l&&l.imp),val:d.val});
}
// Drop rules left empty, and at-rules left empty.
function prune(list){list.forEach((node,item)=>{if(node.type==='Atrule'&&node.block){prune(node.block.children);if(node.block.children.isEmpty)list.remove(item)}else if(node.type==='Rule'&&node.block.children.isEmpty)list.remove(item)})}
asts.forEach((ast,fi)=>{if(readonly[fi])return;prune(ast.children);const before=fs.statSync(files[fi]).size;fs.writeFileSync(files[fi],csstree.generate(ast));console.log(files[fi],before,'->',fs.statSync(files[fi]).size)});
console.log('declarations removed',removed);
