import { DurableObject } from "cloudflare:workers";
const TTL=90000, LIMIT=500;
const ALLOWED=new Set(["wss://nicholasgp.eagler.host/","wss://arch.mc/","wss://top.bagelsmp.com/","wss://tuff.ws/","wss://mc.voidsent.net/","wss://eagler.carrot-craft.org/","wss://mc.archyverse.org/","wss://ggsmp.net/","wss://eagler.skeletonmc.com/"]);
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
  const stub=env.PRESENCE.get(env.PRESENCE.idFromName('directory-v3'));
  if((path==='/'||path==='/health')&&req.method==='GET'){const res=await stub.fetch('https://internal/health');return json({service:'NGP Connect',version:3,status:res.ok?'ok':'storage_unavailable'},res.ok?200:503)}
  if(path==='/v3/online'&&req.method==='GET')return stub.fetch(req);
  const m=/^\/v3\/session\/([a-f0-9]{64})$/.exec(path);
  if(m&&['PUT','DELETE'].includes(req.method)){if(!await auth(req,m[1]))return json({error:'Unauthorized'},403);return stub.fetch(req)}
  // Retire old invite-based endpoints. Old encrypted records expire independently.
  return json({error:'Not found'},404)
 }catch(_){return json({error:'Presence service unavailable'},503)}
}};
export class Presence extends DurableObject {
 async fetch(req){
  const path=new URL(req.url).pathname, now=Date.now(), store=this.ctx.storage;
  if(path==='/health'){await store.get('directory');return json({status:'ok'})}
  if(path==='/v3/online'&&req.method==='GET'){
   const rows=await store.get('directory')||{};
   return json({players:Object.values(rows).filter(r=>r.expires>now).map(({name,server,expires})=>({name,server,expires}))})
  }
  const m=/^\/v3\/session\/([a-f0-9]{64})$/.exec(path);if(!m||!['PUT','DELETE'].includes(req.method))return json({error:'Not found'},404);
  const id=m[1];if(!await auth(req,id))return json({error:'Unauthorized'},403);
  const data=req.method==='PUT'?await body(req):null;
  if(req.method==='PUT'&&(!data||!nameOK(data.name)||!(data.server===null||ALLOWED.has(data.server))))return json({error:'Invalid presence'},400);
  return this.ctx.blockConcurrencyWhile(async()=>{
   const rows=await store.get('directory')||{};
   for(const [key,row] of Object.entries(rows))if(row.expires<=now)delete rows[key];
   if(req.method==='DELETE')delete rows[id];
   else{
    if(rows[id]&&now-rows[id].updated<5000)return json({error:'Too fast'},429);
    if(!rows[id]&&Object.keys(rows).length>=LIMIT)return json({error:'Directory full'},503);
    rows[id]={name:data.name,server:data.server,updated:now,expires:now+TTL};
   }
   await store.put('directory',rows);
   if(Object.keys(rows).length){await store.setAlarm(Math.min(...Object.values(rows).map(r=>r.expires)))}else await store.deleteAlarm();
   return json({ok:true,expires:now+TTL});
  })
 }
 async alarm(){const store=this.ctx.storage;await this.ctx.blockConcurrencyWhile(async()=>{const rows=await store.get('directory')||{};for(const [id,r] of Object.entries(rows))if(r.expires<=Date.now())delete rows[id];if(Object.keys(rows).length){await store.put('directory',rows);await store.setAlarm(Math.min(...Object.values(rows).map(r=>r.expires)))}else await store.deleteAll()})}
}
