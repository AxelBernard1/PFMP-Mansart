/* V0.40 — saisie iPhone, fenêtre visible et défilement ciblé. */
(function(){
 'use strict';
 function keyboardGeometry({layoutHeight,height,top,scale,editing,touch}){
  if(![layoutHeight,height,top,scale].every(Number.isFinite)||!touch||!editing||Math.abs(scale-1)>.02||height<=0||layoutHeight-height<100)return null;
  const offset=Math.max(0,Math.round(top));
  return {top:offset,height:Math.max(1,Math.floor(height)),inset:Math.max(0,Math.round(layoutHeight-height-offset))};
 }
 function revealDelta({fieldTop,fieldBottom,visibleTop,visibleBottom}){
  if(![fieldTop,fieldBottom,visibleTop,visibleBottom].every(Number.isFinite)||visibleBottom<=visibleTop||fieldBottom<fieldTop)return 0;
  // Tall text areas cannot fit in full; keep their beginning visible, without oscillation.
  if(fieldBottom-fieldTop>visibleBottom-visibleTop)return fieldTop<visibleTop||fieldTop>=visibleBottom?fieldTop-visibleTop:0;
  return fieldTop<visibleTop?fieldTop-visibleTop:fieldBottom>visibleBottom?fieldBottom-visibleBottom:0;
 }
 globalThis.pfmpKeyboardGeometry=keyboardGeometry;
 globalThis.pfmpRevealDelta=revealDelta;
 const root=document.documentElement,vv=window.visualViewport;
 if(!vv)return;
 const touch=window.matchMedia('(pointer:coarse)');
 let frame=0,previous='',revealRequested=false;
 function isEditing(el){return !!el&&el.matches('textarea:not([readonly]):not(:disabled), input:not([readonly]):not(:disabled):is([type=text],[type=search],[type=email],[type=tel],[type=url],[type=number],[type=password],:not([type]))')}
 function measure(){
  frame=0;const reveal=revealRequested;revealRequested=false;const active=document.activeElement,dialog=active?.closest('dialog[open]');
  const blocked=root.classList.contains('signature-locked')||root.classList.contains('privacy-paused')||dialog?.id==='signatureDialog'||dialog?.id==='privacyDialog';
  const geometry=keyboardGeometry({layoutHeight:root.clientHeight,height:vv.height,top:vv.offsetTop,scale:vv.scale,editing:!blocked&&isEditing(active),touch:touch.matches});
  const state=geometry?JSON.stringify(geometry):'';
  if(state!==previous){previous=state;root.classList.toggle('keyboard-visible',!!geometry);if(geometry){root.style.setProperty('--keyboard-top',geometry.top+'px');root.style.setProperty('--keyboard-height',geometry.height+'px');root.style.setProperty('--keyboard-inset',geometry.inset+'px')}else for(const name of ['--keyboard-top','--keyboard-height','--keyboard-inset'])root.style.removeProperty(name)}
  if(!geometry||!active?.isConnected||!reveal)return;
  // Do not chase the user's manual scrolling. Reposition only after focus/resize.
  const field=active.getBoundingClientRect();
  const viewportTop=geometry.top+12,viewportBottom=geometry.top+geometry.height-12;
  if(dialog){
   const bounds=dialog.getBoundingClientRect(),heading=dialog.querySelector('.dialoghead')?.getBoundingClientRect();
   const top=Math.max(viewportTop,bounds.top+8,heading?.bottom||bounds.top+8),bottom=Math.min(bounds.bottom-12,viewportBottom);
   const delta=revealDelta({fieldTop:field.top,fieldBottom:field.bottom,visibleTop:top,visibleBottom:bottom});
   if(delta)dialog.scrollTop+=delta;
  }else{
   const header=document.querySelector('header')?.getBoundingClientRect();
   const top=Math.max(viewportTop,header?.bottom||0);
   const delta=revealDelta({fieldTop:field.top,fieldBottom:field.bottom,visibleTop:top,visibleBottom:viewportBottom});
   if(delta)window.scrollBy({top:delta,behavior:'instant'});
  }
 }
 function schedule(reveal=false){revealRequested=revealRequested||reveal;if(!frame)frame=requestAnimationFrame(measure)}
 vv.addEventListener('resize',()=>schedule(true),{passive:true});
 vv.addEventListener('scroll',()=>schedule(false),{passive:true});
 window.addEventListener('resize',()=>schedule(true),{passive:true});
 document.addEventListener('focusin',()=>schedule(true));document.addEventListener('focusout',()=>schedule(false));
 document.addEventListener('visibilitychange',()=>schedule(false));
 new MutationObserver(()=>schedule(false)).observe(root,{attributes:true,attributeFilter:['class']});
 schedule(false);
})();
