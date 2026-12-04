/* NGP Java mode: opt-in, upstream-pinned bridge, no manual installation. */
(function(){
'use strict';
const CONSENT='ngp.java.consent.v2', RELAY='wss://anura.pro/';
const pin='b31a9db2f4ada0e9b84c49cba08c5fa6a115668b25f86636bbbf95f368b3fb2a';
const commit='3103038bd245e0e2177b5612758c752fa336837f';
const suffix='/files/1_1UT13/JS/index.html';
const sources=['https://cdn.jsdelivr.net/gh/tuffclient/tuffclient.github.io@'+commit+suffix,'https://raw.githubusercontent.com/tuffclient/tuffclient.github.io/'+commit+suffix];
const normalFetch=window.fetch.bind(window);
const promptText='Java mode uses MercuryWorkshop’s third-party Microsoft sign-in bridge and its default public relay (anura.pro). The bridge stores account tokens in your browser. Use only accounts you own, and sign in only at Microsoft. Continue?';
let ready=false,attempted=false,lastError='';
function consent(){try{return sessionStorage.getItem(CONSENT)==='yes'}catch(_){return false}}
function setConsent(){try{sessionStorage.setItem(CONSENT,'yes');return true}catch(_){return false}}
function modeURL(on){const u=new URL(location.href);u.searchParams.set('build','r20-connect4');u.searchParams.delete('server');u.searchParams.delete('wisp');if(on)u.searchParams.set('java','1');else u.searchParams.delete('java');return u}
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
 if(new URL(location.href).searchParams.get('java')!=='1')return false;
 if(!consent()){if(!confirm(promptText)||!setConsent()){history.replaceState(null,'',modeURL(false));return false}}
 attempted=true;status('Loading Microsoft / Java support…');
 let source;
 try{source=await retrieve()}catch(e){lastError='Java bridge could not load: '+e.message;history.replaceState(null,'',modeURL(false));status('Java support unavailable; starting normal client…');return false}
 // Pin the default relay before running the exact upstream script.
 const url=new URL(location.href);url.searchParams.set('wisp',RELAY);history.replaceState(null,'',url);
 const previousFetch=window.fetch;
 const blob=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=blob;script.onload=resolve;script.onerror=()=>reject(Error('Java bridge initialization failed'));document.head.append(script)});
  if(!window.wispcraft||typeof window.wispcraft.setWispUrl!=='function')throw Error('Java bridge did not initialize');
  ready=true;return true;
 }catch(e){lastError=e.message;throw e}
 finally{window.fetch=previousFetch;URL.revokeObjectURL(blob)}
};
function account(){
 if(!window.NGP_MENU_AVAILABLE?.())return;
 if(!ready){if(confirm(promptText)&&setConsent()){const u=modeURL(true);u.searchParams.set('account','1');location.assign(u)}return}
 window.NGP_CLOSE_SETTINGS?.();window.NGP_CLOSE_MUSIC?.();window.NGP_CLOSE_FRIENDS?.();
 try{
  // The bridge exposes its account dialog through this virtual settings socket.
  const socket=new window.WebSocket('wss://settings://');
  socket.send(new Uint8Array(0));
 }catch(e){alert('Could not open the Microsoft account dialog: '+e.message)}
}
window.NGP_OPEN_JAVA_ACCOUNT=account;
function mount(){
 const host=document.createElement('div');host.id='ngp-java-account';
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style>:host{position:fixed;right:12px;bottom:117px;z-index:2147483003}button{width:116px;height:31px;color:#fff;background:#555;border:1px solid #aaa;border-right-color:#222;border-bottom-color:#222;border-radius:2px;font:13px Arial,sans-serif;text-shadow:1px 1px #222;cursor:pointer}button:hover{background:#707070}button[hidden]{display:none!important}</style><button hidden type="button">Microsoft</button>';
 const button=root.querySelector('button');document.body.append(host);
 function sync(){button.hidden=!window.NGP_MENU_AVAILABLE?.()||!!window.NGP_SETTINGS_OPEN?.()||!!window.NGP_MUSIC_OPEN||!!window.NGP_FRIENDS_OPEN;button.textContent=ready?'MS Account':'Microsoft';button.title=lastError||'Microsoft account / Java servers'}
 button.onclick=()=>{if(lastError&&!ready)alert(lastError+'\\nYou can retry or continue playing normally.');account()};
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','pointerdown','pointerup','touchstart','touchend'])root.addEventListener(ev,e=>e.stopPropagation());
 document.addEventListener('ngp-panel-change',sync);document.addEventListener('ngp-screen-change',sync);
 // Auto-open the real account dialog once the menu exists on the first opt-in launch.
 let shown=false;
 const show=()=>{sync();if(ready&&!shown&&window.NGP_MENU_AVAILABLE?.()){shown=true;const u=new URL(location.href);if(u.searchParams.get('account')==='1'){u.searchParams.delete('account');history.replaceState(null,'',u);account()}}};
 document.addEventListener('ngp-screen-change',show);
 const timer=setInterval(()=>{show();if(shown||!attempted&&document.querySelector('#game_frame canvas'))clearInterval(timer)},500);
 setTimeout(()=>clearInterval(timer),45000);
 sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();