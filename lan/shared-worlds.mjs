import {connectWorldHost} from './host-relay.mjs?v=2';
import {createGuestSession} from './guest-session.mjs?v=4';

const root = new URL('../', import.meta.url);
const endpoint = window.NGP_PRESENCE.endpoint;
const isWasm = location.pathname.includes('/WASM/');
let worldWorker, session, host, launch, busy = false;
let refreshGeneration = 0;
let requestedPause = false;

function setWorkerPaused(worker, paused) {
 post.call(worker, {ch:'~!IPC', dat:Uint8Array.of(11, Number(paused)).buffer});
}

function closeHost() {
 host?.close();
 host = undefined;
 worldWorker = undefined;
 requestedPause = false;
 renderHostControls();
}

const hookedWorkers = new WeakSet();
const post = Worker.prototype.postMessage;
Worker.prototype.postMessage = function(message, ...rest) {
 if (message?.ch === '~!IPC' && message.dat instanceof ArrayBuffer) {
  const kind = new Uint8Array(message.dat)[0];
  if (kind === 0 && !hookedWorkers.has(this)) {
   hookedWorkers.add(this);
   this.addEventListener('message', ({data}) => {
    if (data?.ch !== '~!IPC' || !(data.dat instanceof ArrayBuffer)) return;
    const [type, result] = new Uint8Array(data.dat);
    if (type === 255 && result === 0) {
     worldWorker = this;
     requestedPause = false;
     renderHostControls();
    }
    if (worldWorker === this && (type === 21 || (type === 255 && result === 1))) closeHost();
   });
   this.addEventListener('error', () => {
    if (worldWorker === this) closeHost();
   });
  }
  if (kind === 1 && worldWorker === this) closeHost();
  if (kind === 11 && worldWorker === this) {
   requestedPause = new Uint8Array(message.dat)[1] === 1;
   // The menu can keep the local game paused while guests keep playing.
   if (host || busy) return setWorkerPaused(this, false);
  }
 }
 return post.call(this, message, ...rest);
};

const open = document.createElement('button');
open.textContent = 'Shared Worlds';
open.className = 'ngp-worlds-button';
const panel = document.createElement('dialog');
panel.className = 'ngp-worlds-dialog';
panel.innerHTML = '<h2>Shared Worlds</h2><p role="status"></p><label>World name <input maxlength="48" autofocus></label><div class="ngp-worlds-actions"></div><ul></ul>';
const status = panel.querySelector('[role=status]');
const title = panel.querySelector('input');
const actions = panel.querySelector('.ngp-worlds-actions');
const list = panel.querySelector('ul');

// Minecraft listens for keyboard events on window and cancels text entry.
for (const type of ['keydown', 'keypress', 'keyup']) {
 panel.addEventListener(type, event => event.stopPropagation());
}

function button(label, onClick, container = actions) {
 const element = document.createElement('button');
 element.type = 'button';
 element.textContent = label;
 element.addEventListener('click', onClick);
 container.append(element);
 return element;
}

const share = button('Host publicly', async () => {
 if (!worldWorker || busy || host) return;
 const worker = worldWorker;
 const name = window.NGP_PRESENCE.name;
 const world = title.value.trim();
 if (!world) { status.textContent = 'Enter a world name.'; return; }
 busy = true;
 renderHostControls();
 try {
  if (requestedPause) setWorkerPaused(worker, false);
  const connection = await connectWorldHost(endpoint, worker, {name, world});
  if (worldWorker !== worker) { connection.close(); return; }
  host = connection;
  connection.socket.addEventListener('close', () => {
   if (host !== connection) return;
   host = undefined;
   if (worldWorker === worker && requestedPause) setWorkerPaused(worker, true);
   status.textContent = 'The relay disconnected.';
   renderHostControls();
  });
  status.textContent = 'Your world is public. Keep it open while people play.';
 } catch (error) {
  if (worldWorker === worker && requestedPause) setWorkerPaused(worker, true);
  status.textContent = error.message;
 } finally {
  busy = false;
  renderHostControls();
 }
});
const stop = button('Stop hosting', () => {
 const connection = host;
 host = undefined;
 connection?.close();
 if (worldWorker && requestedPause) setWorkerPaused(worldWorker, true);
 status.textContent = 'Hosting stopped.';
 renderHostControls();
});
button('Refresh', refresh);
button('Close', () => panel.close());

function renderHostControls() {
 share.disabled = !worldWorker || !!host || busy;
 title.disabled = share.disabled;
 stop.disabled = !host;
}

let guestSocket, pendingWorld;
let handoff = !isWasm && new URLSearchParams(location.search).get('shared-world');
window.NGP_SHARED_WORLDS = {
 menu(callback) {
  launch = callback;
  // The launcher must finish audio setup and the Skin Locker before joining.
  if (!handoff || !callback()) return;
  const id = handoff;
  handoff = null;
  const url = new URL(location.href);
  url.searchParams.delete('shared-world');
  history.replaceState(history.state, '', url);
  queueMicrotask(() => {
   if (!panel.open) openPanel();
   refresh(id);
  });
 },
 pending() { return pendingWorld !== undefined; },
 guestWorker() { return session?.createWorker(); },
 take() {
  const world = pendingWorld;
  pendingWorld = undefined;
  if (panel.open) panel.close();
  return world;
 },
 send(worker, channel, data) { return session?.send(worker, channel, data); },
 cancel() { guestSocket?.close(); },
};

function join(id, world) {
 if (!/^[a-f0-9]{64}$/.test(id)) return;
 if (worldWorker || guestSocket) {
  status.textContent = worldWorker ? 'Save and quit your current world before joining.' : 'A connection is already open.';
  return;
 }
 if (isWasm) {
  const url = new URL('files/1_1UT13/JS/', root);
  for (const [key, value] of new URLSearchParams(location.search)) url.searchParams.append(key, value);
  url.searchParams.set('shared-world', id);
  location.href = url;
  return;
 }
 if (!launch?.()) {
  status.textContent = 'Close this panel and finish opening the title screen, then try Join again.';
  return;
 }

 status.textContent = 'Connecting to ' + world + '…';
 const url = new URL('/v5/relay/' + id + '/guest', endpoint);
 url.protocol = 'wss:';
 url.searchParams.set('ready', '1');
 const socket = new WebSocket(url);
 socket.binaryType = 'arraybuffer';
 guestSocket = socket;
 let joined = false;
 let startTimer;
 let closeMessage = '';
 const handshake = setTimeout(() => {
  closeMessage = 'The connection timed out. Try joining again.';
  socket.close();
 }, 30000);
 function startGuest() {
  clearTimeout(startTimer);
  if (guestSocket !== socket || session || socket.readyState !== WebSocket.OPEN) return;
  if (!launch?.()) {
   closeMessage = 'Return to the title screen and try joining again.';
   socket.close();
   return;
  }
  session = createGuestSession(socket, () => {
   if (guestSocket !== socket) return;
   pendingWorld = undefined;
   // If the engine has begun opening the world, keep IPC alive until it stops.
   if (!session?.started) {
    session = undefined;
    guestSocket = undefined;
   }
  }, () => {
   joined = true;
   clearTimeout(handshake);
  }, () => {
   if (guestSocket === socket) {
    session = undefined;
    guestSocket = undefined;
   }
  });
  pendingWorld = world;
 }
 socket.addEventListener('open', () => {
  // Older deployments only send game frames, so retain a short compatibility fallback.
  startTimer = setTimeout(startGuest, 1250);
 });
 socket.addEventListener('message', ({data}) => {
  if (data === '{"type":"ready"}') startGuest();
 });
 socket.addEventListener('error', () => {
  if (!closeMessage) closeMessage = 'Could not reach the Shared Worlds relay. Try joining again.';
 });
 socket.addEventListener('close', event => {
  clearTimeout(handshake);
  clearTimeout(startTimer);
  status.textContent = closeMessage || (joined ? 'Disconnected from the shared world.' :
   event.reason === 'World is full' ? 'This world is full. Try again when a spot opens.' :
   event.reason === 'Host rejected this connection' ? 'The host could not accept your game login. Try joining again.' :
   event.code === 1008 ? 'This world is no longer available. Refresh the list and try again.' :
   'The host did not finish connecting. Ask them to reopen the world and try again.');
  if (guestSocket === socket && !session) guestSocket = undefined;
  if (!joined && !session?.started && !panel.open) panel.showModal();
 });
}

async function refresh(autoJoinId) {
 const generation = ++refreshGeneration;
 list.replaceChildren();
 if (!host) status.textContent = 'Loading worlds…';
 try {
  const response = await fetch(new URL('/v5/worlds', endpoint), {cache:'no-store',signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Shared Worlds is unavailable.');
  const {worlds} = await response.json();
  if (generation !== refreshGeneration) return;
  if (!host) status.textContent = worlds.length ? 'Join a public world.' : worldWorker ? 'No worlds are being hosted.' : 'Open a singleplayer world to host.';
  for (const {id, name, world} of worlds) {
   const row = document.createElement('li');
   row.append(document.createTextNode(world + ' · ' + name + ' '));
   button('Join', () => join(id, world), row);
   list.append(row);
  }
  if (typeof autoJoinId === 'string') {
   const selected = worlds.find(world => world.id === autoJoinId);
   if (selected) join(selected.id, selected.world);
   else status.textContent = 'That world is no longer listed. Choose another world or refresh.';
  }
 } catch (error) {
  if (generation === refreshGeneration && !host) status.textContent = error.message;
 }
}

function openPanel() {
 document.exitPointerLock?.();
 panel.showModal();
}
open.addEventListener('click', () => { openPanel(); refresh(); });
window.addEventListener('pagehide', closeHost);
document.body.append(open, panel);
renderHostControls();
