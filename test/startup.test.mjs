import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';

const script = readFileSync(new URL('../startup-assets.js',import.meta.url),'utf8');
function setup(fetch,base='https://nicholasgp.lol/client/files/1_1UT12/WASM/?java=0&server=wss%3A%2F%2Fplay.nicholasgp.lol'){
 const window = {};
 const progress = {};
 const links = [];
 const document = {getElementById:()=>progress,createElement:()=>({style:{}})};
 const location = new URL(base);
 runInNewContext(script,{window,document,location,URL,URLSearchParams,fetch,AbortController,setTimeout,clearTimeout});
 const frame={querySelector:()=>({setAttribute(){},append(a){links.push(new URL(a.href))}})};
 return {window,progress,links,frame};
}
test('both launchers use valid scripts and shared error recovery',()=>{
 for(const dir of ['1_1UT12/WASM','1_1UT13/JS']){
  const doc=readFileSync(new URL('../files/'+dir+'/index.html',import.meta.url),'utf8');
  for(const match of doc.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(match[1]);
  assert.match(doc,/NGP_STARTUP_FALLBACK\(frame\)/);
  assert.match(doc,/ngp-progress" role="status"/);
 }
});
test('a short download retries and preserves chunk order',async()=>{
 let calls=0;
 const {window,progress}=setup(async path=>new Response(path==='b'?'bb':calls++?'a':'x!'));
 const data=await window.NGP_LOAD_ASSETS(['a','b'],[1,2]);
 assert.equal(calls,2);
 assert.equal(Array.from(data,x=>new TextDecoder().decode(x)).join(''),'abb');
 assert.match(progress.textContent,/2 \/ 2/);
});
test('permanent download failure cancels the other requests',async()=>{
 let aborted=false;
 const {window}=setup(async(path,{signal})=>{
  if(path==='bad')return new Response(null,{status:404});
  return new Promise((_,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(signal.reason)}));
 });
 await assert.rejects(window.NGP_LOAD_ASSETS(['bad','slow']),/HTTP 404/);
 assert.equal(aborted,true);
});
test('alternate engine keeps the server address and Java bridge preference',()=>{
 const {window,frame,links}=setup();
 window.NGP_STARTUP_FALLBACK(frame);
 const other=links.find(url=>url.pathname.endsWith('/JS/'));
 assert.equal(other.pathname,'/client/files/1_1UT13/JS/');
 assert.equal(other.searchParams.get('java'),'0');
 assert.equal(other.searchParams.get('server'),'wss://play.nicholasgp.lol/');
 assert.equal(other.searchParams.get('build'),'r20-world-height');
});

test('asset progress advances while a single file is still downloading',async()=>{
 let controller;
 const stream=new ReadableStream({start(c){controller=c}});
 const {window,progress}=setup(async()=>new Response(stream));
 const loading=window.NGP_LOAD_ASSETS(['x'],[1048576]);
 await new Promise(resolve=>setTimeout(resolve,130));
 controller.enqueue(new Uint8Array(524288));
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(progress.textContent,/0 \/ 1 · 0.5 \/ 1.0 MiB/);
 controller.enqueue(new Uint8Array(524288));controller.close();
 const [chunk]=await loading;
 assert.equal(chunk.byteLength,1048576);
 assert.match(progress.textContent,/1 \/ 1 · 1.0 \/ 1.0 MiB/);
});

test('recovery stays on the launcher that owns the save data',()=>{
 for(const [start,expected] of [
  ['https://example.com/ngpclientfr/files/1_1UT13/JS/','https://example.com/ngpclientfr/'],
  ['https://nicholasgp.lol/client/files/1_1UT12/WASM/','https://nicholasgp.lol/play/']
 ]){
  const {window,frame,links}=setup(undefined,start);
  window.NGP_STARTUP_FALLBACK(frame);
  assert.equal(links.at(-1).href,expected);
 }
});
