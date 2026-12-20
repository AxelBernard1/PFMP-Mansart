/* Token-level contrast and local stylesheet contract. Not an RGAA audit. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','preview'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const active=html.match(/<link rel="stylesheet" href="\.\/(v\d+-design\.css)">/)?.[1];
assert.ok(active,'active local design stylesheet');
const css=fs.readFileSync(path.join(root,active),'utf8');
function tokens(selector){const block=css.split(new RegExp('(?:^|[}\\s])'+selector.replace('.','\\.')+' ?\\{'))[1]?.split('}')[0];assert.ok(block,'palette '+selector);return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-fA-F]{6})\s*(?:;|$)/g)].map(m=>[m[1],m[2]]))}
const light=tokens(':root'),dark={...light,...tokens('body.dark')};
function lum(color){assert.match(color,/^#[0-9a-f]{6}$/i);return color.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
let n=0;function check(ok,label){assert.ok(ok,label);n++}
for(const [theme,p] of Object.entries({light,dark})){
 for(const fg of ['ink','muted','primary','success','danger','warning'])for(const bg of ['paper','bg','fill','soft'])check(ratio(p[fg],p[bg])>=4.5,theme+' text '+fg+'/'+bg);
 for(const bg of ['paper','bg','fill'])check(ratio(p['control-border'],p[bg])>=3,theme+' control boundary '+bg);
 for(const bg of ['paper','bg','fill','soft'])check(ratio(p['focus-ring'],p[bg])>=3,theme+' focus '+bg);
 check(ratio(p['on-accent'],p['accent-button'])>=4.5,theme+' primary button');
}
check(css.includes('--touch-min:44px'),'touch target token');
check(css.includes('prefers-reduced-motion:reduce'),'reduced motion');
check(css.includes('prefers-contrast:more'),'higher contrast');
check(css.includes('forced-colors:active'),'forced colors');
check(css.includes('body.reading-large #quickStart'),'large text quick form');
check(css.includes('body.reading-large #records'),'large text record library');
check(css.includes('dialog:not(#signatureDialog):not(#privacyDialog)'),'dialog rules exclude signature and privacy');
check(!/@import|url\s*\(/i.test(css),'no external CSS imports or assets');
check(html.includes("style-src 'self' 'unsafe-inline'")&&html.includes("connect-src 'none'"),'CSP retained');
// V0.83 : anneau de focus réservé à la navigation au clavier ; aucun cadre bleu après un toucher ; contraste élevé intact.
const iface=fs.readFileSync(path.join(root,'v0603-interface.js'),'utf8');
check(/e\.key==='Tab'[^;]*root\.classList\.add\('kbd-nav'\)/.test(iface)&&iface.includes("addEventListener('pointerdown',()=>root.classList.remove('kbd-nav'),true)"),'Tab pose kbd-nav, tout toucher ou clic la retire');
check(css.includes('@media (forced-colors:none){html:not(.kbd-nav):not(#_):not(#_) :focus-visible,html:not(.kbd-nav):not(#_):not(#_) :has(:focus-visible){outline:none!important}}'),'anneau masqué hors clavier, sauf en contraste élevé');
check(css.includes('html{-webkit-tap-highlight-color:transparent}')&&css.includes('#sections>.section>summary:active{background:var(--cell-pressed)'),'surlignage iOS remplacé par l’appui gris des lignes');
console.log(n+' design assertions passed (palette and stylesheet contracts; no visual or RGAA audit).');
