/* V0.36 — viewport mobile et fenêtres. Ne pas interférer avec le tracé manuscrit. */
(function(){
 'use strict';
 function keyboardGeometry({layoutHeight,height,top,scale,editing,touch}){
  if(!touch||!editing||Math.abs(scale-1)>.02||height<=0||layoutHeight-height<100)return null;
  return {top:Math.max(0,Math.round(top)),height:Math.max(1,Math.floor(height)),inset:Math.max(0,Math.round(layoutHeight-height-top))};
 }
 globalThis.pfmpKeyboardGeometry=keyboardGeometry;
 const root=document.documentElement,vv=window.visualViewport;
 if(!vv)return;
 const touch=window.matchMedia('(pointer:coarse)');
 let frame=0,previous='';
 function isEditing(el){return !!el&&el.matches('textarea:not([readonly]):not(:disabled), input:not([readonly]):not(:disabled):is([type=text],[type=search],[type=email],[type=tel],[type=url],[type=number],[type=password],:not([type]))')}
 function measure(){
  frame=0;const active=document.activeElement,dialog=active?.closest('dialog[open]');
  const blocked=root.classList.contains('signature-locked')||root.classList.contains('privacy-paused')||dialog?.id==='signatureDialog'||dialog?.id==='privacyDialog';
  const geometry=keyboardGeometry({layoutHeight:root.clientHeight,height:vv.height,top:vv.offsetTop,scale:vv.scale,editing:!blocked&&isEditing(active),touch:touch.matches});
  const state=geometry?JSON.stringify(geometry):'';
  if(state!==previous){previous=state;root.classList.toggle('keyboard-visible',!!geometry);if(geometry){root.style.setProperty('--keyboard-top',geometry.top+'px');root.style.setProperty('--keyboard-height',geometry.height+'px');root.style.setProperty('--keyboard-inset',geometry.inset+'px')}else for(const name of ['--keyboard-top','--keyboard-height','--keyboard-inset'])root.style.removeProperty(name)}
  if(!geometry||!active?.isConnected)return;
  // Scroll the actual dialog, not the page underneath. Do not change zoom or keyboard focus.
  if(dialog){const bounds=dialog.getBoundingClientRect(),field=active.getBoundingClientRect(),heading=dialog.querySelector('.dialoghead')?.getBoundingClientRect();const top=Math.max(bounds.top+8,heading?.bottom||bounds.top+8),bottom=Math.min(bounds.bottom,geometry.top+geometry.height)-12;if(bottom>top){if(field.bottom>bottom)dialog.scrollTop+=field.bottom-bottom;else if(field.top<top)dialog.scrollTop-=top-field.top}}
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(measure)}
 vv.addEventListener('resize',schedule,{passive:true});vv.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);document.addEventListener('visibilitychange',schedule);new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['class']});schedule();
})();
