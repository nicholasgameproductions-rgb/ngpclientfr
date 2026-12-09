/* NGP Connect: automatic native-profile presence; persistent invisible mode. */
(function(){
'use strict';
const OFFICIAL="https://ngp-presence-v2.nicholasgameproductions.workers.dev", KEY='ngp.connect.profile.v3', SESSION='ngp.connect.session.v3', VISIBILITY='ngp.connect.visibility.v3', SHARE_SERVER='ngp.connect.share-server.v1';
const ALLOWED=new Set(["wss://nicholasgp.eagler.host/","wss://arch.mc/","wss://top.bagelsmp.com/","wss://tuff.ws/","wss://mc.voidsent.net/","wss://eagler.carrot-craft.org/","wss://mc.archyverse.org/","wss://ggsmp.net/","wss://eagler.skeletonmc.com/"]);
const nativeFetch=window.fetch.bind(window);
const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const rand=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const nameOK=s=>typeof s==='string'&&/^[A-Za-z0-9_]{1,16}$/.test(s);
let name='',secret='',id='',enabled=false,health='checking',lastError='',current=null,world=false,playing=false,timer=0,scheduled=0,lastSent=0,inflight=null,checking=null;
const sockets=new Map();
let rows=[],desired=true,starting=null,suspended=false,shareServer=false,profileRaw,profileRead=0,stopping=null;
try{secret=sessionStorage.getItem(SESSION)||'';desired=localStorage.getItem(VISIBILITY)!=='invisible';shareServer=localStorage.getItem(SHARE_SERVER)==='true'}catch(_){}

// Read only the username in the native Eagler profile (base64 compressed NBT).
function readNBTName(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let i=0;
 const need=n=>{if(!Number.isSafeInteger(n)||n<0||i+n>d.byteLength)throw Error('Invalid NBT')};
 const u8=()=>{need(1);return d.getUint8(i++)};
 const u16=()=>{need(2);const n=d.getUint16(i);i+=2;return n};
 const i32=()=>{need(4);const n=d.getInt32(i);i+=4;return n};
 const skip=n=>{need(n);i+=n};
 const str=()=>{const n=u16();need(n);const s=new TextDecoder().decode(bytes.subarray(i,i+n));i+=n;return s};
 function payload(t,depth){
  if(depth>32)throw Error('NBT depth');
  if(t>=1&&t<=6){skip([0,1,2,4,8,4,8][t]);return}
  if(t===7||t===11||t===12){const n=i32();skip(n*(t===7?1:t===11?4:8));return}
  if(t===8){skip(u16());return}
  if(t===9){const type=u8(),n=i32();if(n<0||n>100000||(!type&&n))throw Error('NBT list');for(let j=0;j<n;j++)payload(type,depth+1);return}
  if(t===10){for(let tag;(tag=u8())!==0;){skip(u16());payload(tag,depth+1)}return}
  throw Error('NBT tag')
 }
 if(u8()!==10)return '';skip(u16());
 for(let t;(t=u8())!==0;){const key=str();if(t===8&&key==='username'){const n=str().trim();return nameOK(n)?n:''}payload(t,0)}
 return ''
}
async function decodeProfile(raw){
 if(!raw||raw.length>12000000)return '';
 let bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
 if(bytes[0]!==10){
  const format=bytes[0]===31&&bytes[1]===139?'gzip':bytes[0]===120?'deflate':null;
  if(!format||!window.DecompressionStream)return '';
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  const chunks=[];let total=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>12000000){await reader.cancel();return ''}chunks.push(value)}}finally{reader.releaseLock()}
  bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
 }
 return readNBTName(bytes)
}
async function syncProfile(){
 if(suspended)return;
 const key=(window.eaglercraftXOpts?.localStorageNamespace||'ngp_client_r10')+'.p';
 let raw;try{raw=localStorage.getItem(key)}catch(_){return}
 if(raw===profileRaw)return;
 profileRaw=raw;const version=++profileRead;
 let next='';try{next=await decodeProfile(raw)}catch(_){}
 if(version!==profileRead||suspended||next===name)return;
 name=next;
 if(!name){await stopSession();event();return}
 event();
 if(desired){if(enabled)publishSoon();else await resume()}
}
function announce(){
 const key='ngp.connect.notice.v1';
 try{if(localStorage.getItem(key))return}catch(_){}
 let notice, timeout;
 function dismiss(){
  notice?.remove();
  clearTimeout(timeout);
  document.removeEventListener('ngp-screen-change',syncNotice);
  document.removeEventListener('ngp-panel-change',syncNotice);
 }
 function syncNotice(){
  if(!window.NGP_MENU_AVAILABLE?.()){
   if(notice)dismiss();
   return;
  }
  const panelOpen=window.NGP_SETTINGS_OPEN?.()||window.NGP_MUSIC_OPEN||window.NGP_FRIENDS_OPEN||window.NGP_KEYBOARD?.visible;
  if(notice){
   notice.hidden=!!panelOpen;
   return;
  }
  if(panelOpen||!document.body)return;
  notice=document.createElement('div');
  notice.setAttribute('role','status');
  notice.style.cssText='position:fixed;left:12px;top:12px;max-width:min(440px,calc(100vw - 24px));box-sizing:border-box;z-index:2147483647;background:#252525;color:#eee;border:1px solid #777;padding:10px;font:13px Arial;line-height:1.4';
  const text=document.createElement('span');
  text.textContent='NGP Connect lists your Minecraft username publicly while online. You can go invisible at any time.';
  const actions=[['Go invisible',()=>window.NGP_PRESENCE.disable()],['Dismiss',()=>{}]];
  notice.append(text);
  for(const [label,action] of actions){
   const button=document.createElement('button');
   button.type='button';
   button.textContent=label;
   button.style.cssText='margin-left:8px;cursor:pointer';
   button.onclick=()=>{action();dismiss()};
   notice.append(button);
  }
  (window.NGP_UI_ROOT?.()||document.body).append(notice);
  try{localStorage.setItem(key,'1')}catch(_){}
  timeout=setTimeout(dismiss,20000);
 }
 document.addEventListener('ngp-screen-change',syncNotice);
 document.addEventListener('ngp-panel-change',syncNotice);
 syncNotice();
}

function rememberVisibility(){try{localStorage.setItem(VISIBILITY,desired?'online':'invisible')}catch(_){}}
function event(){document.dispatchEvent(new Event('ngp-presence-change'))}
function normalizeServer(s){try{const u=new URL(s);return ALLOWED.has(u.href)?u.href:null}catch(_){return null}}
async function request(path,method='GET',data,keepalive=false){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),10000);try{return await nativeFetch(OFFICIAL+path,{method,cache:'no-store',credentials:'omit',signal:ctl.signal,keepalive,...(method==='GET'?{}:{headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})})})}finally{clearTimeout(t)}}
async function check(){if(checking)return checking;health='checking';event();checking=(async()=>{try{const res=await request('/health');const d=await res.json();if(!res.ok||d.service!=='NGP Connect'||d.status!=='ok'||d.version<3)throw Error(d.version===2?'Worker update required':'Service unavailable');health='online';lastError=''}catch(e){health='unavailable';lastError=e.message||'Connection failed'}finally{checking=null;event()}return health})();return checking}
function serverNow(){if(!world)return null;const candidates=[...sockets.values()].filter(s=>s.open&&s.binary&&Date.now()-s.opened>3000&&Date.now()-s.last<45000&&s.url);const urls=[...new Set(candidates.map(s=>s.url))];return urls.length===1?urls[0]:null}
// Install after bridge initialization, before either engine. Observe metadata only, never packet contents.
window.NGP_INSTALL_PRESENCE_SOCKET=function(){
 if(window.NGP_PRESENCE_SOCKET_INSTALLED)return;
 window.NGP_PRESENCE_SOCKET_INSTALLED=true;
 const C=window.WebSocket;
 try{window.WebSocket=new Proxy(C,{construct(target,args,newTarget){
  const ws=Reflect.construct(target,args,newTarget),url=normalizeServer(String(args[0]||''));
  if(!url)return ws;
  const rec={url,open:false,binary:false,opened:0,last:0};sockets.set(ws,rec);
  const done=()=>{rec.open=false;sockets.delete(ws);if(current===url){current=null;publishSoon()}};
  try{ws.addEventListener('open',()=>{rec.open=true;rec.opened=Date.now()});ws.addEventListener('close',done,{once:true});ws.addEventListener('error',done,{once:true});
   const send=ws.send;ws.send=function(data){const result=send.call(this,data);if(data instanceof ArrayBuffer||ArrayBuffer.isView(data)||data instanceof Blob){rec.binary=true;rec.last=Date.now()}return result};
  }catch(_){sockets.delete(ws)}
  return ws;
 }})}catch(_){}
};
window.NGP_PRESENCE_SCREEN=function(w,p){world=!!w;playing=!!p;publishSoon()};
function publishSoon(){if(!enabled||scheduled)return;scheduled=setTimeout(()=>{scheduled=0;publish()},Math.max(0,6000-(Date.now()-lastSent)))}
function publish(){if(!enabled||inflight)return inflight;lastSent=Date.now();const token=secret;inflight=(async()=>{try{current=shareServer?serverNow():null;if(!enabled||token!==secret||!nameOK(name))return;const res=await request('/v3/session/'+id,'PUT',{name,server:current});if(!res.ok&&res.status!==429)throw Error('Presence HTTP '+res.status);health='online';lastError=''}catch(e){health='unavailable';lastError=e.message}finally{inflight=null;event()}})();return inflight}
async function remove(){if(id&&secret)try{await request('/v3/session/'+id,'DELETE')}catch(_){}}
async function refresh(){try{const res=await request('/v3/online');if(!res.ok)throw Error('Directory HTTP '+res.status);const d=await res.json();if(!Array.isArray(d.players))throw Error('Invalid directory');rows=d.players.filter(r=>nameOK(r.name)&&Number.isFinite(r.expires)&&r.expires>Date.now()).slice(0,500).map(r=>({name:r.name,server:normalizeServer(r.server),expires:r.expires}));health='online';lastError=''}catch(e){rows=[];health='unavailable';lastError=e.message}event();return rows}
async function resume(){
 if(stopping)await stopping;if(suspended||!desired||!nameOK(name)||enabled)return;
 if(starting)return starting;
 starting=(async()=>{
  if(await check()!=='online'||!desired||suspended||!nameOK(name))return;
  if(!/^[a-f0-9]{64}$/.test(secret))secret=rand();
  const token=secret,nextId=await hash(token);
  if(!desired||suspended||!nameOK(name))return;
  id=nextId;
  try{sessionStorage.setItem(SESSION,token)}catch(_){}
  enabled=true;clearInterval(timer);timer=setInterval(publish,25000);
  await publish();event();
 })().catch(e=>{health='unavailable';lastError=e.message||'Connection failed';event()}).finally(()=>{starting=null});
 return starting;
}
async function stopSession(){
 if(stopping)return stopping;
 enabled=false;current=null;clearInterval(timer);clearTimeout(scheduled);scheduled=0;
 stopping=(async()=>{try{await starting;await inflight;await remove()}finally{try{sessionStorage.removeItem(SESSION)}catch(_){}secret='';id='';stopping=null;event()}})();
 return stopping
}
window.NGP_PRESENCE={
 async init(){announce();await syncProfile();if(desired&&nameOK(name))await resume();else await check()},
 get endpoint(){return OFFICIAL},get enabled(){return enabled},get wanted(){return desired&&nameOK(name)},get shareServer(){return shareServer},get server(){return current},get error(){return lastError},get health(){return health},get name(){return name},get players(){return rows.filter(r=>r.expires>Date.now())},check,refresh,
 async enable(){await syncProfile();if(!nameOK(name))throw Error('Set your Minecraft username in the game profile first.');desired=true;rememberVisibility();await resume();if(!enabled||health!=='online')throw Error(lastError||'Connecting; retrying automatically.');event()},
 async disable(){desired=false;rememberVisibility();await stopSession()},
 setShareServer(value){shareServer=!!value;try{localStorage.setItem(SHARE_SERVER,String(shareServer))}catch(_){}if(!shareServer)current=null;publishSoon();event()}
};
setInterval(syncProfile,1500);
setInterval(()=>{if(desired&&nameOK(name)&&!enabled&&!suspended)resume()},30000);
window.addEventListener('online',()=>{if(desired&&nameOK(name)&&!suspended){if(enabled)publish();else resume()}});
window.addEventListener('storage',e=>{if(e.key===SHARE_SERVER){shareServer=e.newValue==='true';if(!shareServer)current=null;publishSoon();event()}else if(e.key===VISIBILITY){if(e.newValue==='invisible'&&desired)window.NGP_PRESENCE.disable();else if(e.newValue==='online'&&!desired){desired=true;resume()}}});
window.addEventListener('pagehide',()=>{suspended=true;enabled=false;clearInterval(timer);clearTimeout(scheduled);scheduled=0;if(id&&secret)request('/v3/session/'+id,'DELETE',null,true).catch(()=>{});try{sessionStorage.removeItem(SESSION)}catch(_){}secret='';id=''});
window.addEventListener('pageshow',e=>{if(e.persisted){suspended=false;profileRaw=undefined;syncProfile().then(()=>{if(desired&&nameOK(name))resume()})}});
})();