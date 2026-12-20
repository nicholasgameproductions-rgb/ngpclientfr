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
  },
  {
    "id": "track-145",
    "title": "i love u. - slowed + reverb - wiv",
    "file": "track-145.ogg"
  }
];
const base=new URL('music/',document.currentScript?.src||document.baseURI);
const tracks=(window.NGP_MUSIC_TRACKS||[]).map(t=>({...t,collection:'original'}));
const ids=new Set(tracks.map(t=>t.id));for(const t of expansion)if(!ids.has(t.id))tracks.push({...t,src:new URL(t.file,base).href,collection:'expansion'});
const key='ngp.music.preferences.v1',mixer=window.NGPMusicMix;let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){}
let enabled=saved.enabled===true,volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.25,shuffle=true,repeat=['all','one','off'].includes(saved.repeat)?saved.repeat:'all',favorites=new Set(Array.isArray(saved.favorites)?saved.favorites:[]),index=Math.floor(Math.random()*tracks.length),loaded=null,attempt=0,fade=0,pending=false,notice='',audio,ui,urls=[],history=[],bag=[],seeking=false;
// Shuffle a bag, not a random index every time. Nobody wants the same damn song five times.
function refill(){bag=tracks.map((_,i)=>i).filter(i=>i!==index);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}
refill();
function save(){try{localStorage.setItem(key,JSON.stringify({enabled,volume,shuffle,repeat,favorites:[...favorites],track:tracks[index]?.id}))}catch(_){}}
function mix(v){mixer?.setDucked(v)}
function time(t){return !Number.isFinite(t)||t<0?'0:00':Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function display(t){const n=t?.title||'No track selected',i=n.lastIndexOf(' - ');return i<0?[n,'']:[n.slice(0,i),n.slice(i+3)]}
function progress(){if(!ui)return;const d=Number.isFinite(audio.duration)?audio.duration:0;ui.elapsed.textContent=time(audio.currentTime);ui.duration.textContent=time(d);if(!seeking)ui.seek.value=d?Math.round(audio.currentTime/d*1000):0;ui.seek.disabled=!d}
function upcomingTracks(limit=5){return repeat==='one'?[index]:bag.slice(-limit).reverse()}
function updateQueue(){if(!ui?.queue)return;const rows=upcomingTracks();ui.queue.replaceChildren();if(!rows.length){const p=document.createElement('small');p.textContent=repeat==='off'?'End of playlist':'A new shuffle starts after this track.';ui.queue.append(p);return}for(const i of rows){const row=document.createElement('div');row.className='queueRow';row.textContent=display(tracks[i]).filter(Boolean).join(' — ');ui.queue.append(row)}}
function updateMediaSession(){if(!navigator.mediaSession)return;try{const [title,artist]=display(tracks[index]);if(typeof MediaMetadata==='function')navigator.mediaSession.metadata=new MediaMetadata({title,artist,album:'NGP Client'});navigator.mediaSession.playbackState=audio.paused?'paused':'playing'}catch{}}
function update(){if(!ui)return;const t=tracks[index], [title,artist]=display(t);ui.title.textContent=title;ui.artist.textContent=artist;ui.toggle.checked=enabled;ui.volume.value=Math.round(volume*100);ui.voltext.textContent=Math.round(volume*100)+'%';ui.shuffle.textContent='Reshuffle';ui.repeat.textContent=repeat==='one'?'Repeat 1':repeat==='all'?'Repeat all':'Repeat off';ui.repeat.title='Repeat mode: '+repeat;ui.favorite.setAttribute('aria-pressed',String(favorites.has(t?.id)));ui.favorite.textContent=favorites.has(t?.id)?'★':'☆';ui.status.textContent=notice||(pending?'Loading…':'');ui.play.textContent=pending?'Cancel':!audio.paused?'Pause':'Play';ui.play.setAttribute('aria-label',pending?'Cancel loading':!audio.paused?'Pause':'Play');for(const row of ui.list.children){const i=Number(row.dataset.index);row.classList.toggle('selected',i===index);row.setAttribute('aria-current',i===index?'true':'false');row.querySelector('.star').textContent=favorites.has(tracks[i]?.id)?'★':''}updateQueue();updateMediaSession();progress()}
function pause(disable=false){++attempt;pending=false;cancelAnimationFrame(fade);if(disable)enabled=false;audio.pause();mix(false);notice='';save();update()}
function select(i, continuePlayback=false){
 if(!tracks.length)return;
 index=(i+tracks.length)%tracks.length;
 bag=bag.filter(n=>n!==index);
 const track=tracks[index];
 if(loaded!==track.id||audio.error){
  ++attempt;
  cancelAnimationFrame(fade);
  // Changing src pauses the audio. Don't let Minecraft's soundtrack sneak back in between songs.
  pending=continuePlayback;
  if(continuePlayback)mix(true);
  audio.pause();
  if(!pending)mix(false);
  audio.src=track.src;
  loaded=track.id;
 }
 notice='';
 save();
 update();
}
function fadeIn(){cancelAnimationFrame(fade);const start=performance.now();audio.volume=0;function tick(now){if(audio.paused)return;const k=Math.max(0,Math.min(1,(now-start)/180));audio.volume=volume*k;if(k<1)fade=requestAnimationFrame(tick)}fade=requestAnimationFrame(tick)}
async function play(){if(!tracks.length)return;enabled=true;select(index,true);const token=++attempt;pending=true;notice='';audio.volume=0;save();update();try{await audio.play();if(token!==attempt)return;pending=false;mix(true);fadeIn();update()}catch(e){if(token!==attempt)return;pending=false;mix(false);notice=e?.name==='NotAllowedError'?'Press Play to start.':'Can’t play this track.';update()}}
function replay(){if(!tracks.length)return;const resume=pending||!audio.paused;select(index,resume);try{audio.currentTime=0}catch(_){}if(resume)play();else progress()}
function step(delta=1,auto=false){
 if(!tracks.length)return;
 if(auto&&repeat==='one'){try{audio.currentTime=0}catch(_){}play();return}
 let next=index;
 if(delta<0){if(audio.currentTime>3){audio.currentTime=0;progress();return}if(history.length){next=history.pop();if(next!==index&&!bag.includes(index))bag.push(index)}}
 else{
  if(!bag.length){
   if(auto&&repeat==='off'){pause();notice='End of playlist';update();return}
   refill();
  }
  next=bag.pop()??index;
  if(next!==index){history.push(index);if(history.length>tracks.length*2)history.shift()}
 }
 const resume=auto||pending||!audio.paused;
 select(next,resume);
 if(resume)play();
}
function mount(){
 audio=new Audio();audio.preload='metadata';audio.volume=volume;audio.addEventListener('ended',()=>{if(enabled)step(1,true);else mix(false)});audio.addEventListener('pause',()=>{if(audio.paused&&!pending&&!(enabled&&audio.ended))mix(false);update()});audio.addEventListener('playing',update);audio.addEventListener('timeupdate',progress);audio.addEventListener('durationchange',progress);audio.addEventListener('error',()=>{if(!loaded||!audio.error)return;++attempt;pending=false;mix(false);notice='Track unavailable. Try another song.';update()});
 const host=document.createElement('div');host.id='ngp-music-controls';(window.NGP_MENU_DOCK?.()||document.body).append(host);const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host {
   position:fixed; right:12px; bottom:12px; z-index:2147483646;
   font:13px/1.35 Arial,sans-serif; color:var(--ngp-fg,#eee); color-scheme:dark;
   --music-line:var(--ngp-line,#444); --music-muted:var(--ngp-muted,#aaa);
   --music-accent:var(--ngp-accent,#ddd);
 }
 * {box-sizing:border-box}
 [hidden] {display:none!important}
 button,input,select {font:inherit}
 button,select,#search {
   color:inherit; border:1px solid var(--music-line); border-radius:5px;
   background:var(--ngp-button,#333); padding:5px 8px;
 }
 button,select,input[type=range],input[type=checkbox] {cursor:pointer}
 button:hover {background:var(--ngp-hover,#494949)}
 :focus-visible,[data-ngp-pad-focus] {outline:2px solid var(--music-accent); outline-offset:-2px}
 #open {
   width:116px; height:31px; background:var(--ngp-button,#555);
   border-color:var(--music-line) #222 #222 var(--music-line); text-shadow:1px 1px #222;
 }
 #panel {
   position:fixed; right:var(--ngp-menu-right,12px); bottom:var(--ngp-panel-bottom,64px);
   display:flex; flex-direction:column; gap:8px; width:min(420px,calc(100vw - 24px));
   max-height:calc(100dvh - var(--ngp-panel-bottom,64px) - 12px);
   overflow:auto; overscroll-behavior:contain; padding:16px; border:1px solid var(--music-line); border-radius:10px;
   background:var(--ngp-panel,#1c1c1c); box-shadow:0 4px 16px #000a;
 }
 header,.top,.timeline,.transport,.options,.filters,footer,.volume {
   display:flex; align-items:center; gap:6px;
 }
 header {padding-bottom:7px; border-bottom:1px solid var(--music-line)}
 h2 {font-size:15px; font-weight:600; margin:0 auto 0 0}
 .switch {display:flex; align-items:center; gap:4px; white-space:nowrap}
 .switch input {margin:0}
 #close {min-width:28px; padding:3px 6px}
 .meta {min-width:0; flex:1}
 #title {font-size:16px; font-weight:650; letter-spacing:-.02em; overflow-wrap:anywhere}
 #artist {color:var(--music-muted); overflow-wrap:anywhere}
 #artist:empty,#status:empty {display:none}
 #favorite {font-size:17px; min-width:30px; padding:2px 5px}
 input[type=range],input[type=checkbox] {accent-color:var(--music-accent)}
 .timeline {font-size:11px; color:var(--music-muted); font-variant-numeric:tabular-nums}
 .timeline span {min-width:28px}
 #duration {text-align:right}
 .timeline input,.volume input {flex:1; min-width:0; margin:0}
 .transport button {min-height:36px; white-space:nowrap}
 #play {background:var(--music-accent);color:#161616;border-color:transparent;font-weight:650}
 @media(max-width:420px){.transport,.options,.filters{flex-wrap:wrap}#panel{padding:12px}#search{min-width:0;max-width:100%}}
 #play {flex:1}
 .library-head {display:flex; align-items:center; justify-content:space-between; gap:8px}
 .library-head h3 {margin:0; font-size:13px}
 #track-count {color:var(--music-muted); font-weight:normal; margin-left:5px}
 #current {border:0; background:transparent; text-decoration:underline; padding:4px}
 #current:hover {color:var(--music-accent)}
 @media(max-width:360px){.filters{flex-wrap:wrap}#search{min-width:145px}}
 #play {background:var(--music-accent); color:#141414; border-color:transparent; font-weight:bold}
 .options {flex-wrap:wrap; padding-bottom:8px; border-bottom:1px solid var(--music-line)}
 .options button {font-size:12px; white-space:nowrap}
 #shuffle[aria-pressed=true],#favorite[aria-pressed=true] {color:var(--music-accent); border-color:var(--music-accent)}
 .volume {flex:1 1 125px; font-size:12px}
 #voltext {min-width:29px; text-align:right; font-variant-numeric:tabular-nums}
 #search,#collection,#library {background:var(--ngp-input,#141414)}
 #search {flex:1; min-width:0}
 #collection {max-width:44%}
 #queue {display:grid;gap:4px;padding:6px 0;color:var(--music-muted)} .queueRow {font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.up-next{border-bottom:1px solid var(--music-line);padding:4px 0 7px}.up-next summary{cursor:pointer;color:var(--music-accent)}
 #library {min-height:65px; max-height:min(240px,43dvh); overflow:auto; border:1px solid var(--music-line)}
 #library button {
   display:flex; align-items:center; width:100%; gap:7px; text-align:left;
   border:0; border-bottom:1px solid var(--music-line); border-radius:0;
   background:transparent; padding:5px 7px;
 }
 #library button:last-child {border-bottom:0}
 #library button:hover {background:var(--ngp-button,#333)}
 #library button.selected {background:var(--ngp-button,#333); box-shadow:inset 2px 0 var(--music-accent)}
 .song {min-width:0; flex:1}
 .song b,.song small {display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}
 .song b {font-size:12px; font-weight:600}
 .song small,#status,#empty {font-size:11px; color:var(--music-muted)}
 .song small:empty,.star:empty {display:none}
 .star {color:var(--music-accent)}
 footer {justify-content:space-between}
 #import {position:absolute; width:1px; height:1px; opacity:0}
 #import-label {cursor:pointer; text-decoration:underline; font-size:12px}
 #import:focus-visible + #import-label {outline:2px solid var(--music-accent)}
 #status {text-align:right}
 </style>
 <button id="open" part="menu-button" type="button" aria-controls="panel" title="Music (Alt+M)">Music</button>
 <section id="panel" hidden role="dialog" aria-label="Music">
   <header>
     <h2>Music</h2>
     <label class="switch"><input id="enabled" type="checkbox"> Autoplay</label>
     <button id="close" aria-label="Close music">Close</button>
   </header>
   <div class="top">
     <div class="meta"><div id="title"></div><div id="artist"></div></div>
     <button id="favorite" aria-label="Favorite track" title="Favorite track" aria-pressed="false">☆</button>
   </div>
   <div class="timeline">
     <span id="elapsed">0:00</span>
     <input id="seek" type="range" min="0" max="1000" value="0" aria-label="Seek">
     <span id="duration">0:00</span>
   </div>
   <div class="transport">
     <button id="prev" aria-label="Previous track">Back</button>
     <button id="play">Play</button>
     <button id="next" aria-label="Next track">Next</button>
     <button id="replay" title="Restart current song">Replay</button>
   </div>
   <div class="options">
     <button id="shuffle" title="Refresh shuffled order" aria-label="Refresh shuffled order">Reshuffle</button>
     <button id="repeat">Repeat all</button>
     <label class="volume">Volume<input id="volume" type="range" min="0" max="100" step="1"><span id="voltext"></span></label>
   </div>
   <details class="up-next"><summary>Up next</summary><div id="queue" aria-label="Upcoming tracks"></div></details><div class="library-head">
     <h3>Playlist <span id="track-count"></span></h3>
     <button id="current" type="button">Show current song</button>
   </div>
   <div class="filters">
     <input id="search" placeholder="Find a song" aria-label="Search tracks or artists">
     <select id="collection" aria-label="Music collection">
       <option value="all">All tracks</option><option value="expansion">Added tracks</option>
       <option value="original">Original tracks</option><option value="favorites">Favorites</option>
       <option value="local">Imported</option>
     </select>
   </div>
   <div id="library" aria-label="Playlist"></div>
   <div id="empty" hidden>No matching tracks.</div>
   <footer>
     <div><input id="import" type="file" multiple accept="audio/*,.m4a,.mp3,.ogg,.wav,.flac,.aac"><label id="import-label" for="import" title="Imported files are available until you reload">Add audio files</label></div>
     <span id="status" aria-live="polite"></span>
   </footer>
 </section>`;
 const $=id=>root.getElementById(id);ui={button:$('open'),panel:$('panel'),toggle:$('enabled'),volume:$('volume'),voltext:$('voltext'),shuffle:$('shuffle'),repeat:$('repeat'),favorite:$('favorite'),status:$('status'),play:$('play'),title:$('title'),artist:$('artist'),seek:$('seek'),elapsed:$('elapsed'),duration:$('duration'),list:$('library'),queue:$('queue')};
 function filter(){const words=$('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean),group=$('collection').value;let shown=0;for(const row of ui.list.children){const t=tracks[Number(row.dataset.index)];row.hidden=!words.every(word=>t.title.toLowerCase().includes(word))||!(group==='all'||group===t.collection||group==='favorites'&&favorites.has(t.id));if(!row.hidden)shown++}$('track-count').textContent=shown===tracks.length?String(shown):shown+' / '+tracks.length;$('empty').hidden=shown!==0;ui.list.hidden=shown===0}
 function fill(){ui.list.replaceChildren(...tracks.map((t,i)=>{const b=document.createElement('button');b.type='button';b.dataset.index=i;b.title=t.title;const name=document.createElement('span');name.className='song';const title=document.createElement('b'),artist=document.createElement('small');[title.textContent,artist.textContent]=display(t);name.append(title,artist);const star=document.createElement('span');star.className='star';b.append(name,star);b.addEventListener('click',()=>{if(i!==index){history.push(index);if(history.length>tracks.length*2)history.shift()}select(i,true);play()});return b}));filter();update()}
 function available(){return window.NGP_MENU_AVAILABLE?.()??true}
 function sync(){
  if(!available()&&!ui.panel.hidden)close();
  ui.button.hidden=!available()||!!window.NGP_KEYBOARD?.visible;
  ui.button.setAttribute('aria-expanded',String(!ui.panel.hidden));
  ui.button.part.toggle('active',!ui.panel.hidden);
 }
 function close(restoreFocus=false){
  if(ui.panel.hidden)return;
  ui.panel.hidden=true;
  window.NGP_MUSIC_OPEN=false;
  seeking=false;
  sync();
  if(restoreFocus&&!ui.button.hidden)ui.button.focus({preventScroll:true});
  document.dispatchEvent(new Event('ngp-panel-change'));
 }
 function open(){
  if(!available())return;
  window.NGP_CLOSE_SETTINGS?.();
  window.NGP_CLOSE_FRIENDS?.();
  ui.panel.hidden=false;
  window.NGP_MUSIC_OPEN=true;
  document.dispatchEvent(new Event('ngp-panel-change'));
  ui.play.focus({preventScroll:true});
  ui.list.querySelector('.selected:not([hidden])')?.scrollIntoView({block:'nearest'});
 }
 function showCurrent(){
  let row=ui.list.querySelector('.selected:not([hidden])');
  if(!row){
   $('search').value='';
   $('collection').value='all';
   filter();
   row=ui.list.querySelector('.selected');
  }
  row?.scrollIntoView({block:'nearest'});
  row?.focus({preventScroll:true});
 }
 $('current').addEventListener('click',showCurrent);
 window.NGP_CLOSE_MUSIC=close;
 window.NGP_OPEN_MUSIC=open;
 if(navigator.mediaSession){for(const [action,fn] of [['play',()=>{if(enabled)play()}],['pause',()=>pause()],['previoustrack',()=>step(-1)],['nexttrack',()=>step(1)],['seekto',e=>{if(Number.isFinite(audio.duration)&&Number.isFinite(e.seekTime))audio.currentTime=Math.max(0,Math.min(audio.duration,e.seekTime))}]])try{navigator.mediaSession.setActionHandler(action,fn)}catch{}}
 function togglePanel(){ui.panel.hidden?open():close(true)}
 ui.button.addEventListener('click',togglePanel);$('close').addEventListener('click',()=>close(true));ui.toggle.addEventListener('change',()=>ui.toggle.checked?play():pause(true));ui.volume.addEventListener('input',()=>{volume=Number(ui.volume.value)/100;cancelAnimationFrame(fade);audio.volume=volume;save();update()});ui.shuffle.addEventListener('click',()=>{refill();notice='Shuffle refreshed.';save();update()});ui.repeat.addEventListener('click',()=>{repeat=repeat==='all'?'one':repeat==='one'?'off':'all';save();update()});ui.favorite.addEventListener('click',()=>{const id=tracks[index]?.id;if(!id)return;favorites.has(id)?favorites.delete(id):favorites.add(id);save();filter();update()});$('prev').addEventListener('click',()=>step(-1));$('next').addEventListener('click',()=>step(1));$('replay').addEventListener('click',replay);ui.play.addEventListener('click',()=>{if(!audio.paused||pending)pause();else play()});$('search').addEventListener('input',filter);$('collection').addEventListener('change',filter);ui.seek.addEventListener('input',()=>{seeking=true;if(Number.isFinite(audio.duration))ui.elapsed.textContent=time(audio.duration*Number(ui.seek.value)/1000)});ui.seek.addEventListener('change',()=>{if(Number.isFinite(audio.duration))try{audio.currentTime=audio.duration*Number(ui.seek.value)/1000}catch{}seeking=false;progress()});
 $('import').addEventListener('change',e=>{const files=Array.from(e.target.files||[]);for(const f of files){const src=URL.createObjectURL(f);urls.push(src);tracks.push({id:'local-'+urls.length,title:f.name.replace(/\.[^.]+$/,''),src,collection:'local'})}refill();fill();if(files.length){$('collection').value='local';$('search').value='';filter();const resume=pending||!audio.paused;select(tracks.length-files.length,resume);if(resume)play()}e.target.value=''});
 document.addEventListener('ngp-screen-change',sync);
 document.addEventListener('ngp-panel-change',sync);
 sync();
 for(const ev of ['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','pointerdown','pointerup','touchstart','touchend','wheel','contextmenu'])root.addEventListener(ev,e=>{if(ev==='keydown'&&e.key==='Escape'){e.preventDefault();close(true)}e.stopPropagation()});
 window.addEventListener('keydown',e=>{if(e.altKey&&e.code==='KeyM'&&available()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)togglePanel()}},true);
 window.addEventListener('pagehide',e=>{pause();if(!e.persisted)for(const u of urls)URL.revokeObjectURL(u)});
 window.addEventListener('pageshow',e=>{if(e.persisted&&enabled){notice='Press Play to resume.';update()}});
 fill();if(enabled){notice='Press Play to resume.';update();const resume=e=>{if(!e.isTrusted)return;window.removeEventListener('pointerdown',resume,true);window.removeEventListener('keydown',resume,true);if(enabled&&audio.paused&&!pending)play()};window.addEventListener('pointerdown',resume,true);window.addEventListener('keydown',resume,true)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
