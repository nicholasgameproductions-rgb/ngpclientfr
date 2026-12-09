/* NGP Connect R20 — automatic Minecraft profile presence and saved friends. */
(function(){
'use strict';
const KEY='ngp.connect.friends.v1', DEFAULT='wss://nicholasgp.eagler.host/';
const validName=n=>typeof n==='string'&&/^[A-Za-z0-9_]{1,16}$/.test(n);
const cleanName=s=>String(s).replace(/§[0-9a-fk-or]/gi,'').trim();
function normalize(s){const u=new URL(s.trim());if(u.protocol!=='wss:'||u.username||u.password||u.hash||u.search)throw Error('Use a wss:// server address.');return u.href}
const builtins=new Map((window.NGP_SERVER_DIRECTORY||[{"server":"wss://nicholasgp.eagler.host","name":"NicholasSMP"},{"server":"wss://top.bagelsmp.com","name":"BagelSMP"},{"server":"wss://arch.mc","name":"ArchMC"},{"server":"wss://mc.voidsent.net","name":"Voidsent MC"},{"server":"wss://eagler.carrot-craft.org","name":"CarrotCraft"},{"server":"wss://tuff.ws","name":"TuffNET"},{"name":"VanillaMC","server":"wss://vanillamc.org"},{"name":"Radiant Network","server":"wss://eagler.radiantnet.club"},{"name":"Zentic Network","server":"wss://zentic.cc"},{"name":"SME MC","server":"wss://play.sme-mc.us"},{"name":"WanderwoodSMP","server":"wss://wanderwoodsmp.com"},{"name":"xenaMC","server":"wss://xena.wtf"},{"name":"KrypticMC","server":"wss://krypticmc.net"},{"name":"ZythMC","server":"wss://mc.zyth.me"},{"name":"Ethereal","server":"wss://ethereal.mov"},{"name":"Nulls World","server":"wss://nullsworld.net"},{"server":"wss://ggsmp.net","name":"GG SMP"},{"name":"FKAS Survival","server":"wss://fkas.online"},{"name":"StrengthNetwork","server":"wss://strengthnetwork.org"},{"server":"wss://eagler.skeletonmc.com","name":"SkeletonMC"},{"name":"HeartSMP","server":"wss://play.heartsmp.net"},{"name":"WebMC","server":"wss://play.webmc.fun"},{"name":"DSSX","server":"wss://mc.dssx.us"},{"name":"GalacticPVP","server":"wss://galacticpvp.eagler.host"},{"name":"Rice Network","server":"wss://play.ricenetwork.xyz"},{"name":"Pixel Craft","server":"wss://pcsmp.net"},{"server":"wss://mc.archyverse.org","name":"Archyverse"}]).map(s=>[normalize(s.server),s.name]));
const NativeWS=window.WebSocket;const presence=window.NGP_PRESENCE;
let friends=[],storageError=false,results=new Map(),pending=false,run=0,activeSockets=new Set();
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');const map=new Map();if(Array.isArray(a))for(const f of a){try{if(validName(f.name))map.set(f.name.toLowerCase(),{name:f.name,server:normalize(f.server),favorite:!!f.favorite||!!map.get(f.name.toLowerCase())?.favorite,link:f.link&&/^[0-9a-f]{64}$/.test(f.link.id)&&/^[0-9a-f]{64}$/.test(f.link.key)?f.link:undefined})}catch(_){}}friends=[...map.values()].slice(0,200)}catch(_){storageError=true}}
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
  try{ws=new NativeWS(url);activeSockets.add(ws);timer=setTimeout(fail,6500);ws.onopen=()=>{try{ws.send('Accept: MOTD')}catch(_){fail()}};ws.onmessage=e=>{if(typeof e.data!=='string')return;try{finish(parseMOTD(JSON.parse(e.data)))}catch(_){fail()}};ws.onerror=fail;ws.onclose=fail}catch(_){fail()}
 });
}
function mount(){
 load();
 const host=document.createElement('div');host.id='ngp-friends-controls';(window.NGP_MENU_DOCK?.()||document.body).append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style>:host{position:fixed;right:12px;bottom:82px;z-index:2147483002;color:#ececec;font:13px Arial,sans-serif;color-scheme:dark}*{box-sizing:border-box}[hidden]{display:none!important}button,input,select{font:inherit}button{color:#eee;background:#363636;border:1px solid #555;padding:7px 10px;border-radius:3px;cursor:pointer}button:hover{background:#505050}button:disabled{opacity:.4;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid white;outline-offset:2px}#open{width:116px;height:31px;background:#555;border-top-color:#aaa;border-left-color:#aaa;border-bottom-color:#222;border-right-color:#222;text-shadow:1px 1px #222}#panel{position:fixed;right:var(--ngp-menu-right,12px);bottom:var(--ngp-panel-bottom,64px);width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - var(--ngp-panel-bottom,64px) - 12px);overflow:auto;background:#1c1c1c;border:1px solid #555;box-shadow:0 8px 24px #0008;padding:14px}header,.line,.tabs,.entry{display:flex;align-items:center;gap:8px}header{justify-content:space-between;margin-bottom:14px}h2{font-size:17px;margin:0;letter-spacing:-.2px}.dim,small{color:#aaa;font-size:11px;line-height:1.4}.tabs{border-bottom:1px solid #444;margin:12px 0}.tabs button{flex:1;border:0;background:transparent;border-radius:0;color:#aaa;padding:10px 4px;border-bottom:2px solid transparent}.tabs button[aria-selected=true]{color:#fff;border-bottom-color:#82c995}.line{margin:8px 0}.line input{flex:1;min-width:0}input,select{background:#111;color:white;border:1px solid #555;border-radius:3px;padding:9px;width:100%;min-width:0}.search{margin:6px 0}.entry{border-bottom:1px solid #333;padding:10px 0}.avatar{width:34px;height:34px;flex:none;display:grid;place-items:center;background:#343434;border:1px solid #494949;border-radius:5px;font-size:15px;font-weight:bold;color:#bcbcbc;position:relative}.avatar:after{content:"";position:absolute;right:-2px;bottom:-2px;width:9px;height:9px;border:2px solid #1c1c1c;background:#777;border-radius:50%}.avatar.online:after{background:#76cf90}.avatar.offline:after{background:#888}.info{flex:1;min-width:0;overflow-wrap:anywhere}.info strong,.info small{display:block}.onlineText{color:#8bd3a0}.entry button{font-size:11px;padding:6px}.favorite{color:#ffd68a}#list{max-height:300px;overflow:auto}.stats{display:flex;align-items:center;justify-content:space-between;padding:10px;background:#252525;border:1px solid #393939;border-radius:4px;margin-bottom:8px}.stats strong{font-size:13px}.stats span{color:#aaa;font-size:11px}#notice{font-size:11px;color:#bdbdbd;line-height:1.4;margin:9px 0 0;min-height:15px}#empty{color:#aaa;padding:22px 4px;text-align:center}#addform{margin:10px 0}#custom{margin-top:6px}#advanced{font-size:11px;color:#aaa;cursor:pointer;margin:8px 0}#refresh{font-size:11px}#editlabel{color:#ccc;font-size:11px}#account{border-top:1px solid #444;padding-top:10px;margin-top:12px}a{color:#b9d0ec}p{margin:6px 0;line-height:1.4}#connect{border:1px solid #3d4144;background:#252729;border-radius:4px;padding:10px;margin:12px 0}.connect-head{display:flex;align-items:center;gap:9px}.connect-head>div{flex:1;min-width:0}.connect-head strong,.connect-head small{display:block}.connect-dot{width:8px;height:8px;flex:none;border-radius:50%;background:#888}.connect-dot.online{background:#80ce99}.connect-dot.unavailable{background:#c59257}#private{margin-top:9px;font-size:12px}#private summary{cursor:pointer;color:#c7c9cb}#private p{margin:7px 0}#share{white-space:nowrap}#share:disabled{opacity:.55}#panel{max-height:calc(100dvh - 110px)}#panel h2{font-size:19px}.avatar{border-radius:3px}#connect-actions{margin:9px 0 3px}#connect-actions button{flex:1}#connecthelp{font-size:11px;margin-top:5px;color:#aaa}#connecthelp summary{cursor:pointer}#connecthelp button{font-size:11px;margin:4px 0}#private{border-top:1px solid #414141;padding-top:8px}#private summary{display:none}#connect{margin:8px 0}:host{color:var(--ngp-fg,#ececec)}#panel{background:var(--ngp-panel,#1c1c1c);border-color:var(--ngp-line,#555);color:var(--ngp-fg,#ececec)}button,#open{background:var(--ngp-button,#555);color:var(--ngp-fg,#eee);border-color:var(--ngp-line,#555)}input,select{background:var(--ngp-input,#111);color:var(--ngp-fg,#fff);border-color:var(--ngp-line,#555)}small,.dim{color:var(--ngp-muted,#aaa)}.tabs button[aria-selected=true]{border-bottom-color:var(--ngp-accent,#82c995)}.stats,#connect,.avatar{background:var(--ngp-input,#252525);border-color:var(--ngp-line,#444)}.entry{border-color:var(--ngp-line,#333)}#panel{border-radius:2px;padding:14px;box-shadow:0 6px 22px #0009}#panel button{border-radius:4px}#panel input{border-radius:4px}#panel header{margin-bottom:10px}#panel .entry{padding:11px 0}#panel [data-ngp-pad-focus]{outline:2px solid var(--ngp-accent,#87ba8f);outline-offset:1px}</style><button id="open" part="menu-button" aria-controls="panel" type="button" hidden title="Friends (Alt+F)">Friends</button><section id="panel" hidden aria-label="NGP Friends"><header><div><h2>Friends</h2><span class="dim">NGP Connect</span></div><button id="close" type="button">Back</button></header><div class="stats"><div><strong id="summary">NicholasSMP</strong><br><span id="serverstatus">Waiting for refresh</span></div><button id="refresh" type="button">Refresh</button></div><div class="tabs"><button id="tabngp" aria-selected="true">NGP online</button><button id="tabfriends" aria-selected="false">Saved</button><button id="tabplayers" aria-selected="false">Servers</button></div><form id="addform"><div id="editlabel" hidden>Editing friend</div><div class="line"><input id="name" required maxlength="16" pattern="[A-Za-z0-9_]{1,16}" placeholder="Add by username" autocomplete="off"><button id="add" type="submit">Add</button><button id="cancel" type="button" hidden>Cancel</button></div><details id="advanced"><summary>Include another server (optional)</summary><input id="custom" aria-label="Custom server address" maxlength="300" placeholder="wss://server.example/" autocomplete="off"></details></form><section id="connect"><div class="connect-head"><span class="connect-dot" id="connect-dot"></span><div><strong>NGP Connect</strong><small id="presence-status">Connecting…</small></div><button id="share" type="button">Go online</button></div><details id="connecthelp"><summary>Privacy &amp; connection</summary><p class="dim" id="connecterror"></p><p class="dim">Your Minecraft profile name is public while online. Go invisible to stop sharing; your choice is remembered across restarts. Names are not verified accounts.</p><label class="line"><input id="shareserver" type="checkbox" style="width:auto;flex:none"> Share current public server</label><p class="dim">Server sharing is optional.</p><button id="retry" type="button">Retry</button></details></section><input class="search" id="search" placeholder="Search players" autocomplete="off"><div id="list"></div><div id="empty" hidden></div><p id="notice" role="status"></p><details id="account"><summary>Microsoft / Java servers</summary><p class="dim">In WASM or JS, open Multiplayer and join Wispcraft Settings. Sign in on Microsoft’s website. Uses a third-party Wisp relay; tokens are stored in your browser.</p><a href="../../../java-setup.html">Account information / clear saved accounts</a></details></section>';
 const $=id=>root.getElementById(id),panel=$('panel'),button=$('open'),name=$('name'),custom=$('custom');
 let tab='ngp',editing=null,interval=0;
 const label=url=>builtins.get(url)||url;
 const candidatePool=()=>[...new Set([DEFAULT,...friends.map(f=>f.server),...builtins.keys()])];
 const candidates=()=>candidatePool().slice(0,24);
 const fresh=r=>r?.ok&&Date.now()-r.at<90000;
 const findServers=f=>candidates().filter(url=>{const r=results.get(url);return fresh(r)&&r.names.some(n=>n.toLowerCase()===f.name.toLowerCase())});
 const id=f=>f.name.toLowerCase();
 const status=s=>{$('notice').textContent=s};
 function reset(){editing=null;name.value='';custom.value='';$('advanced').open=false;$('editlabel').hidden=true;$('add').textContent='Add';$('cancel').hidden=true}
 function info(f){
  const ngp=(presence?.players||[]).filter(x=>id(x)===id(f));if(ngp.length){const servers=[...new Set(ngp.map(x=>x.server).filter(Boolean))];if(ngp.length>1)return ['online','NGP · duplicate username',null];return ['online',servers.length?'NGP · '+label(servers[0]):'NGP · In client',servers[0]||null]}const matches=findServers(f);
  if(matches.length)return ['online',matches.map(label).join(' · '),matches.includes(f.server)?f.server:matches[0]];
  const scanned=candidates(),complete=scanned.filter(url=>fresh(results.get(url))&&results.get(url).complete).length;
  return ['unknown',pending?'Looking across servers…':complete===scanned.length?'Not found on scanned servers':complete+' / '+scanned.length+' complete rosters · not found',null];
 }
 function buttonFor(label,title,fn){const el=document.createElement('button');el.type='button';el.textContent=label;el.title=title;el.setAttribute('aria-label',title);el.onclick=fn;return el}
 function addFriend(n,s=DEFAULT){const f={name:n,server:s,favorite:false};if(!validName(n))return status('Invalid Minecraft username.');if(friends.some(x=>id(x)===id(f)))return status('Already added.');if(friends.length>=200)return status('Maximum 200 friends.');if(!save([...friends,f]))return status('Browser storage unavailable.');reset();draw();status(n+' added.');refresh()}
 function join(f){if(!window.NGP_MENU_AVAILABLE?.())return;const target=info(f)[2];if(!target)return status('Friend is not listed online.');if(!confirm('Join '+label(target)+'? This reloads the client.'))return;const u=new URL(location.href);u.searchParams.set('server',target);location.assign(u.href)}
 function row(f,playerMode){
  const el=document.createElement('div');el.className='entry';const [state,description]=playerMode?['online',f.server?label(f.server):'In client']:info(f);
  const avatar=document.createElement('div');avatar.className='avatar '+state;avatar.textContent=f.name.slice(0,1).toUpperCase();
  const content=document.createElement('div');content.className='info';const title=document.createElement('strong');title.textContent=f.name;const sub=document.createElement('small');sub.textContent=description;if(state==='online')sub.className='onlineText';content.append(title,sub);el.append(avatar,content);
  if(playerMode){if(f.server&&tab==='ngp'){el.append(buttonFor('Join','Join shared server',()=>join(f)))}const saved=friends.some(x=>id(x)===id(f));const a=buttonFor(saved?'Added':'+ Friend','Add '+f.name,()=>addFriend(f.name,f.server||DEFAULT));a.disabled=saved;el.append(a);}
  else{
   const star=buttonFor(f.favorite?'★':'☆','Favorite '+f.name,()=>{if(save(friends.map(x=>id(x)===id(f)?{...x,favorite:!x.favorite}:x)))draw();else status('Could not save.')});if(f.favorite)star.className='favorite';
   const j=buttonFor('Join','Join detected server',()=>join(f));j.disabled=!info(f)[2];
   const e=buttonFor('Edit','Edit '+f.name,()=>{editing=id(f);name.value=f.name;custom.value=f.server===DEFAULT?'':f.server;$('advanced').open=!!custom.value;$('editlabel').hidden=false;$('add').textContent='Save';$('cancel').hidden=false;name.focus()});
   const del=buttonFor('×','Remove '+f.name,()=>{if(save(friends.filter(x=>id(x)!==id(f)))){if(editing===id(f))reset();draw();status('Friend removed.')}else status('Could not save.')});
   el.append(star,j,e,del);
  }return el;
 }
 function draw(){
  const health=presence?.health||'unavailable';$('connect-dot').className='connect-dot '+health;$('presence-status').textContent=health==='checking'?'Connecting…':health==='unavailable'?'Disconnected':presence.enabled?'Online · '+presence.name+' · '+(presence.server?label(presence.server):'In client'):presence.wanted?'Connecting…':presence.name?'Connected · invisible':'Waiting for Minecraft profile';$('share').textContent=health==='checking'?'Connecting…':presence?.wanted?'Go invisible':health==='online'?'Go online':'Connect';$('share').disabled=health==='checking'&&!presence?.wanted;$('connecterror').textContent=presence?.error||'Official presence service';$('shareserver').checked=!!presence?.shareServer;$('share').disabled=health==='checking'&&!presence?.wanted;
  const scanned=candidates(),known=friends.filter(f=>info(f)[0]==='online').length,reachable=scanned.filter(u=>fresh(results.get(u))).length;
  $('summary').textContent=tab==='ngp'?(presence?.players||[]).length+' NGP users online':tab==='friends'?known+' found online · '+friends.length+' saved':'Server directory';
  $('serverstatus').textContent=(pending?'Checking… · ':'')+reachable+' / '+scanned.length+' servers responding';
  $('refresh').disabled=pending;
  $('tabngp').setAttribute('aria-selected',String(tab==='ngp'));$('tabfriends').setAttribute('aria-selected',String(tab==='friends'));$('tabplayers').setAttribute('aria-selected',String(tab==='players'));$('addform').hidden=tab!=='friends';$('summary').title='NGP names are self-reported, not authenticated Minecraft accounts.';
  const q=$('search').value.trim().toLowerCase();
  let rows=tab==='ngp'?(presence?.players||[]).filter(f=>f.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name)):tab==='friends'?friends.filter(f=>f.name.toLowerCase().includes(q)).sort((a,b)=>Number(info(b)[0]==='online')-Number(info(a)[0]==='online')||Number(b.favorite)-Number(a.favorite)||a.name.localeCompare(b.name)):scanned.flatMap(server=>fresh(results.get(server))?results.get(server).names.filter(n=>n.toLowerCase().includes(q)).map(name=>({name,server})):[]).sort((a,b)=>a.name.localeCompare(b.name)||label(a.server).localeCompare(label(b.server)));
  $('list').replaceChildren(...rows.map(f=>row(f,tab!=='friends')));
  $('empty').hidden=!!rows.length;$('empty').textContent=q?'No matching players.':tab==='ngp'?'No visible NGP users right now. Go online to appear here.':tab==='friends'?'Add a username once. NGP searches all built-in servers automatically.':!reachable?'Player lists unavailable. Try Refresh.':'No public player names returned.';
 }
 async function refresh(){
  if(pending||panel.hidden)return;
  pending=true;const token=++run;draw();
  const urls=candidates();
  await presence?.refresh();if(run!==token)return;
  for(let i=0;i<urls.length&&run===token;i+=4){const batch=urls.slice(i,i+4);const res=await Promise.all(batch.map(ping));if(run!==token)return;res.forEach((r,j)=>results.set(batch[j],r));draw()}
  if(run===token){pending=false;draw();if(urls.length<candidatePool().length)status('Friend scan limited to 24 servers; saved server addresses take priority. All servers are available in Server Hub.')}
 }
 function stop(){++run;pending=false;clearInterval(interval);interval=0;for(const ws of activeSockets){try{ws.close()}catch(_){}}activeSockets.clear()}
 function sync(){
  const available=!!window.NGP_MENU_AVAILABLE?.();
  if(!available&&!panel.hidden)close();
  button.hidden=!available||!!window.NGP_KEYBOARD?.visible;
  button.setAttribute('aria-expanded',String(!panel.hidden));
  button.part.toggle('active',!panel.hidden);
 }
 function close(restoreFocus=false){
  if(panel.hidden)return;
  panel.hidden=true;
  window.NGP_FRIENDS_OPEN=false;
  stop();
  sync();
  if(restoreFocus&&!button.hidden)button.focus({preventScroll:true});
  document.dispatchEvent(new Event('ngp-panel-change'));
 }
 function open(){if(!window.NGP_MENU_AVAILABLE?.())return;window.NGP_CLOSE_SETTINGS?.();window.NGP_CLOSE_MUSIC?.();panel.hidden=false;window.NGP_FRIENDS_OPEN=true;sync();draw();document.dispatchEvent(new Event('ngp-panel-change'));presence?.check();refresh();clearInterval(interval);interval=setInterval(()=>{if(!document.hidden){if(presence?.health==='unavailable')presence.check();refresh()}},30000)}
 window.NGP_CLOSE_FRIENDS=close;window.NGP_OPEN_FRIENDS=open;window.NGP_FRIENDS_OPEN=false;
 document.addEventListener('ngp-presence-change',draw);presence?.init();
 $('share').onclick=async()=>{try{if(!presence)throw Error('Presence unavailable');if(presence.wanted){await presence.disable()}else{await presence.enable()}await presence.refresh()}catch(e){status(e.message);$('connecthelp').open=true}};
 $('shareserver').onchange=()=>presence?.setShareServer($('shareserver').checked);
 $('retry').onclick=async()=>{await presence?.init();refresh()};
 button.onclick=()=>panel.hidden?open():close(true);$('close').onclick=()=>close(true);$('refresh').onclick=refresh;$('cancel').onclick=reset;$('search').oninput=draw;
 for(const t of ['ngp','friends','players'])$('tab'+t).onclick=()=>{tab=t;$('search').value='';draw()};
 $('addform').onsubmit=e=>{e.preventDefault();try{const n=name.value.trim(),s=custom.value.trim()?normalize(custom.value):DEFAULT;if(!validName(n))throw Error('Invalid Minecraft username.');if(!editing){addFriend(n,s);return}const old=friends.find(f=>id(f)===editing),f={name:n,server:s,favorite:!!old?.favorite};if(friends.some(x=>id(x)===id(f)&&id(x)!==editing))throw Error('Already added.');if(!save(friends.map(x=>id(x)===editing?f:x)))throw Error('Browser storage unavailable.');reset();draw();refresh();status('Friend updated.')}catch(err){status(err.message)}};
 document.addEventListener('ngp-screen-change',sync);document.addEventListener('ngp-panel-change',sync);
 window.addEventListener('storage',e=>{if(e.key===KEY){load();draw()}});
 window.addEventListener('keydown',e=>{if(e.altKey&&e.code==='KeyF'&&window.NGP_MENU_AVAILABLE?.()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)panel.hidden?open():close(true)}},true);
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','pointerdown','pointerup','touchstart','touchend','wheel','contextmenu'])root.addEventListener(ev,e=>{if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();close(true)}e.stopPropagation()});
 window.addEventListener('pagehide',stop);
 draw();sync();if(storageError)status('Browser storage unavailable.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
