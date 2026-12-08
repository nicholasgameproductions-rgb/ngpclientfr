/* NGP Client R20 — shared JS/WASM music player */
(function(){
'use strict';
const tagged=new WeakSet(),routes=new WeakMap(),active=new Set();let ducked=false;
const proto=window.AudioNode?.prototype,sourceType=window.AudioBufferSourceNode,connect=proto?.connect,disconnect=proto?.disconnect;
function musicPath(path){return typeof path==='string'&&/(?:^|[/:])(?:sounds\/)?music\//i.test(path.replace(/\\/g,'/'));}
function tag(buffer,path){if(buffer&&musicPath(path))tagged.add(buffer);return buffer;}
function setDucked(value){ducked=!!value;for(const g of active){const p=g.gain,t=g.context.currentTime;try{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(ducked?0:1,t+.12)}catch(_){p.value=ducked?0:1}}}
if(proto&&sourceType&&connect&&disconnect){proto.connect=function(dest,...args){if(!(this instanceof sourceType)||!this.buffer||!tagged.has(this.buffer))return connect.call(this,dest,...args);let route=routes.get(this);if(!route){const g=this.context.createGain();g.gain.value=ducked?0:1;connect.call(this,g);route={g};routes.set(this,route);active.add(g);this.addEventListener('ended',()=>{active.delete(g);try{disconnect.call(g)}catch(_){}},{once:true})}return connect.call(route.g,dest,...args)};proto.disconnect=function(...args){const r=routes.get(this);return r?disconnect.apply(r.g,args):disconnect.apply(this,args)}}
window.NGPMusicMix={tag,setDucked,musicPath,get ducked(){return ducked},get activeMusicSources(){return active.size}};
})();
(function(){
'use strict';
const expansion=[
  {
    "id": "track-101",
    "title": "ACIDO III - Over Slowed - UdieNnx, Mc Denny",
    "file": "track-101.m4a"
  },
  {
    "id": "track-102",
    "title": "AFTERLIFE (Slowed + Reverb) - CYREX",
    "file": "track-102.m4a"
  },
  {
    "id": "track-103",
    "title": "archangel - Ultra Slowed - DJ Anemia, crier, sixnite",
    "file": "track-103.m4a"
  },
  {
    "id": "track-104",
    "title": "Call Me - Slowed - plenka",
    "file": "track-104.m4a"
  },
  {
    "id": "track-105",
    "title": "CRYSTALS - PR1SVX",
    "file": "track-105.m4a"
  },
  {
    "id": "track-106",
    "title": "CRYSTALS - Slowed - PR1SVX",
    "file": "track-106.m4a"
  },
  {
    "id": "track-107",
    "title": "EEYUH! (Super Slowed) - HR",
    "file": "track-107.m4a"
  },
  {
    "id": "track-108",
    "title": "ENTITY.096 - SLOWED - KLEAVE, SXCREDMANE",
    "file": "track-108.m4a"
  },
  {
    "id": "track-109",
    "title": "Fluxxwave - Lay with Me - Anti, Clovis Reyes",
    "file": "track-109.m4a"
  },
  {
    "id": "track-110",
    "title": "Follow Back - LXNGVX",
    "file": "track-110.m4a"
  },
  {
    "id": "track-111",
    "title": "Heartburn - Slowed + Reverb - Tenseoh",
    "file": "track-111.m4a"
  },
  {
    "id": "track-112",
    "title": "Real Phonk Anthem - Ballpoint",
    "file": "track-112.m4a"
  },
  {
    "id": "track-113",
    "title": "Imitadora - Instrumental Slowed - aurelia",
    "file": "track-113.m4a"
  },
  {
    "id": "track-114",
    "title": "INSONAMIA - Ultra Slowed - ZYZZCVNT",
    "file": "track-114.m4a"
  },
  {
    "id": "track-115",
    "title": "IT UP - xaoc",
    "file": "track-115.m4a"
  },
  {
    "id": "track-116",
    "title": "KORE - SLOWED - Zynyx, ENJI, WXCHSXN",
    "file": "track-116.m4a"
  },
  {
    "id": "track-117",
    "title": "LEGACY (slowed down) - backfromparadise, PIXY",
    "file": "track-117.m4a"
  },
  {
    "id": "track-118",
    "title": "Lunar Diamante - BXGR, TANDF",
    "file": "track-118.m4a"
  },
  {
    "id": "track-119",
    "title": "Luxxid Diamondz - Perfectly Pitched + Looped - VaporGod",
    "file": "track-119.m4a"
  },
  {
    "id": "track-120",
    "title": "Meet the Frownies x Lovely Bastards - Varea",
    "file": "track-120.m4a"
  },
  {
    "id": "track-121",
    "title": "MEMORIZING - DJ DELACROIX, OXXED, Wintherduud",
    "file": "track-121.m4a"
  },
  {
    "id": "track-122",
    "title": "MEOW BOSS - SLAVYAN13, DJ CHANSEY",
    "file": "track-122.m4a"
  },
  {
    "id": "track-123",
    "title": "MEOW BOSS - Ultra Slowed - SLAVYAN13, DJ CHANSEY",
    "file": "track-123.m4a"
  },
  {
    "id": "track-124",
    "title": "Nightcrawler - Instrumental Slowed - fam0uz",
    "file": "track-124.m4a"
  },
  {
    "id": "track-125",
    "title": "NO REPLY - NTPV, Sei Lean, GodDamn, Phonk King",
    "file": "track-125.m4a"
  },
  {
    "id": "track-126",
    "title": "noir - sho",
    "file": "track-126.m4a"
  },
  {
    "id": "track-127",
    "title": "noir - sl0wed down - sho",
    "file": "track-127.m4a"
  },
  {
    "id": "track-128",
    "title": "Poster Boy - Floxe",
    "file": "track-128.m4a"
  },
  {
    "id": "track-129",
    "title": "pyro - slowed - ZERTAL",
    "file": "track-129.m4a"
  },
  {
    "id": "track-130",
    "title": "pyro - super slowed - ZERTAL",
    "file": "track-130.m4a"
  },
  {
    "id": "track-131",
    "title": "QUANTUM - Slowed - PHNKR, dnvn, Phonk King",
    "file": "track-131.m4a"
  },
  {
    "id": "track-132",
    "title": "STRANGER (Slowed) - MXPEX",
    "file": "track-132.m4a"
  },
  {
    "id": "track-133",
    "title": "Righteous (SLOW & REVERB) - Mo Beats",
    "file": "track-133.m4a"
  },
  {
    "id": "track-134",
    "title": "S0N6F0RMYD34TH - Fatal Slowed - STAKILLAZ, DISGRACEMODE",
    "file": "track-134.m4a"
  },
  {
    "id": "track-135",
    "title": "Supernova (righteous 2) - Mo Beats",
    "file": "track-135.m4a"
  },
  {
    "id": "track-136",
    "title": "supїdo - фрози",
    "file": "track-136.m4a"
  },
  {
    "id": "track-137",
    "title": "Two Different Worlds - Sped Up - KoruSe, mzmff",
    "file": "track-137.m4a"
  },
  {
    "id": "track-138",
    "title": "Untitled #13 (Super Slowed) - glwzbll",
    "file": "track-138.m4a"
  },
  {
    "id": "track-139",
    "title": "vibe - CYREX",
    "file": "track-139.m4a"
  },
  {
    "id": "track-140",
    "title": "VISION II - Super Slowed - UdieNnx, HXVSAGE",
    "file": "track-140.m4a"
  },
  {
    "id": "track-141",
    "title": "worry - ultra slowed - LONOWN, riserayss",
    "file": "track-141.m4a"
  },
  {
    "id": "track-142",
    "title": "X-COOL! - Edit Version - tienanh109, HDN, MC K3",
    "file": "track-142.m4a"
  },
  {
    "id": "track-143",
    "title": "X-COOL! - Super Slowed - tienanh109, HDN, MC K3",
    "file": "track-143.m4a"
  },
  {
    "id": "track-144",
    "title": "Aria Math - bxkq, HARDX",
    "file": "track-144.m4a"
  }
];
const base=new URL('music/',document.currentScript?.src||document.baseURI);
const tracks=(window.NGP_MUSIC_TRACKS||[]).map(t=>({...t,collection:'original'}));
const ids=new Set(tracks.map(t=>t.id));for(const t of expansion)if(!ids.has(t.id))tracks.push({...t,src:new URL(t.file,base).href,collection:'expansion'});
const key='ngp.music.preferences.v1',mixer=window.NGPMusicMix;let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){}
let enabled=saved.enabled===true,volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.25,shuffle=saved.shuffle===true,repeat=['all','one','off'].includes(saved.repeat)?saved.repeat:'all',favorites=new Set(Array.isArray(saved.favorites)?saved.favorites:[]),index=Math.max(0,tracks.findIndex(t=>t.id===saved.track)),loaded=null,attempt=0,fade=0,pending=false,notice='',audio,ui,urls=[],history=[],bag=[],seeking=false;
function save(){try{localStorage.setItem(key,JSON.stringify({enabled,volume,shuffle,repeat,favorites:[...favorites],track:tracks[index]?.id}))}catch(_){}}
function mix(v){mixer?.setDucked(v)}
function time(t){return !Number.isFinite(t)||t<0?'0:00':Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function display(t){const n=t?.title||'No track selected',i=n.lastIndexOf(' - ');return i<0?[n,'']:[n.slice(0,i),n.slice(i+3)]}
function progress(){if(!ui)return;const d=Number.isFinite(audio.duration)?audio.duration:0;ui.elapsed.textContent=time(audio.currentTime);ui.duration.textContent=time(d);if(!seeking)ui.seek.value=d?Math.round(audio.currentTime/d*1000):0;ui.seek.disabled=!d;ui.seek.style.setProperty('--progress',`${Number(ui.seek.value)/10}%`)}
function update(){if(!ui)return;const t=tracks[index], [title,artist]=display(t);ui.title.textContent=title;ui.artist.textContent=artist;ui.toggle.checked=enabled;ui.volume.value=Math.round(volume*100);ui.voltext.textContent=Math.round(volume*100)+'%';ui.shuffle.setAttribute('aria-pressed',String(shuffle));ui.repeat.setAttribute('aria-pressed',String(repeat!=='off'));ui.repeat.textContent=repeat==='one'?'Repeat 1':repeat==='all'?'Repeat all':'Repeat off';ui.repeat.title='Repeat mode: '+repeat;ui.favorite.setAttribute('aria-pressed',String(favorites.has(t?.id)));ui.favorite.textContent=favorites.has(t?.id)?'★':'☆';ui.status.textContent=notice||(pending?'Loading…':!audio.paused?'Playing':enabled?'Paused':'Off');ui.play.textContent=!audio.paused?'Ⅱ':'▶';ui.play.setAttribute('aria-label',!audio.paused?'Pause':'Play');ui.button.textContent=enabled?'Music · On':'Music';ui.count.textContent=`${tracks.length} tracks`;ui.position.textContent=tracks.length?`${index+1} / ${tracks.length}`:'0 / 0';for(const row of ui.list.children){const i=Number(row.dataset.index);row.classList.toggle('selected',i===index);row.setAttribute('aria-current',i===index?'true':'false');row.querySelector('.star').textContent=favorites.has(tracks[i]?.id)?'★':''}progress()}
function pause(disable=false){++attempt;pending=false;cancelAnimationFrame(fade);if(disable)enabled=false;audio.pause();mix(false);notice='';save();update()}
function select(i){if(!tracks.length)return;index=(i+tracks.length)%tracks.length;const t=tracks[index];if(loaded!==t.id){++attempt;cancelAnimationFrame(fade);pending=false;audio.pause();mix(false);audio.src=t.src;loaded=t.id;}notice='';save();update()}
function fadeIn(){cancelAnimationFrame(fade);const start=performance.now();audio.volume=0;function tick(now){if(audio.paused)return;const k=Math.max(0,Math.min(1,(now-start)/180));audio.volume=volume*k;if(k<1)fade=requestAnimationFrame(tick)}fade=requestAnimationFrame(tick)}
async function play(){if(!tracks.length)return;enabled=true;select(index);const token=++attempt;pending=true;notice='';audio.volume=0;save();update();try{await audio.play();if(token!==attempt)return;pending=false;mix(true);fadeIn();update()}catch(e){if(token!==attempt)return;pending=false;mix(false);notice=e?.name==='NotAllowedError'?'Press Play to start.':'Can’t play this track.';update()}}
function replay(){if(!tracks.length)return;select(index);try{audio.currentTime=0}catch(_){}play()}
function step(delta=1,auto=false){if(!tracks.length)return;if(auto&&repeat==='one'){replay();return}let next=index+delta;if(shuffle&&tracks.length>1){if(delta<0&&history.length)next=history.pop();else if(delta>0){if(!bag.length){if(auto&&repeat==='off'&&history.length){pause();notice='End of playlist';update();return}bag=tracks.map((_,i)=>i).filter(i=>i!==index);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}history.push(index);if(history.length>tracks.length*2)history.shift();next=bag.pop()}}else if(auto&&repeat==='off'&&next>=tracks.length){pause();notice='End of playlist';update();return}select(next);if(enabled)play()}
function mount(){
 audio=new Audio();audio.preload='metadata';audio.volume=volume;audio.addEventListener('ended',()=>{if(enabled)step(1,true);else mix(false)});audio.addEventListener('pause',()=>{if(audio.paused&&!pending)mix(false);update()});audio.addEventListener('playing',update);audio.addEventListener('timeupdate',progress);audio.addEventListener('durationchange',progress);audio.addEventListener('error',()=>{if(!loaded)return;++attempt;pending=false;mix(false);notice='Track unavailable. Try another song.';update()});
 const host=document.createElement('div');host.id='ngp-music-controls';(window.NGP_UI_ROOT?.()||document.body).appendChild(host);const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{position:fixed;right:12px;bottom:12px;z-index:2147483646;font:13px/1.35 system-ui,sans-serif;color:var(--ngp-fg,#ededed);color-scheme:dark;--music-accent:var(--ngp-accent,#8ec8a3)}*{box-sizing:border-box}button,input,select{font:inherit}button{color:inherit;background:#24272a;border:1px solid #414448;border-radius:6px;cursor:pointer;padding:7px 10px}button:hover{background:#363b3f}button:focus-visible,input:focus-visible,select:focus-visible,[data-ngp-pad-focus]{outline:2px solid var(--music-accent);outline-offset:2px}[hidden]{display:none!important}#open{min-width:116px;height:31px;font:13px Arial,sans-serif;background:var(--ngp-button,#555);border:1px solid #aaa;border-bottom-color:#222;border-right-color:#222;border-radius:2px;text-shadow:1px 1px #222}#panel{width:min(435px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:var(--ngp-panel,#191b1d);border:1px solid var(--ngp-line,#46494c);border-radius:12px;box-shadow:0 12px 40px #000a;padding:16px}header,.line,.transport,.times,.top,.actions,.filters{display:flex;align-items:center;gap:8px}header{justify-content:space-between;padding-bottom:12px;border-bottom:1px solid #ffffff19}h2{font-size:17px;letter-spacing:.1px;margin:0}#count,.muted,.times{font-size:11px;color:#a5a9ad}.line{justify-content:space-between;margin:10px 0}.line input[type=range]{flex:1;min-width:0}input[type=range],input[type=checkbox]{accent-color:var(--music-accent)}.top{padding:15px 0 9px;align-items:center}.art{display:grid;place-items:center;width:56px;height:56px;border-radius:8px;background:#303b34;color:var(--music-accent);font-size:28px;flex:none}.meta{min-width:0;flex:1}#title{font-size:16px;font-weight:700;overflow-wrap:anywhere}#artist{color:#a5a9ad;font-size:12px;overflow-wrap:anywhere;margin-top:4px}#position{font-size:10px;color:#a5a9ad;margin-top:4px}#favorite{font-size:23px;line-height:1;padding:7px;background:transparent;border:0;color:var(--music-accent)}#seek{width:100%;margin:7px 0 0;cursor:pointer}.times{justify-content:space-between}.transport{justify-content:center;margin:11px 0 8px;gap:9px}.transport button{min-width:43px;min-height:38px;font-size:16px}.transport #play{min-width:62px;background:var(--music-accent);color:#111;border-color:transparent;font-size:18px;font-weight:bold}.actions{justify-content:center;margin-bottom:12px}.actions button{font-size:12px;flex:1}.actions [aria-pressed=true]{border-color:var(--music-accent);color:var(--music-accent)}#status{font-size:11px;color:#a5a9ad;margin-left:auto;overflow-wrap:anywhere}#collection,#search{background:#24272a;color:#eee;border:1px solid #414448;border-radius:6px;padding:8px;min-width:0}#search{flex:1}#collection{width:125px}.library-head{display:flex;justify-content:space-between;align-items:center;margin:14px 0 8px;font-size:12px;font-weight:600}#library{max-height:min(245px,30vh);overflow:auto;border:1px solid #ffffff15;border-radius:6px;margin-top:8px;background:#111315}#library button{display:flex;width:100%;text-align:left;gap:9px;align-items:center;border:0;border-bottom:1px solid #ffffff0a;border-radius:0;background:transparent;padding:8px}#library button:hover{background:#25292c}#library button.selected{background:#29352e;color:#fff;border-left:3px solid var(--music-accent);padding-left:5px}.num{color:#9ca3a7;font-size:10px;min-width:23px;text-align:right}.song{min-width:0;flex:1;display:block}.song b,.song small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.song b{font-size:12px;font-weight:550}.song small{font-size:10px;color:#a5a9ad;margin-top:2px}.star{color:var(--music-accent);width:12px}#import{position:absolute;width:1px;height:1px;opacity:0}#import-label{display:inline-block;color:inherit;cursor:pointer;text-decoration:underline;font-size:12px}footer{border-top:1px solid #ffffff19;margin-top:12px;padding-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px}#empty{font-size:12px;color:#aaa;text-align:center;padding:15px}.switch{font-size:12px;color:#a5a9ad}#close{padding:3px 9px;font-size:19px;line-height:1.2}@media(max-height:570px){#panel{padding:10px}.top{padding:6px 0}.art{width:40px;height:40px}#library{max-height:22vh}.line{margin:5px 0}}
 </style><button id="open" type="button" title="Music (Alt+M)">Music</button><section id="panel" hidden role="dialog" aria-label="Music"><header><div><h2>Music</h2><span id="count" class="muted"></span></div><label class="switch">Enabled <input id="enabled" type="checkbox"></label><button id="close" aria-label="Close">×</button></header><div class="top"><div class="art" aria-hidden="true">♫</div><div class="meta"><div id="title"></div><div id="artist"></div><div id="position"></div></div><button id="favorite" aria-label="Favorite track" aria-pressed="false">☆</button></div><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Seek"><div class="times"><span id="elapsed">0:00</span><span id="duration">0:00</span></div><div class="transport"><button id="prev" aria-label="Previous track" title="Previous track">|◀</button><button id="replay" aria-label="Replay current song" title="Restart current song">↺</button><button id="play" aria-label="Play">▶</button><button id="next" aria-label="Next track" title="Next track">▶|</button></div><div class="actions"><button id="shuffle" aria-pressed="false">⇄ Shuffle</button><button id="repeat" aria-pressed="true">Repeat all</button></div><label class="line">Volume<input id="volume" type="range" min="0" max="100" step="1"><span id="voltext"></span></label><div class="library-head"><span>Library</span><span id="shown" class="muted"></span></div><div class="filters"><input id="search" placeholder="Search tracks or artists" aria-label="Search songs"><select id="collection" aria-label="Music collection"><option value="all">All tracks</option><option value="expansion">New additions</option><option value="original">Original R20</option><option value="favorites">Favorites</option><option value="local">Imported</option></select></div><div id="library" aria-label="Playlist"></div><div id="empty" hidden>No matching tracks.</div><footer><label id="import-label" for="import">Import audio</label><input id="import" type="file" multiple accept="audio/*,.m4a,.mp3,.ogg,.wav,.flac,.aac"><span id="status" aria-live="polite"></span></footer></section>`;
 const $=id=>root.getElementById(id);ui={button:$('open'),panel:$('panel'),toggle:$('enabled'),volume:$('volume'),voltext:$('voltext'),shuffle:$('shuffle'),repeat:$('repeat'),favorite:$('favorite'),status:$('status'),play:$('play'),title:$('title'),artist:$('artist'),position:$('position'),seek:$('seek'),elapsed:$('elapsed'),duration:$('duration'),list:$('library'),count:$('count')};
 function filter(){const q=$('search').value.toLowerCase().trim(),group=$('collection').value;let shown=0;for(const row of ui.list.children){const t=tracks[Number(row.dataset.index)];row.hidden=!t.title.toLowerCase().includes(q)||!(group==='all'||group===t.collection||group==='favorites'&&favorites.has(t.id));if(!row.hidden)shown++}$('shown').textContent=shown+' shown';$('empty').hidden=shown!==0;ui.list.hidden=shown===0}
 function fill(){ui.list.replaceChildren(...tracks.map((t,i)=>{const b=document.createElement('button');b.type='button';b.dataset.index=i;b.title=t.title;const num=document.createElement('span');num.className='num';num.textContent=String(i+1).padStart(2,'0');const name=document.createElement('span');name.className='song';const title=document.createElement('b'),artist=document.createElement('small');[title.textContent,artist.textContent]=display(t);name.append(title,artist);const star=document.createElement('span');star.className='star';b.append(num,name,star);b.addEventListener('click',()=>{select(i);play()});return b}));filter();update()}
 function available(){return window.NGP_MENU_AVAILABLE?.()??true}function obstructed(){return !!window.NGP_SETTINGS_OPEN?.()||!!window.NGP_FRIENDS_OPEN}
 function close(){ui.panel.hidden=true;window.NGP_MUSIC_OPEN=false;ui.button.hidden=!available()||obstructed();document.dispatchEvent(new Event('ngp-panel-change'));ui.button.blur()}
 function open(){if(!available())return;window.NGP_CLOSE_SETTINGS?.();window.NGP_CLOSE_FRIENDS?.();ui.panel.hidden=false;window.NGP_MUSIC_OPEN=true;ui.button.hidden=true;document.dispatchEvent(new Event('ngp-panel-change'));ui.play.focus();const selected=ui.list.querySelector('.selected:not([hidden])');if(selected)selected.scrollIntoView({block:'nearest'})}window.NGP_CLOSE_MUSIC=close;window.NGP_OPEN_MUSIC=open;
 function togglePanel(){ui.panel.hidden?open():close()}
 ui.button.addEventListener('click',togglePanel);$('close').addEventListener('click',close);ui.toggle.addEventListener('change',()=>ui.toggle.checked?play():pause(true));ui.volume.addEventListener('input',()=>{volume=Number(ui.volume.value)/100;cancelAnimationFrame(fade);audio.volume=volume;save();update()});ui.shuffle.addEventListener('click',()=>{shuffle=!shuffle;history=[];bag=[];save();update()});ui.repeat.addEventListener('click',()=>{repeat=repeat==='all'?'one':repeat==='one'?'off':'all';save();update()});ui.favorite.addEventListener('click',()=>{const id=tracks[index]?.id;if(!id)return;favorites.has(id)?favorites.delete(id):favorites.add(id);save();filter();update()});$('prev').addEventListener('click',()=>step(-1));$('next').addEventListener('click',()=>step(1));$('replay').addEventListener('click',replay);ui.play.addEventListener('click',()=>{if(!audio.paused||pending)pause();else play()});$('search').addEventListener('input',filter);$('collection').addEventListener('change',filter);ui.seek.addEventListener('input',()=>{seeking=true;if(Number.isFinite(audio.duration))ui.elapsed.textContent=time(audio.duration*Number(ui.seek.value)/1000)});ui.seek.addEventListener('change',()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(ui.seek.value)/1000;seeking=false;progress()});
 $('import').addEventListener('change',e=>{const files=Array.from(e.target.files||[]);for(const f of files){const src=URL.createObjectURL(f);urls.push(src);tracks.push({id:'local-'+urls.length,title:f.name.replace(/\.[^.]+$/,''),src,collection:'local'})}bag=[];fill();if(files.length){$('collection').value='local';$('search').value='';filter();select(tracks.length-files.length);if(enabled)play()}e.target.value=''});
 document.addEventListener('ngp-screen-change',()=>{if(!available())close();else if(ui.panel.hidden)ui.button.hidden=obstructed()});document.addEventListener('ngp-panel-change',()=>{if(ui.panel.hidden)ui.button.hidden=!available()||obstructed()});ui.button.hidden=!available();
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','pointerdown','pointerup','touchstart','touchend','wheel','contextmenu'])root.addEventListener(ev,e=>{if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();close()}e.stopPropagation()});
 window.addEventListener('keydown',e=>{if(e.altKey&&e.code==='KeyM'&&available()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)togglePanel()}},true);
 window.addEventListener('pagehide',e=>{pause();if(!e.persisted)for(const u of urls)URL.revokeObjectURL(u)});
 fill();if(enabled){notice='Press Play to resume.';update();const resume=e=>{if(!e.isTrusted)return;window.removeEventListener('pointerdown',resume,true);window.removeEventListener('keydown',resume,true);if(enabled&&audio.paused&&!pending)play()};window.addEventListener('pointerdown',resume,true);window.addEventListener('keydown',resume,true)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
