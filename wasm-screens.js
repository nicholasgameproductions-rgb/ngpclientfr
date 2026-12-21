// Bridge the bundled TeaVM build's Minecraft.displayGuiScreen to the launcher.
(() => {
  const engineSize = 8164237;
  const displayScreen = 293;
  const mouseSetGrabbed = 172;
  const anchor = Uint8Array.of(0x20, 0, 0x20, 1, 0xfb, 5, 0xaa, 0x10, 0x20, 0x20, 0);
  const screenAssigned = 9;

  function unsigned(value) {
    const bytes = [];
    do {
      const low = value & 127;
      value >>>= 7;
      bytes.push(value ? low | 128 : low);
    } while (value);
    return bytes;
  }

  function patch(source) {
    const bytes = new Uint8Array(source);
    if (bytes.length !== engineSize) return null;
    let cursor = 8;
    function readUnsigned() {
      let value = 0, shift = 0;
      while (cursor < bytes.length && shift < 35) {
        const byte = bytes[cursor++];
        value += (byte & 127) * 2 ** shift;
        if (byte < 128) return value;
        shift += 7;
      }
      throw Error('Invalid WASM section');
    }

    // Read the function table and code section. This build imports 230 functions.
    const imported = 230;
    const target = displayScreen - imported;
    let entries;
    while (cursor < bytes.length) {
      const sectionStart = cursor;
      const kind = bytes[cursor++];
      const size = readUnsigned();
      const start = cursor, end = start + size;
      if (kind === 3 || kind === 10) {
        const count = readUnsigned();
        const items = cursor;
        if (kind === 3) {
          for (let i = 0; i < target; i++) readUnsigned();
          entries = {sectionStart, end, items, count, type: readUnsigned()};
        } else {
          if (!entries || count !== entries.count) return null;
          for (let i = 0; i < target; i++) {
            const length = readUnsigned();
            cursor += length;
          }
          const length = readUnsigned();
          const body = cursor;
          const tail = body + length;
          const instruction = 0x12f857;
          if (instruction < body || instruction + anchor.length >= tail ||
              !anchor.every((byte, index) => bytes[instruction + index] === byte)) return null;

          const insert = instruction + screenAssigned;
          // Bit 4 distinguishes screen updates from ordinary mouse grab calls.
          const report = Uint8Array.of(
            0x41, 16,                                       // i32.const 16
            0x20, 0, 0xfb, 2, 0xaa, 0x10, 15, 0xd1, 0x45, // Minecraft.world != null
            0x72,                                           // i32.or
            0x20, 1, 0xfb, 0x14, 0xce, 0x1e,              // screen is GuiIngameMenu
            0x41, 1, 0x74, 0x72,
            0x20, 1, 0xd1, 0x41, 2, 0x74, 0x72,           // screen == null
            0x20, 1, 0xfb, 0x14, 0xba, 0x1a,              // screen is the title menu
            0x41, 3, 0x74, 0x72,
            0x10, ...unsigned(mouseSetGrabbed),
          );

          // Keep the existing code offsets for TeaVM's external stack trace map.
          // The original entry calls a copy of its body appended to the section.
          const trampoline = [0, 0x20, 0, 0x20, 1, 0x10, ...unsigned(imported + count), 0x0b];
          if (trampoline.length > length) return null;
          const stub = new Uint8Array(length).fill(1); // nop
          stub.set(trampoline.slice(0, -1));
          stub[length - 1] = 0x0b;
          const functionCount = unsigned(count + 1);
          const type = unsigned(entries.type);
          const addedBody = unsigned(length + report.length);
          return new Blob([
            bytes.subarray(0, entries.sectionStart), Uint8Array.of(3),
            Uint8Array.from(unsigned(functionCount.length + entries.end - entries.items + type.length)),
            Uint8Array.from(functionCount), bytes.subarray(entries.items, entries.end), Uint8Array.from(type),
            bytes.subarray(entries.end, sectionStart), Uint8Array.of(10),
            Uint8Array.from(unsigned(size + addedBody.length + length + report.length)),
            Uint8Array.from(functionCount), bytes.subarray(items, body), stub, bytes.subarray(tail, end),
            Uint8Array.from(addedBody), bytes.subarray(body, insert), report, bytes.subarray(insert, tail),
            bytes.subarray(end),
          ], {type:'application/wasm'});
        }
      }
      cursor = end;
    }
    return null;
  }

  // R20's block model uses moss_block, but its atlas also requests moss_carpet.
  // Resolve that name from the loaded pack without downloading a second texture.
  function addMossAlias(assets) {
    if (!assets?.getEPKFileCount || assets.getEPKFileCount() !== 2) return;
    const read = assets.getEPKFileData;
    let pack = read(0);
    assets.getEPKFileData = index => {
      if (index !== 0) return read(index);
      const original = pack;
      pack = null;
      return original;
    };
    const bytes = pack?.data;
    if (!(bytes instanceof Uint8Array) || bytes.length !== 31644749) return;
    const decoder = new TextDecoder();
    const source = 'assets/minecraft/textures/block/moss_block.png';
    const offset = 19847591;
    if (decoder.decode(bytes.subarray(offset,offset+source.length)) !== source) return;
    const start = offset + source.length;
    const end = start + 4 + new DataView(bytes.buffer,bytes.byteOffset).getUint32(start) + 1;
    if (end - start > 8192 || end > bytes.length || bytes[end-1] !== 62) return;
    const name = new TextEncoder().encode(source.replace('moss_block','moss_carpet'));
    const data = Uint8Array.of(...bytes.subarray(0,159),name.length,...name,
      ...bytes.subarray(start,end),...bytes.subarray(-12));
    new DataView(data.buffer).setUint32(118,2); // header and one file
    const files = [pack,read(1),{name:'ngp-alias.epk',path:pack.path,data}];
    pack = null;
    assets.getEPKFileCount = () => files.length;
    assets.getEPKFileData = index => {
      const file = files[index];
      files[index] = null;
      return file;
    };
  }

  const compile = WebAssembly.compileStreaming;
  const instantiate = WebAssembly.instantiate;
  WebAssembly.compileStreaming = async function(source, ...options) {
    const response = await source;
    if (!response.url.startsWith('blob:')) return compile.call(this, response, ...options);
    const patched = patch(await response.clone().arrayBuffer());
    if (!patched) return compile.call(this, response, ...options);
    WebAssembly.compileStreaming = compile;
    let module;
    try {
      module = await compile.call(this, new Response(patched, {headers:{'Content-Type':'application/wasm'}}), ...options);
    } catch (error) {
      console.warn('Native WASM screen hook unavailable', error);
      return compile.call(this, response, ...options);
    }
    WebAssembly.instantiate = function(target, imports, ...args) {
      if (target !== module) return instantiate.call(this, target, imports, ...args);
      WebAssembly.instantiate = instantiate;
      addMossAlias(imports.platformAssets);
      const input = imports.platformInput;
      const grab = input.mouseSetGrabbed;
      input.mouseSetGrabbed = state => {
        if (state & 16) window.NGP_SCREEN?.(state & 1, state & 2, state & 4, state & 8);
        else grab(state);
      };
      return instantiate.call(this, target, imports, ...args);
    };
    return module;
  };
})();
