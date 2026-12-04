/* NGP R20 signed-only bootstrap; no telemetry. */
(function () {
  "use strict";
  const publicKey = "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEApK0Cso7/WZZCqj6YpFq6aE1/KiiekQfct1mDK23gHFjDY7qNiBDv4lUcIXXk+xro0bYj86gZzR7lhjNp+/92L7HFMXmylwGVmh3xchj7fPbLs8eCDeqt59hb4PHlu3yPfN8UwYemJnuHZTUsN62MVw+g0hapF0+pSiNRpi9w7lIiR9SdiLwVRqwY0FStUA7YQPh9P55uooIuD0wDpGnfSt/G9tSACB9P4mLkieFDt7Z9DgTKaQ8NlSZ4eV38owNhaNzcYXMTUTYsQxQ9DyjWQEPo9xd3oZswCX7ezWZxkdOpP/b51Vl8Qbr0Pggnsl1NyUHEMWcX7H//DIA04gtXFLezaFqaVXayzSSxjG+jc9zxOq4IJ+Lhozt7v4GXSF2R8OJlEq9jCC5EjEvKShWnPqnPYdJsStp3oROgUbl6kDPPhoODDXRrxiAbcHFi27SoCv6n9OXfpx6gTndWvgjj0uN7tz9/XBmJ7CzQIZqOuTSxsX8ejpbE384v3ZCV4k23AgMBAAE=";
  const script = document.currentScript;
  const root = new URL(script.dataset.root, location.href);
  const edition = script.dataset.edition;
  const release = "NGP-R20/nicholasgp";
  const algorithm = {name:"RSASSA-PKCS1-v1_5", hash:"SHA-256"};
  const bytes = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
  const hex = b => Array.from(new Uint8Array(b), v=>v.toString(16).padStart(2,"0")).join("");
  const digest = async b => hex(await crypto.subtle.digest("SHA-256",b));
  const dataImage = s => {if(!s || !s.startsWith("data:image/png;base64,")) throw Error("Brand image missing");return bytes(s.slice(22));};
  let manifest, failure, notice, verified = false;
  function draw() {
    if (!failure) return;
    if (!notice) {
      notice=document.createElement("div");notice.id="ngp-signed-notice";notice.setAttribute("role","alert");
      const shadow=notice.attachShadow({mode:"closed"});
      const style=document.createElement("style");
      style.textContent=":host{all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;display:grid!important;place-items:center!important;background:#180909!important;color:white!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}section{max-width:800px;padding:32px;text-align:center;font:16px/1.5 system-ui,sans-serif}h1{font-size:clamp(28px,6vw,58px);line-height:1.1;margin:0 0 18px;color:#ffb1b1}p{overflow-wrap:anywhere}a{color:white}";
      const section=document.createElement("section"), heading=document.createElement("h1"), reason=document.createElement("p"), link=document.createElement("a");
      heading.textContent="NOT AN AUTHENTIC NGP RELEASE";
      reason.textContent=failure;
      link.href="https://nicholasgameproductions-rgb.github.io/ngpclientfr/";link.textContent="Open the official release";
      section.append(heading,reason,link);shadow.append(style,section);
    }
    notice.removeAttribute("style");notice.removeAttribute("hidden");
    if(notice.parentNode!==document.documentElement)document.documentElement.appendChild(notice);
  }
  function reject(e) {if(!failure) failure=String(e?.message||e);draw();throw Error(failure);}
  function checkBrand() {
    if(document.querySelector('meta[name="ngp-release"]')?.content!==release)throw Error("Release identity missing or changed");
    const titles={launcher:"NGP Client · Release 20",wasm:"NGP Client | WebAssembly GC",js:"NGP Client | JavaScript"};
    if(!verified && document.title!==titles[edition])throw Error("Client title changed");
  }
  async function read(path) {
    const r=await fetch(new URL(path,root),{cache:"no-store"});
    if(!r.ok)throw Error("Cannot retrieve signed file: "+path);
    return r;
  }
  function hashFor(path) {const h=manifest?.files?.[path];if(typeof h!=="string"||!/^[0-9a-f]{64}$/.test(h))throw Error("Unsigned file: "+path);return h;}
  async function checkFile(path, buffer) {
    if(await digest(buffer)!==hashFor(path))throw Error("Signature manifest mismatch: "+path);
  }
  async function authenticate() {
    checkBrand();
    if(!globalThis.crypto?.subtle)throw Error("Secure browser signature verification unavailable");
    const signed=await (await read("ngp-release.json")).json();
    if(typeof signed.payload!=="string"||typeof signed.signature!=="string")throw Error("Missing release signature");
    const key=await crypto.subtle.importKey("spki",bytes(publicKey),algorithm,false,["verify"]);
    if(!await crypto.subtle.verify(algorithm,key,bytes(signed.signature),new TextEncoder().encode(signed.payload)))throw Error("Invalid release signature");
    manifest=JSON.parse(signed.payload);
    if(manifest.schema!==1||manifest.release!==release||manifest.algorithm!=="RSASSA-PKCS1-v1_5/SHA-256")throw Error("Unexpected signed release");
    await checkFile("logo.png",await (await read("logo.png")).arrayBuffer());
    await checkFile("favicon.png",await (await read("favicon.png")).arrayBuffer());
    if(edition!=="launcher") {
      if(await digest(dataImage(document.querySelector('link[rel="icon"]')?.getAttribute("href")))!==manifest.brand.favicon)throw Error("Embedded icon changed");
      if(await digest(dataImage(document.querySelector("#ngp-load img")?.getAttribute("src")))!==manifest.brand.startup)throw Error("Embedded startup artwork changed");
      if(document.querySelector("#ngp-load h1")?.textContent!=="NGP CLIENT / R20")throw Error("Startup branding changed");
    }
    verified=true;
  }
  let ready;
  function verify(){return ready||(ready=authenticate().catch(reject));}
  function loadScript(path) {
    return new Promise((resolve,rejectLoad)=>{
      try{
        const hash=hashFor(path), raw=Uint8Array.from(hash.match(/../g), v=>parseInt(v,16));
        const el=document.createElement("script");el.src=new URL(path,root).href;el.integrity="sha256-"+btoa(String.fromCharCode(...raw));el.crossOrigin="anonymous";el.async=false;
        el.onload=resolve;el.onerror=()=>rejectLoad(Error("Unsigned, changed or unavailable script: "+path));
        document.head.appendChild(el);
      }catch(e){rejectLoad(e);}
    });
  }
  async function prepare() {
    try{
      await verify();
      if(edition!=="wasm"&&edition!=="js")throw Error("Unknown engine");
      for(const path of ["settings.js","music.js",edition==="wasm"?"files/1_1UT12/WASM/bootstrap.js":"files/1_1UT13/JS/ngp-r20repair.js"])await loadScript(path);
    }catch(e){reject(e);}
  }
  async function checkAssets(chunks, paths) {
    try{
      await verify();
      const prefix=edition==="wasm"?"files/1_1UT12/WASM/":"files/1_1UT13/JS/";
      const expected=Object.keys(manifest.files).filter(p=>p.startsWith(prefix)&&/\.(epk|epw)\.\d+$/.test(p)).sort();
      if(chunks.length!==expected.length||JSON.stringify(paths)!==JSON.stringify(expected))throw Error("Unsigned or incomplete engine package");
      for(let i=0;i<chunks.length;i++)await checkFile(paths[i],chunks[i]);
    }catch(e){reject(e);}
  }
  Object.defineProperty(window,"NGP_AUTH",{value:Object.freeze({prepare,checkAssets}),writable:false,configurable:false});
  if(edition==="launcher"){
    document.addEventListener("DOMContentLoaded",()=>{verify().catch(()=>{});});
    document.addEventListener("click",e=>{const a=e.target.closest?.("a");if(a&&a.closest(".builds")&&!verified){e.preventDefault();verify().then(()=>location.assign(a.href)).catch(()=>{});}},true);
  }
  setInterval(()=>{if(failure)draw();else if(verified){try{checkBrand();}catch(e){try{reject(e);}catch(_){}}}},1500);
})();
