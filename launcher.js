// The JS edition also works on browsers without the WASM GC instructions.
(() => {
  let supported = false;
  try {
    supported = WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,3,1,95,0]));
  } catch {}
  const recommended = document.getElementById(supported ? 'wasm-build' : 'js-build');
  recommended.classList.add('recommended');
  const note = document.getElementById('compatibility');
  function showSupport() {
    note.hidden = false;
    note.textContent = !navigator.onLine
      ? 'You are offline. Reconnect before launching the game.'
      : supported ? 'WASM GC detected. Try WASM first.' : 'WASM GC unavailable. Choose JavaScript on this device.';
  }
  addEventListener('online', showSupport);
  addEventListener('offline', showSupport);
  showSupport();
  const join = document.getElementById('joinSmp');
  join.parentElement.hidden = false;
  function updateJoin() {
    for (const link of document.querySelectorAll('a[href*="/1_1UT"]')) {
      const destination = new URL(link.href);
      if (join.checked) destination.searchParams.set('server', 'wss://nicholasgp.eagler.host');
      else destination.searchParams.delete('server');
      link.href = destination.href;
    }
  }
  join.addEventListener('change', updateJoin);
  addEventListener('pageshow', updateJoin);
  updateJoin();
})();
