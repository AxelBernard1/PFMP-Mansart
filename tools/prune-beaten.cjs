// Retire les déclarations CSS qui ne gagnent jamais la cascade, d'après l'analyse
// `MODE=cascade node tools/compare-styles.cjs <preview> <sortie.json>`.
// Une déclaration n'est retirée que si, dans chaque état et chaque taille où elle s'applique,
// elle est battue par une règle sans condition de sélecteur et sans requête média absente
// de la sienne (voir compare-styles.cjs). Propriétés jamais retirées : display, visibility,
// pointer-events, content, opacity, transitions, animations, scroll-behavior et variables.
// Les règles et blocs @media vidés sont supprimés. Réécrit les fichiers en forme compacte.
// Usage : node prune-beaten.cjs <analyse.json> <fichier.css> [fichier.css ...]
// Positions : compare-styles.cjs sert les CSS sans jeu de caractères, Chromium les lit donc octet par octet ;
// les colonnes de l'analyse sont des décalages en octets UTF-8 dans la ligne, convertis ici.
// Outil de développement : npm install css-tree dans un dossier temporaire, puis NODE_PATH.
const csstree=require('css-tree'),fs=require('fs'),path=require('path');
const [json,...files]=process.argv.slice(2);
const data=JSON.parse(fs.readFileSync(json,'utf8'));
const useful=new Set(data.useful),beaten=new Set(data.beaten.filter(([,v])=>v).map(([k])=>k).filter(k=>!useful.has(k)));
const keep=/^(display|visibility|pointer-events|content|opacity|transition.*|animation.*|scroll-behavior|will-change|--.*)$/;
let total=0;
for(const f of files){
 const name=path.basename(f),src=fs.readFileSync(f,'utf8');
 const ast=csstree.parse(src,{positions:true,parseValue:false,parseCustomProperty:false});
 const lines=src.split('\n');
 let removed=0,rules=0;
 csstree.walk(ast,{visit:'Rule',enter(rule){
  rule.block.children.forEach((d,item,list)=>{
   if(d.type!=='Declaration')return;
   const l=d.loc.start.line-1,key=name+'@'+l+':'+Buffer.byteLength(lines[l].slice(0,d.loc.start.column-1));
   if(beaten.has(key)&&!keep.test(d.property.toLowerCase())){list.remove(item);removed++}
  });
 }});
 // Supprime les règles vides puis les blocs @ vides (plusieurs passes pour les blocs imbriqués).
 for(let pass=0;pass<3;pass++)csstree.walk(ast,{enter(node,item,list){
  if(!list)return;
  if(node.type==='Rule'&&node.block.children.isEmpty){list.remove(item);rules++}
  else if(node.type==='Atrule'&&node.block&&node.block.children.isEmpty){list.remove(item)}
 }});
 const out=csstree.generate(ast);fs.writeFileSync(f,out+'\n');
 console.log(name+' : '+removed+' déclarations et '+rules+' règles retirées ; '+src.length+' → '+(out.length+1)+' caractères');
 total+=removed;
}
console.log('Total : '+total+' déclarations retirées.');
