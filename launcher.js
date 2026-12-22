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
  const quickJoin = document.getElementById('joinSmp');
  const repeat = document.getElementById('repeatLaunch');
  const editions = {wasm:document.getElementById('wasm-build'),js:document.getElementById('js-build')};
  let lastEdition;
  try {
    const saved = localStorage.getItem('ngp.launch.join');
    if (saved !== null) quickJoin.checked = saved === '1';
    lastEdition = localStorage.getItem('ngp.launch.edition');
  } catch {}
  quickJoin.addEventListener('change', () => {
    try { localStorage.setItem('ngp.launch.join', quickJoin.checked ? '1' : '0'); } catch {}
  });
  function updateLastLaunch() {
    if (lastEdition !== 'wasm' && lastEdition !== 'js') return;
    if (lastEdition === 'wasm' && !supported) return;
    repeat.href = editions[lastEdition].href;
    repeat.textContent = 'Launch again · ' + (lastEdition === 'wasm' ? 'WASM' : 'JavaScript') +
      (quickJoin.checked ? ' · NicholasSMP' : '');
    repeat.parentElement.hidden = false;
  }
  for (const link of Object.values(editions)) {
    function remember(event) {
      if (event.button > 1 || event.defaultPrevented) return;
      lastEdition = link.id.toLowerCase().includes('wasm') ? 'wasm' : 'js';
      try { localStorage.setItem('ngp.launch.edition', lastEdition); } catch {}
      updateLastLaunch();
    }
    link.addEventListener('click', remember);
    link.addEventListener('auxclick', remember);
  }
  function updateJoin() {
    for (const link of document.querySelectorAll('a[href*="/1_1UT"]')) {
      const destination = new URL(link.href);
      if (join.checked) destination.searchParams.set('server', 'wss://nicholasgp.eagler.host');
      else destination.searchParams.delete('server');
      link.href = destination.href;
    }
    updateLastLaunch();
  }
  join.addEventListener('change', updateJoin);
  addEventListener('pageshow', updateJoin);
  updateJoin();
})();
