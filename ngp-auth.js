/* NGP R20 — release identity and asset verification. No telemetry. */
(function () {
  "use strict";
  const release = "NGP-R20/nicholasgp";
  const logoHash = "28e0524b23c99567e593dbfcc12c0817438b3264";
  const root = new URL(".", document.currentScript.src);
  const problems = new Set();
  const unknown = new Set();
  const expectedOrigin = (location.protocol === "https:" &&
    ((location.hostname === "nicholasgameproductions-rgb.github.io" && /^\/ngpclientfr(?:\/|$)/.test(location.pathname)) ||
     (location.hostname === "cdn.jsdelivr.net" && /^\/gh\/nicholasgameproductions-rgb\/ngpclientfr(?:@[^/]+)?\//.test(location.pathname))));
  let host, message, detail;
  function report(reason, definite) {
    (definite ? problems : unknown).add(reason);
    draw();
  }
  function draw() {
    if (!problems.size && !unknown.size) return;
    if (!host) {
      host = document.createElement("div");
      host.id = "ngp-release-notice";
      host.setAttribute("role", "alert");
      const shadow = host.attachShadow({mode:"closed"});
      const style = document.createElement("style");
      style.textContent = ":host{all:initial!important;display:block!important;position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;z-index:2147483647!important;pointer-events:none!important;visibility:visible!important;opacity:1!important;transform:none!important}div{box-sizing:border-box;padding:10px 12px;text-align:center;background:#8e1010;color:#fff;border-bottom:3px solid #ffb4b4;font:800 clamp(17px,2.8vw,30px)/1.15 system-ui,sans-serif;text-shadow:0 1px 2px #000}small{display:block;font:500 12px/1.4 system-ui,sans-serif;margin-top:4px}";
      const banner = document.createElement("div");
      message = document.createElement("span");
      detail = document.createElement("small");
      banner.append(message, detail);
      shadow.append(style, banner);
    }
    message.textContent = problems.size ? "NOT AN AUTHENTIC NGP RELEASE" : "UNVERIFIED NGP CLIENT";
    detail.textContent = (problems.size ? [...problems] : [...unknown]).join(" • ") +
      " | Official release: nicholasgameproductions-rgb.github.io/ngpclientfr/";
    host.removeAttribute("style");
    host.removeAttribute("hidden");
    const full = document.fullscreenElement;
    const parent = full && !/^(CANVAS|VIDEO|IFRAME)$/.test(full.tagName) ? full : document.documentElement;
    if (parent && host.parentNode !== parent) parent.appendChild(host);
  }
  function checkMarker() {
    const m = document.querySelector('meta[name="ngp-release"]');
    if (!m || m.content !== release) report("Release branding missing or modified", true);
  }
  async function gitHash(buffer) {
    if (!globalThis.crypto?.subtle) throw new Error("Integrity API unavailable");
    const bytes = new Uint8Array(buffer);
    const prefix = new TextEncoder().encode("blob " + bytes.byteLength + "\0");
    const input = new Uint8Array(prefix.length + bytes.byteLength);
    input.set(prefix); input.set(bytes, prefix.length);
    const digest = await crypto.subtle.digest("SHA-1", input);
    return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2,"0")).join("");
  }
  async function checkAssets(chunks, expected) {
    if (!Array.isArray(chunks) || chunks.length !== expected.length) {
      report("Release package layout changed", true); return;
    }
    try {
      for (let i=0;i<chunks.length;i++) {
        if (await gitHash(chunks[i]) !== expected[i]) {
          report("Release package fingerprint changed", true); return;
        }
      }
    } catch (_) { report("Package integrity could not be verified", false); }
  }
  Object.defineProperty(window, "NGP_AUTH", {value:Object.freeze({checkAssets}), configurable:false, writable:false});
  checkMarker();
  if (!/^NGP Client\b/.test(document.title)) report("Client title branding changed", true);
  if (!expectedOrigin) report("Official hosting origin not confirmed", false);
  (async function () {
    try {
      const response = await fetch(new URL("logo.png", root), {cache:"no-cache"});
      if (response.status === 404 || response.status === 410) return report("Official logo missing", true);
      if (!response.ok) throw Error("Logo request failed");
      if (await gitHash(await response.arrayBuffer()) !== logoHash) report("Official logo modified", true);
    } catch (_) { report("Branding integrity could not be verified", false); }
  })();
  document.addEventListener("fullscreenchange", draw);
  setInterval(function () { checkMarker(); if (host) draw(); }, 1000);
})();
