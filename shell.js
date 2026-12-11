/* NGP shell: fullscreen-safe controls and input keyboard. */
(function(){
'use strict';
const ids=['ngp-menu-dock','ngp-settings-panel','ngp-pad-cursor','ngp-keyboard','ngp-controller-help'];
function gameElement(el){return el instanceof Element&&(el.id==='game_frame'||!!el.closest('#game_frame'))}
for(const prop of ['requestFullscreen','webkitRequestFullscreen','webkitRequestFullScreen','mozRequestFullScreen','msRequestFullscreen']){
 const original=Element.prototype[prop];if(typeof original!=='function')continue;
 try{Element.prototype[prop]=function(...args){return original.apply(gameElement(this)?document.documentElement:this,args)}}catch(_){}
}
function root(){const el=document.fullscreenElement||document.webkitFullscreenElement;return el&&el!==document.documentElement&&el!==document.body&&!['CANVAS','VIDEO','IMG','IFRAME'].includes(el.tagName)?el:document.body}
function relocate(){const target=root();if(!target)return;for(const id of ids){const el=document.getElementById(id);if(el&&el.parentElement!==target)target.append(el)}}
for(const event of ['fullscreenchange','webkitfullscreenchange','mozfullscreenchange','MSFullscreenChange'])document.addEventListener(event,()=>{relocate();document.dispatchEvent(new Event('ngp-screen-change'))});
window.NGP_UI_ROOT=root;
// keep the extra controls out of actual gameplay
function menuVisible(){return !!window.NGP_MENU_AVAILABLE?.()&&!window.NGP_KEYBOARD?.visible&&!document.hidden}
function returnToSite(){
 if(!menuVisible())return false;
 const state=window.NGP_CHAT_STATE?.();
 if(state?.world){
  window.alert('Save and quit to the title screen first, then use Back to site.');
  return false;
 }
 location.assign('https://nicholasgp.lol/');
 return true;
}
function mountSiteControls(dock){
 if(dock.querySelector('#ngp-back-site'))return;
 const back=document.createElement('button');
 back.id='ngp-back-site';back.type='button';back.textContent='Back to site';
 back.title='Return to NGP.lol';back.onclick=returnToSite;
 const full=document.createElement('button');
 full.id='ngp-fullscreen-menu';full.type='button';full.setAttribute('aria-label','Toggle fullscreen');
 full.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>';
 full.onclick=async()=>{if(!menuVisible())return;try{await window.NGP_FULLSCREEN()}catch(e){full.title=e.message;window.alert(e.message)}};
 const label=document.createElement('span');label.className='ngp-build-label';
 label.textContent='R20 / '+(location.pathname.includes('/WASM/')?'WASM':'JS');label.setAttribute('aria-hidden','true');
 dock.append(label,back,full);
 function syncDock(){
  dock.hidden=!menuVisible();
  const fullscreen=!!(document.fullscreenElement||document.webkitFullscreenElement);
  full.title=fullscreen?'Exit fullscreen':'Fullscreen';
  full.setAttribute('aria-label',full.title);
  full.setAttribute('aria-pressed',String(fullscreen));
 }
 for(const name of ['ngp-screen-change','ngp-panel-change','pointerlockchange','visibilitychange','fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,syncDock);
 window.addEventListener('pageshow',syncDock);
 syncDock();
}
window.NGP_MENU_DOCK=()=>{
 let dock=document.getElementById('ngp-menu-dock');
 if(!dock){
  dock=document.createElement('nav');
  dock.id='ngp-menu-dock';
  dock.setAttribute('aria-label','NGP client controls');
  for(const event of ['mousedown','mouseup','pointerdown','pointerup','touchstart','touchend','click','dblclick','wheel']){
   dock.addEventListener(event,e=>e.stopPropagation());
  }
  dock.hidden=true;
  root().append(dock);
  mountSiteControls(dock);
 }
 return dock;
};
window.NGP_FULLSCREEN=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement){const exit=document.exitFullscreen||document.webkitExitFullscreen;await exit.call(document)}else{const enter=document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen;if(!enter)throw Error('Fullscreen is unavailable');await enter.call(document.documentElement)}}catch(e){throw Error(e.message||'Fullscreen failed')}};
let keyboard=null,target=null,kind='native',buffer='',shift=false,opening=false,sending=false,returnFocus=null,chatOpened=false,openGeneration=0,draft='',chatCanvas=null;
const rows=['1234567890','qwertyuiop','asdfghjkl','zxcvbnm','/!?.:,_-@#'];
function emit(type,key,code,num){const ev=new KeyboardEvent(type,{key,code,bubbles:true,cancelable:true,shiftKey:key.length===1&&/[A-Z_!?:@#$%^&*()+{}<>|~"]/.test(key)});try{Object.defineProperties(ev,{keyCode:{value:num},which:{value:num},charCode:{value:type==='keypress'&&key.length===1?key.charCodeAt(0):0}})}catch(_){}window.dispatchEvent(ev)}
function nativeKey(ch){
 const special={Enter:['Enter',13],Backspace:['Backspace',8],Escape:['Escape',27],' ':['Space',32],'/':['Slash',191],'.':['Period',190],',':['Comma',188],'-':['Minus',189],'_':['Minus',189],'!':['Digit1',49],'?':['Slash',191],':':['Semicolon',186],';':['Semicolon',186],'@':['Digit2',50],'#':['Digit3',51],'$':['Digit4',52],'%':['Digit5',53],'^':['Digit6',54],'&':['Digit7',55],'*':['Digit8',56],'(':['Digit9',57],')':['Digit0',48],'+':['Equal',187],'=':['Equal',187],"'":['Quote',222],'"':['Quote',222],'[':['BracketLeft',219],']':['BracketRight',221],'{':['BracketLeft',219],'}':['BracketRight',221],'<':['Comma',188],'>':['Period',190],'\\':['Backslash',220],'|':['Backslash',220],'~':['Backquote',192]};
 const [code,num]=special[ch]||(/^[a-z]$/i.test(ch)?['Key'+ch.toUpperCase(),ch.toUpperCase().charCodeAt(0)]:/^[0-9]$/.test(ch)?['Digit'+ch,ch.charCodeAt(0)]:['Unidentified',0]);
 // Compiled JS engine reads event.key on window keydown, not keypress.
 emit('keydown',ch,code,num);emit('keyup',ch,code,num)
}
const gameCanvas=()=>document.querySelector('#game_frame canvas:not([data-ngp-shader])');
const locked=()=>!!(document.pointerLockElement||document.webkitPointerLockElement);
const state=()=>window.NGP_CHAT_STATE?.()||{known:false,world:false,paused:false,playing:locked()};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function safeNative(){return !document.hidden&&!locked()&&!!gameCanvas()&&(!chatCanvas||chatCanvas===gameCanvas())}
function safeChat(){const st=state();return safeNative()&&(!st.known||(st.world&&!st.paused&&!st.playing))}
function note(message){if(keyboard)keyboard.querySelector('#ngpk-note').textContent=message}
function busy(value){sending=value;if(keyboard){keyboard.querySelector('[data-action=submit]').disabled=value;keyboard.querySelector('#ngpk-value').readOnly=value;for(const b of keyboard.querySelectorAll('[data-char], [data-action=shift], [data-action=erase], [data-action=space]'))b.disabled=value}}
function close(cancel=true){openGeneration++;opening=false;if(!keyboard||keyboard.hidden)return;const undo=cancel&&chatOpened&&safeChat();if(kind==='chat'&&cancel)draft=buffer;keyboard.hidden=true;target=null;buffer='';chatOpened=false;chatCanvas=null;busy(false);document.dispatchEvent(new Event('ngp-panel-change'));if(returnFocus?.isConnected&&returnFocus!==document.body)returnFocus.focus({preventScroll:true});returnFocus=null;if(undo)nativeKey('Escape')}
function render(){if(!keyboard)return;const display=keyboard.querySelector('#ngpk-value');if(display.value!==buffer)display.value=buffer;const count=keyboard.querySelector('#ngpk-count');count.textContent=buffer.length+'/256';for(const b of keyboard.querySelectorAll('[data-char]')){const ch=b.dataset.char;b.textContent=shift?ch.toUpperCase():ch}keyboard.querySelector('[data-action="shift"]').setAttribute('aria-pressed',String(shift))}
async function accept(){
 if(sending||opening||!keyboard||keyboard.hidden)return;
 const input=keyboard.querySelector('#ngpk-value');buffer=input.value.replace(/[\r\n]/g,' ').slice(0,256);
 if(kind==='dom'){if(!target?.isConnected)return close();const el=target,value=buffer;const setter=Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value')?.set;if(setter)setter.call(el,value);else el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));close(false);el.focus({preventScroll:true});return}
 const submit=kind==='chat',value=buffer;if(!value.trim()&&submit)return;
 if(!(submit?safeChat():safeNative())){note('Open native Minecraft chat and try F9. Your text is still here.');return}
 if(submit&&/[\u0000-\u001f\u007f-\u009f\u00a7\ud800-\udfff]/.test(value)){note('Remove unsupported control characters, formatting codes or emoji first.');return}
 const ticket=++openGeneration;chatCanvas=gameCanvas();busy(true);let sent=0;
 const valid=()=>ticket===openGeneration&&!keyboard.hidden&&document.hasFocus()&&(submit?safeChat():safeNative());
 try{
  for(const ch of value){if(!valid())throw Error('Game input changed.');nativeKey(ch);sent++;if(sent%4===0){note('Typing into Minecraft… '+sent+'/'+value.length);await wait(32)}}
  await wait(90);if(!valid())throw Error('Game input changed.');
  if(submit){nativeKey('Enter');if(ticket===openGeneration)draft=''}
  if(ticket===openGeneration)close(false);
 }catch(_){if(ticket===openGeneration){if(submit)draft=value;note('Stopped after '+sent+' characters. Check native chat before retrying. Nothing was automatically resent.')}}finally{if(ticket===openGeneration)busy(false)}
}
function action(a){if(a==='cancel'){close();return}if(sending)return;if(a==='submit'){accept();return}if(a==='shift'){shift=!shift;render();return}const input=keyboard.querySelector('#ngpk-value');let start=input.selectionStart??buffer.length,end=input.selectionEnd??start;if(document.activeElement!==input&&start===0&&end===0&&buffer)start=end=buffer.length;let text='';if(a==='erase'){if(start===end)start=Math.max(0,start-1)}else if(a==='space')text=' ';else if(a.length===1)text=shift?a.toUpperCase():a;else return;buffer=(buffer.slice(0,start)+text+buffer.slice(end)).slice(0,256);render();try{input.setSelectionRange(start+text.length,start+text.length)}catch(_){}if(shift&&text&&text!==' '){shift=false;render()}}
function init(){if(keyboard)return;keyboard=document.createElement('section');keyboard.id='ngp-keyboard';keyboard.hidden=true;keyboard.setAttribute('aria-label','On-screen keyboard');keyboard.innerHTML='<div class="ngpk-head"><strong id="ngpk-title">Keyboard</strong><button data-action="cancel">Close</button></div><textarea id="ngpk-value" maxlength="256" rows="2" placeholder="Type a message…" spellcheck="false" autocomplete="off" aria-label="Message"></textarea><small id="ngpk-count"></small><div id="ngpk-keys"></div><div id="ngpk-actions"><button data-action="shift">Shift</button><button data-action="space">Space</button><button data-action="erase">Delete</button><button data-action="submit">Send</button></div><small id="ngpk-note" role="status"></small>';const keys=keyboard.querySelector('#ngpk-keys');for(const row of rows){const div=document.createElement('div');for(const ch of row){const btn=document.createElement('button');btn.dataset.char=ch;btn.textContent=ch;div.append(btn)}keys.append(div)}keyboard.addEventListener('click',e=>{const b=e.target.closest('button');if(b)action(b.dataset.action||b.dataset.char)});const field=keyboard.querySelector('#ngpk-value');field.addEventListener('input',()=>{buffer=field.value.replace(/[\r\n]/g,' ').slice(0,256);render()});keyboard.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}else if(e.key==='Enter'&&e.target===field&&!e.shiftKey){e.preventDefault();accept()}else if(e.key==='Backspace'&&e.target!==field){e.preventDefault();action('erase')}else if(!sending&&e.target!==field&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!==' '){e.preventDefault();action(e.key)}e.stopPropagation()});for(const ev of ['keyup','keypress','mousedown','mouseup','click','wheel','pointerdown','pointerup','touchstart','touchend'])keyboard.addEventListener(ev,e=>e.stopPropagation());root().append(keyboard);const css=document.createElement('style');css.textContent='#ngp-keyboard{position:fixed;z-index:2147483645;left:50%;bottom:18px;transform:translateX(-50%);width:min(610px,calc(100vw - 24px));max-height:calc(100dvh - 36px);overflow:auto;box-sizing:border-box;background:var(--ngp-panel,#202326);color:var(--ngp-fg,#eee);border:1px solid var(--ngp-line,#666);border-radius:6px;padding:14px;font:14px Arial,sans-serif;box-shadow:0 10px 40px #0009}#ngp-keyboard[hidden]{display:none!important}.ngpk-head{display:flex;align-items:center;justify-content:space-between;gap:8px}#ngpk-value{display:block;width:100%;box-sizing:border-box;min-height:58px;resize:vertical;color:inherit;font:15px/1.4 Arial;overflow-wrap:anywhere;margin:10px 0 3px;padding:9px;background:var(--ngp-input,#111);border:1px solid var(--ngp-line,#555);border-radius:4px}#ngpk-keys>div,#ngpk-actions{display:flex;gap:5px;margin-top:5px;justify-content:center}#ngp-keyboard button{flex:1;min-width:0;padding:10px 3px;color:inherit;background:var(--ngp-button,#35383b);border:1px solid var(--ngp-line,#555);border-radius:4px;font:14px Arial;cursor:pointer}#ngp-keyboard button:focus,#ngp-keyboard button[data-ngp-pad-focus]{outline:2px solid var(--ngp-accent,#9cd4aa);outline-offset:1px}#ngp-keyboard button[aria-pressed=true]{background:var(--ngp-accent,#9cd4aa);color:#111}#ngp-keyboard small{display:block;color:var(--ngp-muted,#aaa);font-size:11px;margin:6px 0}#ngpk-count{text-align:right}#ngpk-actions button{flex:1}#ngpk-actions button[data-action=space]{flex:3}';document.head.append(css)}
function open(type='native',input=null,openedByAdapter=false){init();if(sending||opening)return;returnFocus=input||document.activeElement;kind=type;target=input;chatOpened=type==='chat'&&openedByAdapter;chatCanvas=type==='dom'?null:gameCanvas();buffer=input?String(input.value||'').slice(0,256):type==='chat'?draft:'';shift=false;keyboard.hidden=false;keyboard.querySelector('#ngpk-title').textContent=type==='chat'?'Minecraft chat':'On-screen keyboard';keyboard.querySelector('[data-action=submit]').textContent=type==='chat'?'Send chat':type==='dom'?'Apply':'Type';keyboard.querySelector('#ngpk-note').textContent=type==='chat'?'Enter to send · Esc to close · Controller: A select, Menu send':'Controller: A select, B close, X delete, Y space';render();keyboard.querySelector('#ngpk-value').setSelectionRange(buffer.length,buffer.length);(type==='chat'?keyboard.querySelector('#ngpk-value'):keyboard.querySelector('[data-char]'))?.focus({preventScroll:true});document.dispatchEvent(new Event('ngp-panel-change'))}
async function chat(manual=false){
 if(opening||sending||!gameCanvas()||(keyboard&&!keyboard.hidden))return;
 const before=state(),wasPlaying=locked()||before.playing;
 if(!wasPlaying){
  if(manual&&safeChat()){open('chat');note('Use only if Minecraft chat is already open. Enter sends through native chat.');return}
  open('native');note('Open native Minecraft chat with T, then press F9 for the chat composer.');return
 }
 opening=true;const ticket=++openGeneration;
 nativeKey('t');const deadline=performance.now()+2500;
 while(ticket===openGeneration&&performance.now()<deadline&&!safeChat())await wait(32);
 if(ticket!==openGeneration)return;opening=false;
 if(safeChat()){await wait(80);if(ticket===openGeneration&&safeChat())open('chat',null,true);else if(ticket===openGeneration){open('native');note('Open Minecraft chat manually, then press F9.')}}else{open('native');note('Could not open native chat. Press T in-game, then F9. No message was sent.')}
}
window.NGP_KEYBOARD={open,chat,close,action,get visible(){return !!keyboard&&!keyboard.hidden},get busy(){return opening||sending},get element(){return keyboard}};
window.addEventListener('keydown',e=>{if(!e.isTrusted||e.code!=='F9'||!gameCanvas())return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(keyboard&&!keyboard.hidden){close();return}if(window.NGP_SETTINGS_OPEN?.()||window.NGP_FRIENDS_OPEN||window.NGP_MUSIC_OPEN)return;chat(true)},true);
document.addEventListener('DOMContentLoaded',()=>{init();relocate();const css=document.querySelector('link[data-ngp-ui]');if(css)setTimeout(()=>document.head.append(css),0)},{once:true});document.addEventListener('pointerlockchange',()=>{if(locked()&&keyboard&&!keyboard.hidden)close(true)});window.addEventListener('pagehide',()=>close(false));document.addEventListener('visibilitychange',()=>{if(document.hidden&&keyboard&&!keyboard.hidden)close(true)});
})();