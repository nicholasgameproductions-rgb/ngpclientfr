/* NGP Connect — private, local friends directory. */
(function(){
'use strict';
const KEY='ngp.connect.friends.v1', DEFAULT='wss://nicholasgp.eagler.host';
let friends=[], storageError=false;
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');friends=Array.isArray(a)?a.filter(f=>f&&typeof f.name==='string'&&typeof f.server==='string').slice(0,200):[]}catch(_){friends=[];storageError=true}}
function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));friends=next;return true}catch(_){storageError=true;return false}}
function server(s){const u=new URL(s.trim());if(u.protocol!=='wss:'||u.username||u.password||u.hash||u.search)throw Error('Use a valid wss:// server address without credentials or query parameters.');return u.href}
function mount(){
 load();
 const host=document.createElement('div');host.id='ngp-friends-controls';document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style>:host{position:fixed;right:12px;bottom:82px;z-index:2147483002;color:#eee;font:13px Arial,sans-serif;color-scheme:dark}*{box-sizing:border-box}[hidden]{display:none!important}button,input{font:inherit}button{color:white;background:#414141;border:1px solid #777;padding:7px 10px;border-radius:2px;cursor:pointer}button:hover{background:#606060}button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid white;outline-offset:2px}#open{width:116px;height:31px;background:#555;border-top-color:#aaa;border-left-color:#aaa;border-bottom-color:#222;border-right-color:#222;text-shadow:1px 1px #222}#panel{width:min(370px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#202020;border:1px solid #777;padding:13px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #4b4b4b;padding-bottom:8px}h2{margin:0;font-size:15px}p,small{color:#b9b9b9;line-height:1.4}label{display:block;margin:10px 0 4px}input{background:#151515;color:#fff;border:1px solid #666;padding:8px;width:100%;border-radius:0}form{border-bottom:1px solid #444;padding-bottom:12px}form button{margin-top:9px}#list{max-height:230px;overflow:auto;margin-top:8px}.entry{display:flex;align-items:center;gap:6px;border-bottom:1px solid #414141;padding:8px 0}.identity{min-width:0;flex:1;overflow-wrap:anywhere}.identity strong{display:block;font-size:13px}.identity small{display:block;font-size:11px}.fav{color:#ffd584}.entry button{font-size:11px;padding:6px}#account{border-top:1px solid #555;margin-top:12px;padding-top:10px}a{color:#c5d7f9}#status{min-height:15px;margin:6px 0 0;font-size:12px}#empty{margin:10px 0}#cancel{margin-left:5px}</style><button id="open" type="button" title="Friends (Alt+F)" hidden>Friends</button><section id="panel" hidden aria-label="NGP Connect"><header><h2>NGP Connect / Friends</h2><button id="close" type="button">Back</button></header><p>Save your friends and their usual servers. This list stays in your browser; live presence is not connected.</p><form id="form"><label for="name">Minecraft username</label><input id="name" required maxlength="16" pattern="[A-Za-z0-9_]{1,16}" placeholder="Player name" autocomplete="off"><label for="server">Usual server</label><input id="server" required maxlength="300" placeholder="wss://server.example" autocomplete="off"><button id="add" type="submit">Add friend</button><button id="cancel" type="button" hidden>Cancel edit</button></form><label for="search">Find a friend</label><input id="search" placeholder="Search usernames" autocomplete="off"><p id="count"></p><div id="list"></div><p id="empty" hidden>No friends found.</p><p id="status" role="status"></p><div id="account"><strong>Microsoft account</strong><p>Not connected. Minecraft authentication requires an approved NGP application and compatible server bridge.</p><a href="https://help.minecraft.net/hc/en-us/articles/16254801392141" target="_blank" rel="noopener noreferrer">Authentication requirements</a></div></section>';
 const $=id=>root.getElementById(id);
 const panel=$('panel'),button=$('open'),name=$('name'),addr=$('server');let editing=null;
 addr.value=DEFAULT;
 function status(s){$('status').textContent=s}
 function reset(){editing=null;$('form').reset();addr.value=DEFAULT;$('add').textContent='Add friend';$('cancel').hidden=true}
 function draw(){
  const q=$('search').value.trim().toLowerCase(),list=$('list');
  const filtered=friends.filter(f=>f.name.toLowerCase().includes(q)).sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)||a.name.localeCompare(b.name));
  $('count').textContent=friends.length+' saved / presence unavailable';
  list.replaceChildren();$('empty').hidden=filtered.length>0;
  for(const f of filtered){
   const row=document.createElement('div');row.className='entry';
   const info=document.createElement('div');info.className='identity';
   const title=document.createElement('strong');title.textContent=f.name;
   const sub=document.createElement('small');sub.textContent=f.server===DEFAULT+'/'||f.server===DEFAULT?'NicholasSMP':f.server;
   info.append(title,sub);row.append(info);
   const make=(label,description,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.title=description;b.setAttribute('aria-label',description);b.onclick=fn;return b};
   const favorite=make(f.favorite?'★':'☆',f.favorite?'Unfavorite '+f.name:'Favorite '+f.name,()=>{if(save(friends.map(x=>x===f?{...x,favorite:!x.favorite}:x)))draw();else status('Could not save changes.')});if(f.favorite)favorite.className='fav';
   const edit=make('Edit','Edit '+f.name,()=>{editing=f.name.toLowerCase();name.value=f.name;addr.value=f.server;$('add').textContent='Save friend';$('cancel').hidden=false;name.focus()});
   const remove=make('×','Remove '+f.name,()=>{if(save(friends.filter(x=>x!==f))){if(editing===f.name.toLowerCase())reset();draw();status('Friend removed.')}else status('Could not save changes.')});
   const join=make('Join','Join '+f.name+'’s saved server',()=>{try{if(!window.NGP_MENU_AVAILABLE?.())return;const target=server(f.server);if(!window.confirm('Join the saved server for '+f.name+'? This reloads the client and may leave your current world.'))return;const u=new URL(location.href);u.searchParams.set('server',target);location.assign(u.href)}catch(e){status(e.message)}});
   row.append(favorite,edit,join,remove);list.append(row);
  }
 }
 function sync(){const available=!!window.NGP_MENU_AVAILABLE?.();if(!available){panel.hidden=true;window.NGP_FRIENDS_OPEN=false}button.hidden=!available||!panel.hidden||!!window.NGP_MUSIC_OPEN||!!window.NGP_SETTINGS_OPEN?.();}
 function close(){const was=!panel.hidden;panel.hidden=true;window.NGP_FRIENDS_OPEN=false;sync();if(was){button.blur();document.dispatchEvent(new Event('ngp-panel-change'))}}
 function open(){if(!window.NGP_MENU_AVAILABLE?.())return;window.NGP_CLOSE_SETTINGS?.();window.NGP_CLOSE_MUSIC?.();panel.hidden=false;window.NGP_FRIENDS_OPEN=true;sync();draw();document.dispatchEvent(new Event('ngp-panel-change'));name.focus()}
 window.NGP_CLOSE_FRIENDS=close;window.NGP_FRIENDS_OPEN=false;
 button.onclick=open;$('close').onclick=close;$('cancel').onclick=reset;$('search').oninput=draw;
 $('form').onsubmit=e=>{e.preventDefault();try{const n=name.value.trim();if(!/^[A-Za-z0-9_]{1,16}$/.test(n))throw Error('Enter a valid Minecraft username.');const key=n.toLowerCase(),url=server(addr.value);if(friends.some(f=>f.name.toLowerCase()===key&&f.name.toLowerCase()!==editing))throw Error('Friend already saved.');if(!editing&&friends.length>=200)throw Error('Maximum 200 friends.');const previous=friends.find(f=>f.name.toLowerCase()===editing),next=friends.filter(f=>f.name.toLowerCase()!==editing);next.push({name:n,server:url,favorite:!!previous?.favorite});if(!save(next))throw Error('Browser storage is unavailable.');reset();draw();status('Friend saved.')}catch(err){status(err.message)}};
 document.addEventListener('ngp-screen-change',()=>{if(!window.NGP_MENU_AVAILABLE?.())close();else sync()});document.addEventListener('ngp-panel-change',sync);
 window.addEventListener('storage',e=>{if(e.key===KEY){load();draw()}});
 window.addEventListener('keydown',e=>{if(e.altKey&&e.code==='KeyF'&&window.NGP_MENU_AVAILABLE?.()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)panel.hidden?open():close()}},true);
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','pointerdown','pointerup','touchstart','touchend','wheel','contextmenu'])root.addEventListener(ev,e=>{if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();close()}e.stopPropagation()});
 draw();sync();if(storageError)status('Browser storage is unavailable.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
