// Translate the local integrated-server channel into a remote guest connection.
const IPC = '~!IPC';
const PLAYER = '~!LOCAL_PLAYER';

export function createGuestSession(socket, onClose, onLogin) {
 let worker;
 let started = false;
 let closed = false;
 let playing = false;

 function receive(channel, data) {
  worker?.dispatchEvent(new MessageEvent('message', {data: {ch: channel, dat: data}}));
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
  onClose();
 });

 return {
  send(target, channel, payload) {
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
      queueMicrotask(() => receive(IPC, Uint8Array.of(255, 0).buffer));
     }
     return true;
    case 1:
     started = false;
     queueMicrotask(() => receive(IPC, Uint8Array.of(255, 1).buffer));
     socket.close();
     return true;
    case 11:
     queueMicrotask(() => receive(IPC, Uint8Array.of(255, 11).buffer));
     return true;
    default:
     // The host owns saves, pause state and the world settings.
     return true;
   }
  },
 };
}
