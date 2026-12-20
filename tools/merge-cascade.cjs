// Fusionne des analyses MODE=cascade faites séparément (par exemple une par taille, avec SIZES=320x568).
// Une déclaration utile dans une analyse reste utile ; elle n'est « battue » que si elle l'est dans
// toutes les analyses où elle s'applique. Usage : node merge-cascade.cjs <sortie.json> <a.json> <b.json> ...
const fs=require('fs');const [out,...ins]=process.argv.slice(2);
const useful=new Set(),beaten=new Map(),sheets={};
for(const f of ins){const d=JSON.parse(fs.readFileSync(f,'utf8'));d.useful.forEach(k=>useful.add(k));Object.assign(sheets,d.sheets);
 for(const [k,v] of d.beaten)beaten.set(k,(beaten.has(k)?beaten.get(k):true)&&v)}
fs.writeFileSync(out,JSON.stringify({useful:[...useful],beaten:[...beaten].filter(([k])=>!useful.has(k)),sheets}));
console.log(ins.length+' analyses ; '+useful.size+' déclarations utiles ; '+[...beaten].filter(([k,v])=>v&&!useful.has(k)).length+' toujours battues');
