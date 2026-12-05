/* NGP Connect private presence — share only with people you give your invite code. */
(function(){
'use strict';
const KEY='ngp.presence.v2', SHARE='ngp.presence.share.session';
const OFFICIAL="https://ngp-presence-v2.nicholasgameproductions.workers.dev";

const nativeFetch=window.fetch.bind(window),te=new TextEncoder(),td=new TextDecoder();
const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
const rand=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const bytes=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',te.encode(s)));
const valid=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const b64=a=>btoa(Array.from(new Uint8Array(a),x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
let cfg={},endpoint=OFFICIAL,enabled=false,busy=false,lastError='',current=null,world=false,playing=false,health='checking',inflight=null;
let results=new Map(),sockets=new Map(),timer=0;
try{cfg=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(_){}
function save(){localStorage.setItem(KEY,JSON.stringify(cfg))}

function normalizeServer(s){try{const u=new URL(s);if(u.protocol!=='wss:'||u.username||u.password||u.search||u.hash||u.pathname!=='/'||!u.hostname.includes('.')||u.hostname==='localhost'||u.hostname.endsWith('.local')||/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname))return null;return u.href}catch(_){return null}}
let checking=null;async function check(){if(checking)return checking;checking=(async()=>{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),10000);health='checking';event();try{const res=await nativeFetch(endpoint+'/health',{cache:'no-store',credentials:'omit',signal:ctl.signal});if(!res.ok)throw Error('Worker HTTP '+res.status);const d=await res.json();if(d.service!=='NGP Connect'||d.status!=='ok')throw Error('Worker configuration is incomplete');health='online';lastError=''}catch(e){health='unavailable';lastError=e.name==='AbortError'?'Connection timed out':e.message||'Network request failed'}finally{clearTimeout(t);checking=null;event()}return health})();return checking}
const discovered=Promise.resolve();
async function own(){if(!valid(cfg.writer)||!valid(cfg.key)){cfg={writer:rand(),key:rand()};save()}return {id:await digest(cfg.writer),key:cfg.key}}
function event(){document.dispatchEvent(new Event('ngp-presence-change'))}
function serverNow(){
 if(!world)return null;
 const candidates=[...sockets.values()].filter(s=>s.open&&s.binary&&Date.now()-s.opened>3000&&Date.now()-s.last<45000&&s.url);
 const urls=[...new Set(candidates.map(s=>s.url))];
 return urls.length===1?urls[0]:null;
}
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
async function crypt(key,payload){const k=await crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['encrypt']);const iv=crypto.getRandomValues(new Uint8Array(12));const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,te.encode(JSON.stringify(payload))));const all=new Uint8Array(iv.length+enc.length);all.set(iv);all.set(enc,iv.length);return b64(all)}
async function decrypt(key,blob){if(typeof blob!=='string'||blob.length>1800)throw Error('Bad presence');const raw=un64(blob);if(raw.length<29||raw.length>1400)throw Error('Bad presence');const k=await crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['decrypt']);return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},k,raw.slice(12))))}
async function request(id,method='GET',body){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),6500);try{return await nativeFetch(endpoint+'/v1/presence/'+id,{method,credentials:'omit',cache:'no-store',signal:ctl.signal,...(method==='GET'?{}:{headers:{Authorization:'Bearer '+cfg.writer,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})})})}finally{clearTimeout(t)}}
let lastSent=0,scheduled=0;
function publishSoon(){if(!enabled||scheduled)return;scheduled=setTimeout(()=>{scheduled=0;publish()},Math.max(0,6000-(Date.now()-lastSent)))}
function publish(){if(!enabled||busy)return inflight;inflight=sendPresence();return inflight}
async function sendPresence(){
 if(!enabled||busy||!endpoint)return;
 busy=true;lastSent=Date.now();const token=cfg.writer;
 try{const o=await own();current=serverNow();const blob=await crypt(o.key,{v:1,server:current,state:current?'playing':'client',at:Date.now()});if(!enabled||token!==cfg.writer)return;const res=await request(o.id,'PUT',{blob});if(!res.ok&&res.status!==429)throw Error('Presence service HTTP '+res.status);health='online';lastError=''}catch(e){lastError=e.message;health='unavailable'}finally{busy=false;event()}
}
async function revoke(){if(!endpoint||!valid(cfg.writer))return;try{await request(await digest(cfg.writer),'DELETE')}catch(_){}}
window.NGP_PRESENCE={
 async init(){await discovered;event();check();try{if(sessionStorage.getItem(SHARE)==='yes')await this.enable()}catch(_){}},
 get endpoint(){return endpoint},get enabled(){return enabled},get server(){return current},get error(){return lastError},get health(){return health},check,
 async invite(){const o=await own();return 'NGP2-'+o.id+'-'+o.key},
 parse(code){const m=/^NGP2-([a-f0-9]{64})-([a-f0-9]{64})$/.exec(String(code).trim());if(!m)throw Error('Invalid NGP invite code.');return {id:m[1],key:m[2]}},
 async enable(){await discovered;if(await check()!=='online')throw Error(lastError||'NGP Connect is unavailable');await own();enabled=true;try{sessionStorage.setItem(SHARE,'yes')}catch(_){}clearInterval(timer);timer=setInterval(publish,25000);await publish();event()},
 async disable(){enabled=false;current=null;try{sessionStorage.removeItem(SHARE)}catch(_){}clearInterval(timer);clearTimeout(scheduled);scheduled=0;await inflight;await revoke();event()},
 async rotate(){await this.disable();cfg={writer:rand(),key:rand()};save();event();return this.invite()},
 async read(link){if(!endpoint||!valid(link?.id)||!valid(link?.key))return null;try{const res=await request(link.id);if(res.status===404)return null;if(!res.ok)throw Error('Presence unavailable');const d=await res.json();if(!Number.isFinite(d.expires)||d.expires<Date.now())return null;const p=await decrypt(link.key,d.blob);if(p.v!==1||!Number.isFinite(p.at)||Math.abs(Date.now()-p.at)>100000)return null;const server=normalizeServer(p.server);return {state:server&&p.state==='playing'?'playing':'client',server,expires:Math.min(d.expires,p.at+90000)}}catch(_){return null}},
};
window.addEventListener('pagehide',()=>{enabled=false;clearInterval(timer);clearTimeout(scheduled);if(endpoint&&valid(cfg.writer))digest(cfg.writer).then(id=>nativeFetch(endpoint+'/v1/presence/'+id,{method:'DELETE',headers:{Authorization:'Bearer '+cfg.writer},keepalive:true})).catch(()=>{})});
})();
