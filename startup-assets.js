/* NGP R20 Connect 19: bounded asset loading shared by JS and WASM. */
(function(){
'use strict';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function progress(s){const el=document.getElementById('ngp-progress');if(el)el.textContent=s}
async function download(path,expectedSize){let error;for(let attempt=0;attempt<2;attempt++){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);try{const res=await fetch(path,{cache:attempt?'reload':'default',signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);const bytes=await res.arrayBuffer();if(!bytes.byteLength)throw Error('Empty response');if(expectedSize!==undefined&&bytes.byteLength!==expectedSize)throw Error('Expected '+expectedSize+' bytes, received '+bytes.byteLength);return bytes}catch(e){error=e;if(!attempt)await pause(500)}finally{clearTimeout(timer)}}throw Error('Asset download failed: '+path+' ('+(error?.name==='AbortError'?'timed out':error?.message||'unknown error')+')')}
window.NGP_LOAD_ASSETS=async function(paths,sizes=[]){let done=0;progress('Downloading game assets… 0 / '+paths.length);return Promise.all(paths.map(async (path,i)=>{const result=await download(path,sizes[i]);progress('Downloading game assets… '+(++done)+' / '+paths.length);return result}))};
async function checkWorldStorage() {
 // Probe a separate database so loading the client cannot change an existing save.
 const database = window.indexedDB;
 if (!database) throw Error('IndexedDB is unavailable');
 const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16).padStart(8, '0')).join('');
 const name = 'ngp-storage-check-' + nonce;
 const request = database.open(name, 1);
 await new Promise((resolve, reject) => {
  let expired = false;
  const timer = setTimeout(() => {
   expired = true;
   reject(Error('Local storage did not respond'));
  }, 3500);
  const finish = error => {
   clearTimeout(timer);
   if (error) reject(error);
   else resolve();
  };
  request.onupgradeneeded = () => {
   if (expired) { request.transaction.abort(); return; }
   request.result.createObjectStore('check').put(true, 'writable');
  };
  request.onerror = () => finish(request.error || Error('Local storage could not be opened'));
  request.onblocked = () => { expired = true; finish(Error('Local storage is blocked')); };
  request.onsuccess = () => {
   request.result.close();
   database.deleteDatabase(name);
   finish();
  };
 });
}

window.NGP_CHECK_WORLD_STORAGE = async function() {
 try {
  await checkWorldStorage();
 } catch {
  const notice = document.createElement('aside');
  notice.setAttribute('role', 'alert');
  notice.style.cssText = 'position:fixed;z-index:2147483647;top:8px;left:8px;max-width:min(420px,calc(100vw - 16px));padding:8px 12px;background:#232323;color:#fff;border:1px solid #888;font:14px Arial,sans-serif';
  notice.textContent = 'World storage is unavailable. Singleplayer changes may not save. Try opening NGP in a regular browser tab with site storage enabled.';
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Dismiss';
  dismiss.style.marginLeft = '8px';
  dismiss.addEventListener('click', () => notice.remove());
  notice.append(dismiss);
  document.body.append(notice);
 }
};
window.NGP_STARTUP_FALLBACK=function(frame){const error=frame.querySelector('#ngp-load');if(!error)return;const make=(text,href)=>{const a=document.createElement('a');a.textContent=text;a.href=href;a.style.cssText='color:white;text-decoration:underline;margin:5px';error.append(a)};make('Retry this build',location.href);make('Back to NGP.lol','https://nicholasgp.lol/');const other=location.pathname.includes('/WASM/')?'../../1_1UT13/JS/':'../../1_1UT12/WASM/';const dest=new URL(other,location.href);dest.searchParams.set('build','r20-connect19');if(new URLSearchParams(location.search).get('java')==='0')dest.searchParams.set('java','0');make('Try the '+(location.pathname.includes('/WASM/')?'JavaScript':'WASM GC')+' edition',dest.href)};
window.NGP_JOIN_ADDRESS=function(){const q=new URLSearchParams(location.search).get('server');if(!q)return null;try{const u=new URL(q);if(u.protocol!=='wss:'||u.username||u.password||u.hash||u.search)return null;return u.href}catch(_){return null}};
})();