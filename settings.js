/* NGP Graphics R20. Native options, bounded render scale and optional screen-space postprocessing. */
(function(){
'use strict';
const KEY='ngp.r20.settings.v1', BACKUP='ngp.r20.graphics.backup';
const clamp=(n,a,b,d)=>Number.isFinite(Number(n))?Math.max(a,Math.min(b,Number(n))):d;
const defaults={quality:'native',shader:'off',scale:0.85,fps:'60',strength:0.8,bloom:0.35,sharp:0.22,saturation:1.08,shaderQuality:'full',relays:[]};
let cfg={...defaults};
try{cfg={...cfg,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(_){}
const modes=['native','balanced','potato','ultra'];
const shaders={world:[1,1,1,1,1,0],off:[1,1,1,1,1,0],natural:[1.015,1.0,.985,1.03,1.02,.02],cinematic:[1.045,1.015,.965,1.13,1.08,.17],warm:[1.08,1.025,.94,1.06,1.08,.07],arctic:[.94,1.015,1.075,1.1,.94,.08],vivid:[1.025,1.015,1,1.08,1.25,.04],noir:[1,1,1,1.18,0,.23]};
if(!modes.includes(cfg.quality))cfg.quality='native';if(!Object.hasOwn(shaders,cfg.shader))cfg.shader='off';
const low=cfg.quality==='potato'||cfg.quality==='ultra';
if(low)cfg.shader='off';
cfg.scale=clamp(cfg.scale,.60,1,.85);cfg.strength=clamp(cfg.strength,0,1,.8);cfg.bloom=clamp(cfg.bloom,0,1,.35);cfg.sharp=clamp(cfg.sharp,0,.8,.22);cfg.saturation=clamp(cfg.saturation,0,1.5,1.08);
if(!['30','45','60','90','120','144','240'].includes(String(cfg.fps)))cfg.fps='60';
if(!Array.isArray(cfg.relays))cfg.relays=[];
if(!['full','lite'].includes(cfg.shaderQuality))cfg.shaderQuality='full';
let active=false, exact=false, grab=false, lastAvailable=false, failed='';
let worldLoaded=false, screenPaused=false, onTitle=false;
const locked=()=>!!(document.pointerLockElement||document.webkitPointerLockElement);
const canvas=()=>document.querySelector('#game_frame canvas:not([data-ngp-shader])');
window.NGP_GRAPHICS_ACTIVE=()=>active;
window.NGP_SCREEN=(world,pause,playing,title)=>{
 const nextWorld=!!world, nextPause=!!world&&!!pause, nextPlaying=!!world&&!!playing, nextTitle=!world&&!!title;
 if(exact&&worldLoaded===nextWorld&&screenPaused===nextPause&&active===nextPlaying&&onTitle===nextTitle)return;
 exact=true;
 worldLoaded=nextWorld;
 screenPaused=nextPause;
 active=nextPlaying;
 onTitle=nextTitle;
 window.NGP_PRESENCE_SCREEN?.(worldLoaded,active);
 sync();
};
window.NGP_GRAB=value=>{
 grab=!!value;
 if(!exact){
  active=grab;
  window.NGP_PRESENCE_SCREEN?.(grab,grab);
 }
 sync();
};
window.NGP_CHAT_STATE=()=>({known:exact,world:worldLoaded,paused:screenPaused,playing:active});
window.NGP_MENU_AVAILABLE=()=>exact&&(onTitle||screenPaused)&&!active&&!locked()&&!!canvas();
function sync(){
 const available=window.NGP_MENU_AVAILABLE();
 const button=document.getElementById('ngp-settings-btn');
 const panel=document.getElementById('ngp-settings-panel');
 if(panel&&!available&&!panel.hidden)window.NGP_CLOSE_SETTINGS?.();
 if(button&&panel){
  button.hidden=!available||!!window.NGP_KEYBOARD?.visible;
  button.setAttribute('aria-expanded',String(!panel.hidden));
 }
 if(lastAvailable!==available){
  lastAvailable=available;
  document.dispatchEvent(new Event('ngp-screen-change'));
 }
}
window.NGP_SETTINGS_OPEN=()=>{const panel=document.getElementById('ngp-settings-panel');return !!panel&&!panel.hidden};
document.addEventListener('ngp-panel-change',sync);
document.addEventListener('ngp-screen-change',sync);
document.addEventListener('pointerlockchange',()=>{
 if(!exact){
  active=grab||locked();
  window.NGP_PRESENCE_SCREEN?.(active,active);
 }
 sync();
});
const normalize=s=>{const u=new URL(s.trim());if(!['wss:','ws:'].includes(u.protocol)||u.username||u.password||u.hash)throw Error('Enter a valid WebSocket relay URL.');if(location.protocol==='https:'&&u.protocol!=='wss:')throw Error('Use wss:// on HTTPS.');return u.href};
function relays(){return [...new Set(cfg.relays.map(x=>{try{return normalize(x)}catch(_){return null}}).filter(Boolean))].slice(0,12)}
cfg.relays=relays();
const common={fancyGraphics:'false',ao:'0',renderClouds:'false',particles:'2',entityShadows:'false',mipmapLevels:'0',ofChunkUpdates:'1'};
const presets={potato:{...common,renderDistance:'4',maxFps:String(cfg.fps)},ultra:{...common,renderDistance:'2',maxFps:String(Math.min(60,Number(cfg.fps)))},balanced:{renderDistance:'8',fancyGraphics:'false',ao:'1',renderClouds:'false',particles:'1',entityShadows:'true',mipmapLevels:'2',ofChunkUpdates:'1',maxFps:String(cfg.fps)}};
function parse(s){let m=new Map();for(const l of s.split(/\r?\n/)){const i=l.indexOf(':');if(i>0)m.set(l.slice(0,i),l.slice(i+1))}return m}
function decode(s){if(!s)return 'version:3\n';const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));const t=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(!/^version:\d+/m.test(t))throw Error('Unknown game settings format');return t}
function encode(s){return btoa(Array.from(new TextEncoder().encode(s),c=>String.fromCharCode(c)).join(''))}
function applyPreset(opts){const key=(opts.localStorageNamespace||'_eaglercraft_1.12')+'.g';try{const raw=decode(localStorage.getItem(key)),m=parse(raw);let backup=null;try{backup=JSON.parse(localStorage.getItem(BACKUP)||'null')}catch(_){}if(backup&&backup.key===key){for(const [k,v] of Object.entries(backup.values)){if(v===null)m.delete(k);else m.set(k,v)}}const preset=presets[cfg.quality];if(!preset){if(backup&&backup.key===key){localStorage.setItem(key,encode([...m].map(([k,v])=>k+':'+v).join('\n')+'\n'));localStorage.removeItem(BACKUP)}return}const values={};for(const [k,v] of Object.entries(preset)){values[k]=m.has(k)?m.get(k):null;m.set(k,v)}localStorage.setItem(BACKUP,JSON.stringify({key,values}));localStorage.setItem(key,encode([...m].map(([k,v])=>k+':'+v).join('\n')+'\n'))}catch(e){failed='Graphics options: '+e.message}}
window.NGP_APPLY_OPTIONS=function(opts){const r=relays();if(r.length)opts.relays=r.map((addr,i)=>({addr,name:'Custom relay '+(i+1),comment:'Custom relay '+(i+1),primary:i===0}));applyPreset(opts);return opts};
// Both compiled engines read window.devicePixelRatio when allocating the framebuffer and mapping pointer input.
// Cap high-DPI overhead; retain an absolute minimum useful backing resolution. Native mode is untouched.
const nativeRatio=Number(window.devicePixelRatio)||1;
function renderRatio(){if(!low)return nativeRatio;const cssW=Math.max(1,window.innerWidth),cssH=Math.max(1,window.innerHeight);const scale=cfg.quality==='ultra'?Math.min(.72,cfg.scale):cfg.scale;const floor=Math.min(nativeRatio,Math.max(480/cssW,320/cssH));return Math.max(floor,Math.min(nativeRatio,1)*scale)}
window.NGP_RENDER_RATIO=()=>renderRatio();
if(low){try{Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:renderRatio})}catch(e){failed='Resolution scaling unavailable; low graphics options still apply.'}}
if(cfg.shader==='world'){
 try{window.NGP_INSTALL_WORLD_LIGHTING?.(window)}catch(e){failed='World lighting unavailable: '+e.message;}
} else if(cfg.shader!=='off'){
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,opts){if(!this.dataset.ngpShader&&/^(webgl2?|experimental-webgl)$/.test(type))opts={...(opts||{}),preserveDrawingBuffer:true};return get.call(this,type,opts)};
 let output,gl,program,texture,buf,source,uniforms,stopped=false,last=0;
 function stop(reason){stopped=true;try{if(gl){gl.deleteTexture(texture);gl.deleteBuffer(buf);gl.deleteProgram(program)}}catch(_){}output?.remove();failed=reason||'Shader disabled: graphics context lost.';}
 function compile(type,code){const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(msg)}return sh}
 const frag=[
 'precision mediump float; varying vec2 uv; uniform sampler2D image; uniform vec2 px; uniform vec3 tint; uniform vec4 grade; uniform vec3 effects; uniform float amount;',
 'float lum(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}',
 'vec3 bright(vec3 v){return v*max(0.,lum(v)-.62);}',
 'void main(){vec3 c=texture2D(image,uv).rgb;',
 'vec3 a=texture2D(image,uv+vec2(px.x,0.)).rgb;vec3 b=texture2D(image,uv-vec2(px.x,0.)).rgb;vec3 d=texture2D(image,uv+vec2(0.,px.y)).rgb;vec3 e=texture2D(image,uv-vec2(0.,px.y)).rgb;',
 'vec3 avg=(a+b+d+e)*.25;float edge=clamp(abs(lum(c)-lum(avg))*3.,0.,1.);vec3 v=c+(c-avg)*effects.y*(1.-edge*.55);',
 cfg.shaderQuality==='full'?'vec3 bloom=(bright(texture2D(image,uv+px*vec2(3.,3.)).rgb)+bright(texture2D(image,uv+px*vec2(-3.,3.)).rgb)+bright(texture2D(image,uv+px*vec2(3.,-3.)).rgb)+bright(texture2D(image,uv-px*vec2(3.,3.)).rgb)+bright(a)+bright(b)+bright(d)+bright(e))*.125;':'vec3 bloom=(bright(a)+bright(b)+bright(d)+bright(e))*.25;',
 'v+=bloom*effects.x;v=(v-.5)*grade.x+.5;v=mix(vec3(lum(v)),v,grade.y);v*=tint;float vignette=1.-grade.z*smoothstep(.08,.55,dot(uv-.5,uv-.5));v*=vignette;v=clamp(v,0.,1.);gl_FragColor=vec4(mix(c,v,amount),1.);}'
 ].join('\n');
 function start(c){source=c;output=document.createElement('canvas');output.dataset.ngpShader='1';output.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;display:none';gl=get.call(output,'webgl',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)throw Error('No postprocess WebGL context');program=gl.createProgram();const vs=compile(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){uv=(p+1.0)*0.5;gl_Position=vec4(p,0.,1.);}'),fs=compile(gl.FRAGMENT_SHADER,frag);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);uniforms=Object.fromEntries(['image','px','tint','grade','effects','amount'].map(k=>[k,gl.getUniformLocation(program,k)]));gl.uniform1i(uniforms.image,0);const m=shaders[cfg.shader];gl.uniform3f(uniforms.tint,m[0],m[1],m[2]);gl.uniform4f(uniforms.grade,m[3],m[4]*cfg.saturation,m[5],0);gl.uniform3f(uniforms.effects,cfg.bloom,cfg.sharp,0);gl.uniform1f(uniforms.amount,cfg.strength);output.addEventListener('webglcontextlost',()=>stop());c.parentElement.append(output)}
 function frame(t){if(stopped)return;try{if(!active||document.hidden){if(output)output.style.display='none'}else{const c=document.querySelector('#game_frame canvas:not([data-ngp-shader])');if(c&&c.width>32&&c.height>32){if(output&&source!==c){stop('Shader disabled after game canvas changed.');return}if(!output)start(c);if(t-last>=1000/(cfg.shaderQuality==='lite'?30:60)-1){last=t;const ratio=Math.min(1,1600/c.width,900/c.height);const w=Math.max(1,Math.round(c.width*ratio)),h=Math.max(1,Math.round(c.height*ratio));if(output.width!==w||output.height!==h){output.width=w;output.height=h;gl.viewport(0,0,w,h)}gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.uniform2f(uniforms.px,1/c.width,1/c.height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(gl.getError()!==gl.NO_ERROR)throw Error('Postprocess draw failed');output.style.display='block'}}}}catch(e){stop('Shader unavailable: '+e.message)}if(!stopped)requestAnimationFrame(frame)}requestAnimationFrame(frame);
}
function downloadBackup(data,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function parseSettingsBackup(data){
 if(data?.format!=='ngp-client-settings-v1'||!data.settings||typeof data.settings!=='object')throw Error('Not an NGP settings backup');
 const v=data.settings;
 if(!modes.includes(v.quality)||!Object.hasOwn(shaders,v.shader)||!['full','lite'].includes(v.shaderQuality)||!['30','45','60','90','120','144','240'].includes(String(v.fps)))throw Error('Invalid graphics settings');
 const out={quality:v.quality,shader:v.shader,shaderQuality:v.shaderQuality,fps:String(v.fps),relays:[]};
 const ranges={scale:[.6,1],strength:[0,1],bloom:[0,1],sharp:[0,.8],saturation:[0,1.5]};
 for(const [key,[min,max]] of Object.entries(ranges)){
  if(typeof v[key]!=='number'||!Number.isFinite(v[key])||v[key]<min||v[key]>max)throw Error('Invalid '+key);
  out[key]=v[key];
 }
 // Relay addresses are left local; backups shouldn't contain private network details.
 return out;
}
function encodeWorldValue(value,budget,depth=0){
 if(depth>40)throw Error('Unsupported deeply nested world record');
 const count=n=>{budget.bytes+=n;if(budget.bytes>96*1024*1024)throw Error('World backup exceeds the 96 MiB safety limit')};
 if(value===null||typeof value==='boolean'||typeof value==='number'){count(16);if(typeof value==='number'&&!Number.isFinite(value))throw Error('Unsupported number');return value}
 if(typeof value==='string'){count(value.length*2);return value}
 if(value instanceof Date){count(32);return {type:'date',value:value.toISOString()}}
 if(value instanceof ArrayBuffer||ArrayBuffer.isView(value)){
  const view=value instanceof ArrayBuffer?new Uint8Array(value):new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
  count(view.byteLength*2);
  let raw='';for(let i=0;i<view.length;i+=16384)raw+=String.fromCharCode(...view.subarray(i,i+16384));
  return {type:'binary',kind:value instanceof ArrayBuffer?'ArrayBuffer':value.constructor.name,base64:btoa(raw)};
 }
 if(Array.isArray(value)){count(8*value.length);return {type:'array',value:value.map(x=>encodeWorldValue(x,budget,depth+1))}}
 if(value&&Object.getPrototypeOf(value)===Object.prototype){
  const entries=Object.entries(value);count(entries.reduce((n,[k])=>n+k.length*2+8,0));
  return {type:'object',value:entries.map(([k,v])=>[k,encodeWorldValue(v,budget,depth+1)])};
 }
 throw Error('Unsupported world storage format; no backup was created');
}
async function readWorldDatabase(name,budget){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open(name);
  req.onupgradeneeded=()=>{req.transaction.abort();reject(Error('World database no longer exists'))};
  req.onerror=()=>reject(req.error||Error('Cannot open world database'));
  req.onsuccess=()=>resolve(req.result);
 });
 try{
  const names=Array.from(db.objectStoreNames);
  if(!names.length)return {name,version:db.version,stores:[]};
  const stores=await new Promise((resolve,reject)=>{
   const tx=db.transaction(names,'readonly'),result=[];
   tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('World read aborted'));tx.onerror=()=>reject(tx.error||Error('World read failed'));
   for(const name of names){
    const store=tx.objectStore(name),entry={name,keyPath:store.keyPath,autoIncrement:store.autoIncrement,indexes:Array.from(store.indexNames).map(id=>{const i=store.index(id);return {name:id,keyPath:i.keyPath,unique:i.unique,multiEntry:i.multiEntry}}),records:[]};
    result.push(entry);const req=store.openCursor();
    req.onsuccess=()=>{
     const c=req.result;if(!c)return;
     try{
      if(++budget.records>250000)throw Error('Too many world records for one backup');
      entry.records.push([encodeWorldValue(c.primaryKey,budget),encodeWorldValue(c.value,budget)]);
      c.continue();
     }catch(e){reject(e);tx.abort()}
    };
   }
  });
  return {name,version:db.version,stores};
 }finally{db.close()}
}
async function exportWorldStorage(){
 if(!exact||!onTitle||worldLoaded||active)throw Error('Save and quit to the title screen first.');
 if(typeof indexedDB.databases!=='function')throw Error('This browser cannot list world databases safely.');
 const databases=(await indexedDB.databases()).filter(d=>typeof d.name==='string'&&/(^|[:_.-])worlds($|[:_.-])/i.test(d.name));
 if(!databases.length)throw Error('No matching world database found on this origin. Use the native world export if available.');
 if(!confirm('Export a read-only copy of '+databases.length+' world database(s)? This does not replace native world exports.'))return false;
 const budget={bytes:0,records:0},snapshots=[];
 for(const db of databases)snapshots.push(await readWorldDatabase(db.name,budget));
 if(!exact||!onTitle||worldLoaded||active)throw Error('World state changed; backup canceled.');
 downloadBackup({format:'ngp-world-storage-v1',origin:location.origin,created:new Date().toISOString(),databases:snapshots},'ngp-world-storage-'+new Date().toISOString().slice(0,10)+'.json');
 return true;
}

function init(){
 const css=document.createElement('style');css.textContent='#ngp-settings-btn,#ngp-settings-panel button{color:var(--ngp-fg,#eee);background:var(--ngp-button,#555);border:1px solid var(--ngp-line,#777);border-bottom-color:#222;border-right-color:#222;border-radius:2px;font:13px Arial,sans-serif;cursor:pointer}#ngp-settings-btn{position:fixed;right:12px;bottom:47px;width:116px;height:31px;z-index:2147483000}#ngp-settings-btn:hover,#ngp-settings-panel button:hover{filter:brightness(1.2)}#ngp-settings-panel{position:fixed;z-index:2147483001;right:12px;bottom:12px;width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:var(--ngp-panel,#222);color:var(--ngp-fg,#eee);border:1px solid var(--ngp-line,#777);box-sizing:border-box;padding:14px;font:13px Arial,sans-serif;color-scheme:dark}#ngp-settings-panel [hidden],#ngp-settings-panel[hidden],#ngp-settings-btn[hidden]{display:none!important}#ngp-settings-panel h2{font-size:17px;margin:0 0 10px}#ngp-settings-panel label{display:block;margin:10px 0 4px}#ngp-settings-panel select,#ngp-settings-panel textarea,#ngp-settings-panel input:not([type=range]){box-sizing:border-box;width:100%;background:var(--ngp-input,#151515);color:var(--ngp-fg,#eee);border:1px solid var(--ngp-line,#555);padding:7px;font:13px Arial,sans-serif;border-radius:2px}#ngp-settings-panel input[type=range]{width:100%;accent-color:var(--ngp-accent,#88b99a)}#ngp-settings-panel small{display:block;color:var(--ngp-muted,#bbb);margin:5px 0;line-height:1.35}#ngp-settings-panel button{padding:7px 10px;margin:8px 5px 0 0}#ngp-settings-panel a{color:inherit}#ngp-settings-panel :focus-visible,#ngp-settings-btn:focus-visible{outline:2px solid var(--ngp-accent,#fff);outline-offset:2px}.ngp-tabs{display:flex;gap:3px;border-bottom:1px solid var(--ngp-line,#555);margin-bottom:9px}.ngp-tabs button{flex:1;margin:0!important;padding:9px!important;background:transparent!important;border:0!important;border-bottom:2px solid transparent!important}.ngp-tabs button[aria-pressed=true]{border-bottom-color:var(--ngp-accent,#89c79c)!important}.ngp-footer{border-top:1px solid var(--ngp-line,#555);margin-top:14px}.ngp-subtitle{font-weight:bold;margin-top:12px}#ngp-settings-panel{width:min(440px,calc(100vw - 24px));padding:17px;border-radius:5px;box-shadow:0 12px 36px #0006}#ngp-settings-panel h2{font-size:16px;letter-spacing:.5px;padding-bottom:5px}.ngp-heading-sub{font-weight:400;color:var(--ngp-muted,#aaa);margin-left:6px;letter-spacing:0}.ngp-tabs{gap:0;overflow-x:auto}.ngp-tabs button{font-size:11px!important;white-space:nowrap;padding:10px 5px!important}#ngp-settings-panel button{border-radius:4px;min-height:30px}#ngp-settings-panel select,#ngp-settings-panel textarea,#ngp-settings-panel input:not([type=range]):not([type=checkbox]){border-radius:4px}#ngp-settings-panel input[type=checkbox]{width:auto;accent-color:var(--ngp-accent,#87ba8f);vertical-align:middle;margin:0 5px 0 0;padding:0}#ngp-controller-page .ngpc-check{display:flex;align-items:center;gap:6px;padding:7px 0}#ngpc-status{padding:9px;background:var(--ngp-input,#151515);border:1px solid var(--ngp-line,#555);border-radius:4px;font-size:12px;overflow-wrap:anywhere}#ngpc-test{margin:12px 0;padding:12px;background:var(--ngp-input,#151515);border:1px solid var(--ngp-line,#555);border-radius:4px}#ngpc-sticks{display:flex;justify-content:center;gap:35px;margin-bottom:10px}#ngpc-sticks span{position:relative;width:46px;height:46px;border:1px solid var(--ngp-line,#555);border-radius:50%;display:grid;place-items:center}#ngpc-sticks i{width:10px;height:10px;background:var(--ngp-accent,#87ba8f);border-radius:50%}#ngpc-buttons{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}#ngpc-buttons span{text-align:center;font-size:10px;border:1px solid var(--ngp-line,#555);padding:4px;border-radius:3px}#ngpc-buttons .pressed{background:var(--ngp-accent,#87ba8f);color:#101010}#ngpc-map{display:grid;grid-template-columns:1fr 1fr;gap:5px}#ngp-controller-page details summary{cursor:pointer;padding:8px 0}#ngp-settings-btn{top:12px;bottom:auto;right:12px;width:auto;min-width:126px;height:34px;padding:0 10px;border-radius:4px;background:var(--ngp-panel,#242424);border-color:var(--ngp-line,#555);box-shadow:0 2px 8px #0006;font-weight:600}#ngp-settings-panel{top:12px;bottom:auto;width:min(470px,calc(100vw - 24px))}.ngp-header{display:flex;align-items:center;justify-content:space-between}.ngp-header h2{margin:0!important}.ngp-header button{margin:0!important}.ngp-quick{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0 4px}.ngp-quick button{flex:1;margin:0!important;font-size:11px;white-space:nowrap}.ngp-home-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ngp-home-grid button{text-align:left;margin:0!important;padding:12px!important}.ngp-home-grid strong{font-weight:600}.ngp-home-grid small{margin-bottom:0!important;font-size:11px}.ngp-section-title{font-size:12px;color:var(--ngp-muted,#aaa);margin:10px 0}.ngp-tabs button{padding:8px 4px!important}#ngp-settings-panel [data-ngp-pad-focus]{outline:2px solid var(--ngp-accent,#87ba8f);outline-offset:1px}#ngp-settings-panel{max-height:calc(100dvh - 24px)}#ngp-settings-btn:focus-visible{outline:2px solid var(--ngp-accent,#87ba8f)}';css.textContent += '#ngp-settings-panel{width:min(520px,calc(100vw - 24px));border-radius:9px;padding:16px;box-shadow:0 6px 24px #0008;overscroll-behavior:contain}#ngp-settings-panel .ngp-settings-summary{color:var(--ngp-muted,#aaa);font-size:12px;padding:8px 0;border-bottom:1px solid var(--ngp-line,#555)}#ngp-settings-panel .ngp-save-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#ngp-settings-panel .ngp-save-row button{flex:1;width:auto;margin:0}#ngp-settings-panel #ngp-apply:not(:disabled){background:var(--ngp-accent,#87ba8f);color:#121212}#ngp-settings-panel button:disabled{opacity:.45;cursor:default}#ngp-settings-panel .ngp-tabs{display:flex;flex-wrap:wrap;gap:4px}#ngp-settings-panel .ngp-tabs button{flex:1 0 auto}';
 document.head.append(css);
 const b=document.createElement('button');b.id='ngp-settings-btn';b.textContent='Settings';b.hidden=true;b.setAttribute('aria-controls','ngp-settings-panel');b.title='NGP Settings (F8 / Alt+P)';const p=document.createElement('section');p.id='ngp-settings-panel';p.hidden=true;
 p.innerHTML='<div class="ngp-header"><h2 id="ngp-settings-heading">Settings</h2><button id="ngp-top-close" aria-label="Close settings">Close</button></div><div id="ngp-settings-summary" class="ngp-settings-summary"></div><div class="ngp-tabs"><button data-tab="home">General</button><button data-tab="performance">Performance</button><button data-tab="shaders">Shaders</button><button data-tab="themes">Themes</button><button data-tab="skins">Skins</button><button data-tab="controller">Controller</button><button data-tab="network">Network</button></div><div data-page="home"><div class="ngp-quick"><button id="ngp-fullscreen">Fullscreen</button><button id="ngp-open-keyboard">On-screen keyboard</button><button id="ngp-open-worlds">Shared Worlds</button><button id="ngp-export-settings">Export settings</button><button id="ngp-import-settings">Import settings</button><button id="ngp-export-worlds">Export world storage</button><input id="ngp-settings-file" type="file" accept=".json,application/json" hidden></div><small>World storage export is a read-only recovery snapshot. Use native world export/import for playable copies.</small><dl class="ngp-keys"><dt>Pause</dt><dd><kbd>Esc</kbd></dd><dt>Settings</dt><dd><kbd>F8</kbd> or <kbd>Alt+P</kbd></dd><dt>Music</dt><dd><kbd>Alt+M</kbd></dd><dt>Friends</dt><dd><kbd>Alt+F</kbd></dd><dt>Chat</dt><dd><kbd>T</kbd> or <kbd>F9</kbd> for the composer</dd><dt>Controller settings shortcut</dt><dd><kbd>View</kbd> + <kbd>Menu</kbd></dd></dl></div><div data-page="performance" hidden><label for="ngp-quality">Graphics preset</label><select id="ngp-quality"><option value="native">Normal</option><option value="balanced">Balanced</option><option value="potato">Potato</option><option value="ultra">Ultra Potato</option></select><small id="ngp-desc"></small><div id="ngp-low"><label>Render scale <span id="ngp-scale-label"></span></label><input type="range" id="ngp-scale" min="60" max="100" step="1"><small>Reduces internal resolution while keeping the viewport size. Lower settings can look softer.</small></div><div id="ngp-cap"><label>FPS limit</label><select id="ngp-fps"><option>30</option><option>45</option><option>60</option><option>90</option><option>120</option><option>144</option><option>240</option></select></div><small id="ngp-pixels"></small></div><div data-page="shaders" hidden><label>Shader profile</label><select id="ngp-shader"><option value="off">Off</option><option value="world">World lighting (beta)</option><option value="natural">Natural</option><option value="cinematic">Cinema</option><option value="warm">Golden hour</option><option value="arctic">Arctic</option><option value="vivid">Vivid</option><option value="noir">Noir</option></select><small id="ngp-shader-msg">Postprocessing: color grading, edge-aware sharpening, bloom and vignette. Not world-space shadows.</small><div id="ngp-shader-options"><label>Quality</label><select id="ngp-shader-quality"><option value="lite">Lite / 30 FPS</option><option value="full">Full / 60 FPS</option></select><label>Intensity <span id="ngp-strength-label"></span></label><input type="range" id="ngp-strength" min="0" max="100" step="1"><label>Bloom <span id="ngp-bloom-label"></span></label><input type="range" id="ngp-bloom" min="0" max="100" step="1"><label>Sharpening <span id="ngp-sharp-label"></span></label><input type="range" id="ngp-sharp" min="0" max="80" step="1"><label>Saturation <span id="ngp-saturation-label"></span></label><input type="range" id="ngp-saturation" min="0" max="150" step="1"></div></div><div data-page="themes" hidden id="ngp-theme-page"></div><div data-page="skins" hidden id="ngp-skin-page"></div><div data-page="controller" hidden id="ngp-controller-page"></div><div data-page="network" hidden><label>LAN relays</label><textarea id="ngp-relays" rows="4" placeholder="wss://relay.example/"></textarea><small>One WSS address per line. Leave empty for defaults.</small><button id="ngp-notices">Notices</button><div class="ngp-section-title">Client diagnostics</div><pre id="ngp-diagnostics" style="white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.55 monospace;background:var(--ngp-input,#151515);padding:10px;border:1px solid var(--ngp-line,#555)" aria-live="off"></pre><button id="ngp-refresh-diagnostics">Refresh</button><button id="ngp-copy-diagnostics">Copy diagnostics</button><small>No usernames, server addresses or authentication tokens are included.</small></div><div class="ngp-footer"><div class="ngp-save-row" id="ngp-save-row"><button id="ngp-apply">Save &amp; restart</button><button id="ngp-discard">Discard</button><button id="ngp-reset-graphics">Defaults</button></div><small id="ngp-msg" role="status"></small></div>';
 p.setAttribute('role','dialog');
 p.setAttribute('aria-labelledby','ngp-settings-heading');
 (window.NGP_MENU_DOCK?.()||document.body).append(b);
 (window.NGP_UI_ROOT?.()||document.body).append(p);const $=id=>document.getElementById(id);
 const sliders=['scale','strength','bloom','sharp','saturation'];
 function loadFields(values,network=true){
  for(const k of ['quality','shader','fps'])$('ngp-'+k).value=String(values[k]);
  $('ngp-shader-quality').value=values.shaderQuality;
  if(network)$('ngp-relays').value=values.relays.join('\n');
  for(const k of sliders)$('ngp-'+k).value=Math.round(values[k]*100);
 }
 function staged(){
  const raw=$('ngp-relays').value.split(/\n/).filter(x=>x.trim());
  if(raw.length>12)throw Error('Maximum 12 relays.');
  const next={...cfg,quality:$('ngp-quality').value,shader:$('ngp-shader').value,shaderQuality:$('ngp-shader-quality').value,fps:$('ngp-fps').value,relays:[...new Set(raw.map(normalize))]};
  for(const k of sliders)next[k]=Number($('ngp-'+k).value)/100;
  return next;
 }
 function sameSettings(next){
  return JSON.stringify(next)===JSON.stringify({...cfg,fps:String(cfg.fps)});
 }
 function pendingChanges(){
  let dirty=true;
  try{dirty=!sameSettings(staged())}catch{}
  $('ngp-apply').disabled=!dirty;
  $('ngp-discard').disabled=!dirty;
  $('ngp-settings-summary').textContent=(location.pathname.includes('/WASM/')?'WASM GC':'JavaScript')+' · '+(dirty?'Unsaved settings':'Settings saved');
  return dirty;
 }
 loadFields(cfg);
 for(const k of sliders)$('ngp-'+k).oninput=desc;
 function desc(){const q=$('ngp-quality').value,isLow=q==='potato'||q==='ultra';$('ngp-desc').textContent={native:'Use your own Minecraft video settings and native resolution.',balanced:'8 chunks, fast graphics, reduced particles and a capped frame rate.',potato:'4 chunks, fast graphics, minimal particles, no clouds, shadows or mipmaps. Lower internal resolution.',ultra:'2 chunks, lowest graphics settings and reduced rendering resolution. For very slow devices.'}[q];$('ngp-low').hidden=!isLow;$('ngp-cap').hidden=q==='native';$('ngp-shader').disabled=isLow;if(isLow)$('ngp-shader').value='off';$('ngp-shader-options').hidden=['off','world'].includes($('ngp-shader').value);$('ngp-shader-msg').textContent=isLow?'Shaders are disabled with Potato presets.':$('ngp-shader').value==='world'?'Native directional sunlight and sky fill, with block-light preservation. WebGL 2 only. No cast shadows, water reflections or Iris packs.': 'Screen-space bloom, color grading, sharpening and vignette. No dynamic shadows.';for(const k of ['scale','strength','bloom','sharp','saturation'])$('ngp-'+k+'-label').textContent=$('ngp-'+k).value+'%';const scale=q==='ultra'?Math.min(.72,Number($('ngp-scale').value)/100):Number($('ngp-scale').value)/100;const ratio=isLow?Math.max(Math.min(nativeRatio,Math.max(480/Math.max(1,innerWidth),320/Math.max(1,innerHeight))),Math.min(nativeRatio,1)*scale):nativeRatio;$('ngp-pixels').textContent='Estimated framebuffer: '+Math.round(innerWidth*ratio)+' × '+Math.round(innerHeight*ratio)+' · Restart to apply.';pendingChanges()}
 $('ngp-quality').onchange=desc;$('ngp-shader').onchange=desc;for(const id of ['ngp-fps','ngp-shader-quality','ngp-relays'])$(id).oninput=pendingChanges;desc();
 let lastTab='home';
 for(const tab of p.querySelectorAll('[data-tab]'))tab.onclick=()=>{
  lastTab=tab.dataset.tab;
  for(const option of p.querySelectorAll('[data-tab]'))option.setAttribute('aria-pressed',String(option===tab));
  for(const page of p.querySelectorAll('[data-page]'))page.hidden=page.dataset.page!==lastTab;
  $('ngp-save-row').hidden=!['performance','shaders','network'].includes(lastTab)&&!pendingChanges();pendingChanges();
 };
 p.querySelector('[data-tab]').click();
 window.NGP_THEMES?.mount($('ngp-theme-page'));window.NGP_SKIN_TOOLS?.mount($('ngp-skin-page'));window.NGP_CONTROLLER?.mount($('ngp-controller-page'));
 function close(restoreFocus=false){
  if(p.hidden)return;
  p.hidden=true;
  if(p.contains(document.activeElement))document.activeElement.blur();
  sync();
  if(restoreFocus&&!b.hidden)b.focus({preventScroll:true});
  document.dispatchEvent(new Event('ngp-panel-change'));
 }
 function open(page=lastTab){
  if(!window.NGP_MENU_AVAILABLE())return false;
  window.NGP_KEYBOARD?.close();
  window.NGP_CLOSE_MUSIC?.();
  window.NGP_CLOSE_FRIENDS?.();
  p.hidden=false;
  $('ngp-open-worlds').hidden=!window.NGP_SHARED_WORLDS;
  $('ngp-msg').textContent=failed;
  refreshDiagnostics();
  const tab=[...p.querySelectorAll('[data-tab]')].find(t=>t.dataset.tab===page);
  if(tab)tab.click();
  document.dispatchEvent(new Event('ngp-panel-change'));
  desc();
  tab?.focus({preventScroll:true});
  return true;
 }
 b.onclick=()=>p.hidden?open():close(true);b.addEventListener('mousedown',e=>e.stopPropagation());b.addEventListener('mouseup',e=>e.stopPropagation());$('ngp-top-close').onclick=()=>close(true);$('ngp-fullscreen').onclick=async()=>{try{await window.NGP_FULLSCREEN()}catch(e){$('ngp-msg').textContent=e.message}};$('ngp-open-keyboard').onclick=()=>{close();window.NGP_KEYBOARD?.open()};$('ngp-open-worlds').onclick=()=>{close();window.NGP_SHARED_WORLDS?.openLAN()};$('ngp-notices').onclick=()=>window.open('../../../THIRD-PARTY-NOTICES.txt','_blank','noopener');
 function refreshDiagnostics(){const c=document.querySelector('#game_frame canvas:not([data-ngp-shader])'),engine=location.pathname.includes('/WASM/')?'WASM GC':'JavaScript';$('ngp-diagnostics').textContent=['NGP Client R20 / Connect 19','Engine: '+engine,'Viewport: '+innerWidth+' × '+innerHeight,'Game framebuffer: '+(c?c.width+' × '+c.height:'not initialized'),'Graphics: '+cfg.quality,'Shader: '+cfg.shader,...(cfg.shader==='world'?['World lighting: '+(window.NGP_WORLD_LIGHTING?.reason||'Hook unavailable'),'Native fragment shaders seen: '+(window.NGP_WORLD_LIGHTING?.seen||0),'Native variants matched: '+(window.NGP_WORLD_LIGHTING?.matched||0),'Native variants linked: '+(window.NGP_WORLD_LIGHTING?.linked||0),'Native fallbacks: '+(window.NGP_WORLD_LIGHTING?.fallbacks||0)]:[]),'Native skin patch: '+(window.NGP_SKIN_PATCH_STATUS||'not available for this engine'),'Controller: '+(window.NGP_CONTROLLER?.connected?'detected':'not detected'),'Fullscreen: '+(document.fullscreenElement||document.webkitFullscreenElement?'on':'off'),'Java bridge: '+(window.NGP_JAVA_READY?'loaded':'not loaded'),'NGP Connect: '+(window.NGP_PRESENCE?.health||'not initialized'),'Browser network: '+(navigator.onLine?'online':'offline')].join('\n')}
 $('ngp-export-settings').onclick=()=>{
  const {quality,shader,shaderQuality,fps,scale,strength,bloom,sharp,saturation}=cfg;
  downloadBackup({format:'ngp-client-settings-v1',settings:{quality,shader,shaderQuality,fps,scale,strength,bloom,sharp,saturation}},'ngp-client-settings.json');
  $('ngp-msg').textContent='Graphics settings exported.';
 };
 $('ngp-import-settings').onclick=()=>$('ngp-settings-file').click();
 $('ngp-settings-file').onchange=async e=>{
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  try{
   if(file.size>20000)throw Error('Settings backup too large');
   const next=parseSettingsBackup(JSON.parse(await file.text()));
   for(const key of ['quality','shader','fps'])$('ngp-'+key).value=next[key];
   $('ngp-shader-quality').value=next.shaderQuality;
   for(const key of ['scale','strength','bloom','sharp','saturation'])$('ngp-'+key).value=Math.round(next[key]*100);
   p.querySelector('[data-tab="performance"]').click();desc();
   $('ngp-msg').textContent='Settings loaded. Review them, then Save & restart.';
  }catch(err){$('ngp-msg').textContent=err.message}
 };
 $('ngp-export-worlds').onclick=async()=>{
  const b=$('ngp-export-worlds');b.disabled=true;$('ngp-msg').textContent='Reading world storage…';
  try{$('ngp-msg').textContent=await exportWorldStorage()?'World storage snapshot exported.':'Export canceled.'}
  catch(err){$('ngp-msg').textContent=err.message}
  finally{b.disabled=false}
 };
 $('ngp-refresh-diagnostics').onclick=refreshDiagnostics;$('ngp-copy-diagnostics').onclick=async()=>{refreshDiagnostics();try{await navigator.clipboard.writeText($('ngp-diagnostics').textContent);$('ngp-msg').textContent='Diagnostics copied.'}catch(_){$('ngp-msg').textContent='Clipboard unavailable; select and copy the diagnostics manually.'}};
 $('ngp-discard').onclick=()=>{loadFields(cfg);desc();$('ngp-msg').textContent='Unsaved settings discarded.'};
 $('ngp-reset-graphics').onclick=()=>{loadFields(defaults,false);desc();$('ngp-msg').textContent='Graphics defaults staged. Save & restart to apply.'};
 $('ngp-apply').onclick=()=>{try{const next=staged();if(sameSettings(next)){$('ngp-msg').textContent='No restart needed. Your settings are already saved.';return}if(worldLoaded||active||(!exact&&grab)){$('ngp-msg').textContent='Save and quit to the title screen before restarting. Your changes will stay here.';return}if(!exact||!onTitle){$('ngp-msg').textContent='Return to the title screen before restarting.';return;}localStorage.setItem(KEY,JSON.stringify(next));cfg=next;location.reload()}catch(e){$('ngp-msg').textContent=e.message}};
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','wheel','touchstart','touchend','pointerdown','pointerup'])p.addEventListener(ev,e=>{if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();close(true)}e.stopPropagation()});
 window.addEventListener('keydown',e=>{if((e.code==='F8'||(e.altKey&&e.code==='KeyP'))&&window.NGP_MENU_AVAILABLE()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)p.hidden?open():close(true)}},true);window.NGP_CLOSE_SETTINGS=close;window.NGP_OPEN_SETTINGS=open;window.NGP_CONTROLLER_NOTICE=m=>{if(open('controller'))$('ngp-msg').textContent=m};new MutationObserver(sync).observe(document.getElementById('game_frame')||document.body,{childList:true,subtree:true});sync()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();