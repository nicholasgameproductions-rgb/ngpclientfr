/* Opt-in NGP Hub frame status; standalone clients are unaffected. */
(function(){
 'use strict';
 if(window.parent===window)return;
 const params=new URLSearchParams(location.search);
 if(params.get('embed')!=='1')return;
 const parentOrigin='https://ngp-hub.nicholasgameproductions.workers.dev';
 const token=params.get('hubSession');
 if(!token||!/^[a-zA-Z0-9-]{8,80}$/.test(token))return;
 if(document.referrer){try{if(new URL(document.referrer).origin!==parentOrigin)return}catch{return}}
 function send(state,detail){window.parent.postMessage({type:'ngp-client-status',token,state,detail:String(detail||'').slice(0,200)},parentOrigin)}
 let timer=0,last='',done=false;
 function check(){
  if(done)return;
  const frame=document.getElementById('game_frame');if(!frame)return;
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
