/* NGP R20: initialize the pinned Java bridge before the engine. */
(function(){
'use strict';

const pin='b31a9db2f4ada0e9b84c49cba08c5fa6a115668b25f86636bbbf95f368b3fb2a';
const commit='3103038bd245e0e2177b5612758c752fa336837f';
const suffix='/files/1_1UT13/JS/index.html';
const sources=['https://cdn.jsdelivr.net/gh/tuffclient/tuffclient.github.io@'+commit+suffix,'https://raw.githubusercontent.com/tuffclient/tuffclient.github.io/'+commit+suffix];
const normalFetch=window.fetch.bind(window);
let ready=false,attempted=false,lastError='';
function status(text){const el=document.getElementById('ngp-progress');if(el)el.textContent=text}
async function hash(s){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,'0')).join('')}
async function retrieve(){
 let error;
 for(const url of sources){
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),10000);
  try{
   const response=await normalFetch(url,{mode:'cors',credentials:'omit',cache:'force-cache',signal:abort.signal});
   if(!response.ok)throw Error('Bridge source HTTP '+response.status);
   const html=await response.text();
   const script=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];
   if(!script||await hash(script)!==pin)throw Error('Bridge source integrity mismatch');
   return script;
  }catch(e){error=e}finally{clearTimeout(timeout)}
 }
 throw error||Error('Bridge unavailable');
}
window.NGP_ENABLE_JAVA=async function(){
 if(new URL(location.href).searchParams.get('java')==='0')return false;
 if(ready)return true;
 attempted=true;status('Loading Java server support…');
 let source;
 try{source=await retrieve()}catch(e){lastError='Java bridge unavailable: '+e.message;console.warn(lastError);status('Starting without Java server support…');return false}
 // Use the original bridge's default Wisp relay, and preserve its own saved relay preference.
 const previousFetch=window.fetch;
 const blob=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=blob;script.onload=resolve;script.onerror=()=>reject(Error('Java bridge initialization failed'));document.head.append(script)});
  if(!window.wispcraft||typeof window.wispcraft.setWispUrl!=='function')throw Error('Java bridge did not initialize');
  ready=true;window.NGP_JAVA_READY=true;return true;
 }catch(e){
  // A partially initialized bridge can leave global properties behind; reload once in normal mode.
  console.warn(e);const url=new URL(location.href);url.searchParams.set('java','0');location.replace(url.href);throw e;
 }finally{window.fetch=previousFetch;URL.revokeObjectURL(blob)}
};
})();