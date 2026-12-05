/* NGP controller adapter. Standard browser Gamepad mapping; no input automation. */
(function(){
'use strict';
const KEY='ngp.controller.v1';
const defs={enabled:false,deadzone:.18,sensitivity:13,cursorSpeed:800,invertY:false,curve:'smooth',swapSticks:false,index:'auto',bindings:{0:'jump',1:'sneak',2:'inventory',3:'offhand',4:'previous',5:'next',6:'use',7:'attack',8:'list',9:'pause',10:'sprint',11:'perspective',12:'slot1',13:'slot2',14:'slot3',15:'slot4'}};
const actions={none:'Unassigned',jump:'Jump',sneak:'Sneak',inventory:'Inventory',offhand:'Swap offhand',previous:'Previous hotbar slot',next:'Next hotbar slot',use:'Use / place',attack:'Attack / mine',list:'Player list',pause:'Pause / back',sprint:'Sprint',perspective:'Perspective',slot1:'Hotbar 1',slot2:'Hotbar 2',slot3:'Hotbar 3',slot4:'Hotbar 4',slot5:'Hotbar 5',slot6:'Hotbar 6',slot7:'Hotbar 7',slot8:'Hotbar 8',slot9:'Hotbar 9',drop:'Drop item',chat:'Chat',pick:'Pick block'};
const labels=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L1','RB / R1','LT / L2','RT / R2','View / Share','Menu / Options','Left stick click','Right stick click','D-pad up','D-pad down','D-pad left','D-pad right'];
const keys={forward:['KeyW','w',87],back:['KeyS','s',83],left:['KeyA','a',65],right:['KeyD','d',68],jump:['Space',' ',32],sneak:['ShiftLeft','Shift',16,1],sprint:['ControlLeft','Control',17,1],inventory:['KeyE','e',69],offhand:['KeyF','f',70],list:['Tab','Tab',9],pause:['Escape','Escape',27],perspective:['F5','F5',116],drop:['KeyQ','q',81],chat:['KeyT','t',84]};
for(let i=1;i<=9;i++)keys['slot'+i]=['Digit'+i,String(i),48+i];
const bounded=(v,min,max,d)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):d;
function validate(raw){const o={...defs,...(raw&&typeof raw==='object'?raw:{}),bindings:{...defs.bindings}};o.enabled=o.enabled===true;o.invertY=o.invertY===true;o.swapSticks=o.swapSticks===true;o.deadzone=bounded(o.deadzone,.08,.4,.18);o.sensitivity=bounded(o.sensitivity,3,30,13);o.cursorSpeed=bounded(o.cursorSpeed,250,1500,800);o.curve=o.curve==='linear'?'linear':'smooth';o.index=/^\d+$/.test(String(o.index))?String(o.index):'auto';for(const i of Object.keys(defs.bindings)){const a=raw?.bindings?.[i];if(Object.hasOwn(actions,a))o.bindings[i]=a}return o}
let cfg=validate(null);try{cfg=validate(JSON.parse(localStorage.getItem(KEY)||'null'))}catch(_){}
function pads(){try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected&&p.mapping==='standard'&&p.axes.length>=4&&p.buttons.length>=16)}catch(_){return []}}
function stick(x,y,d,curve){x=Number(x)||0;y=Number(y)||0;const l=Math.hypot(x,y);if(l<=d)return [0,0];let mag=Math.min(1,(l-d)/(1-d));if(curve==='smooth')mag=Math.pow(mag,1.65);return [x/l*mag,y/l*mag]}
function canvas(){return document.querySelector('#game_frame canvas:not([data-ngp-shader])')}
let heldKeys=new Set(),heldMouse=new Set(),physical=new Set(),prev=[],last=0,lastMode='',padIndex=-1,armed=false,oldCanvas=null,px=0,py=0,cursor=null,visibleCursor=false,raf=0,idle=0,rx=0,ry=0,view=null,focused=document.hasFocus();
function key(action,down){const k=keys[action];if(!k)return;const [code,keyValue,legacy,location=0]=k;if(!down&&physical.has(code))return;const ev=new KeyboardEvent(down?'keydown':'keyup',{key:keyValue,code,location,bubbles:true,cancelable:true,repeat:false,shiftKey:action==='sneak'?down:heldKeys.has('sneak')||physical.has('ShiftLeft'),ctrlKey:action==='sprint'?down:heldKeys.has('sprint')||physical.has('ControlLeft')});try{Object.defineProperties(ev,{which:{value:legacy},keyCode:{value:legacy}})}catch(_){}window.dispatchEvent(ev)}
function mouse(c,type,button=0,dx=0,dy=0){if(!c)return;const rect=c.getBoundingClientRect(),buttons=[...heldMouse].reduce((m,b)=>m|(b===0?1:b===2?2:4),0);const x=rect.left+px,y=rect.top+py;const ev=new MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button,buttons,movementX:dx,movementY:dy});try{Object.defineProperties(ev,{movementX:{value:dx},movementY:{value:dy},offsetX:{value:px},offsetY:{value:py}})}catch(_){}c.dispatchEvent(ev)}
function wheel(c,delta){if(!c)return;const r=c.getBoundingClientRect();const ev=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:delta,deltaMode:0,clientX:r.left+px,clientY:r.top+py});try{Object.defineProperties(ev,{offsetX:{value:px},offsetY:{value:py}})}catch(_){}c.dispatchEvent(ev)}
function updateKeys(next){for(const k of [...heldKeys])if(!next.has(k)){heldKeys.delete(k);key(k,false)}for(const k of next)if(!heldKeys.has(k)){heldKeys.add(k);if(!physical.has(keys[k]?.[0]))key(k,true)}}
function updateMouse(next,c){for(const k of [...heldMouse])if(!next.has(k)){heldMouse.delete(k);mouse(c,'mouseup',k)}for(const k of next)if(!heldMouse.has(k)){heldMouse.add(k);mouse(c,'mousedown',k)}}
function hideCursor(){visibleCursor=false;if(cursor)cursor.hidden=true}
function showCursor(c){if(!cursor){cursor=document.createElement('div');cursor.id='ngp-pad-cursor';cursor.style.cssText='position:fixed;width:12px;height:12px;border:2px solid white;border-radius:50%;box-shadow:0 0 0 1px #000;z-index:2147482999;pointer-events:none;transform:translate(-50%,-50%)';document.body.append(cursor)}const r=c.getBoundingClientRect();cursor.style.left=(r.left+px)+'px';cursor.style.top=(r.top+py)+'px';cursor.hidden=false;visibleCursor=true}
function release(){updateKeys(new Set());updateMouse(new Set(),oldCanvas);hideCursor();rx=ry=0;armed=false;prev=[]}
function blocked(){const a=document.activeElement;return !focused||document.hidden||!!window.NGP_SETTINGS_OPEN?.()||!!window.NGP_MUSIC_OPEN||!!window.NGP_FRIENDS_OPEN||!!a?.matches?.('input,textarea,select,[contenteditable=true]')}
function statusText(){const available=pads();if(!('getGamepads' in navigator))return 'Gamepad API unavailable';if(!available.length)return 'No standard controller detected. Press a controller button.';return (cfg.enabled?'Enabled · ':'Detected · ')+(available.find(p=>String(p.index)===cfg.index)||available[0]).id.slice(0,100)}
function schedule(){if(raf||idle)return;if(cfg.enabled)raf=requestAnimationFrame(t=>{raf=0;tick(t)});else idle=setTimeout(()=>{idle=0;tick(performance.now())},350)}
function tick(t){
 const available=pads(),pad=cfg.index==='auto'?available[0]:available.find(p=>String(p.index)===cfg.index),c=canvas();
 if(view&&!view.hidden&&view.isConnected&&view.closest('[data-page]')&&!view.closest('[data-page]').hidden)view.updatePad(pad,available);
 const isGame=!!document.pointerLockElement&&document.pointerLockElement===c;
 const mode=!cfg.enabled||!pad||!c||blocked()?'off':isGame?'game':'menu';
 if(mode!==lastMode||pad?.index!==padIndex||c!==oldCanvas){release();lastMode=mode;padIndex=pad?.index??-1;oldCanvas=c;if(c){const r=c.getBoundingClientRect();px=r.width/2;py=r.height/2}}
 const dt=Math.min(.05,Math.max(.001,(t-(last||t-16))/1000));last=t;
 if(mode==='off'){if(heldKeys.size||heldMouse.size)release();schedule();return}
 const btn=pad.buttons.map(b=>b.pressed||b.value>.55);
 const mv=stick(pad.axes[cfg.swapSticks?2:0],pad.axes[cfg.swapSticks?3:1],cfg.deadzone,'linear');
 const look=stick(pad.axes[cfg.swapSticks?0:2],pad.axes[cfg.swapSticks?1:3],cfg.deadzone,cfg.curve);
 // Neutral rearm prevents held triggers crossing menus, focus changes or reconnects.
 if(!armed){if(!btn.some(Boolean)&&Math.hypot(...mv)<.08&&Math.hypot(...look)<.08){armed=true;prev=btn.slice()}schedule();return}
 const next=new Set(),clicks=new Set();
 if(mode==='game'){
  hideCursor();if(mv[1]<-.28)next.add('forward');if(mv[1]>.28)next.add('back');if(mv[0]<-.28)next.add('left');if(mv[0]>.28)next.add('right');
  for(let i=0;i<16;i++)if(btn[i]){const a=cfg.bindings[i];if(a==='attack')clicks.add(0);else if(a==='use')clicks.add(2);else if(a==='pick')clicks.add(1);else if(a==='previous'||a==='next'){if(!prev[i])wheel(c,a==='previous'?-100:100)}else if(keys[a])next.add(a)}
  const factor=cfg.sensitivity*60*dt;rx+=look[0]*factor;ry+=look[1]*factor*(cfg.invertY?-1:1);const dx=Math.trunc(rx),dy=Math.trunc(ry);rx-=dx;ry-=dy;if(dx||dy)mouse(c,'mousemove',0,dx,dy);
 }else{
  // Native Minecraft menus: left/right stick cursor, D-pad cursor nudges, A select, B back.
  const r=c.getBoundingClientRect();const sx=Math.abs(mv[0])>Math.abs(look[0])?mv[0]:look[0],sy=Math.abs(mv[1])>Math.abs(look[1])?mv[1]:look[1];
  const dx=(sx+(btn[15]?0.45:0)-(btn[14]?0.45:0))*cfg.cursorSpeed*dt,dy=(sy+(btn[13]?0.45:0)-(btn[12]?0.45:0))*cfg.cursorSpeed*dt;
  if(dx||dy||btn[0]||btn[2]||btn[6]||btn[7]){px=Math.max(1,Math.min(Math.max(1,r.width-1),px+dx));py=Math.max(1,Math.min(Math.max(1,r.height-1),py+dy));mouse(c,'mousemove');showCursor(c)}
  if(btn[0]||btn[7])clicks.add(0);if(btn[2]||btn[6])clicks.add(2);if(btn[1]||btn[9])next.add('pause');if(btn[4]&&!prev[4])wheel(c,-100);if(btn[5]&&!prev[5])wheel(c,100);
 }
 updateKeys(next);updateMouse(clicks,c);prev=btn.slice();schedule()
}
window.addEventListener('keydown',e=>{if(e.isTrusted)physical.add(e.code)},true);
window.addEventListener('keyup',e=>{if(e.isTrusted){physical.delete(e.code);const a=[...heldKeys].find(k=>keys[k]?.[0]===e.code);if(a){heldKeys.delete(a)}}},true);
window.addEventListener('mousemove',e=>{if(e.isTrusted&&visibleCursor)hideCursor()},true);
window.addEventListener('blur',()=>{focused=false;release();physical.clear()});window.addEventListener('focus',()=>{focused=true;armed=false;schedule()});
window.addEventListener('gamepaddisconnected',()=>{release();schedule()});window.addEventListener('gamepadconnected',schedule);
document.addEventListener('visibilitychange',()=>{release();schedule()});
document.addEventListener('pointerlockchange',()=>{release();schedule()});document.addEventListener('ngp-panel-change',()=>{if(blocked())release()});
window.addEventListener('pagehide',()=>{release();if(raf)cancelAnimationFrame(raf);if(idle)clearTimeout(idle);raf=idle=0});
function save(next){const old=cfg;const normalized=validate(next);try{localStorage.setItem(KEY,JSON.stringify(normalized));release();cfg=normalized;if(idle){clearTimeout(idle);idle=0}schedule()}catch(e){cfg=old;throw e}}
function mount(el){
 if(!el)return;view=el;
 el.innerHTML='<div class="ngp-controller-state" id="ngpc-status"></div><label class="ngpc-check"><input type="checkbox" id="ngpc-enabled"> Enable controller</label><small>Xbox, PlayStation and standard USB/Bluetooth gamepads. Click the game once with a mouse to allow browser pointer lock.</small><label>Controller</label><select id="ngpc-device"><option value="auto">Automatic</option></select><label>Look sensitivity <span id="ngpc-sensval"></span></label><input type="range" id="ngpc-sens" min="3" max="30" step="1"><label>Stick deadzone <span id="ngpc-deadval"></span></label><input type="range" id="ngpc-dead" min="8" max="40" step="1"><label>Menu cursor speed <span id="ngpc-speedval"></span></label><input type="range" id="ngpc-speed" min="250" max="1500" step="50"><label>Look response</label><select id="ngpc-curve"><option value="smooth">Precision / exponential</option><option value="linear">Linear</option></select><label class="ngpc-check"><input type="checkbox" id="ngpc-invert"> Invert vertical look</label><label class="ngpc-check"><input type="checkbox" id="ngpc-swap"> Swap sticks</label><div id="ngpc-test" aria-label="Live controller input"><div id="ngpc-sticks"><span><i id="ngpc-left"></i></span><span><i id="ngpc-right"></i></span></div><div id="ngpc-buttons"></div></div><details><summary>Button mapping</summary><small>Gameplay bindings use the default Minecraft keyboard controls. Menu bindings: A select, B back, X right click, sticks/D-pad cursor.</small><div id="ngpc-map"></div><button id="ngpc-reset">Reset mappings</button></details><button id="ngpc-save">Save controller settings</button><small id="ngpc-msg" role="status"></small>';
 const $=id=>el.querySelector('#ngpc-'+id);
 function fill(){ $('enabled').checked=cfg.enabled;$('sens').value=cfg.sensitivity;$('dead').value=Math.round(cfg.deadzone*100);$('speed').value=cfg.cursorSpeed;$('curve').value=cfg.curve;$('invert').checked=cfg.invertY;$('swap').checked=cfg.swapSticks;$('map').replaceChildren(...labels.map((label,i)=>{const l=document.createElement('label');l.textContent=label;const sel=document.createElement('select');sel.dataset.index=i;for(const [a,text]of Object.entries(actions)){const opt=document.createElement('option');opt.value=a;opt.textContent=text;sel.append(opt)}sel.value=cfg.bindings[i];l.append(sel);return l}));values()}
 function values(){$('sensval').textContent=$('sens').value;$('deadval').textContent=$('dead').value+'%';$('speedval').textContent=$('speed').value}
 for(const k of ['sens','dead','speed'])$(k).oninput=values;
 $('buttons').replaceChildren(...labels.map((l,i)=>{const x=document.createElement('span');x.textContent=['A','B','X','Y','L1','R1','L2','R2','−','+','L3','R3','↑','↓','←','→'][i];x.title=l;return x}));
 let devices='';
 el.updatePad=(pad,available)=>{const signature=available.map(p=>p.index+':'+p.id).join('|');if(signature!==devices){const selected=$('device').value||cfg.index;$('device').replaceChildren(...[['auto','Automatic'],...available.map(p=>[String(p.index),p.id.slice(0,70)])].map(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;return o}));$('device').value=[...$('device').options].some(o=>o.value===selected)?selected:'auto';devices=signature}const text=statusText();if($('status').textContent!==text)$('status').textContent=text;const axes=pad?.axes||[0,0,0,0];for(const [i,k] of [[0,'left'],[2,'right']])$(k).style.transform='translate('+((axes[i]||0)*16)+'px,'+((axes[i+1]||0)*16)+'px)';for(const [i,node]of [...$('buttons').children].entries())node.classList.toggle('pressed',!!pad&&(pad.buttons[i].pressed||pad.buttons[i].value>.55))};
 $('reset').onclick=()=>{for(const sel of $('map').querySelectorAll('select'))sel.value=defs.bindings[sel.dataset.index];$('msg').textContent='Default bindings restored. Save to apply.'};
 $('save').onclick=()=>{try{const bindings={};for(const sel of $('map').querySelectorAll('select'))bindings[sel.dataset.index]=sel.value;save({enabled:$('enabled').checked,deadzone:Number($('dead').value)/100,sensitivity:Number($('sens').value),cursorSpeed:Number($('speed').value),curve:$('curve').value,invertY:$('invert').checked,swapSticks:$('swap').checked,index:$('device').value,bindings});$('msg').textContent='Saved. Close settings to play.'}catch(e){$('msg').textContent=e.message}};
 fill();el.updatePad(pads()[0],pads());schedule()
}
window.NGP_CONTROLLER={mount};
schedule();
})();