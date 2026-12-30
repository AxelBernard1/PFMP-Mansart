/* Asset budgets, independent of network speed or device. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
const styles=[...html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)">/g)].map(m=>m[1]);
const scripts=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>m[1]);
let n=0;function check(v,label){assert.ok(v,label);n++}
check(styles.length===2,'two local stylesheets');
check(/^v\d+-base\.css$/.test(styles[0])&&/^v\d+-design\.css$/.test(styles[1]),'cascade order');
check(!/<style\b/i.test(html),'no inline stylesheet');
check((html.match(/<link\b[^>]*rel="stylesheet"/g)||[]).length===styles.length,'all styles local');
check(scripts.length===9,'neuf scripts initiaux');
// V1.0 : modules chargés après l’affichage, avec leur propre limite.
const deferred=[...read('v058-app.js').match(/const laterFiles=\{[^}]+\}/)[0].matchAll(/'\.\/([^']+\.js)'/g)].map(m=>m[1]);
check(deferred.length===2&&/-pdf\.js$/.test(deferred[0])&&/-exemple\.js$/.test(deferred[1])&&!deferred.some(f=>scripts.includes(f)),'PDF et classe d’exemple différés, eux seuls');
const later=deferred.reduce((a,f)=>a+Buffer.byteLength(read(f),'utf8'),0);check(later<=24*1024,'modules différés : 24 Kio');
const files=['index.html',...styles,...scripts];
check(new Set(files).size===files.length,'unique resources');
const sizes=Object.fromEntries(files.map(f=>[f,Buffer.byteLength(read(f),'utf8')]));
check(sizes['index.html']<=48*1024,'HTML budget 48 KiB (relevé de 40 Kio en V0.64, décision du propriétaire)');
check(styles.every(f=>!/@import\b|url\s*\(/i.test(read(f))),'no stylesheet asset dependencies');
const total=Object.values(sizes).reduce((a,b)=>a+b,0);
check(total<=400*1024,'uncompressed initial resource budget 400 KiB (300 Kio jusqu’en V0.64, 350 Kio jusqu’en V0.69, 370 Kio jusqu’en V0.76 ; relevé en V0.77 : décision du propriétaire, optimisation prévue plus tard)');
check(html.includes("connect-src 'none'")&&html.includes("form-action 'none'"),'network protections retained');
console.log(n+' asset budget checks passed; raw UTF-8 bytes: '+JSON.stringify(sizes)+'; total '+total+'; après affichage '+later+' (not transfer or timing measurement).');
