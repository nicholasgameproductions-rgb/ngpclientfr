/* NGP Connect R20 — public server presence, no tracking backend. */
(function(){
'use strict';
const KEY='ngp.connect.friends.v1', DEFAULT='wss://nicholasgp.eagler.host/';
const validName=n=>typeof n==='string'&&/^[A-Za-z0-9_]{1,16}$/.test(n);
const cleanName=s=>String(s).replace(/§[0-9a-fk-or]/gi,'').trim();
function normalize(s){const u=new URL(s.trim());if(u.protocol!=='wss:'||u.username||u.password||u.hash||u.search)throw Error('Use a wss:// server address.');return u.href}
let friends=[],storageError=false,results=new Map(),pending=false,run=0,activeSockets=new Set();
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');const map=new Map();if(Array.isArray(a))for(const f of a){try{if(validName(f.name))map.set(f.name.toLowerCase()+'@'+normalize(f.server),{name:f.name,server:normalize(f.server),favorite:!!f.favorite})}catch(_){}}friends=[...map.values()].slice(0,200)}catch(_){storageError=true}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));friends=a;return true}catch(_){storageError=true;return false}}
function parseMOTD(packet){
 const d=packet?.data;
 if(!d||typeof d!=='object'||!Number.isInteger(d.online)||d.online<0)throw Error('Invalid server status');
 const raw=Array.isArray(d.players)?d.players:[];
 const names=[...new Set(raw.map(v=>typeof v==='string'?cleanName(v):'').filter(validName))];
 return {ok:true,online:d.online,max:Number.isInteger(d.max)?d.max:null,names,complete:d.online===0||names.length===d.online,at:Date.now()};
}
function ping(url){
 return new Promise(resolve=>{
  let ws,done=false,timer;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);if(ws){activeSockets.delete(ws);try{ws.close()}catch(_){}}resolve(value)};
  const fail=()=>finish({ok:false,at:Date.now()});
  try{ws=new WebSocket(url);activeSockets.add(ws);timer=setTimeout(fail,6500);ws.onopen=()=>{try{ws.send('Accept: MOTD')}catch(_){fail()}};ws.onmessage=e=>{if(typeof e.data!=='string')return;try{finish(parseMOTD(JSON.parse(e.data)))}catch(_){fail()}};ws.onerror=fail;ws.onclose=fail}catch(_){fail()}
 });
}
function mount(){
 load();
 const host=document.createElement('div');host.id='ngp-friends-controls';document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style>:host{position:fixed;right:12px;bottom:82px;z-index:2147483002;color:#ececec;font:13px Arial,sans-serif;color-scheme:dark}*{box-sizing:border-box}[hidden]{display:none!important}button,input,select{font:inherit}button{color:#eee;background:#363636;border:1px solid #555;padding:7px 10px;border-radius:3px;cursor:pointer}button:hover{background:#505050}button:disabled{opacity:.4;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid white;outline-offset:2px}#open{width:116px;height:31px;background:#555;border-top-color:#aaa;border-left-color:#aaa;border-bottom-color:#222;border-right-color:#222;text-shadow:1px 1px #222}#panel{width:min(390px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:#1c1c1c;border:1px solid #555;box-shadow:0 8px 24px #0008;padding:14px}header,.line,.tabs,.entry{display:flex;align-items:center;gap:8px}header{justify-content:space-between;margin-bottom:14px}h2{font-size:17px;margin:0;letter-spacing:-.2px}.dim,small{color:#aaa;font-size:11px;line-height:1.4}.tabs{border-bottom:1px solid #444;margin:12px 0}.tabs button{flex:1;border:0;background:transparent;border-radius:0;color:#aaa;padding:10px 4px;border-bottom:2px solid transparent}.tabs button[aria-selected=true]{color:#fff;border-bottom-color:#82c995}.line{margin:8px 0}.line input{flex:1;min-width:0}input,select{background:#111;color:white;border:1px solid #555;border-radius:3px;padding:9px;width:100%;min-width:0}.search{margin:6px 0}.entry{border-bottom:1px solid #333;padding:10px 0}.avatar{width:34px;height:34px;flex:none;display:grid;place-items:center;background:#343434;border:1px solid #494949;border-radius:5px;font-size:15px;font-weight:bold;color:#bcbcbc;position:relative}.avatar:after{content:"";position:absolute;right:-2px;bottom:-2px;width:9px;height:9px;border:2px solid #1c1c1c;background:#777;border-radius:50%}.avatar.online:after{background:#76cf90}.avatar.offline:after{background:#888}.info{flex:1;min-width:0;overflow-wrap:anywhere}.info strong,.info small{display:block}.onlineText{color:#8bd3a0}.entry button{font-size:11px;padding:6px}.favorite{color:#ffd68a}#list{max-height:300px;overflow:auto}.stats{display:flex;align-items:center;justify-content:space-between;padding:10px;background:#252525;border:1px solid #393939;border-radius:4px;margin-bottom:8px}.stats strong{font-size:13px}.stats span{color:#aaa;font-size:11px}#notice{font-size:11px;color:#bdbdbd;line-height:1.4;margin:9px 0 0;min-height:15px}#empty{color:#aaa;padding:22px 4px;text-align:center}#addform{margin:10px 0}#custom{margin-top:6px}#advanced{font-size:11px;color:#aaa;cursor:pointer;margin:8px 0}#refresh{font-size:11px}#editlabel{color:#ccc;font-size:11px}#account{border-top:1px solid #444;padding-top:10px;margin-top:12px}a{color:#b9d0ec}p{margin:6px 0;line-height:1.4}</style><button id="open" type="button" hidden title="Friends (Alt+F)">Friends</button><section id="panel" hidden aria-label="NGP Friends"><header><div><h2>Friends</h2><span class="dim">NGP Connect</span></div><button id="close" type="button">Back</button></header><div class="stats"><div><strong id="summary">NicholasSMP</strong><br><span id="serverstatus">Waiting for refresh</span></div><button id="refresh" type="button">Refresh</button></div><div class="tabs"><button id="tabfriends" aria-selected="true">Friends</button><button id="tabplayers" aria-selected="false">Server players</button></div><form id="addform"><div id="editlabel" hidden>Editing friend</div><div class="line"><input id="name" required maxlength="16" pattern="[A-Za-z0-9_]{1,16}" placeholder="Add by username" autocomplete="off"><button id="add" type="submit">Add</button><button id="cancel" type="button" hidden>Cancel</button></div><details id="advanced"><summary>Different server</summary><input id="custom" aria-label="Custom server address" maxlength="300" placeholder="wss://server.example/" autocomplete="off"></details></form><input class="search" id="search" placeholder="Search players" autocomplete="off"><div id="list"></div><div id="empty" hidden></div><p id="notice" role="status"></p><details id="account"><summary>Microsoft account / Java servers</summary><p class="dim">Not connected. The original bridge requires a separately authorized Microsoft app and a trusted proxy. NGP does not collect account credentials.</p><a href="https://github.com/MercuryWorkshop/wispcraft" target="_blank" rel="noopener noreferrer">Original bridge project</a></details></section>';
 const $=id=>root.getElementById(id),panel=$('panel'),button=$('open'),name=$('name'),custom=$('custom');
 let tab='friends',editing=null,interval=0;
 const id=f=>f.name.toLowerCase()+'@'+f.server;
 const status=s=>{$('notice').textContent=s};
 function reset(){editing=null;name.value='';custom.value='';$('advanced').open=false;$('editlabel').hidden=true;$('add').textContent='Add';$('cancel').hidden=true}
 function info(f){
  const r=results.get(f.server);
  if(!r||!r.ok)return ['unknown',r?'Server unavailable':'Not checked'];
  if(Date.now()-r.at>90000)return ['unknown','Status expired'];
  if(r.names.some(n=>n.toLowerCase()===f.name.toLowerCase()))return ['online',f.server===DEFAULT?'On NicholasSMP':'On saved server'];
  if(r.complete)return ['offline','Not on saved server'];
  return ['unknown','Not listed · presence unknown'];
 }
 function buttonFor(label,title,fn){const el=document.createElement('button');el.type='button';el.textContent=label;el.title=title;el.setAttribute('aria-label',title);el.onclick=fn;return el}
 function addFriend(n,s=DEFAULT){const f={name:n,server:s,favorite:false};if(!validName(n))return status('Invalid Minecraft username.');if(friends.some(x=>id(x)===id(f)))return status('Already added.');if(friends.length>=200)return status('Maximum 200 friends.');if(!save([...friends,f]))return status('Browser storage unavailable.');reset();draw();status(n+' added.');refresh()}
 function join(f){if(!window.NGP_MENU_AVAILABLE?.())return;if(!confirm('Join '+(f.server===DEFAULT?'NicholasSMP':f.server)+'? This reloads the client.'))return;const u=new URL(location.href);u.searchParams.set('server',f.server);location.assign(u.href)}
 function row(f,playerMode){
  const el=document.createElement('div');el.className='entry';const [state,description]=info(f);
  const avatar=document.createElement('div');avatar.className='avatar '+state;avatar.textContent=f.name.slice(0,1).toUpperCase();
  const content=document.createElement('div');content.className='info';const title=document.createElement('strong');title.textContent=f.name;const sub=document.createElement('small');sub.textContent=description;if(state==='online')sub.className='onlineText';content.append(title,sub);el.append(avatar,content);
  if(playerMode){const saved=friends.some(x=>id(x)===id(f));const a=buttonFor(saved?'Added':'+ Friend','Add '+f.name,()=>addFriend(f.name,f.server));a.disabled=saved;el.append(a);}
  else{
   const star=buttonFor(f.favorite?'★':'☆','Favorite '+f.name,()=>{if(save(friends.map(x=>id(x)===id(f)?{...x,favorite:!x.favorite}:x)))draw();else status('Could not save.')});if(f.favorite)star.className='favorite';
   const j=buttonFor('Join','Join saved server',()=>join(f));j.disabled=state!=='online';
   const e=buttonFor('Edit','Edit '+f.name,()=>{editing=id(f);name.value=f.name;custom.value=f.server===DEFAULT?'':f.server;$('advanced').open=!!custom.value;$('editlabel').hidden=false;$('add').textContent='Save';$('cancel').hidden=false;name.focus()});
   const del=buttonFor('×','Remove '+f.name,()=>{if(save(friends.filter(x=>id(x)!==id(f)))){if(editing===id(f))reset();draw();status('Friend removed.')}else status('Could not save.')});
   el.append(star,j,e,del);
  }return el;
 }
 function draw(){
  const r=results.get(DEFAULT),known=friends.filter(f=>info(f)[0]==='online').length;
  $('summary').textContent=tab==='friends'?known+' online · '+friends.length+' saved':'NicholasSMP';
  $('serverstatus').textContent=pending?'Checking servers…':!r?'Not checked':!r.ok?'Status unavailable':r.online+' online'+(r.max===null?'':' / '+r.max)+(r.complete?'':' · partial player list');
  $('refresh').disabled=pending;
  $('tabfriends').setAttribute('aria-selected',String(tab==='friends'));$('tabplayers').setAttribute('aria-selected',String(tab==='players'));$('addform').hidden=tab!=='friends';
  const q=$('search').value.trim().toLowerCase();
  let rows=tab==='friends'?friends.filter(f=>f.name.toLowerCase().includes(q)).sort((a,b)=>Number(info(b)[0]==='online')-Number(info(a)[0]==='online')||Number(b.favorite)-Number(a.favorite)||a.name.localeCompare(b.name)):(r?.ok?r.names.filter(n=>n.toLowerCase().includes(q)).sort((a,b)=>a.localeCompare(b)).map(n=>({name:n,server:DEFAULT})):[]);
  $('list').replaceChildren(...rows.map(f=>row(f,tab==='players')));
  $('empty').hidden=!!rows.length;$('empty').textContent=q?'No matching players.':tab==='friends'?'No friends yet. Add a username or pick someone from Server players.':!r?.ok?'Player list unavailable. Try Refresh.':r.online>0&&!r.names.length?'Server does not expose player names.':'No listed players.';
 }
 async function refresh(){
  if(pending||panel.hidden)return;
  pending=true;const token=++run;draw();
  const urls=[...new Set([DEFAULT,...friends.map(f=>f.server)])].slice(0,20);
  for(let i=0;i<urls.length&&run===token;i+=4){const batch=urls.slice(i,i+4);const res=await Promise.all(batch.map(ping));if(run!==token)return;res.forEach((r,j)=>results.set(batch[j],r));draw()}
  if(run===token){pending=false;draw();if(urls.length<new Set([DEFAULT,...friends.map(f=>f.server)]).size)status('Refresh limited to 20 saved servers.')}
 }
 function stop(){++run;pending=false;clearInterval(interval);interval=0;for(const ws of activeSockets){try{ws.close()}catch(_){}}activeSockets.clear()}
 function sync(){const available=!!window.NGP_MENU_AVAILABLE?.();if(!available&&!panel.hidden)close();button.hidden=!available||!panel.hidden||!!window.NGP_MUSIC_OPEN||!!window.NGP_SETTINGS_OPEN?.();button.textContent='Friends';}
 function close(){const was=!panel.hidden;panel.hidden=true;window.NGP_FRIENDS_OPEN=false;stop();sync();if(was){button.blur();document.dispatchEvent(new Event('ngp-panel-change'))}}
 function open(){if(!window.NGP_MENU_AVAILABLE?.())return;window.NGP_CLOSE_SETTINGS?.();window.NGP_CLOSE_MUSIC?.();panel.hidden=false;window.NGP_FRIENDS_OPEN=true;sync();draw();document.dispatchEvent(new Event('ngp-panel-change'));refresh();clearInterval(interval);interval=setInterval(()=>{if(!document.hidden)refresh()},45000)}
 window.NGP_CLOSE_FRIENDS=close;window.NGP_FRIENDS_OPEN=false;
 button.onclick=open;$('close').onclick=close;$('refresh').onclick=refresh;$('cancel').onclick=reset;$('search').oninput=draw;
 for(const t of ['friends','players'])$('tab'+t).onclick=()=>{tab=t;$('search').value='';draw()};
 $('addform').onsubmit=e=>{e.preventDefault();try{const n=name.value.trim(),s=custom.value.trim()?normalize(custom.value):DEFAULT;if(!validName(n))throw Error('Invalid Minecraft username.');if(!editing){addFriend(n,s);return}const old=friends.find(f=>id(f)===editing),f={name:n,server:s,favorite:!!old?.favorite};if(friends.some(x=>id(x)===id(f)&&id(x)!==editing))throw Error('Already added.');if(!save(friends.map(x=>id(x)===editing?f:x)))throw Error('Browser storage unavailable.');reset();draw();refresh();status('Friend updated.')}catch(err){status(err.message)}};
 document.addEventListener('ngp-screen-change',sync);document.addEventListener('ngp-panel-change',sync);
 window.addEventListener('storage',e=>{if(e.key===KEY){load();draw()}});
 window.addEventListener('keydown',e=>{if(e.altKey&&e.code==='KeyF'&&window.NGP_MENU_AVAILABLE?.()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)panel.hidden?open():close()}},true);
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','pointerdown','pointerup','touchstart','touchend','wheel','contextmenu'])root.addEventListener(ev,e=>{if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();close()}e.stopPropagation()});
 window.addEventListener('pagehide',stop);
 draw();sync();if(storageError)status('Browser storage unavailable.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
