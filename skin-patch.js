/* R20 native JS skin fixes; guarded against other engine revisions. */
(function(){
'use strict';
function patch(source){
 if(source.length!==15957815)throw Error('Unsupported engine revision');
 function one(s,a,b){if(s.split(a).length!==2)throw Error('Skin patch anchor changed');return s.replace(a,()=>b)}
 function fn(name,edit){const a=source.indexOf('function '+name+'('),b=source.indexOf('\nfunction ',a+1);if(a<0||b<0)throw Error('Missing native profile function');source=source.slice(0,a)+edit(source.slice(a,b))+source.slice(b)}
 fn('C1C',s=>{s=one(s,'if(a.k0>(a.tL.data.length-1|0))a.k0=0;','if(a.k0<0||a.k0>(a.tL.data.length-1|0))a.k0=0;');s=one(s,'DWX(w,x,b,c,i,r,f,e)','DWX(w,x,w,x,i,r,f,e)');s=one(s,'DWX(l,m,b,c,i,f,r,s)','DWX(l,m,l,m,i,f,r,s)');s=one(s,'DWX(l,m,b,c,i,f,e,r)','DWX(l,m,l,m,i,f,e,r)');return s.replaceAll('(-2171170)',String(0xff666666|0)).replaceAll('(-15461356)',String(0xff202020|0)).replaceAll('(-14540254)',String(0xff292929|0))});
 fn('FyV',s=>one(s,'case 7:FWD();if(B()){break _;}$p=8;case 8:EeS(a);','case 7:FWD();if(B()){break _;}a.k0=0;a.Rc=0;a.sv=0;a.nF=0;a.m9=0;$p=8;case 8:EeS(a);'));
 fn('ELA',s=>{if(s.split('a.tL=g;return;').length!==3)throw Error('Skin list changed');return s.replaceAll('a.tL=g;return;','a.tL=g;if(a.k0<0||a.k0>=g.data.length){a.k0=0;a.Rc=0;}return;')});
 fn('Cxr',s=>one(s,'p=20;while(p<32){q=16;while(q<40){l[p<<8|q<<2]=(-1);q=q+1|0;}p=p+1|0;}','for(var ngpR of [[0,0,32,16],[0,16,64,32],[16,48,48,64]]){for(var ngpY=ngpR[1];ngpY<ngpR[3];ngpY++){for(var ngpX=ngpR[0];ngpX<ngpR[2];ngpX++){l[(ngpY<<8)|(ngpX<<2)]=-1;}}}'));
 // Include the title screen in the native screen-state notification.
 fn('Hac',s=>one(s,'window.NGP_SCREEN(a.I!==null,a.b6 instanceof BDi,a.b6===null);',
  'window.NGP_SCREEN(a.I!==null,a.b6 instanceof BDi,a.b6===null,a.b6 instanceof Im||a.b6 instanceof Vz);'));
 // Shared Worlds uses the native singleplayer login UI with a remote transport.
 fn('FEq',s=>one(s,'b=$z;b.bQ=0;c=a.S;g=new B0;d=5;',
  'b=$z;b.bQ=$rt_globals.NGP_SHARED_WORLDS?.canHost()?1:0;c=a.S;g=new B0;d=5;'));
 fn('GBt',s=>one(s,'case 7:b=new Fn;Bi(b,C(11207));J(b);',
  'case 7:$rt_globals.NGP_SHARED_WORLDS?.openLAN();return;'));
 fn('Dzw',s=>one(s,'b.postMessage({ch:c,dat:d});',
  'if(!window.NGP_SHARED_WORLDS?.send(b,c,d))b.postMessage({ch:c,dat:d});'));
 // A remote guest needs the IPC channel but no local world engine.
 fn('FP8',s=>one(s,'case 2:$z=C73();', 'case 2:e=$rt_globals.NGP_SHARED_WORLDS?.guestWorker();'+
  'if(e){Idz=e;F_S(e,Dm(new A4z,"onMessage"));e.ready();return;}'+
  '$z=C73();'));
 fn('GM1',s=>one(s,'case 252:b=IpJ;',
  'case 252:if(Idz?.ngpGuest){Idz.terminate();Idz=null;IpL.bdi=0;Iih=-2;IpN=1;break a;}b=IpJ;'));
 fn('Guf',s=>one(s,'case 0:e=a.f;', 'case 200:GM_(0);if(B()){break _;}return;'+
  'case 201:EAD(e,f,f,null);if(B()){break _;}return;'+
  'case 0:e=a.f;var shared=window.NGP_SHARED_WORLDS;'+
  'if(Iih===0&&Idz?.ngpGuest&&Idz.finished){Idz.terminate();Idz=null;Iih=-2;}'+
  'if(shared){shared.menu(function(){return a.f.b6===a&&(Iih===0||Iih===-2);});'+
  'if(shared.pending()){if(Iih===-2){$p=200;continue _;}'+
  'if(Iih===0){f=$rt_str(shared.take());$p=201;continue _;}}}'));
 // Saved 1.12.2 chunks use the same 16 sections as freshly generated terrain.
 fn('Gia',s=>one(s,'if(!g){h=new HH;g=4;$p=5;continue _;}h=new HH;', 'h=new HH;'));
 // The integrated server has no Minecraft client for the ViaBlocks overlay.
 fn('E0W',s=>one(s,'d=$z;d=d.I;if(d!==null)', 'd=$z;if(d===null)return null;d=d.I;if(d!==null)'));
 // A leaf tick may outlive the block. Never drop or remove its replacement.
 fn('E45',s=>one(s,'d=$z;e=0;$p=2;', 'd=$z;if(d.o!==a)return;e=0;$p=2;'));
 // Deep liquid cascades can exhaust the JS stack during generation.
 // Defer overflow to the engine's own scheduled block tick queue.
 fn('FgF',s=>{
  s=one(s,'if(a.cVI){$p=2;', 'if(a.cVI&&(a.ngpImmediateDepth||0)<16){$p=2;');
  return one(s,'case 12:f.iA(a,b,i,c);','case 12:a.ngpImmediateDepth=(a.ngpImmediateDepth||0)+1;try{f.iA(a,b,i,c);}finally{a.ngpImmediateDepth--;}');
 });
 // Report a world file write only after IndexedDB commits the transaction.
 fn('Ib1',s=>one(s,
  'var f;f=b.transaction("filesystem","readwrite").objectStore("filesystem");c=HUs($rt_ustr(c),d);f=f.put(c);c=new CdY;c.dED=e;f.addEventListener("success",c);c=new CdX;c.dPY=e;f.addEventListener("error",c);',
  'var tx=b.transaction("filesystem","readwrite");var success=new CdY;success.dED=e;tx.addEventListener("complete",success);var failure=new CdX;failure.dPY=e;tx.addEventListener("abort",failure);tx.objectStore("filesystem").put(HUs($rt_ustr(c),d));'));
 // Keep each virtual-file rename inside one IndexedDB transaction.
 fn('FjD',s=>{
  if(!s.includes('$z=HCd(e,c,d)')||!s.includes('$z=HXx(c,b)'))throw Error('Save rename anchor changed');
  return `function FjD(a,b,c){
   var thread=$rt_nativeThread(),javaThread=$rt_getThread();
   if(thread.isResuming()){
    thread.status=0;
    var result=thread.attribute;
    if(result instanceof Error)throw result;
    return result;
   }
   thread.suspend(function(){
    var finished=false;
    function finish(result){
     if(finished)return;
     finished=true;
     thread.attribute=result;
     $rt_setThread(javaThread);
     thread.resume();
    }
    var from=$rt_ustr(b),to=$rt_ustr(c),found=false;
    try{
     var tx=a.a48.transaction("filesystem","readwrite");
     tx.addEventListener("complete",function(){finish(found?1:0);});
     tx.addEventListener("abort",function(){finish(0);});
     var store=tx.objectStore("filesystem"),request=store.get(BLJ(from));
     request.addEventListener("success",function(){
      if(!request.result)return;
      found=true;
      if(from===to)return;
      try{
       store.put(HUs(to,request.result.data));
       store.delete(BLJ(from));
      }catch(error){tx.abort();}
     });
    }catch(error){finish(0);}
   });
   return 0;
  }`;
 });
 return source;
}
function load(url){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=url;el.onload=resolve;el.onerror=()=>{el.remove();reject(Error('Engine script failed to load'))};document.head.append(el)})}
window.NGP_PATCH_SKIN_SOURCE=patch;
window.NGP_LOAD_JS_ENGINE=async function(url){
 // Keep the original URL available if the patched engine cannot load.
 const engineURL=new URL(url,document.baseURI).href;
 window.eaglercraftXClientScriptURL=engineURL;
 let blob=null;window.NGP_SKIN_PATCH_STATUS='checking';
 try{const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),45000);let original;
 try{const res=await fetch(engineURL,{signal:ctl.signal,credentials:'same-origin'});if(!res.ok)throw Error('HTTP '+res.status);original=await res.text()}finally{clearTimeout(timer)}
 blob=URL.createObjectURL(new Blob([patch(original)],{type:'text/javascript'}));
 }catch(e){window.NGP_SKIN_PATCH_STATUS='original engine: '+e.message;console.warn('NGP skin patch skipped',e);return load(engineURL)}
 try{
  await load(blob);
  // The singleplayer worker fetches the engine again when opening a world.
  window.eaglercraftXClientScriptURL=blob;
  window.NGP_SKIN_PATCH_STATUS='active';
  window.addEventListener('pagehide',event=>{if(!event.persisted)URL.revokeObjectURL(blob)});
 }catch(e){
  URL.revokeObjectURL(blob);
  window.NGP_SKIN_PATCH_STATUS='original engine: patched script unavailable';
  return load(engineURL);
 }
};
})();