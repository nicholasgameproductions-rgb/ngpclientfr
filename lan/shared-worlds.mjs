import {connectWorldHost} from './host-relay.mjs';
import {createGuestSession} from './guest-session.mjs';

const root = new URL('../', import.meta.url);
const endpoint = window.NGP_PRESENCE.endpoint;
const isWasm = location.pathname.includes('/WASM/');
let worldWorker, session, host, launch, busy = false;
let refreshGeneration = 0;

function closeHost() {
 host?.close();
 host = undefined;
 worldWorker = undefined;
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
     renderHostControls();
    }
    if (worldWorker === this && (type === 21 || (type === 255 && result === 1))) closeHost();
   });
   this.addEventListener('error', () => {
    if (worldWorker === this) closeHost();
   });
  }
  if (kind === 1 && worldWorker === this) closeHost();
  if (kind === 11 && worldWorker === this && host) {
   // The host's pause menu must not freeze guests.
   const data = message.dat.slice(0);
   new Uint8Array(data)[1] = 0;
   return post.call(this, {...message, dat: data});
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
  const connection = await connectWorldHost(endpoint, worker, {name, world});
  if (worldWorker !== worker) { connection.close(); return; }
  host = connection;
  connection.socket.addEventListener('close', () => {
   if (host !== connection) return;
   host = undefined;
   status.textContent = 'The relay disconnected.';
   renderHostControls();
  });
  status.textContent = 'Your world is public. Keep it open while people play.';
 } catch (error) {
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
window.NGP_SHARED_WORLDS = {
 menu(callback) { launch = callback; },
 pending() { return pendingWorld !== undefined; },
 take() { const world = pendingWorld; pendingWorld = undefined; return world; },
 send(worker, channel, data) { return session?.send(worker, channel, data); },
 cancel() { guestSocket?.close(); },
};

async function join(id, world) {
 if (!/^[a-f0-9]{64}$/.test(id)) return;
 if (isWasm) {
  const url = new URL('files/1_1UT13/JS/', root);
  url.searchParams.set('shared-world', id);
  location.href = url;
  return;
 }
 if (guestSocket || worldWorker) {
  status.textContent = 'Leave your current world before joining.';
  return;
 }
 const url = new URL('/v5/relay/' + id + '/guest', endpoint);
 url.protocol = 'wss:';
 const socket = new WebSocket(url);
 socket.binaryType = 'arraybuffer';
 guestSocket = socket;
 const timeout = setTimeout(() => socket.close(), 10000);
 socket.addEventListener('open', () => {
  clearTimeout(timeout);
  session = createGuestSession(socket, () => {
   // Keep handling shutdown until the native client acknowledges it.
   pendingWorld = undefined;
   setTimeout(() => { session = undefined; guestSocket = undefined; }, 1500);
  });
  if (!launch?.()) {
   status.textContent = 'Open your title screen before joining.';
   session = undefined;
   guestSocket = undefined;
   socket.close();
   return;
  }
  pendingWorld = world;
  panel.close();
 });
 socket.addEventListener('close', () => {
  clearTimeout(timeout);
  status.textContent = 'Disconnected from the shared world.';
  if (!session) guestSocket = undefined;
 });
}

async function refresh() {
 const generation = ++refreshGeneration;
 list.replaceChildren();
 if (!host) status.textContent = 'Loading worlds…';
 try {
  const response = await fetch(new URL('/v5/worlds', endpoint), {cache:'no-store',signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Shared Worlds is unavailable.');
  const {worlds} = await response.json();
  if (generation !== refreshGeneration) return;
  if (!host) status.textContent = worlds.length ? 'Join a public world.' : worldWorker ? 'No worlds are being hosted.' : 'Open a singleplayer world to host.';
  const target = new URLSearchParams(location.search).get('shared-world');
  for (const {id, name, world} of worlds) {
   const row = document.createElement('li');
   row.append(document.createTextNode(world + ' · ' + name + ' '));
   button(target === id ? 'Join selected world' : 'Join', () => join(id, world), row);
   list.append(row);
  }
 } catch (error) {
  if (generation === refreshGeneration && !host) status.textContent = error.message;
 }
}

open.addEventListener('click', () => { document.exitPointerLock?.(); panel.showModal(); refresh(); });
window.addEventListener('pagehide', closeHost);
document.body.append(open, panel);
renderHostControls();
if (new URLSearchParams(location.search).has('shared-world')) open.click();
