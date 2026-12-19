// R20 WASM renders the game. Use the JS 1.12.2 integrated server for local worlds.
(() => {
  const root = new URL('.', document.currentScript.src);
  const engine = new URL('files/1_1UT13/JS/ngp-r20repair.js', root).href;
  const patch = new URL('skin-patch.js?v=20-shared-worlds', root).href;
  function server(engine, patch) {
    self.window = self;
    self.onmessage = async function boot({data}) {
      self.onmessage = null;
      try {
        importScripts(patch);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 45000);
        let code;
        try {
          const response = await fetch(engine, {signal:controller.signal});
          if (!response.ok) throw Error('Server download failed ' + response.status);
          code = self.NGP_PATCH_SKIN_SOURCE(await response.text());
        } finally { clearTimeout(timeout); }
        const url = URL.createObjectURL(new Blob([code], {type:'text/javascript'}));
        try { importScripts(url); } finally { URL.revokeObjectURL(url); }
        self.main(['_worker_process_']);
        self.dispatchEvent(new MessageEvent('message', {data:{msg:JSON.stringify(data.eaglercraftXOpts)}}));
      } catch (err) {
        console.error('Singleplayer startup failed',err);
        setTimeout(()=>{throw err},0);
      }
    };
  }
  const NativeBlob = window.Blob;
  window.Blob = class extends NativeBlob {
    constructor(parts, options) {
      const src = parts?.[0];
      if (parts?.length === 1 && typeof src === 'string' &&
          src.startsWith('"use strict"; (function(ctx, globals) {globals.__eaglerXOnMessage') &&
          src.includes('_worker_process_')) {
        parts = ['(' + server.toString() + ')(' + JSON.stringify(engine) + ',' + JSON.stringify(patch) + ')'];
        // Keep this hook for subsequent singleplayer workers.
      }
      super(parts, options);
    }
  };
})();
