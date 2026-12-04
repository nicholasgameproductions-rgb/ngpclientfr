/* Optional, locally imported, pinned Java bridge. */
(function(){
'use strict';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('ngp-java-bridge-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function get(){const d=await db();try{return await new Promise((resolve,reject)=>{const r=d.transaction('files').objectStore('files').get('bridge');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{d.close()}}
window.NGP_ENABLE_JAVA=async function(){
 if(new URL(location.href).searchParams.get('java')!=='1')return false;
 const f=await get();if(!f?.bytes||!f.relay)throw Error('Java bridge not installed. Open java-setup.html first.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',f.bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!=='b31a9db2f4ada0e9b84c49cba08c5fa6a115668b25f86636bbbf95f368b3fb2a')throw Error('Java bridge integrity check failed.');
 const relay=new URL(f.relay);if(relay.protocol!=='wss:'||relay.username||relay.password||relay.hash||relay.search)throw Error('Invalid relay.');
 const u=new URL(location.href);u.searchParams.set('wisp',relay.href);history.replaceState(null,'',u);
 const src=URL.createObjectURL(new Blob([f.bytes],{type:'text/javascript'}));
 try{const fetchBefore=window.fetch;await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(Error('Java bridge failed to load.'));document.head.append(script)});if(!window.wispcraft)throw Error('Java bridge failed to initialize.');window.fetch=fetchBefore;return true;}finally{URL.revokeObjectURL(src)}
};
})();