/* NGP interface skins. Original hand-authored CSS palettes; imported images remain local. */
(function(){
'use strict';
const KEY='ngp.themes.v1', fields=['panel','button','input','line','fg','muted','accent','back'];
const palette=(name,panel,button,input,line,fg,muted,accent,back)=>({name,panel,button,input,line,fg,muted,accent,back});
const stock=[
 palette('Classic','#242424','#555555','#141414','#656565','#eeeeee','#aaaaaa','#87ba8f','#101010'),
 palette('Slate','#232a32','#303b48','#172029','#465465','#edf1f5','#a6b4c1','#85b7d8','#11181e'),
 palette('Terminal','#131b17','#20372a','#0b120e','#365242','#d4edda','#92b59e','#82d49b','#0a100c'),
 palette('Obsidian','#141414','#272727','#0b0b0b','#454545','#e8e8e8','#a5a5a5','#d2d2d2','#090909'),
 palette('Nether','#2c1c1b','#49302b','#201413','#6b4840','#f4e5df','#c4a39a','#e59370','#170c0c'),
 palette('Frost','#1b2931','#2b414e','#111e25','#476170','#e3f3fa','#a6beca','#a1d8eb','#0e1920'),
 palette('Sandstone','#302b24','#453a2e','#211d17','#675747','#f3ead8','#c2b39b','#d4b17a','#1c1812'),
 palette('Violet','#25202f','#3b3049','#17131e','#574765','#eee7f9','#bdb0ca','#c6a5e4','#15101c'),
 palette('Arcade','#242232','#343146','#151423','#56516b','#f3eefc','#b0abc5','#ee9a63','#11101b'),
 palette('Ocean','#142c2c','#254444','#0d1d1d','#426363','#e0f3f0','#a1bfba','#73c8bc','#0b1a1a'),
 palette('Midnight','#171a22','#242936','#101219','#41495b','#f0f2f6','#a4aabd','#b5c7ed','#090b10'),
 palette('Rose','#21171e','#35252e','#140d13','#59404e','#f2e7ee','#c5a5b8','#e5a7bb','#100b10')
];
let state={selected:'Classic',custom:[]};
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');if(Array.isArray(s.custom))state.custom=s.custom.map(validate).filter(Boolean).slice(0,12);if(typeof s.selected==='string')state.selected=s.selected}catch(_){}
function validate(t){if(!t||typeof t.name!=='string'||!t.name.trim()||t.name.length>40)return null;const out={name:t.name.trim()};for(const k of fields){if(!/^#[0-9a-f]{6}$/i.test(t[k]||''))return null;out[k]=t[k]}if(typeof t.image==='string'&&t.image.length<900000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(t.image))out.image=t.image;return out}
const all=()=>[...stock,...state.custom];
const current=()=>all().find(x=>x.name===state.selected)||stock[0];
function save(next){localStorage.setItem(KEY,JSON.stringify(next));state=next;apply()}
function apply(){const t=current();for(const k of fields)document.documentElement.style.setProperty('--ngp-'+k,t[k]);document.documentElement.style.setProperty('--ngp-wallpaper',t.image?'url("'+t.image+'")':'none');document.documentElement.dataset.ngpTheme=t.name;document.dispatchEvent(new Event('ngp-theme-change'))}
apply();
const css=document.createElement('style');css.textContent='#ngp-load{background-color:var(--ngp-back,#101010);background-image:linear-gradient(#0005,#000a),var(--ngp-wallpaper,none);background-size:cover;background-position:center;color:var(--ngp-fg,#eee)}#ngp-load p,#ngp-load:after{color:var(--ngp-muted,#aaa)!important}#ngp-load h1{color:var(--ngp-fg,#eee)}#ngp-theme-page .swatches{display:flex;height:24px;gap:4px;margin:8px 0}#ngp-theme-page .swatches span{flex:1;border:1px solid #8885;border-radius:2px}#ngp-theme-preview{height:80px;display:grid;place-content:center;text-align:center;border:1px solid var(--ngp-line,#666);background-color:var(--ngp-back);background-image:linear-gradient(#0004,#0008),var(--ngp-wallpaper,none);background-size:cover;background-position:center;letter-spacing:2px;font-weight:bold}#ngp-theme-page .colors{display:grid;grid-template-columns:1fr 1fr;gap:6px}#ngp-theme-page input[type=color]{padding:1px;height:30px;border:1px solid var(--ngp-line);background:transparent}';document.head.append(css);
function download(t){const blob=new Blob([JSON.stringify({format:'NGP-theme-v1',...t},null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=t.name.replace(/[^a-z0-9_-]/gi,'-')+'.ngptheme.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function imageData(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Use PNG, JPG or WebP under 12 MB.');const bitmap=await createImageBitmap(file);try{const ratio=Math.min(1,1280/bitmap.width,720/bitmap.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bitmap.width*ratio));c.height=Math.max(1,Math.round(bitmap.height*ratio));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);const data=c.toDataURL('image/jpeg',.76);if(data.length>=900000)throw Error('Image is too large after compression.');return data}finally{bitmap.close()}}
function mount(el){
 if(!el)return;
 el.innerHTML='<label>Interface theme</label><select id="ngpt-select"></select><div class="swatches" id="ngpt-swatches"></div><div id="ngp-theme-preview">NGP CLIENT / R20</div><small>Changes NGP panels and startup screens immediately. Minecraft’s native canvas menus are unchanged.</small><button id="ngpt-edit">Customize</button><button id="ngpt-export">Export</button><button id="ngpt-import">Import theme</button><input type="file" id="ngpt-file" accept=".json,.ngptheme,application/json,image/png,image/jpeg,image/webp" hidden><div id="ngpt-editor" hidden><label>Theme name</label><input id="ngpt-name" maxlength="40"><div class="colors" id="ngpt-colors"></div><button id="ngpt-save">Save custom theme</button><button id="ngpt-image">Import wallpaper</button><button id="ngpt-clear">Remove wallpaper</button><button id="ngpt-cancel">Cancel</button></div><button id="ngpt-delete" hidden>Delete custom</button><small id="ngpt-status" role="status"></small>';
 const $=id=>el.querySelector('#ngpt-'+id);let image=null,importImage=false;const msg=m=>$('status').textContent=m;
 function refresh(){const t=current();$('select').replaceChildren(...all().map(x=>{const o=document.createElement('option');o.value=x.name;o.textContent=x.name;return o}));$('select').value=t.name;$('swatches').replaceChildren(...['panel','button','accent','back'].map(k=>{const span=document.createElement('span');span.style.background=t[k];return span}));$('delete').hidden=!state.custom.some(x=>x.name===t.name)}
 function edit(t=current(),name=t.name+' custom'){image=t.image||null;$('editor').hidden=false;$('name').value=name.slice(0,40);$('colors').replaceChildren(...fields.map(k=>{const l=document.createElement('label');l.textContent=k;const input=document.createElement('input');input.type='color';input.dataset.color=k;input.value=t[k];l.append(input);return l}))}
 function storeTheme(t){if(stock.some(x=>x.name.toLowerCase()===t.name.toLowerCase()))throw Error('Choose a different custom name.');const custom=state.custom.filter(x=>x.name.toLowerCase()!==t.name.toLowerCase());if(custom.length>=12)throw Error('Maximum 12 imported themes.');save({selected:t.name,custom:[...custom,t]});refresh();$('editor').hidden=true;msg('Theme applied.')}
 $('select').onchange=()=>{try{save({...state,selected:$('select').value});refresh()}catch(e){msg(e.message)}};
 $('edit').onclick=()=>edit(current(),state.custom.some(x=>x.name===current().name)?current().name:current().name+' custom');
 $('export').onclick=()=>download(current());$('import').onclick=()=>{importImage=false;$('file').click()};$('image').onclick=()=>{importImage=true;$('file').click()};$('clear').onclick=()=>{image=null;msg('Wallpaper removed from draft.')};$('cancel').onclick=()=>{$('editor').hidden=true};
 $('file').onchange=async()=>{try{const f=$('file').files[0];if(!f)return;if(f.type.startsWith('image/')){const data=await imageData(f);if(importImage&&!$('editor').hidden){image=data;msg('Wallpaper imported. Save the theme.')}else{edit(current(),f.name.replace(/\.[^.]+$/,'').slice(0,40));image=data;msg('Wallpaper imported. Save the theme.')}}else{if(importImage)throw Error('Select a raster image.');if(f.size>950000)throw Error('Theme file too large.');const raw=JSON.parse(await f.text());const t=validate(raw);if(!t)throw Error('Invalid NGP theme file.');storeTheme(t)}}catch(e){msg(e.message)}finally{$('file').value=''}};
 $('save').onclick=()=>{try{const t={name:$('name').value.trim()};for(const input of $('colors').querySelectorAll('input'))t[input.dataset.color]=input.value;if(image)t.image=image;const v=validate(t);if(!v)throw Error('Invalid theme name or colors.');storeTheme(v)}catch(e){msg(e.message)}};
 $('delete').onclick=()=>{try{if(confirm('Delete '+current().name+'?')){save({selected:'Classic',custom:state.custom.filter(x=>x.name!==state.selected)});refresh()}}catch(e){msg(e.message)}};
 refresh();
}
window.NGP_THEMES={mount,apply};
})();