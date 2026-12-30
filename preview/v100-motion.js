/* V1.0 — mouvement : court, interruptible, jamais nécessaire pour comprendre ou agir. Rien si « Réduire les animations » est activé.
   La signature et le masque de confidentialité ne sont jamais animés. Règles : docs/DESIGN-SYSTEM.md. */
const calmMotion=matchMedia('(prefers-reduced-motion: reduce)');
function move(el,frames,duration,easing='cubic-bezier(.22,1,.36,1)'){if(!calmMotion.matches)el?.animate?.(frames,{duration,easing})}
/* Déplacement de 12 px au plus : il reste dans la marge de la page. */
function glide(x,...els){for(const el of els)move(el,[{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],280)}
function pop(el){move(el,[{transform:'scale(.6)'},{transform:'none'}],320,'cubic-bezier(.34,1.4,.64,1)')}
/* Le compteur monte quand la valeur augmente, descend quand elle diminue. */
function setCount(el,value){const old=el.textContent,up=value>Number(old)?1:-1;if(old===String(value))return;setText(el,value);if(old)move(el,[{opacity:0,transform:`translateY(${up*45}%)`},{opacity:1,transform:'none'}],320)}
(function(){
 let closed=-1e3;
 new MutationObserver(list=>{for(const {target:t,attributeName:a,oldValue:old} of list){
  if(t.tagName==='DIALOG'&&a==='open'){
   /* Mouvement choisi à l’ouverture seulement : ni le clavier ni une rotation ne le relancent. Une fenêtre qui en remplace une autre se fond. */
   if(!t.open)closed=performance.now();else if(old===null&&!/^(sig|privacy).*Dialog$/.test(t.id)){const kb=document.documentElement.classList.contains('keyboard-visible'),up=innerWidth<=600&&performance.now()-closed>80;t.classList.toggle('is-up',!kb&&up);t.classList.toggle('is-in',!kb&&!up)}
  }else if(a==='aria-pressed'&&old==='false'&&t.ariaPressed==='true'&&!calmMotion.matches)slide(t);
 }}).observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['open','aria-pressed']});
 /* Sélecteurs : la pastille glisse de l’ancien choix au nouveau, puis le rendu habituel reprend. */
 function slide(b){
  const group=b.closest('.viewtabs,.roster-scope,.record-filterbar,.reading-options,.visit-tabs'),from=group?.seen;if(!group)return;
  const to=b.getBoundingClientRect();if(!to.width)return;
  const last=from&&from!==b?from.getBoundingClientRect():null;group.seen=null;
  if(!last?.width||Math.abs(last.top-to.top)>2)return;
  b.style.setProperty('--seg',getComputedStyle(b).backgroundColor);b.style.setProperty('--dx',last.left-to.left+'px');b.style.setProperty('--sx',last.width/to.width);
  group.classList.add('seg-group');b.classList.add('seg-move');clearTimeout(b.segTimer);b.segTimer=setTimeout(()=>{b.classList.remove('seg-move');group.classList.remove('seg-group')},240);
 }
 document.addEventListener('click',e=>{const g=e.target.closest?.('.viewtabs,.roster-scope,.record-filterbar,.reading-options,.visit-tabs');if(g)g.seen=g.querySelector('[aria-pressed=true]')},true);
})();
