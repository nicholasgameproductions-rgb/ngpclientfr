/* NGP JS startup activation — real user gestures, never synthetic clicks. */
(function(){
'use strict';
const contexts=new Set();
for(const key of ['AudioContext','webkitAudioContext']){
 const C=window[key];if(typeof C!=='function')continue;
 try{window[key]=new Proxy(C,{construct(target,args,newTarget){const context=Reflect.construct(target,args,newTarget);contexts.add(context);return context}})}catch(_){}
}
function resume(){for(const context of contexts){if(context.state==='closed'){contexts.delete(context);continue}if(context.state==='suspended'||context.state==='interrupted'){try{Promise.resolve(context.resume()).catch(()=>{})}catch(_){}}}}
for(const type of ['pointerdown','pointerup','touchend','keydown','click'])window.addEventListener(type,e=>{if(e.isTrusted)resume()},{capture:true,passive:true});
window.NGP_START_GAME=async function(){
 const frame=document.getElementById('game_frame'),loader=document.getElementById('ngp-load');
 if(!frame)throw Error('Game frame missing');
 if(loader&&!navigator.userActivation?.hasBeenActive){
  const p=document.getElementById('ngp-progress');if(p)p.textContent='Ready to play';
  const button=document.createElement('button');button.type='button';button.textContent='Click to enable sound & play';button.style.cssText='pointer-events:auto;cursor:pointer;margin:6px auto;padding:11px 20px;background:#555;color:white;border:1px solid #aaa;font:15px Arial,sans-serif';
  loader.append(button);button.focus();
  await new Promise(resolve=>{button.addEventListener('click',e=>{if(!e.isTrusted)return;resume();resolve()},{once:false})});
 }
 loader?.remove();
 frame.style.pointerEvents='auto';
 // Call main in the same activation task when the startup button was used.
 const result=main();resume();return result;
};
})();