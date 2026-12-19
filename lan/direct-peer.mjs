// Direct, ordered game packets over WebRTC, with signaling over the existing relay.
const FRAME = 16 * 1024;
const MAX_PACKET = 2 * 1024 * 1024;
const MAX_QUEUE = 4 * MAX_PACKET;

export function createDirectPeer({offer, signal, receive, opened, failed}) {
 const peer = new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
 let channel, packet, offset = 0;
 let ended = false;
 const candidates = [];
 let incoming = Promise.resolve();

 function close() {
  if (ended) return;
  ended = true;
  peer.close();
 }
 function fail() {
  if (ended) return;
  close();
  failed();
 }
 function attach(data) {
  channel = data;
  channel.binaryType = 'arraybuffer';
  channel.addEventListener('open', opened);
  channel.addEventListener('error', fail);
  channel.addEventListener('close', fail);
  channel.addEventListener('message', ({data:fragment}) => {
   if (!(fragment instanceof ArrayBuffer) || !fragment.byteLength || fragment.byteLength > FRAME) return fail();
   if (!packet) {
    if (fragment.byteLength < 5) return fail();
    const size = new DataView(fragment).getUint32(0);
    if (!size || size > MAX_PACKET) return fail();
    packet = new Uint8Array(size);
    fragment = fragment.slice(4);
   }
   if (offset + fragment.byteLength > packet.length) return fail();
   packet.set(new Uint8Array(fragment), offset);
   offset += fragment.byteLength;
   if (offset === packet.length) {
    const complete = packet.buffer;
    packet = undefined;
    offset = 0;
    receive(complete);
   }
  });
 }
 async function describe(description) {
  await peer.setLocalDescription(description);
  signal({description:peer.localDescription.toJSON()});
 }
 peer.addEventListener('icecandidate', ({candidate}) => {
  if (candidate && !ended) signal({candidate:candidate.toJSON()});
 });
 peer.addEventListener('connectionstatechange', () => {
  if (peer.connectionState === 'failed') fail();
 });
 peer.addEventListener('datachannel', event => { if (!channel) attach(event.channel); else event.channel.close(); });
 if (offer) {
  attach(peer.createDataChannel('ngp-world', {ordered:true}));
  peer.createOffer().then(describe).catch(fail);
 }
 return {
  close,
  accept(message) {
   incoming = incoming.then(async () => {
    if (ended) return;
    if (message.description) {
     if (message.description.type !== (offer ? 'answer' : 'offer')) return fail();
     await peer.setRemoteDescription(message.description);
     for (const candidate of candidates.splice(0)) await peer.addIceCandidate(candidate);
     if (!offer) await describe(await peer.createAnswer());
    } else if (message.candidate) {
     if (peer.remoteDescription) await peer.addIceCandidate(message.candidate);
     else if (candidates.length < 64) candidates.push(message.candidate);
    }
   }).catch(fail);
  },
  send(buffer) {
   if (ended || channel?.readyState !== 'open' || !(buffer instanceof ArrayBuffer) || !buffer.byteLength ||
       buffer.byteLength > MAX_PACKET || channel.bufferedAmount + buffer.byteLength + 4 > MAX_QUEUE) return false;
   try {
    const data = new Uint8Array(buffer);
    const first = new Uint8Array(Math.min(FRAME, data.length + 4));
    new DataView(first.buffer).setUint32(0, data.length);
    first.set(data.subarray(0, first.length - 4), 4);
    channel.send(first);
    for (let i = first.length - 4; i < data.length; i += FRAME) channel.send(data.subarray(i, i + FRAME));
    return true;
   } catch {
    return false;
   }
  },
 };
}
