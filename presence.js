/* NGP Connect: automatic online after profile setup; persistent invisible mode. */
(function(){
'use strict';
const OFFICIAL="https://ngp-presence-v2.nicholasgameproductions.workers.dev", KEY='ngp.connect.profile.v3', SESSION='ngp.connect.session.v3', VISIBILITY='ngp.connect.visibility.v3';
const ALLOWED=new Set(["wss://nicholasgp.eagler.host/","wss://arch.mc/","wss://top.bagelsmp.com/","wss://tuff.ws/","wss://mc.voidsent.net/","wss://eagler.carrot-craft.org/","wss://mc.archyverse.org/","wss://ggsmp.net/","wss://eagler.skeletonmc.com/"]);
const nativeFetch=window.fetch.bind(window);
const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const rand=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const nameOK=s=>typeof s==='string'&&/^[A-Za-z0-9_]{1,16}$/.test(s);
let name='',secret='',id='',enabled=false,health='checking',lastError='',current=null,world=false,playing=false,timer=0,scheduled=0,lastSent=0,inflight=null,checking=null;
const sockets=new Map();
let rows=[],desired=true,starting=null,suspended=false;
try{name=localStorage.getItem(KEY)||'';secret=sessionStorage.getItem(SESSION)||'';desired=localStorage.getItem(VISIBILITY)!=='invisible'}catch(_){}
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
function publish(){if(!enabled||inflight)return inflight;lastSent=Date.now();const token=secret;inflight=(async()=>{try{current=serverNow();if(!enabled||token!==secret)return;const res=await request('/v3/session/'+id,'PUT',{name,server:current});if(!res.ok&&res.status!==429)throw Error('Presence HTTP '+res.status);health='online';lastError=''}catch(e){health='unavailable';lastError=e.message}finally{inflight=null;event()}})();return inflight}
async function remove(){if(id&&secret)try{await request('/v3/session/'+id,'DELETE')}catch(_){}}
async function refresh(){try{const res=await request('/v3/online');if(!res.ok)throw Error('Directory HTTP '+res.status);const d=await res.json();if(!Array.isArray(d.players))throw Error('Invalid directory');rows=d.players.filter(r=>nameOK(r.name)&&Number.isFinite(r.expires)&&r.expires>Date.now()).slice(0,500).map(r=>({name:r.name,server:normalizeServer(r.server),expires:r.expires}));health='online';lastError=''}catch(e){rows=[];health='unavailable';lastError=e.message}event();return rows}
async function resume(){
 if(suspended||!desired||!nameOK(name)||enabled)return;
 if(starting)return starting;
 starting=(async()=>{
  if(await check()!=='online'||!desired||suspended)return;
  if(!/^[a-f0-9]{64}$/.test(secret))secret=rand();
  const token=secret,nextId=await hash(token);
  if(!desired||suspended)return;
  id=nextId;
  try{sessionStorage.setItem(SESSION,token)}catch(_){}
  enabled=true;clearInterval(timer);timer=setInterval(publish,25000);
  await publish();event();
 })().catch(e=>{health='unavailable';lastError=e.message||'Connection failed';event()}).finally(()=>{starting=null});
 return starting;
}
window.NGP_PRESENCE={
 async init(){if(desired&&nameOK(name))await resume();else await check();},
 get endpoint(){return OFFICIAL},get enabled(){return enabled},get wanted(){return desired&&nameOK(name)},get server(){return current},get error(){return lastError},get health(){return health},get name(){return name},get players(){return rows.filter(r=>r.expires>Date.now())},check,refresh,
 async enable(n){n=String(n||'').trim();if(!nameOK(n))throw Error('Enter a Minecraft username (1–16 characters).');if(enabled&&n!==name)throw Error('Go invisible before changing your username.');name=n;desired=true;rememberVisibility();try{localStorage.setItem(KEY,name)}catch(_){}await resume();if(!enabled||health!=='online')throw Error(lastError||'Connecting; retrying automatically.');event()},
 async disable(){desired=false;rememberVisibility();enabled=false;current=null;clearInterval(timer);clearTimeout(scheduled);scheduled=0;try{sessionStorage.removeItem(SESSION)}catch(_){}await starting;await inflight;await remove();secret='';id='';event()}
};
setInterval(()=>{if(desired&&nameOK(name)&&!enabled&&!suspended)resume()},30000);
window.addEventListener('online',()=>{if(desired&&nameOK(name)&&!suspended){if(enabled)publish();else resume()}});
window.addEventListener('storage',e=>{if(e.key===VISIBILITY){if(e.newValue==='invisible'&&desired)window.NGP_PRESENCE.disable();else if(e.newValue==='online'&&!desired){desired=true;resume()}}});
window.addEventListener('pagehide',()=>{suspended=true;enabled=false;clearInterval(timer);clearTimeout(scheduled);scheduled=0;if(id&&secret)request('/v3/session/'+id,'DELETE',null,true).catch(()=>{});try{sessionStorage.removeItem(SESSION)}catch(_){}secret='';id=''});
window.addEventListener('pageshow',e=>{if(e.persisted){suspended=false;if(desired&&nameOK(name))resume()}});
})();