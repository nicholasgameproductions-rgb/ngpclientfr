import {createDirectPeer} from './direct-peer.mjs?v=2';
import { attachGuestChannels } from './worker-channels.mjs?v=2';

const PEER_ID_BYTES = 16;
const MAX_PACKET = 2 * 1024 * 1024;
const MAX_QUEUE = 4 * 1024 * 1024;

function tagPacket(id, packet) {
 const bytes = new Uint8Array(PEER_ID_BYTES + packet.byteLength);
 for (let i = 0; i < PEER_ID_BYTES; i++) bytes[i] = Number.parseInt(id.slice(i * 2, i * 2 + 2), 16);
 bytes.set(new Uint8Array(packet), PEER_ID_BYTES);
 return bytes;
}

export async function connectWorldHost(endpoint, worker, {name, world, visibility, direct}) {
 if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) throw new TypeError('A valid host name is required');
 if (visibility === 'unlisted' || direct) {
  const features = await fetch(new URL('/v5/features', endpoint), {cache:'no-store',signal:AbortSignal.timeout(6000)});
  const options = features.ok && await features.json();
  if (visibility === 'unlisted' && !options?.unlisted) throw new Error('Unlisted worlds are unavailable on this relay.');
  if (direct && !options?.direct) throw new Error('Direct connections are unavailable on this relay.');
 }
 const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
 const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
 const id = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
 const guestURL = new URL('/v5/relay/' + id + '/guest', endpoint);
 if (guestURL.protocol !== 'https:') throw new TypeError('Hosted Worlds requires HTTPS');
 guestURL.protocol = 'wss:';
 const hostURL = new URL(guestURL);
 hostURL.pathname = hostURL.pathname.replace(/guest$/, 'host');

 const socket = new WebSocket(hostURL);
 socket.binaryType = 'arraybuffer';
 const channels = attachGuestChannels(worker);
 const guests = new Map();
 function dropGuest(id) {
  const guest = guests.get(id);
  guests.delete(id);
  try { guest?.close(); } catch {}
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({type:'drop',id}));
 }
 const listing = new URL('/v5/worlds/' + id, endpoint);
 const headers = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'};
 let heartbeat;
 let published = false;
 const publish = async () => {
  const response = await fetch(listing, {method:'PUT', headers, body:JSON.stringify({name,world,visibility}), signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Unable to list world (HTTP ' + response.status + ')');
  published = true;
  if (socket.readyState !== WebSocket.OPEN) {
   remove();
   throw new Error('World relay disconnected');
  }
 };
 const remove = () => {
  if (published) fetch(listing, {method:'DELETE', headers, keepalive:true}).catch(()=>{});
 };
 const close = () => socket.close(1000, 'World closed');

 await new Promise((resolve, reject) => {
  let ready = false;
  const timer = setTimeout(() => {
   reject(new Error('Timed out connecting to the world relay'));
   close();
  }, 10000);
  socket.addEventListener('close', () => {
   clearTimeout(timer);
   clearTimeout(heartbeat);
   remove();
   for (const guest of guests.values()) { try { guest.close(); } catch {} }
   try { channels.dispose(); } finally { guests.clear(); }
   if (!ready) reject(new Error('World relay closed before hosting started'));
  }, {once: true});
  socket.addEventListener('open', () => socket.send(direct ? JSON.stringify({type:'host',token,direct:true}) : token), {once: true});
  socket.addEventListener('error', () => {
   if (!ready) reject(new Error('Unable to connect to the world relay'));
   close();
  }, {once: true});
  socket.addEventListener('message', ({data}) => {
   try {
    if (typeof data === 'string') {
     const message = JSON.parse(data);
     if (!ready && message.type === 'ready') {
      ready = true;
      clearTimeout(timer);
      resolve();
      return;
     }
     if (!ready || typeof message.id !== 'string' || !/^[a-f0-9]{32}$/.test(message.id)) throw new Error('Invalid relay message');
     if (message.type === 'join') {
      const guestName = 'G_' + message.id.slice(0,14);
      if (guestName.toLowerCase() === name.toLowerCase() || guests.has(message.id)) {
       dropGuest(message.id);
       return;
      }
      let loggedIn = false;
      let peer, usingDirect = false;
      const channel = channels.open(message.id, packet => {
       if (packet.byteLength > MAX_PACKET) { dropGuest(message.id); return; }
       if (usingDirect) {
        if (!peer?.send(packet)) dropGuest(message.id);
        return;
       }
       if (socket.readyState !== WebSocket.OPEN) return;
       if (socket.bufferedAmount > MAX_QUEUE) {
        dropGuest(message.id);
        return;
       }
       socket.send(tagPacket(message.id, packet));
      });
      guests.set(message.id,{
       close() { try { peer?.close(); } finally { channel.close(); } },
       negotiate(signal) {
        if (!direct || loggedIn || typeof RTCPeerConnection === 'undefined') return;
        peer ??= createDirectPeer({
         offer:false,
         signal: signal => {
          if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({type:'rtc',id:message.id,signal}));
         },
         receive: data => {
          const guest = guests.get(message.id);
          if (!guest || (loggedIn && !usingDirect)) return;
          usingDirect = true;
          try { guest.send(data); } catch { dropGuest(message.id); }
         },
         opened() {},
         failed() { if (usingDirect) dropGuest(message.id); },
        });
        peer.accept(signal);
       },
       send(data) {
        if (loggedIn) { channel.send(data); return; }
        const packet = new Uint8Array(data);
        // Login Start has a one-byte packet ID followed by a short ASCII name.
        if (packet[0] !== 0 || !(packet[1] >= 1 && packet[1] <= 64) ||
            packet.length < packet[1] + 2 || packet.length > 4096) {
         dropGuest(message.id);
         return;
        }
        const safeName = new TextEncoder().encode(guestName);
        const tail = packet.subarray(packet[1] + 2);
        const login = new Uint8Array(2 + safeName.length + tail.length);
        login[1] = safeName.length;
        login.set(safeName, 2);
        login.set(tail, 2 + safeName.length);
        channel.send(login.buffer);
        loggedIn = true;
       },
      });
     } else if (message.type === 'rtc') {
      try { guests.get(message.id)?.negotiate(message.signal); } catch {}
     } else if (message.type === 'leave') {
      guests.get(message.id)?.close();
      guests.delete(message.id);
     }
     return;
    }
    if (!ready || !(data instanceof ArrayBuffer) || data.byteLength <= PEER_ID_BYTES) throw new Error('Invalid relay frame');
    const peer = Array.from(new Uint8Array(data, 0, PEER_ID_BYTES), byte => byte.toString(16).padStart(2, '0')).join('');
    try {
     guests.get(peer)?.send(data.slice(PEER_ID_BYTES));
    } catch {
     dropGuest(peer);
    }
   } catch (error) {
    if (!ready) reject(error);
    close();
   }
  });
 });

 try {
  await publish();
 } catch (error) {
  close();
  throw error;
 }
 function scheduleRefresh(delay) {
  heartbeat = setTimeout(async () => {
   if (socket.readyState !== WebSocket.OPEN) return;
   let next = 25000;
   try { await publish(); } catch { next = 5000; }
   if (socket.readyState === WebSocket.OPEN) scheduleRefresh(next);
  }, delay);
 }
 scheduleRefresh(25000);
 return {code:id.slice(0,12).toUpperCase(), guestURL: guestURL.href, socket, close};
}
