import {connectWorldHost} from './host-relay.mjs?v=5';
import {createDirectPeer} from './direct-peer.mjs?v=2';
import {createGuestSession} from './guest-session.mjs?v=5';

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
open.type = 'button';
open.textContent = 'Shared Worlds';
open.hidden = true;
const lanButton = document.createElement('button');
lanButton.type = 'button';
lanButton.className = 'ngp-worlds-button ngp-open-lan';
lanButton.textContent = 'Open to LAN';
lanButton.hidden = true;
open.className = 'ngp-worlds-button';
const panel = document.createElement('dialog');
panel.className = 'ngp-worlds-dialog';
panel.setAttribute('aria-label','Shared Worlds');
panel.innerHTML = `
 <h2>Shared Worlds</h2><p role="status"></p>
 <section data-host-controls>
  <label>World name <input maxlength="48" autofocus></label>
  <label><input type="checkbox" data-unlisted> Unlisted (join by code)</label>
  <p data-world-code hidden></p>
 </section>
 <label><input type="checkbox" data-direct> Allow direct connections (shares your IP with peers)</label>
 <div class="ngp-worlds-actions"></div>
 <form data-join-code><label>Join code <input maxlength="12" autocomplete="off" spellcheck="false" required></label>
 <button type="submit">Join by code</button></form><ul></ul>`;
const status = panel.querySelector('[role=status]');
const title = panel.querySelector('input[autofocus]');
const unlisted = panel.querySelector('[data-unlisted]');
const directOption = panel.querySelector('[data-direct]');
const codeLabel = panel.querySelector('[data-world-code]');
const joinForm = panel.querySelector('[data-join-code]');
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

const share = button('Start shared world', async () => {
 if (!worldWorker || busy || host) return;
 const worker = worldWorker;
 const name = window.NGP_PRESENCE.name;
 const world = title.value.trim();
 if (!world) { status.textContent = 'Enter a world name.'; return; }
 busy = true;
 renderHostControls();
 try {
  if (requestedPause) setWorkerPaused(worker, false);
  const connection = await connectWorldHost(endpoint, worker, {name, world, visibility:unlisted.checked?'unlisted':'public', direct:directOption.checked});
  if (worldWorker !== worker) { connection.close(); return; }
  host = connection;
  connection.socket.addEventListener('close', () => {
   if (host !== connection) return;
   host = undefined;
   if (worldWorker === worker && requestedPause) setWorkerPaused(worker, true);
   status.textContent = 'The relay disconnected.';
   renderHostControls();
  });
  status.textContent = unlisted.checked ? 'Your world is unlisted. Keep it open while people play.' :
   'Your world is public. Keep it open while people play.';
  codeLabel.textContent = 'Join code ' + connection.code;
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
let failedJoin;
const retry = button('Retry join', () => {
 if (failedJoin) join(failedJoin.id, failedJoin.world, false);
});
retry.hidden = true;
button('Refresh', refresh);
button('Close', () => panel.close());

function renderHostControls() {
 share.disabled = !worldWorker || !!host || busy;
 title.disabled = unlisted.disabled = share.disabled;
 directOption.disabled = !!host || busy;
 codeLabel.hidden = !host;
 const menu = !!window.NGP_MENU_AVAILABLE?.();
 const paused = !!window.NGP_CHAT_STATE?.().paused;
 const keyboard = !!window.NGP_KEYBOARD?.visible;
 open.hidden = !menu || paused || keyboard;
 lanButton.hidden = !isWasm || !worldWorker || !menu || !paused || keyboard;
 if (!menu && panel.open) panel.close();
 stop.disabled = !host;
}

let guestSocket, pendingWorld, cancelJoin;
let handoff = !isWasm && new URLSearchParams(location.search).get('shared-world');
window.NGP_SHARED_WORLDS = {
 canHost() { return !!worldWorker; },
 openLAN() { if (!panel.open && openPanel()) refresh(); },
 menu(callback) {
  launch = callback;
  // The launcher must finish audio setup and the Skin Locker before joining.
  if (!handoff || !callback()) return;
  const id = handoff;
  handoff = null;
  const url = new URL(location.href);
  url.searchParams.delete('shared-world');
  directOption.checked = url.searchParams.get('direct-world') === '1';
  url.searchParams.delete('direct-world');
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
 cancel() { cancelJoin?.(); },
};

function disconnectMessage({code, reason}, joined) {
 if (reason === 'World is full') return 'This world is full. Try again when a spot opens.';
 if (reason === 'World is no longer hosted') return 'This world is no longer being hosted.';
 if (reason === 'Host disconnected') return 'The host disconnected. Check if the world is still open.';
 if (reason === 'Host rejected this connection') return 'The host could not accept your game connection.';
 if (reason === 'Game login timed out') return 'The host took too long to finish logging you in.';
 if (code === 4001) return 'The direct connection dropped. Use Retry join to connect through the relay.';
 if (code === 1013) return 'The relay is busy. Try joining again.';
 return joined ? 'Your connection to the shared world dropped.' : 'Could not connect to the shared world.';
}

function join(id, world, allowDirect = directOption.checked) {
 if (!/^[a-f0-9]{64}$/.test(id)) return;
 if (worldWorker || guestSocket) {
  status.textContent = worldWorker ? 'Save and quit your current world before joining.' : 'A connection is already open.';
  return;
 }
 if (isWasm) {
  const url = new URL('files/1_1UT13/JS/', root);
  for (const [key, value] of new URLSearchParams(location.search)) url.searchParams.append(key, value);
  url.searchParams.set('shared-world', id);
  url.searchParams.set('direct-world', allowDirect ? '1' : '0');
  location.href = url;
  return;
 }
 if (!launch?.()) {
  status.textContent = 'Close this panel and finish opening the title screen, then try Join again.';
  return;
 }

 failedJoin = undefined;
 retry.hidden = true;
 ++refreshGeneration;
 status.textContent = 'Connecting to ' + world + '…';
 const url = new URL('/v5/relay/' + id + '/guest', endpoint);
 url.protocol = 'wss:';
 url.searchParams.set('ready', '1');
 const socket = new WebSocket(url);
 socket.binaryType = 'arraybuffer';
 guestSocket = socket;
 let joined = false;
 let startTimer;
 let direct, offerStarted = false;
 const wire = new EventTarget();
 let usingDirect = false;
 let closeMessage = '';
 let intentionalClose = false;
 const handshake = setTimeout(() => {
  closeMessage = 'The connection timed out. Try joining again.';
  socket.close();
 }, 30000);
 Object.defineProperty(wire, 'readyState', {get: () => socket.readyState});
 wire.send = buffer => {
  if (!usingDirect) socket.send(buffer);
  else if (!direct?.send(buffer)) socket.close(4001, 'Direct connection lost');
 };
 wire.close = cancelJoin = () => {
  if (socket.readyState >= WebSocket.CLOSING) return;
  intentionalClose = true;
  socket.close();
 };

 function startGuest(useDirect = false) {
  clearTimeout(startTimer);
  if (guestSocket !== socket || session || socket.readyState !== WebSocket.OPEN) return;
  if (!launch?.()) {
   closeMessage = 'Return to the title screen and try joining again.';
   socket.close();
   return;
  }
  usingDirect = useDirect;
  if (usingDirect) socket.send(JSON.stringify({type:'direct'}));
  else direct?.close();
  session = createGuestSession(wire, () => {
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
  startTimer = setTimeout(() => startGuest(), 1250);
 });
 socket.addEventListener('message', ({data}) => {
  if (data instanceof ArrayBuffer) {
   if (!usingDirect) wire.dispatchEvent(new MessageEvent('message', {data}));
   return;
  }
  let message;
  try { message = JSON.parse(data); } catch { return; }
  if (message?.type === 'ready' && !offerStarted && !session) {
   offerStarted = true;
   if (!allowDirect || !message.direct || typeof RTCPeerConnection === 'undefined') { startGuest(); return; }
   clearTimeout(startTimer);
   startTimer = setTimeout(() => startGuest(), 2200);
   try {
    direct = createDirectPeer({
     offer:true,
     signal: signal => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({type:'rtc',signal}));
     },
     receive: data => wire.dispatchEvent(new MessageEvent('message', {data})),
     opened: () => startGuest(true),
     failed: () => { if (usingDirect) socket.close(4001, 'Direct connection lost'); else startGuest(); },
    });
   } catch { startGuest(); }
  } else if (message?.type === 'rtc') direct?.accept(message.signal);
 });
 socket.addEventListener('error', () => {
  if (!closeMessage) closeMessage = 'Could not reach the Shared Worlds relay. Try joining again.';
 });
 socket.addEventListener('close', event => {
  direct?.close();
  clearTimeout(handshake);
  clearTimeout(startTimer);
  const message = closeMessage || (intentionalClose ? 'You left the shared world.' : disconnectMessage(event, joined));
  const wasActive = guestSocket === socket;
  wire.dispatchEvent(new CustomEvent('close', {detail:message}));
  if (!wasActive) return;
  cancelJoin = undefined;
  status.textContent = message;
  if (!intentionalClose && !['Host disconnected', 'World is no longer hosted'].includes(event.reason)) {
   failedJoin = {id, world};
   retry.hidden = false;
  }
  if (guestSocket === socket && !session) guestSocket = undefined;
  if (!intentionalClose && !joined && !session?.started && !panel.open) openPanel();
 });
}

async function refresh(autoJoinId) {
 const generation = ++refreshGeneration;
 list.replaceChildren();
 if (!host && !failedJoin) status.textContent = 'Loading worlds…';
 try {
  const response = await fetch(new URL('/v5/worlds', endpoint), {cache:'no-store',signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Shared Worlds is unavailable.');
  const {worlds} = await response.json();
  if (generation !== refreshGeneration) return;
  if (!host && !failedJoin) status.textContent = worlds.length ? 'Join a public world.' : worldWorker ? 'No worlds are being hosted.' : 'Open a singleplayer world to host.';
  for (const {id, name, world} of worlds) {
   const row = document.createElement('li');
   const details = document.createElement('span');
   const title = document.createElement('strong');
   const owner = document.createElement('small');
   title.textContent = world;
   owner.textContent = name;
   details.append(title, owner);
   row.append(details);
   button('Join', () => join(id, world), row);
   list.append(row);
  }
  if (typeof autoJoinId === 'string') {
   const selected = worlds.find(world => world.id === autoJoinId) ||
    await lookup('/v5/worlds/' + autoJoinId);
   if (generation !== refreshGeneration) return;
   if (selected) join(selected.id, selected.world);
   else status.textContent = 'That world is no longer listed. Choose another world or refresh.';
  }
 } catch (error) {
  if (generation === refreshGeneration && !host) status.textContent = error.message;
 }
}

async function lookup(path) {
 const response = await fetch(new URL(path, endpoint), {cache:'no-store',signal:AbortSignal.timeout(8000)});
 if (response.status === 404) return null;
 if (!response.ok) throw new Error('Could not look up this world. Try again.');
 return (await response.json()).world;
}

joinForm.addEventListener('submit', async event => {
 event.preventDefault();
 const code = joinForm.querySelector('input').value.trim().toLowerCase();
 if (!/^[a-f0-9]{12}$/.test(code)) { status.textContent = 'Enter the 12-character join code.'; return; }
 status.textContent = 'Checking join code…';
 try {
  const room = await lookup('/v5/code/' + code);
  if (room) join(room.id, room.world);
  else status.textContent = 'That code is unavailable. Check it with your host.';
 } catch (error) {
  status.textContent = error.message;
 }
});

function openPanel() {
 if (!window.NGP_MENU_AVAILABLE?.()) return false;
 window.NGP_CLOSE_SETTINGS?.();
 window.NGP_CLOSE_MUSIC?.();
 window.NGP_CLOSE_FRIENDS?.();
 panel.showModal();
 return true;
}
open.addEventListener('click', () => { if (openPanel()) refresh(); });
lanButton.addEventListener('click', () => { if (!panel.open) openPanel(); });
document.addEventListener('ngp-screen-change', renderHostControls);
window.addEventListener('pagehide', closeHost);
document.addEventListener('ngp-panel-change', renderHostControls);
(window.NGP_MENU_DOCK?.()||document.body).append(open, lanButton);
(window.NGP_UI_ROOT?.()||document.body).append(panel);
renderHostControls();
