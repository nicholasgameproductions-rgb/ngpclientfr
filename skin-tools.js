/* Local PNG repair. No network uploads or profile mutations. */
(function(){
'use strict';
const rects=[[0,0,32,16],[0,16,64,32],[16,48,48,64]];
const legacy=[[24,48,4,16,4,4],[28,48,8,16,4,4],[20,52,8,20,4,12],[24,52,4,20,4,12],[28,52,0,20,4,12],[32,52,12,20,4,12],[40,48,44,16,4,4],[44,48,48,16,4,4],[36,52,48,20,4,12],[40,52,44,20,4,12],[44,52,40,20,4,12],[48,52,52,20,4,12]];
function normalize(src,w,h){
 if(w!==64||![32,64].includes(h)||src.length!==w*h*4)throw Error('Use a 64×64 or 64×32 Minecraft PNG.');
 const out=new Uint8ClampedArray(16384);out.set(src);
 if(h===32)for(const [dx,dy,sx,sy,ww,hh] of legacy)for(let y=0;y<hh;y++)for(let x=0;x<ww;x++){const p=((sy+y)*64+sx+x)*4;out.set(src.subarray(p,p+4),((dy+y)*64+dx-1-x)*4)}
 let repaired=0;for(const [x1,y1,x2,y2] of rects)for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){const p=(y*64+x)*4+3;if(out[p]!==255){out[p]=255;repaired++}}
 return {pixels:out,repaired,legacy:h===32}
}
async function read(file){
 if(!file||file.size>2097152)throw Error('Select a PNG under 2 MB.');
 const a=new Uint8Array(await file.slice(0,24).arrayBuffer());
 if(a.length!==24||[137,80,78,71,13,10,26,10].some((v,i)=>a[i]!==v)||String.fromCharCode(...a.slice(12,16))!=='IHDR')throw Error('Invalid PNG file.');
 const d=new DataView(a.buffer),w=d.getUint32(16),h=d.getUint32(20);if(w!==64||![32,64].includes(h))throw Error('Skin must be 64×64 or 64×32.');
 const url=URL.createObjectURL(file);try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('PNG decode failed'));img.src=url});const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);return normalize(g.getImageData(0,0,w,h).data,w,h)}finally{URL.revokeObjectURL(url)}
}
function paint(c,skin,b,slim){
 const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;const a=slim?3:4;
 const faces=[[b?24:8,8,8,8,4,0],[b?32:20,20,8,12,4,8],[b?(slim?51:52):44,20,a,12,b?12:4-a,8],[b?(slim?43:44):36,52,a,12,b?4-a:12,8],[b?12:4,20,4,12,b?8:4,20],[b?28:20,52,4,12,b?4:8,20],[b?56:40,8,8,8,4,0],[b?32:20,36,8,12,4,8],[b?(slim?51:52):44,36,a,12,b?12:4-a,8],[b?(slim?59:60):52,52,a,12,b?4-a:12,8],[b?12:4,36,4,12,b?8:4,20],[b?12:4,52,4,12,b?4:8,20]];
 for(const [sx,sy,w,h,x,y] of faces)g.drawImage(skin,sx,sy,w,h,x*4,y*4,w*4,h*4)
}
function mount(el){
 if(!el)return;el.innerHTML='<div class="ngp-section-title">Skin repair</div><small>Repair a PNG locally. Preview both sides, then import the fixed file into the game.</small><div class="ngps-actions"><button id="ngps-pick">Open PNG</button><button id="ngps-default">NGP skin</button><input type="file" accept=".png,image/png" id="ngps-file" hidden></div><div class="ngps-preview"><figure><canvas width="64" height="128" id="ngps-front"></canvas><figcaption>Front</figcaption></figure><figure><canvas width="64" height="128" id="ngps-back"></canvas><figcaption>Back</figcaption></figure><figure><canvas width="64" height="64" id="ngps-atlas"></canvas><figcaption>Texture</figcaption></figure></div><label for="ngps-model">Arm model</label><select id="ngps-model"><option value="classic">Classic / Steve (4 px)</option><option value="slim">Slim / Alex (3 px)</option></select><button id="ngps-save" disabled>Download fixed PNG</button><small id="ngps-status" role="status">No skin selected.</small><small>Choose the matching arm model when importing. Reconnect afterward. Existing skins, capes and profiles are not modified.</small>';
 const $=id=>el.querySelector('#ngps-'+id);let skin=null,seq=0,name='skin';
 function draw(){if(skin){paint($('front'),skin,false,$('model').value==='slim');paint($('back'),skin,true,$('model').value==='slim')}}
 async function select(file){if(!file)return;const token=++seq;skin=null;$('save').disabled=true;$('status').textContent='Reading PNG…';for(const id of ['front','back','atlas']){const c=$(id);c.getContext('2d').clearRect(0,0,c.width,c.height)}try{const r=await read(file);if(token!==seq)return;name=(file.name||'skin').replace(/\.png$/i,'').replace(/[^A-Za-z0-9_-]/g,'_').slice(0,50)||'skin';skin=document.createElement('canvas');skin.width=skin.height=64;skin.getContext('2d').putImageData(new ImageData(r.pixels,64,64),0,0);$('atlas').getContext('2d').drawImage(skin,0,0);draw();$('save').disabled=false;$('status').textContent=(r.legacy?'Converted 64×32 to 64×64. ':'64×64 PNG. ')+r.repaired+' base alpha pixels repaired; outer layers preserved.'}catch(e){if(token===seq)$('status').textContent=e.message}}
 $('pick').onclick=()=>$('file').click();$('file').onchange=()=>{select($('file').files?.[0]);$('file').value=''};$('model').onchange=draw;
 $('default').onclick=async()=>{const token=++seq;$('default').disabled=true;try{const r=await fetch('ngskin.png');if(!r.ok)throw Error('Bundled skin unavailable');const b=await r.blob();if(token===seq)await select(new File([b],'ngskin.png',{type:'image/png'}))}catch(e){if(token===seq)$('status').textContent=e.message}finally{$('default').disabled=false}};
 $('save').onclick=()=>{const current=skin,filename=name+'-fixed.png';if(current)current.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)},'image/png')};
}
window.NGP_SKIN_TOOLS={normalize,mount};
})();