import { DurableObject } from "cloudflare:workers";
import { WorldRelay } from "./world-relay.mjs";
const TTL=90000, LIMIT=500, WORLD_LIMIT=200;
const ALLOWED=new Set(["wss://nicholasgp.eagler.host/","wss://arch.mc/","wss://top.bagelsmp.com/","wss://tuff.ws/","wss://mc.voidsent.net/","wss://eagler.carrot-craft.org/","wss://mc.archyverse.org/","wss://ggsmp.net/","wss://eagler.skeletonmc.com/"]);
const LAN_RELAYS=new Set([
 'wss://relay.deev.is/',
 'wss://relay.lax1dude.net/',
 'wss://relay.shhnowisnottheti.me/',
]);
const RELAY_PATH=/^\/v5\/relay\/([a-f0-9]{64})\/(host|guest)$/;
const RELAY_STATUS=/^\/internal\/world-relay\/([a-f0-9]{64})$/;
const CODE_PATH=/^\/v5\/code\/([a-f0-9]{12})$/i;
const ROOM_PATH=/^\/v5\/worlds\/([a-f0-9]{64})$/;
function validWorld(data){
 return data&&nameOK(data.name)
  &&typeof data.world==='string'&&data.world===data.world.trim()
  &&(data.visibility===undefined||['public','unlisted'].includes(data.visibility))
  &&data.world.length>=1&&data.world.length<=48
  &&!/[\p{Cc}\p{Cf}§]/u.test(data.world)
;
}
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const nameOK=s=>typeof s==='string'&&/^[A-Za-z0-9_]{1,16}$/.test(s);
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
const headers={'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type'};
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
async function auth(req,id){const token=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');return valid(token)&&await hash(token)===id}
async function body(req){if(!req.body)return null;const reader=req.body.getReader();const bytes=new Uint8Array(1024);let offset=0;try{for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.byteLength>bytes.length){await reader.cancel();return null}bytes.set(value,offset);offset+=value.byteLength}return JSON.parse(new TextDecoder().decode(bytes.subarray(0,offset)))}catch(_){return null}finally{reader.releaseLock()}}
export default {async fetch(req,env){
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const path=new URL(req.url).pathname;
 try{
  if(!env.PRESENCE)return json({error:'Missing presence binding'},503);
  if(path==='/v5/features'&&req.method==='GET')return json({joinCodes:true,unlisted:true,direct:true});
  const relay=RELAY_PATH.exec(path);
  if(relay){
   if(req.method!=='GET'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({error:'WebSocket required'},426);
   return env.PRESENCE.get(env.PRESENCE.idFromName('world-relay:'+relay[1])).fetch(req);
  }
  const stub=env.PRESENCE.get(env.PRESENCE.idFromName('directory-v3'));
  if((path==='/'||path==='/health')&&req.method==='GET'){const res=await stub.fetch('https://internal/health');return json({service:'NGP Connect',version:3,status:res.ok?'ok':'storage_unavailable'},res.ok?200:503)}
  if(path==='/v3/online'&&req.method==='GET')return stub.fetch(req);
  const m=/^\/v3\/session\/([a-f0-9]{64})$/.exec(path);
  if(m&&['PUT','DELETE'].includes(req.method)){if(!await auth(req,m[1]))return json({error:'Unauthorized'},403);return stub.fetch(req)}
  const room=ROOM_PATH.exec(path);
  const legacy=/^\/v4\/worlds(?:\/([a-f0-9]{64}))?$/.exec(path);
  if(legacy){
   if(legacy[1]&&!await auth(req,legacy[1]))return json({error:'Unauthorized'},403);
   return env.PRESENCE.get(env.PRESENCE.idFromName('hosted-worlds-v4')).fetch(req);
  }
  if((req.method==='GET'&&(path==='/v5/worlds'||room||CODE_PATH.test(path)))||(room&&['PUT','DELETE'].includes(req.method))){
   if(room&&req.method!=='GET'&&!await auth(req,room[1]))return json({error:'Unauthorized'},403);
   if(room&&req.method==='PUT'){
    const relay=env.PRESENCE.get(env.PRESENCE.idFromName('world-relay:'+room[1]));
    if(!(await relay.fetch('https://internal/internal/world-relay/'+room[1])).ok)return json({error:'The host relay is offline'},409);
   }
   const worlds=env.PRESENCE.get(env.PRESENCE.idFromName('hosted-worlds-v5'));
   return worlds.fetch(req);
  }
  // Retire old invite-based endpoints. Old encrypted records expire independently.
  return json({error:'Not found'},404)
 }catch(_){return json({error:'Presence service unavailable'},503)}
}};
export class Presence extends DurableObject {
 #worldRelay;
 async fetch(req){
  const url=new URL(req.url);
  if(RELAY_STATUS.test(url.pathname))return new Response(null,{status:this.#worldRelay?.online?204:404});
  const relay=RELAY_PATH.exec(url.pathname);
  if(relay&&req.method==='GET'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
   this.#worldRelay??=new WorldRelay();
   const [client,server]=Object.values(new WebSocketPair());
   server.binaryType='arraybuffer';
   server.accept();
   if(relay[2]==='host'){
    let credential;
    this.#worldRelay.acceptHost(server,async token=>{
     if(await hash(token)!==relay[1])return false;
     credential=token;
     return true;
    },()=>{
     const directory=this.env.PRESENCE.get(this.env.PRESENCE.idFromName('hosted-worlds-v5'));
     this.ctx.waitUntil(directory.fetch('https://internal/v5/worlds/'+relay[1],{
      method:'DELETE',headers:{Authorization:'Bearer '+credential},
     }).catch(()=>{}));
    });
   }else this.#worldRelay.acceptGuest(server,url.searchParams.get('ready')==='1');
   return new Response(null,{status:101,webSocket:client});
  }
  const path=new URL(req.url).pathname, now=Date.now(), store=this.ctx.storage;
  if(path==='/health'){await store.get('directory');return json({status:'ok'})}
  if(path==='/v3/online'&&req.method==='GET'){
   const rows=await store.get('directory')||{};
   return json({players:Object.values(rows).filter(r=>r.expires>now).map(({name,server,expires})=>({name,server,expires}))})
  }
  if(path==='/v4/worlds'&&req.method==='GET'){
   const rows=await store.get('directory')||{};
   return json({worlds:Object.values(rows).filter(r=>r.expires>now).map(({name,world,relay,code,expires})=>({name,world,relay,code,expires}))});
  }
  const code=CODE_PATH.exec(path), worldRoute=ROOM_PATH.exec(path);
  if(req.method==='GET'&&(path==='/v5/worlds'||code||worldRoute)){
   const rows=await store.get('directory')||{};
   const worlds=Object.entries(rows).filter(([,r])=>r.expires>now);
   const publicRecord=([id,{name,world,expires}])=>({id,name,world,expires});
   if(path==='/v5/worlds')return json({worlds:worlds.filter(([,r])=>r.visibility!=='unlisted').map(publicRecord)});
   const matches=worldRoute?worlds.filter(([id])=>id===worldRoute[1]):
    worlds.filter(([id])=>id.startsWith(code[1].toLowerCase()));
   if(matches.length!==1)return json({error:matches.length?'Code is ambiguous':'World not found'},matches.length?409:404);
   return json({world:publicRecord(matches[0])});
  }
  const presence=/^\/v3\/session\/([a-f0-9]{64})$/.exec(path), room=ROOM_PATH.exec(path)||/^\/v4\/worlds\/([a-f0-9]{64})$/.exec(path), legacy=path.startsWith('/v4/');
  if(!(presence||room)||!['PUT','DELETE'].includes(req.method))return json({error:'Not found'},404);
  const id=(presence||room)[1];if(!await auth(req,id))return json({error:'Unauthorized'},403);
  const data=req.method==='PUT'?await body(req):null;
  if(req.method==='PUT'){
   const accepted=room?validWorld(data)&&(!legacy||(LAN_RELAYS.has(data.relay)&&typeof data.code==='string'&&/^[A-Za-z0-9_-]{4,24}$/.test(data.code))):data&&nameOK(data.name)&&(data.server===null||ALLOWED.has(data.server));
   if(!accepted)return json({error:room?'Invalid world':'Invalid presence'},400);
  }
  return this.ctx.blockConcurrencyWhile(async()=>{
   const rows=await store.get('directory')||{};
   for(const [key,row] of Object.entries(rows))if(row.expires<=now)delete rows[key];
   if(req.method==='DELETE')delete rows[id];
   else{
    if(rows[id]&&now-rows[id].updated<5000)return json({error:'Too fast'},429);
    if(!rows[id]&&Object.keys(rows).length>=(room?WORLD_LIMIT:LIMIT))return json({error:'Directory full'},503);
    const fields=room
     ?{name:data.name,world:data.world,...(legacy?{relay:data.relay,code:data.code}:{visibility:data.visibility||'public'})}
     :{name:data.name,server:data.server};
    rows[id]={...fields,updated:now,expires:now+TTL};
   }
   await store.put('directory',rows);
   if(Object.keys(rows).length){await store.setAlarm(Math.min(...Object.values(rows).map(r=>r.expires)))}else await store.deleteAlarm();
   return json({ok:true,expires:now+TTL});
  })
 }
 async alarm(){const store=this.ctx.storage;await this.ctx.blockConcurrencyWhile(async()=>{const rows=await store.get('directory')||{};for(const [id,r] of Object.entries(rows))if(r.expires<=Date.now())delete rows[id];if(Object.keys(rows).length){await store.put('directory',rows);await store.setAlarm(Math.min(...Object.values(rows).map(r=>r.expires)))}else await store.deleteAll()})}
}
