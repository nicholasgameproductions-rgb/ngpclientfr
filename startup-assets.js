/* NGP R20 Connect 19: bounded asset loading shared by JS and WASM. */
(function(){
'use strict';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function progress(s){const el=document.getElementById('ngp-progress');if(el)el.textContent=s}
// Each game chunk has a known size. Fill its final buffer as bytes arrive.
async function readChunk(res,size,onBytes){
 if(!res.body?.getReader||!Number.isSafeInteger(size)||size<1||size>16*1024*1024)return res.arrayBuffer();
 const bytes=new Uint8Array(size),reader=res.body.getReader();
 let offset=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   if(offset+value.length>size){
    await reader.cancel();
    throw Error('Asset is larger than expected');
   }
   bytes.set(value,offset);
   offset+=value.length;
   onBytes(offset);
  }
 }finally{reader.releaseLock()}
 if(offset!==size)throw Error('Expected '+size+' bytes, received '+offset);
 return bytes.buffer;
}
async function download(path,expectedSize,cancel,onBytes){
 let error;
 for(let attempt=0;attempt<2;attempt++){
  if(cancel.aborted)throw cancel.reason;
  const controller=new AbortController();
  const abort=()=>controller.abort();
  cancel.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,45000);
  try{
   const res=await fetch(path,{cache:attempt?'reload':'default',signal:controller.signal});
   if(!res.ok)throw Error('HTTP '+res.status);
   const bytes=await readChunk(res,expectedSize,onBytes);
   if(!bytes.byteLength)throw Error('Empty response');
   if(expectedSize!==undefined&&bytes.byteLength!==expectedSize)throw Error('Expected '+expectedSize+' bytes, received '+bytes.byteLength);
   return bytes;
  }catch(e){
   if(cancel.aborted)throw cancel.reason;
   onBytes(0);
   error=e;
  }finally{
   clearTimeout(timer);
   cancel.removeEventListener('abort',abort);
  }
  if(!attempt)await pause(500);
 }
 throw Error('Asset download failed: '+path+' ('+(error?.name==='AbortError'?'timed out':error?.message||'unknown error')+')');
}
window.NGP_LOAD_ASSETS=async function(paths,sizes=[]){
 const group=new AbortController();
 let done=0,received=0,lastPaint=0;
 const loaded=paths.map(()=>0);
 function report(index,bytes){
  if(group.signal.aborted)return;
  received+=bytes-loaded[index];
  loaded[index]=bytes;
  if(!bytes||Date.now()-lastPaint>=100)update();
 }
 const total=sizes.length===paths.length&&sizes.every(Number.isFinite)?sizes.reduce((a,b)=>a+b,0):0;
 function update(){
  lastPaint=Date.now();
  const amount=total?' · '+(received/1048576).toFixed(1)+' / '+(total/1048576).toFixed(1)+' MiB':'';
  progress('Downloading game assets… '+done+' / '+paths.length+amount);
 }
 update();
 try{
  return await Promise.all(paths.map(async (path,i)=>{
   const result=await download(path,sizes[i],group.signal,n=>report(i,n));
   if(!group.signal.aborted){report(i,result.byteLength);done++;update()}
   return result;
  }));
 }catch(error){
  // The other chunks cannot start a game on their own.
  group.abort(error);
  throw error;
 }
};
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

function setupStorageCheck(panel){
 const output=document.getElementById('storageResult'),again=document.getElementById('checkAgain');
 const keep=document.getElementById('keepStorage'),help=document.getElementById('storageHelp');
 const storage=navigator.storage;
 let checked=false;
 function busy(value){again.disabled=keep.disabled=value}
 async function check(){
  if(again.disabled)return;
  checked=true;busy(true);
  keep.hidden=help.hidden=true;panel.dataset.state='checking';
  output.textContent='Checking local world storage…';
  try{
   await checkWorldStorage();
   const notes=['Test write succeeded.'];
   panel.dataset.state='ready';
   try{
    const {quota,usage}=await storage.estimate();
    if(Number.isFinite(quota)&&Number.isFinite(usage)){
     const free=Math.max(0,quota-usage)/1048576;
     notes.push('About '+(free>=1024?(free/1024).toFixed(1)+' GB':Math.floor(free)+' MB')+' available to this site.');
    }
   }catch{}
   try{
    const persistent=await storage.persisted();
    keep.hidden=persistent||typeof storage.persist!=='function';
    help.hidden=false;
    notes.push(persistent?'Persistent storage is on.':'Storage is temporary.');
   }catch{}
   output.textContent=notes.join(' ');
  }catch{
   panel.dataset.state='error';
   output.textContent='Test write failed. World changes may be lost. Allow site storage or try a regular browsing window, then check again.';
  }finally{busy(false)}
 }
 keep.onclick=async()=>{
  if(keep.disabled)return;
  busy(true);
  try{
   if(await storage.persist()){
    keep.hidden=true;
    output.textContent='Persistent storage is on for this site.';
   }else output.textContent='Your browser kept the current setting. Export important worlds before clearing site data.';
  }catch{output.textContent='Your browser could not change this setting. Your existing saves are unchanged.'}
  finally{busy(false)}
 };
 again.onclick=check;
 panel.ontoggle=()=>{if(panel.open&&!checked)check()};
 panel.hidden=false;
 if(panel.open)check();
}
const storagePanel=document.getElementById('saveCheck');
if(storagePanel?.tagName==='DETAILS')setupStorageCheck(storagePanel);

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
window.NGP_STARTUP_FALLBACK=function(frame){
 const error=frame.querySelector('#ngp-load');
 if(!error)return;
 error.setAttribute('role','alert');
 const make=(text,href)=>{
  const a=document.createElement('a');
  a.textContent=text;a.href=href;
  a.style.cssText='color:white;text-decoration:underline;margin:5px';
  error.append(a);
 };
 make('Retry this build',location.href);
 const current=new URL(location.href),wasm=current.pathname.includes('/WASM/');
 if(current.searchParams.get('java')!=='0'){
  const plain=new URL(current);
  plain.searchParams.set('java','0');
  make('Play without Java bridge',plain.href);
 }
 const target=new URL(wasm?'../../1_1UT13/JS/':'../../1_1UT12/WASM/',location.href);
 target.searchParams.set('build','r20-world-height');
 if(current.searchParams.get('java')==='0')target.searchParams.set('java','0');
 const server=window.NGP_JOIN_ADDRESS();
 if(server)target.searchParams.set('server',server);
 make('Try the '+(wasm?'JavaScript':'WASM GC')+' edition',target.href);
 const launcher=current.pathname.startsWith('/client/files/')?new URL('/play/',current):new URL('../../../',current);
 make('Back to launcher',launcher.href);
};
window.NGP_JOIN_ADDRESS=function(){const q=new URLSearchParams(location.search).get('server');if(!q)return null;try{const u=new URL(q);if(u.protocol!=='wss:'||u.username||u.password||u.hash||u.search)return null;return u.href}catch(_){return null}};
})();