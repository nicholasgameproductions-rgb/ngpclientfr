// Translate the local integrated-server channel into a remote guest connection.
const IPC = '~!IPC';
const PLAYER = '~!LOCAL_PLAYER';

export function createGuestSession(socket, onClose, onLogin, onStop) {
 let worker, guestWorker;
 let started = false;
 let closed = false;
 let playing = false;
 let stopping = false;

 function receive(channel, data) {
  worker?.dispatchEvent(new MessageEvent('message', {data: {ch: channel, dat: data}}));
 }

 function ack(code) {
  receive(IPC, Uint8Array.of(255, code).buffer);
 }

 function releaseGuestWorker() {
  if (guestWorker && worker === guestWorker) ack(252); // The native controller resets to stopped.
 }

 socket.addEventListener('message', ({data}) => {
  if (!(data instanceof ArrayBuffer)) return;
  if (!playing && new Uint8Array(data)[0] === 2) {
   playing = true; // Login Success
   onLogin?.();
  }
  receive(PLAYER, data);
 });

 socket.addEventListener('close', () => {
  closed = true;
  if (started) {
   const reason = new TextEncoder().encode(JSON.stringify({text:'The host closed Shared Worlds.'}));
   const packet = new Uint8Array(2 + reason.length);
   packet[0] = playing ? 0x1a : 0;
   packet[1] = reason.length;
   packet.set(reason, 2);
   receive(PLAYER, packet.buffer);
  }
  if (!started && !stopping) releaseGuestWorker();
  onClose();
 });

 return {
  get started() { return started; },
  createWorker() {
   if (stopping || closed) return undefined;
   const transport = new EventTarget();
   guestWorker = worker = transport;
   transport.ngpGuest = true;
   transport.ready = () => queueMicrotask(() => { if (!closed && worker === transport) ack(255); });
   transport.terminate = () => {
    if (worker === transport) worker = undefined;
    if (guestWorker === transport) guestWorker = undefined;
   };
   return transport;
  },

  send(target, channel, payload) {
   if (stopping) return target.ngpGuest === true;
   worker = target;
   if (channel === PLAYER) {
    if (started && socket.readyState === WebSocket.OPEN) socket.send(payload);
    return true;
   }
   if (channel !== IPC) return false;
   switch (new Uint8Array(payload)[0]) {
    case 0:
     if (!closed) {
      started = true;
      queueMicrotask(() => ack(0));
     }
     return true;
    case 1:
     started = false;
     stopping = true;
     if (guestWorker) guestWorker.finished = true;
     queueMicrotask(() => {
      ack(1);
      onStop?.();
     });
     socket.close();
     return true;
    case 11:
     queueMicrotask(() => ack(11));
     return true;
    case 252:
    queueMicrotask(releaseGuestWorker);
    return true;
   default:
     // The host owns saves, pause state and the world settings.
     return true;
   }
  },
 };
}
