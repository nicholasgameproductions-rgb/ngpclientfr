// R20 JS integrated server: IPCPacket0CPlayerChannel uses a two-byte
// modified UTF-8 length and a one-byte open flag. Our channel IDs are ASCII.
const CONTROL_CHANNEL = '~!IPC';
const PLAYER_CHANNEL_PACKET = 0x0c;
const MAX_GUEST_PACKET = 2 * 1024 * 1024;

function channelPacket(channel, open) {
 const name = new TextEncoder().encode(channel);
 const packet = new Uint8Array(name.length + 4);
 packet[0] = PLAYER_CHANNEL_PACKET;
 new DataView(packet.buffer).setUint16(1, name.length);
 packet.set(name, 3);
 packet[packet.length - 1] = Number(open);
 return packet.buffer;
}

// A caller attaches this only to the active integrated server worker.
// Transport code owns authentication and chooses when to open or close a guest.
export function attachGuestChannels(worker) {
 const guests = new Map();
 let disposed = false;

 function post(channel, data) {
  worker.postMessage({ch: channel, dat: data});
 }

 function receive(event) {
  const message = event.data;
  if (!message || !(message.dat instanceof ArrayBuffer)) return;
  const guest = guests.get(message.ch);
  const frame = new Uint8Array(message.dat);
  if (guest && frame[0] === 0) guest.receivePacket(message.dat.slice(1));
 }

 worker.addEventListener('message', receive);

 function close(channel) {
  if (guests.delete(channel)) post(CONTROL_CHANNEL, channelPacket(channel, false));
 }

 return {
  open(peerId, receivePacket) {
   if (disposed) throw new Error('Integrated server connection is closed');
   if (typeof peerId !== 'string' || !/^[a-f0-9]{32}$/.test(peerId)) {
    throw new TypeError('Expected a 32-character hex peer ID');
   }
   if (typeof receivePacket !== 'function') throw new TypeError('Expected a packet handler');
   const channel = 'ngp-guest-' + peerId;
   if (guests.has(channel)) throw new Error('Guest channel is already open');

   const guest = {receivePacket};
   guests.set(channel, guest);
   try {
    post(CONTROL_CHANNEL, channelPacket(channel, true));
   } catch (error) {
    guests.delete(channel);
    throw error;
   }

   return {
    send(data) {
     if (guests.get(channel) !== guest) throw new Error('Guest channel is closed');
     if (!(data instanceof ArrayBuffer) || data.byteLength < 1 || data.byteLength > MAX_GUEST_PACKET) {
      throw new TypeError('Invalid guest packet');
     }
     const frame = new Uint8Array(data.byteLength + 1);
     frame.set(new Uint8Array(data), 1);
     post(channel, frame.buffer);
    },
    close() {
     if (guests.get(channel) === guest) close(channel);
    },
   };
  },
  dispose() {
   if (disposed) return;
   disposed = true;
   worker.removeEventListener('message', receive);
   for (const channel of guests.keys()) {
    try { close(channel); } catch { /* Worker may already be terminated. */ }
   }
  },
 };
}
