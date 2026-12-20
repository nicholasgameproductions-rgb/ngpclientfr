/* Opt-in NGP Hub frame status; standalone clients are unaffected. */
(function(){
 'use strict';
 if(window.parent===window)return;
 const params=new URLSearchParams(location.search);
 if(params.get('embed')!=='1')return;
 const parents=['https://nicholasgp.lol','https://ngp-lol.nicholasgameproductions.workers.dev'];
 let parentOrigin=parents[0];
 if(document.referrer){
  try{parentOrigin=new URL(document.referrer).origin}catch{return}
  if(!parents.includes(parentOrigin))return;
 }
 const token=params.get('hubSession');
 if(!token||!/^[a-zA-Z0-9-]{8,80}$/.test(token))return;
 function send(state,detail){window.parent.postMessage({type:'ngp-client-status',token,state,detail:String(detail||'').slice(0,200)},parentOrigin)}
 let timer=0,last='',done=false,started=Date.now();
 function check(){
  if(done)return;
  if(Date.now()-started>180000){done=true;send('timeout','Still waiting for the game canvas');return}
  const frame=document.getElementById('game_frame');if(!frame){timer=setTimeout(check,500);return}
  const loader=document.getElementById('ngp-load'),progress=document.getElementById('ngp-progress');
  if(loader&&/^\s*Unable to start:/i.test(loader.textContent)){done=true;send('error',loader.textContent);return}
  const canvas=frame.querySelector('canvas');
  if(canvas&&canvas.width>0&&canvas.height>0&&(!loader||!loader.isConnected||loader.getClientRects().length===0)){done=true;send('ready','Game canvas initialized');return}
  const detail=progress?.textContent?.trim()||'Starting client…';if(detail!==last){last=detail;send('loading',detail)}
  timer=setTimeout(check,500);
 }
 send('loading','Client document loaded');
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check,{once:true});else check();
 addEventListener('pagehide',()=>clearTimeout(timer),{once:true});
})();
