// SPDX-License-Identifier: BSD-3-Clause
const SECTION_MEMORY = 5;
const MAX_PAGES = 512;

export function assertCowgolMemory (bytes) {
    if (bytes.length < 8 || bytes[0] !== 0 || bytes[1] !== 97 || bytes[2] !== 115 || bytes[3] !== 109) {
        throw new Error('Choose a WebAssembly application file.');
    }
    let position = 8;
    let limit = bytes.length;
    const read = () => {
        let value = 0;
        for (let shift = 0; shift <= 28; shift += 7) {
            if (position === limit) break;
            const byte = bytes[position++];
            if (shift === 28 && (byte & 0xf0)) break;
            value += (byte & 0x7f) * 2 ** shift;
            if (!(byte & 0x80)) return value;
        }
        throw new Error('Malformed Wasm section.');
    };
    let fixedMemory = false;
    while (position < bytes.length) {
        const section = bytes[position++];
        const length = read();
        limit = position + length;
        if (limit > bytes.length) throw new Error('Malformed Wasm section.');
        if (section === 8) throw new Error('Cowgol Wasm must start through the exported _start function.');
        if (section === SECTION_MEMORY) {
            if (read() === 1 && read() === 1) {
                const minimum = read();
                const maximum = read();
                fixedMemory = minimum === maximum && maximum <= MAX_PAGES;
            }
        }
        position = limit;
        limit = bytes.length;
    }
    if (!fixedMemory) throw new Error('Cowgol Wasm requires one fixed wasm32 memory of at most 32 MiB.');
}
