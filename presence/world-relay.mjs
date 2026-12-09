// Host socket control messages are JSON. Binary frames carry a 16-byte
// guest ID followed by the game packet; guests send and receive raw packets.
const MAX_GUESTS = 8;
const MAX_PACKET = 2 * 1024 * 1024;
const ID_LENGTH = 16;
const textId = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');

export class WorldRelay {
 #host = null;
 #guests = new Map();
 #authenticating = false;

 constructor(random = () => crypto.getRandomValues(new Uint8Array(ID_LENGTH))) {
  this.random = random;
 }

 get online() { return this.#host?.readyState === 1; }

 acceptHost(socket, authenticate, onDisconnect) {
  if (this.#host || this.#authenticating) {
   socket.close(1008, 'Host already connected');
   return;
  }

  this.#authenticating = true;
  let alive = true;
  let ready = false;
  let started = false;
  const timer = setTimeout(() => socket.close(1008, 'Authentication timed out'), 5000);
  const disconnect = () => {
   if (!alive) return;
   alive = false;
   clearTimeout(timer);
   if (!ready) this.#authenticating = false;
   if (this.#host !== socket) return;
   this.#host = null;
   const guests = Array.from(this.#guests.values());
   this.#guests.clear();
   for (const guest of guests) guest.close(1001, 'Host disconnected');
   onDisconnect?.();
  };
  socket.addEventListener('close', disconnect);
  socket.addEventListener('error', disconnect);
  socket.addEventListener('message', async ({data}) => {
   if (!alive) return;
   if (ready) {
    if (typeof data === 'string') {
     let message;
     try { if (data.length <= 100) message = JSON.parse(data); } catch {}
     if (message?.type === 'drop' && /^[a-f0-9]{32}$/.test(message.id)) {
      this.#guests.get(message.id)?.close(1008, 'Host rejected this connection');
      return;
     }
    }
    if (!(data instanceof ArrayBuffer) || data.byteLength <= ID_LENGTH || data.byteLength > MAX_PACKET + ID_LENGTH) {
     socket.close(1003, 'Invalid relay frame');
     return;
    }
    const id = textId(new Uint8Array(data, 0, ID_LENGTH));
    this.#send(this.#guests.get(id), data.slice(ID_LENGTH));
    return;
   }
   if (started || typeof data !== 'string' || !/^[a-f0-9]{64}$/.test(data)) {
    socket.close(1008, 'Invalid authentication');
    return;
   }
   started = true;
   let authenticated = false;
   try {
    authenticated = await authenticate(data);
   } catch {
    socket.close(1011, 'Authentication unavailable');
    return;
   }
   if (!alive || socket.readyState !== 1) return;
   if (!authenticated) {
    socket.close(1008, 'Unauthorized');
    return;
   }
   clearTimeout(timer);
   this.#authenticating = false;
   this.#host = socket;
   ready = true;
   this.#send(socket, JSON.stringify({type: 'ready'}));
  });
 }

 acceptGuest(socket, confirm = false) {
  if (!this.online || this.#guests.size >= MAX_GUESTS) {
   socket.close(1008, this.online ? 'World is full' : 'World is no longer hosted');
   return;
  }

  const rawId = this.random();
  const id = textId(rawId);
  if (this.#guests.has(id)) {
   socket.close(1013, 'Please retry joining');
   return;
  }
  this.#guests.set(id, socket);
  this.#send(this.#host, JSON.stringify({type: 'join', id}));
  const joinDeadline = setTimeout(() => socket.close(1008, 'Game login timed out'), 35000);
  const disconnect = () => {
   clearTimeout(joinDeadline);
   if (this.#guests.get(id) !== socket) return;
   this.#guests.delete(id);
   this.#send(this.#host, JSON.stringify({type: 'leave', id}));
  };
  socket.addEventListener('close', disconnect);
  socket.addEventListener('error', disconnect);
  socket.addEventListener('message', ({data}) => {
   if (this.#guests.get(id) !== socket) return;
   if (!(data instanceof ArrayBuffer) || !data.byteLength || data.byteLength > MAX_PACKET) {
    socket.close(1003, 'Invalid game packet');
    return;
   }
   clearTimeout(joinDeadline);
   const frame = new Uint8Array(ID_LENGTH + data.byteLength);
   frame.set(rawId);
   frame.set(new Uint8Array(data), ID_LENGTH);
   this.#send(this.#host, frame);
  });
  if (confirm) this.#send(socket, JSON.stringify({type:'ready'}));
 }

 #send(socket, data) {
  if (socket?.readyState !== 1) return;
  try {
   if (socket.bufferedAmount > MAX_PACKET * 2) {
    socket.close(1013, 'Relay backlog');
    return;
   }
   socket.send(data);
  } catch {
   socket.close(1011, 'Relay write failed');
  }
 }
}
