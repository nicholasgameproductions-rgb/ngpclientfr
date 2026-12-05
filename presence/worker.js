// NGP private presence mailbox. No public directory, no player names or server addresses in plaintext.
import { DurableObject } from "cloudflare:workers";
const valid = s => /^[0-9a-f]{64}$/.test(s);
const hex = a => Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,"0")).join("");
const digest = async s => hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
// Capability-based API: no cookies or ambient login. Writes require the channel owner secret.
// Allow browser builds on any HTTPS origin; only people with a private invite can decrypt records.
const headers = () => ({"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, PUT, DELETE, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store"});
const reply = (body,status=200) => new Response(body,{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export default {async fetch(req,env){
 const path=new URL(req.url).pathname,h=headers();
 if((path==="/"||path==="/health")&&req.method==="GET"){
  const ready=!!env.PRESENCE;
  return new Response(JSON.stringify({service:"NGP Connect",version:2,status:ready?"ok":"missing_binding"}),{status:ready?200:503,headers:{...h,"Content-Type":"application/json"}});
 }
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:h});
 const u=new URL(req.url),match=/^\/v1\/presence\/([a-f0-9]{64})$/.exec(u.pathname);
 if(!match||!["GET","PUT","DELETE"].includes(req.method))return new Response("{}",{status:404,headers:h});
 if(!env.PRESENCE)return new Response(JSON.stringify({error:"Presence binding missing"}),{status:503,headers:h});
 const res=await env.PRESENCE.get(env.PRESENCE.idFromName(match[1])).fetch(req);
 const out=new Headers(res.headers);for(const [k,v] of Object.entries(h))out.set(k,v);
 return new Response(res.body,{status:res.status,headers:out});
}};
export class Presence extends DurableObject{
 async fetch(req){
  const id=new URL(req.url).pathname.split("/").pop();
  if(req.method==="GET"){
   const record=await this.ctx.storage.get("record");
   if(!record||record.expires<=Date.now()){if(record)await this.ctx.storage.delete("record");return reply("{}",404)}
   return reply(JSON.stringify({blob:record.blob,expires:record.expires}));
  }
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");
  if(!valid(token)||await digest(token)!==id)return reply("{}",403);
  if(req.method==="DELETE"){await this.ctx.storage.deleteAll();await this.ctx.storage.deleteAlarm();return reply("{}")}
  const old=await this.ctx.storage.get("record");
  if(old&&Date.now()-old.updated<5000)return reply("{}",429);
  // Read a bounded body, including for clients that omit Content-Length.
  const reader=req.body?.getReader();if(!reader)return reply("{}",400);
  let size=0,chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return reply("{}",413)}chunks.push(value)}
  const bytes=new Uint8Array(size);let off=0;for(const c of chunks){bytes.set(c,off);off+=c.byteLength}
  let data;try{data=JSON.parse(new TextDecoder().decode(bytes))}catch(_){return reply("{}",400)}
  if(typeof data.blob!=="string"||!/^[A-Za-z0-9_-]{40,1800}$/.test(data.blob))return reply("{}",400);
  const now=Date.now(),expires=now+90000;
  await this.ctx.storage.put("record",{blob:data.blob,updated:now,expires});await this.ctx.storage.setAlarm(expires);
  return reply(JSON.stringify({expires}));
 }
 async alarm(){const r=await this.ctx.storage.get("record");if(r&&r.expires>Date.now())await this.ctx.storage.setAlarm(r.expires);else await this.ctx.storage.deleteAll()}
}
